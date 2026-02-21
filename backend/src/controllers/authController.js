const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/database');

/**
 * Register a new user
 */
const register = async (req, res, next) => {
    try {
        const { username, pin } = req.body;

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { username }
        });

        if (existingUser) {
            return res.status(409).json({ error: 'Username already taken.' });
        }

        // Hash PIN
        const salt = await bcrypt.genSalt(10);
        const pin_hash = await bcrypt.hash(pin, salt);

        // Create user
        const user = await prisma.user.create({
            data: {
                username,
                pin_hash,
                role: 'citizen'
            }
        });

        // Generate JWT (consistent with login logic)
        const token = jwt.sign(
            {
                userId: user.id,
                username: user.username,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '20y' }
        );

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                reputation: user.reputation
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * User login
 */
const login = async (req, res, next) => {
    try {
        const { username, pin } = req.body;

        // Find user
        const user = await prisma.user.findUnique({
            where: { username }
        });

        if (!user) {
            return res.status(401).json({ error: 'Invalid username or PIN.' });
        }

        // Check PIN
        const isMatch = await bcrypt.compare(pin, user.pin_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid username or PIN.' });
        }

        // Generate JWT (20-year expiration as per requirements)
        const token = jwt.sign(
            {
                userId: user.id,
                username: user.username,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '20y' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                reputation: user.reputation
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get user profile
 */
const getProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                role: true,
                reputation: true,
                created_at: true
            }
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        res.json({ user });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    register,
    login,
    getProfile
};
