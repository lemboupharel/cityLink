const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const errorHandler = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const dumpsRoutes = require('./routes/dumps');
const tanksRoutes = require('./routes/tanks');
const recyclablesRoutes = require('./routes/recyclables');
const professionalsRoutes = require('./routes/professionals');
const proxyRoutes = require('./routes/proxy');
const aiRoutes = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            ...helmet.contentSecurityPolicy.getDefaultDirectives(),
            "script-src": ["'self'", "'unsafe-inline'", "https://unpkg.com"],
            "script-src-elem": ["'self'", "'unsafe-inline'", "https://unpkg.com"],
            "script-src-attr": ["'self'", "'unsafe-inline'"],
            "style-src": ["'self'", "'unsafe-inline'", "https://unpkg.com"],
            "style-src-elem": ["'self'", "'unsafe-inline'", "https://unpkg.com"],
            "img-src": ["'self'", "data:", "https://*.tile.openstreetmap.org", "https://unpkg.com"],
            "connect-src": ["'self'", "https://*.tile.openstreetmap.org", "https://unpkg.com"]
        }
    },
    crossOriginEmbedderPolicy: false, // Allow loading cross-origin resources like OSM tiles
    referrerPolicy: { policy: "no-referrer-when-downgrade" }
}));

// CORS configuration
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Increased to 1000 for local development and dashboard auto-refresh
    message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static upload files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Serve static frontend files
const frontendPath = path.join(__dirname, '../public');
app.use(express.static(frontendPath));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/dumps', dumpsRoutes);
app.use('/api/tanks', tanksRoutes);
app.use('/api/recyclables', recyclablesRoutes);
app.use('/api/professionals', professionalsRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/ai', aiRoutes);

// Fallback to index.html for SPA behavior or direct access
app.get('*', (req, res, next) => {
    // If it's an API request that wasn't caught, let it fall through to 404/error handler
    if (req.path.startsWith('/api/')) {
        return next();
    }
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`🚀 CityLink Backend running on port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 API URL: http://localhost:${PORT}`);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled Rejection:', error);
    process.exit(1);
});
