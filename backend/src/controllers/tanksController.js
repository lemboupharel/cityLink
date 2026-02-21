const prisma = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const { REPUTATION_POINTS, awardReputation } = require('../utils/reputation');

// Configure multer for tank image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = process.env.UPLOAD_DIR || './uploads';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        let ext = path.extname(file.originalname).toLowerCase();

        if (!ext && file.mimetype.startsWith('image/')) {
            ext = '.' + file.mimetype.split('/')[1].replace('jpeg', 'jpg');
        }

        cb(null, 'tank-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        const allowedExtensions = /jpeg|jpg|png|webp/;

        const mimetype = allowedMimeTypes.includes(file.mimetype);
        const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());

        if (mimetype || extname) {
            return cb(null, true);
        }

        cb(new Error('Only image files are allowed!'));
    },
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB
    }
});

/**
 * Report a new waste collection tank
 */
const reportTank = async (req, res, next) => {
    try {
        const { latitude, longitude, tank_type, fill_level } = req.body;
        const userId = req.user.id;
        const imageFile = req.file;

        if (!imageFile) {
            return res.status(400).json({ error: 'Image is required.' });
        }

        // AI Annotation & Classification
        try {
            const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001';
            const form = new FormData();
            form.append('file', fs.createReadStream(imageFile.path), {
                filename: imageFile.filename,
                contentType: imageFile.mimetype
            });

            const aiResponse = await axios.post(`${aiServiceUrl}/classify`, form, {
                headers: form.getHeaders(),
                timeout: 10000
            });

            if (aiResponse.data && aiResponse.data.image_base64) {
                const base64Data = aiResponse.data.image_base64.replace(/^data:image\/\w+;base64,/, "");
                fs.writeFileSync(imageFile.path, Buffer.from(base64Data, 'base64'));
                console.log(`[Tanks] AI Annotated image saved: ${imageFile.filename}`);
            }
        } catch (aiError) {
            console.warn('[Tanks] AI Annotation failed, using original image:', aiError.message);
        }

        const imageUrl = `/uploads/${imageFile.filename}`;

        // Insert tank into database using raw SQL for PostGIS location
        const result = await prisma.$queryRaw`
            INSERT INTO tanks (user_id, location, image_url, tank_type, fill_level, status)
            VALUES (${userId}, ST_SetSRID(ST_Point(${parseFloat(longitude)}, ${parseFloat(latitude)}), 4326)::geography, ${imageUrl}, ${tank_type || 'general'}, ${fill_level || 'unknown'}, 'active')
            RETURNING id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                      image_url, tank_type, fill_level, status, created_at
        `;

        const tank = result[0];

        // Award reputation
        await awardReputation(userId, REPUTATION_POINTS.TANK_REPORT, 'tank_report', tank.id, 'tank');

        res.status(201).json({
            message: 'Tank reported successfully',
            tank: tank
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get nearby tanks
 */
const getTanks = async (req, res, next) => {
    try {
        const { latitude, longitude, radius, status } = req.query;

        let query;
        let params = [];

        if (latitude && longitude) {
            const searchRadius = radius ? parseFloat(radius) : 5000;
            const lat = parseFloat(latitude);
            const lng = parseFloat(longitude);

            query = `
                SELECT id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                       image_url, tank_type, fill_level, status, created_at,
                       ST_Distance(location, ST_SetSRID(ST_Point($1, $2), 4326)::geography) as distance
                FROM tanks
                WHERE ST_DWithin(location, ST_SetSRID(ST_Point($1, $2), 4326)::geography, $3)
            `;
            params = [lng, lat, searchRadius];
        } else {
            query = `
                SELECT id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                       image_url, tank_type, fill_level, status, created_at
                FROM tanks
                WHERE 1=1
            `;
        }

        if (status) {
            query += ` AND status = $${params.length + 1}`;
            params.push(status);
        }

        query += (latitude && longitude) ? ` ORDER BY distance` : ` ORDER BY created_at DESC LIMIT 1000`;

        const tanks = await prisma.$queryRawUnsafe(query, ...params);

        res.json({
            tanks: tanks,
            count: tanks.length
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all tanks
 */
const getAllTanks = async (req, res, next) => {
    try {
        const { status } = req.query;

        let query = `
            SELECT id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                   image_url, tank_type, fill_level, status, created_at
            FROM tanks
        `;

        const params = [];

        if (status) {
            query += ` WHERE status = $1`;
            params.push(status);
        }

        query += ` ORDER BY created_at DESC LIMIT 1000`;

        const tanks = await prisma.$queryRawUnsafe(query, ...params);

        res.json({
            tanks: tanks,
            count: tanks.length
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update tank status
 */
const updateTankStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = ['active', 'inactive', 'serviced'];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status value.' });
        }

        const tankId = parseInt(id);

        const updatedTankResult = await prisma.$queryRaw`
            UPDATE tanks SET status = ${status}
            WHERE id = ${tankId}
            RETURNING id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                      image_url, tank_type, fill_level, status, created_at
        `;

        if (updatedTankResult.length === 0) {
            return res.status(404).json({ error: 'Tank not found.' });
        }

        res.json({
            message: 'Tank status updated',
            tank: updatedTankResult[0]
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    reportTank,
    getTanks,
    getAllTanks,
    updateTankStatus,
    upload
};
