const prisma = require('../config/database');

/**
 * Get all agencies
 */
const getAgencies = async (req, res, next) => {
    try {
        const result = await prisma.$queryRaw`
            SELECT id, name, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                   contact, email, phone, agency_type, created_at
            FROM agencies
            ORDER BY name
        `;

        res.json({
            agencies: result,
            count: result.length
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get agencies within radius
 */
const getNearbyAgencies = async (req, res, next) => {
    try {
        const { latitude, longitude, radius } = req.query;

        if (latitude === undefined || longitude === undefined) {
            return res.status(400).json({ error: 'Latitude and longitude are required.' });
        }

        const searchRadius = radius ? parseFloat(radius) : 10000;
        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);

        const result = await prisma.$queryRaw`
            SELECT id, name, ST_Y(location::geometry) as latitude, ST_X(location::geometry) as longitude,
                   contact, email, phone, agency_type, created_at,
                   ST_Distance(location, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)::geography) as distance
            FROM agencies
            WHERE ST_DWithin(location, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)::geography, ${searchRadius})
            ORDER BY distance
        `;

        res.json({
            agencies: result,
            count: result.length
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAgencies,
    getNearbyAgencies
};
