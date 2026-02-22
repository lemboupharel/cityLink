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
        const { status, fillLevel } = req.body;

        const tankId = parseInt(id);
        const updateData = {};

        if (status) {
            const allowedStatuses = ['active', 'inactive', 'serviced'];
            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({ error: 'Invalid status value.' });
            }
            updateData.status = status;
        }

        if (fillLevel) {
            updateData.fill_level = fillLevel;
            // If explicitly set to Empty, clear image_url as requested
            if (fillLevel === 'Empty') {
                updateData.image_url = '';
            }
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: 'No update data provided.' });
        }

        // We can use Prisma update instead of raw SQL for simplicity if possible, 
        // but sticking to raw SQL to match the existing style and handle PostGIS if needed (though not needed for status update)

        let query = 'UPDATE tanks SET ';
        const setClauses = [];
        const params = [];

        Object.entries(updateData).forEach(([key, value], index) => {
            setClauses.push(`${key} = $${index + 1}`);
            params.push(value);
        });

        query += setClauses.join(', ');
        query += ` WHERE id = $${params.length + 1} RETURNING id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude, image_url, tank_type, fill_level, status, created_at`;
        params.push(tankId);

        const updatedTankResult = await prisma.$queryRawUnsafe(query, ...params);

        if (updatedTankResult.length === 0) {
            return res.status(404).json({ error: 'Tank not found.' });
        }

        res.json({
            message: 'Tank updated successfully',
            tank: updatedTankResult[0]
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Reset tank (emptied by sanitation service)
 */
const resetTank = async (req, res, next) => {
    try {
        const { id } = req.params;
        const tankId = parseInt(id);

        const updatedTankResult = await prisma.$queryRaw`
            UPDATE tanks 
            SET status = 'active', fill_level = 'Empty', image_url = ''
            WHERE id = ${tankId}
            RETURNING id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                      image_url, tank_type, fill_level, status, created_at
        `;

        if (updatedTankResult.length === 0) {
            return res.status(404).json({ error: 'Tank not found.' });
        }

        res.json({
            message: 'Tank emptied successfully',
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
    resetTank,
    upload
};
