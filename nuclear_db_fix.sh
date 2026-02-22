#!/bin/bash

# nuclear_db_fix.sh
# Run this on your VPS to force the database to match the current code.

echo "🚀 Starting Comprehensive Nuclear DB Fix..."

# 1. Update database schema (missing columns, constraints, and tables)
echo "📝 Updating database schema..."
docker-compose exec -T postgres psql -U postgres -d citylink -c "
    -- 1.1 Add PostGIS if missing
    CREATE EXTENSION IF NOT EXISTS postgis;

    -- 1.2 Add missing columns
    ALTER TABLE dumps ADD COLUMN IF NOT EXISTS description TEXT;
    
    -- 1.3 Update role constraints
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('citizen', 'scrap_dealer', 'sanitation_service', 'admin'));

    -- 1.4 Create missing professional tables
    CREATE TABLE IF NOT EXISTS scrap_dealers (
        id SERIAL PRIMARY KEY,
        user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        business_name VARCHAR(200) NOT NULL,
        type VARCHAR(50) NOT NULL DEFAULT 'individual',
        waste_types TEXT[] NOT NULL DEFAULT '{}',
        price_per_kg JSONB,
        location geography(Point, 4326) NOT NULL,
        whatsapp_number VARCHAR(50),
        created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_scrap_dealers_user_id ON scrap_dealers(user_id);

    CREATE TABLE IF NOT EXISTS sanitation_services (
        id SERIAL PRIMARY KEY,
        user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        organization_name VARCHAR(200) NOT NULL,
        location geography(Point, 4326) NOT NULL,
        created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_sanitation_services_user_id ON sanitation_services(user_id);

    CREATE TABLE IF NOT EXISTS dump_verifications (
        id SERIAL PRIMARY KEY,
        dump_id INTEGER REFERENCES dumps(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        image_hash VARCHAR(64) NOT NULL,
        location geography(Point, 4326) NOT NULL,
        created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(dump_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS reputation_history (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        action_type VARCHAR(100) NOT NULL,
        points INTEGER NOT NULL,
        reference_id INTEGER,
        reference_type VARCHAR(50),
        created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- 1.5 Ensure status constraints
    ALTER TABLE dumps DROP CONSTRAINT IF EXISTS dumps_status_check;
    ALTER TABLE dumps ADD CONSTRAINT dumps_status_check CHECK (status IN ('pending', 'verified', 'resolved', 'cancelled'));

    ALTER TABLE recyclables DROP CONSTRAINT IF EXISTS recyclables_status_check;
    ALTER TABLE recyclables ADD CONSTRAINT recyclables_status_check CHECK (status IN ('open', 'claimed', 'delivered', 'collected', 'cancelled'));

    ALTER TABLE tanks DROP CONSTRAINT IF EXISTS tanks_status_check;
    ALTER TABLE tanks ADD CONSTRAINT tanks_status_check CHECK (status IN ('active', 'inactive', 'serviced'));

    ALTER TABLE tanks DROP CONSTRAINT IF EXISTS tanks_fill_level_check;
    ALTER TABLE tanks ADD CONSTRAINT tanks_fill_level_check CHECK (fill_level IN ('Full', 'Critical', 'Empty', 'unknown'));
"

# 2. Regenerate Prisma Client on Backend
echo "🛠️ Regenerating Prisma Client..."
docker-compose exec -T backend npx prisma generate

# 3. Restart Backend to apply changes
echo "🔄 Restarting Backend..."
docker-compose restart backend

echo "✅ Database fix applied! All tables and constraints are now synchronized."
