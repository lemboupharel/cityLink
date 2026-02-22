const prisma = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const { generateImageHash } = require('../utils/imageHash');
const { REPUTATION_POINTS, awardReputation } = require('../utils/reputation');

// Configure multer for file uploads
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

        // Fallback for blobs/camera photos which often lack extensions
        if (!ext && file.mimetype.startsWith('image/')) {
            ext = '.' + file.mimetype.split('/')[1].replace('jpeg', 'jpg');
        }

        cb(null, 'dump-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB
    },
    fileFilter: (req, file, cb) => {
        const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        const allowedExtensions = /jpeg|jpg|png|webp/;

        const mimetype = allowedMimeTypes.includes(file.mimetype);
        const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());

        if (mimetype || extname) {
            return cb(null, true);
        }

        cb(new Error('Only image files are allowed!'));
    }
});

/**
 * Report a new illegal dump
 */
const reportDump = async (req, res, next) => {
    try {
        const { latitude, longitude } = req.body;
        const userId = req.user.id;
        const imageFile = req.file;

        if (latitude === undefined || longitude === undefined) {
            return res.status(400).json({ error: 'Coordinates (latitude, longitude) are required.' });
        }

        if (!imageFile) {
            return res.status(400).json({ error: 'Image is required.' });
        }

        // Call AI service for classification
        let wasteType = 'unknown';
        let confidence = 0;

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

            if (aiResponse.data) {
                wasteType = aiResponse.data.waste_type || 'unknown';
                confidence = aiResponse.data.confidence || 0;

                // Save annotated image if available
                if (aiResponse.data.image_base64) {
                    const base64Data = aiResponse.data.image_base64.replace(/^data:image\/\w+;base64,/, "");
                    fs.writeFileSync(imageFile.path, Buffer.from(base64Data, 'base64'));
                    console.log(`[Dumps] AI Annotated image saved: ${imageFile.filename}`);
                }
            }
        } catch (aiError) {
            console.warn('[Dumps] AI classification failed or timed out:', aiError.message);
        }

        // Generate image hash
        const imageHash = await generateImageHash(imageFile.path);

        const imageUrl = `/uploads/${imageFile.filename}`;
        const description = req.body.description || '';

        const result = await prisma.$queryRaw`
            INSERT INTO dumps (user_id, location, image_url, waste_type, confidence, status, description)
            VALUES (${userId}, ST_SetSRID(ST_Point(${parseFloat(longitude)}, ${parseFloat(latitude)}), 4326)::geography, ${imageUrl}, ${wasteType}, ${confidence}, 'pending', ${description})
            RETURNING id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                      image_url, waste_type, confidence, status, verification_count, created_at, description
        `;

        const dump = result[0];

        // Store initial verification record
        await prisma.$queryRaw`
            INSERT INTO dump_verifications (dump_id, user_id, image_hash, location)
            VALUES (${dump.id}, ${userId}, ${imageHash}, ST_SetSRID(ST_Point(${parseFloat(longitude)}, ${parseFloat(latitude)}), 4326)::geography)
        `;

        // Award reputation points for reporting
        await awardReputation(userId, REPUTATION_POINTS.DUMP_REPORT, 'dump_report', dump.id, 'dump');

        res.status(201).json({
            message: 'Dump reported successfully',
            dump: dump
        });
    } catch (error) {
        console.error('Report Dump Error:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

/**
 * Verify an existing dump
 */
const verifyDump = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { latitude, longitude } = req.body;
        const userId = req.user.id;
        const imageFile = req.file;

        if (!imageFile) {
            return res.status(400).json({ error: 'Image is required for verification.' });
        }

        const dumpId = parseInt(id);

        // Check if dump exists
        const dump = await prisma.dump.findUnique({
            where: { id: dumpId }
        });

        if (!dump) {
            return res.status(404).json({ error: 'Dump not found.' });
        }

        // Check if user already verified this dump
        const existingVerification = await prisma.dumpVerification.findUnique({
            where: {
                dump_id_user_id: {
                    dump_id: dumpId,
                    user_id: userId
                }
            }
        });

        if (existingVerification) {
            return res.status(400).json({ error: 'You have already verified this dump.' });
        }

        // Generate image hash
        const imageHash = await generateImageHash(imageFile.path);

        // Check if same image hash exists for this dump
        const hashCheck = await prisma.dumpVerification.findFirst({
            where: {
                dump_id: dumpId,
                image_hash: imageHash
            }
        });

        if (hashCheck) {
            return res.status(400).json({
                error: 'This image has already been used to verify this dump.'
            });
        }

        // Insert verification using raw SQL for PostGIS location
        await prisma.$queryRaw`
            INSERT INTO dump_verifications (dump_id, user_id, image_hash, location)
            VALUES (${dumpId}, ${userId}, ${imageHash}, ST_SetSRID(ST_Point(${parseFloat(longitude)}, ${parseFloat(latitude)}), 4326)::geography)
        `;

        // Note: The database function check_dump_verification() and trigger should be recreated in the database
        // for auto-verification logic to work. For now, we fetch the updated status.

        const updatedDumpResult = await prisma.$queryRaw`
            SELECT id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                   image_url, waste_type, confidence, status, verification_count, created_at, description
            FROM dumps WHERE id = ${dumpId}
        `;

        res.json({
            message: 'Verification recorded successfully',
            dump: updatedDumpResult[0]
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get nearby dumps within radius
 */
const getDumps = async (req, res, next) => {
    try {
        const { latitude, longitude, radius, status } = req.query;

        // Default radius: 5000 meters (5km)
        const searchRadius = radius ? parseFloat(radius) : 5000;
        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);

        let query = `
            SELECT id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                   image_url, waste_type, confidence, status, verification_count, created_at, description,
                   ST_Distance(location, ST_SetSRID(ST_Point($1, $2), 4326)::geography) as distance
            FROM dumps
            WHERE ST_DWithin(location, ST_SetSRID(ST_Point($1, $2), 4326)::geography, $3)
        `;

        const params = [lng, lat, searchRadius];

        if (status) {
            query += ` AND status = $4`;
            params.push(status);
        } else {
            // By default, don't show resolved dumps
            query += ` AND status != 'resolved'`;
        }

        query += ` ORDER BY distance`;

        const dumps = await prisma.$queryRawUnsafe(query, ...params);

        res.json({
            dumps: dumps,
            count: dumps.length
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all dumps with pagination
 */
const getAllDumps = async (req, res, next) => {
    try {
        const { status } = req.query;

        let query = `
            SELECT id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                   image_url, waste_type, confidence, status, verification_count, created_at, description
            FROM dumps
        `;

        const params = [];

        if (status) {
            query += ` WHERE status = $1`;
            params.push(status);
        } else {
            // By default, don't show resolved dumps
            query += ` WHERE status != 'resolved'`;
        }

        query += ` ORDER BY created_at DESC LIMIT 1000`;

        const dumps = await prisma.$queryRawUnsafe(query, ...params);

        res.json({
            dumps: dumps,
            count: dumps.length
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Resolve a dump (marked by sanitation service)
 */
const resolveDump = async (req, res, next) => {
    try {
        const { id } = req.params;
        const dumpId = parseInt(id);

        const result = await prisma.$queryRaw`
            UPDATE dumps 
            SET status = 'resolved'
            WHERE id = ${dumpId}
            RETURNING id, user_id, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                      image_url, waste_type, confidence, status, created_at
        `;

        if (result.length === 0) {
            return res.status(404).json({ error: 'Dump not found.' });
        }

        res.json({
            message: 'Dump marked as resolved',
            dump: result[0]
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Bulk resolve dumps
 */
const bulkResolveDumps = async (req, res, next) => {
    try {
        const { ids } = req.body; // Array of IDs

        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: 'Array of dump IDs is required.' });
        }

        const result = await prisma.dump.updateMany({
            where: {
                id: { in: ids.map(id => parseInt(id)) }
            },
            data: { status: 'resolved' }
        });

        res.json({
            message: `${result.count} dumps resolved.`,
            count: result.count
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    reportDump,
    verifyDump,
    getDumps,
    getAllDumps,
    resolveDump,
    bulkResolveDumps,
    upload
};
