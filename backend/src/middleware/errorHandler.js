const { Prisma } = require('@prisma/client');

const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Multer errors (file upload)
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            error: 'File size exceeds maximum allowed (5MB).'
        });
    }

    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
            error: 'Unexpected file field.'
        });
    }

    // Prisma errors
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        // Unique constraint violation
        if (err.code === 'P2002') {
            return res.status(409).json({
                error: 'Resource already exists.'
            });
        }
        // Foreign key violation
        if (err.code === 'P2003') {
            return res.status(400).json({
                error: 'Referenced resource does not exist.'
            });
        }
        // Record not found
        if (err.code === 'P2025') {
            return res.status(404).json({
                error: 'Resource not found.'
            });
        }
    }

    // Database errors (legacy fallback if still using pg anywhere)
    if (err.code === '23505') { // Unique constraint violation
        return res.status(409).json({
            error: 'Resource already exists.'
        });
    }

    if (err.code === '23503') { // Foreign key violation
        return res.status(400).json({
            error: 'Referenced resource does not exist.'
        });
    }

    // Default error
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal server error.';

    res.status(statusCode).json({
        error: message
    });
};

module.exports = errorHandler;
