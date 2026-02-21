#!/bin/bash

# nuclear_db_fix.sh
# Run this on your VPS to force the database to match the current code.

echo "🚀 Starting Nuclear DB Fix..."

# 1. Force add description to dumps
echo "📝 Adding 'description' column to 'dumps' table..."
docker-compose exec -T postgres psql -U postgres -d citylink -c "ALTER TABLE dumps ADD COLUMN IF NOT EXISTS description TEXT;"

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
