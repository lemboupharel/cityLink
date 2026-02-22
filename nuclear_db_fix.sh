#!/bin/bash

# nuclear_db_fix.sh
# Run this on your VPS to force the database to match the current code.

echo "🚀 Starting Nuclear DB Fix..."

# 1. Force add description to dumps and update role constraints
echo "📝 Updating database schema (description column and role constraints)..."
docker-compose exec -T postgres psql -U postgres -d citylink -c "
    ALTER TABLE dumps ADD COLUMN IF NOT EXISTS description TEXT;
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('citizen', 'scrap_dealer', 'sanitation_service', 'admin'));
"

# 2. Ensure PostGIS is enabled (just in case)
echo "🌍 Ensuring PostGIS is active..."
docker-compose exec -T postgres psql -U postgres -d citylink -c "CREATE EXTENSION IF NOT EXISTS postgis;"

# 3. Regenerate Prisma Client on Backend
echo "🛠️ Regenerating Prisma Client..."
docker-compose exec -T backend npx prisma generate

# 4. Restart Backend to apply changes
echo "🔄 Restarting Backend..."
docker-compose restart backend

echo "✅ Database fix applied! Please try reporting a dump now."
