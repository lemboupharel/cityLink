/**
 * Role-based Access Control Middleware
 */
const checkRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication required.'
            });
        }

        const userRole = req.user.role || 'citizen';
        const allowedRoles = Array.isArray(roles) ? roles : [roles];

        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
                error: `Access denied. Role '${userRole}' is not authorized. Required: ${allowedRoles.join(' or ')}`
            });
        }

        next();
    };
};

module.exports = { checkRole };
