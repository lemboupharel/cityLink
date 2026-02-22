const prisma = require('../config/database');
const jwt = require('jsonwebtoken');
const { awardReputation, REPUTATION_POINTS } = require('../utils/reputation');

/**
 * Upgrade user to Scrap Dealer
 */
const upgradeToScrapDealer = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { businessName, type, wasteTypes, pricePerKg, lat, lng, whatsappNumber } = req.body;

        if (!businessName || !lat || !lng) {
            return res.status(400).json({ error: 'Business name and location are required.' });
        }

        // Transactions to ensure data integrity
        const result = await prisma.$transaction(async (tx) => {
            // Update user role
            const user = await tx.user.update({
                where: { id: userId },
                data: { role: 'scrap_dealer' }
            });

            // Create scrap dealer record
            // Using raw SQL for PostGIS location
            await tx.$executeRaw`
                INSERT INTO scrap_dealers (user_id, business_name, type, waste_types, price_per_kg, location, whatsapp_number)
                VALUES (${userId}, ${businessName}, ${type || 'individual'}, ${wasteTypes || []}, ${pricePerKg || {}}, 
                        ST_SetSRID(ST_Point(${parseFloat(lng)}, ${parseFloat(lat)}), 4326)::geography, 
                        ${whatsappNumber})
                ON CONFLICT (user_id) DO UPDATE SET
                    business_name = EXCLUDED.business_name,
                    type = EXCLUDED.type,
                    waste_types = EXCLUDED.waste_types,
                    price_per_kg = EXCLUDED.price_per_kg,
                    location = EXCLUDED.location,
                    whatsapp_number = EXCLUDED.whatsapp_number
            `;

            return user;
        });

        // Generate new JWT with updated role
        const token = jwt.sign(
            { userId: result.id, username: result.username, role: 'scrap_dealer' },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '20y' }
        );

        res.json({
            message: 'Successfully upgraded to Scrap Dealer',
            token,
            user: {
                id: result.id,
                username: result.username,
                role: 'scrap_dealer',
                reputation: result.reputation
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Upgrade user to Sanitation Service
 */
const upgradeToSanitationService = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { organizationName, lat, lng } = req.body;

        if (!organizationName || !lat || !lng) {
            return res.status(400).json({ error: 'Organization name and location are required.' });
        }

        const result = await prisma.$transaction(async (tx) => {
            const user = await tx.user.update({
                where: { id: userId },
                data: { role: 'sanitation_service' }
            });

            await tx.$executeRaw`
                INSERT INTO sanitation_services (user_id, organization_name, location)
                VALUES (${userId}, ${organizationName}, ST_SetSRID(ST_Point(${parseFloat(lng)}, ${parseFloat(lat)}), 4326)::geography)
                ON CONFLICT (user_id) DO UPDATE SET
                    organization_name = EXCLUDED.organization_name,
                    location = EXCLUDED.location
            `;

            return user;
        });

        // Generate new JWT with updated role
        const token = jwt.sign(
            { userId: result.id, username: result.username, role: 'sanitation_service' },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '20y' }
        );

        res.json({
            message: 'Successfully registered as Sanitation Service',
            token,
            user: {
                id: result.id,
                username: result.username,
                role: 'sanitation_service',
                reputation: result.reputation
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get Scrap Dealer Stats
 */
const getScrapDealerStats = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Total collected (delivered) by this user
        const collections = await prisma.recyclable.findMany({
            where: {
                claimed_by: userId,
                status: 'delivered'
            }
        });

        // Active claims
        const activeClaimsCount = await prisma.recyclable.count({
            where: {
                claimed_by: userId,
                status: 'claimed'
            }
        });

        // This is a mockup for "kg" since we don't have weight in schema yet, 
        // we'll assume a default or use description if it contains numbers.
        // For now, let's just return counts as a base.

        res.json({
            totalCollected: collections.length,
            activeClaims: activeClaimsCount,
            completedDeliveries: collections.length,
            totalKg: collections.length * 5, // Mockup: 5kg per batch
            estimatedRevenue: collections.length * 2.5 // Mockup revenue
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get Sanitation Service Stats
 */
const getSanitationStats = async (req, res, next) => {
    try {
        const pendingDumps = await prisma.dump.count({ where: { status: 'pending' } });
        const verifiedDumps = await prisma.dump.count({ where: { status: 'verified' } });
        const fullTanks = await prisma.tank.count({ where: { fill_level: 'Full' } });
        const criticalTanks = await prisma.tank.count({ where: { fill_level: 'Critical' } });

        // Resolved today (mockup)
        const resolvedToday = await prisma.dump.count({
            where: {
                status: 'resolved'
                // Add date filter if needed: created_at: { gte: new Date().setHours(0,0,0,0) }
            }
        });

        res.json({
            pendingDumps,
            verifiedDumps,
            fullTanks,
            criticalTanks,
            resolvedToday
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all Scrap Dealers for map
 */
const getScrapDealers = async (req, res, next) => {
    try {
        const dealers = await prisma.$queryRaw`
            SELECT sd.id, sd.user_id, sd.business_name, sd.type, sd.waste_types, sd.price_per_kg, sd.whatsapp_number,
                   ST_Y(sd.location::geometry) as latitude, ST_X(sd.location::geometry) as longitude
            FROM scrap_dealers sd
        `;

        res.json({ scrap_dealers: dealers });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    upgradeToScrapDealer,
    upgradeToSanitationService,
    getScrapDealerStats,
    getSanitationStats,
    getScrapDealers
};
