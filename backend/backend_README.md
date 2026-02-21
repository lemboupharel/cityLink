# Backend README

Node.js Express API for CityLink platform.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

3. Initialize database:
```bash
npm run init-db
```

4. Start server:
```bash
npm start

# Development with auto-reload:
npm run dev
```

## API Documentation

See main README.md for full API documentation.

## Environment Variables

- `NODE_ENV` - Environment (development/production)
- `PORT` - Server port (default: 3000)
- `DB_HOST` - PostgreSQL host
- `DB_PORT` - PostgreSQL port
- `DB_NAME` - Database name
- `DB_USER` - Database user
- `DB_PASSWORD` - Database password
- `JWT_SECRET` - Secret for JWT signing
- `JWT_EXPIRES_IN` - JWT expiration (default: 20y)
- `AI_SERVICE_URL` - AI service URL (default: http://127.0.0.1:8001)
- `UPLOAD_DIR` - Upload directory (default: ./uploads)
- `MAX_FILE_SIZE` - Max file size in bytes (default: 5242880)
- `CORS_ORIGIN` - CORS origin (default: *)
