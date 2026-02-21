const prisma = require('../config/database');

const REPUTATION_POINTS = {
    DUMP_REPORT: 50,
    DUMP_VERIFY: 10,
    TANK_REPORT: 20,
    RECYCLABLE_DECLARE: 5,
    RECYCLABLE_CLAIM: 10,
    RECYCLABLE_DELIVER: 30,
    RECYCLABLE_COMPLETE: 20
};

/**
 * Award reputation points to a user and log the action
 * @param {number} userId - ID of the user
 * @param {number} points - Points to award
 * @param {string} actionType - Type of action (e.g., 'dump_report')
 * @param {number} referenceId - ID of the related object
 * @param {string} referenceType - Type of the related object ('dump', 'tank', etc.)
 */
const awardReputation = async (userId, points, actionType, referenceId = null, referenceType = null) => {
    try {
        // We use a transaction to ensure both updates happen or none
        await prisma.$transaction(async (tx) => {
            // Update user reputation
            await tx.user.update({
                where: { id: userId },
                data: {
                    reputation: {
                        increment: points
                    }
                }
            });

            // Log the reputation history
            await tx.reputationHistory.create({
                data: {
                    user_id: userId,
                    action_type: actionType,
                    points: points,
                    reference_id: referenceId,
                    reference_type: referenceType
                }
            });
        });
    } catch (error) {
        console.error('Failed to award reputation:', error);
        // Don't throw to avoid breaking the main request flow
    }
};

module.exports = {
    REPUTATION_POINTS,
    awardReputation
};
