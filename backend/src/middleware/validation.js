// Validation middleware functions

const validateCoordinates = (req, res, next) => {
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
        return res.status(400).json({
            error: 'Latitude and longitude are required.'
        });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({
            error: 'Invalid coordinate values.'
        });
    }

    if (lat < -90 || lat > 90) {
        return res.status(400).json({
            error: 'Latitude must be between -90 and 90.'
        });
    }

    if (lng < -180 || lng > 180) {
        return res.status(400).json({
            error: 'Longitude must be between -180 and 180.'
        });
    }

    // Attach parsed coordinates
    req.body.latitude = lat;
    req.body.longitude = lng;

    next();
};

const validatePin = (req, res, next) => {
    const { pin } = req.body;

    if (!pin) {
        return res.status(400).json({ error: 'PIN is required.' });
    }

    // PIN must be exactly 4 digits
    if (!/^\d{4}$/.test(pin)) {
        return res.status(400).json({
            error: 'PIN must be exactly 4 digits.'
        });
    }

    next();
};

const validateUsername = (req, res, next) => {
    const { username } = req.body;

    if (!username) {
        return res.status(400).json({ error: 'Username is required.' });
    }

    if (username.length < 3) {
        return res.status(400).json({
            error: 'Username must be at least 3 characters.'
        });
    }

    if (username.length > 50) {
        return res.status(400).json({
            error: 'Username must be less than 50 characters.'
        });
    }

    // Alphanumeric and underscores only
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        return res.status(400).json({
            error: 'Username can only contain letters, numbers, and underscores.'
        });
    }

    next();
};

const validateImage = (req, res, next) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Image file is required.' });
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
            error: 'Only JPEG, PNG, and WebP images are allowed.'
        });
    }

    // File size already handled by multer limits
    next();
};

module.exports = {
    validateCoordinates,
    validatePin,
    validateUsername,
    validateImage
};
