# CityLink VPS Deployment Guide

This guide will help you deploy the CityLink project on your Linux VPS using Docker.

## Prerequisites

- A Linux VPS (Ubuntu 22.04+ recommended)
- A domain name pointing to your VPS IP
- Docker and Docker Compose installed
- Git installed

## 1. Initial Setup

### Clone the repository
```bash
git clone <your-repo-url>
cd CityLink
```

### Configure Environment Variables
Copy the example environment files and update them with your production secrets.

```bash
# Root env (for docker-compose)
cp .env.example .env

# Backend env
cp backend/.env.example backend/.env
```

> [!IMPORTANT]
> Change `DB_PASSWORD` and `JWT_SECRET` to long, random strings in both `.env` files. Ensure they match where necessary.

## 2. Database Preparation

The project is configured to initialize the database automatically using the `backend/database/schema.sql` file.

If you are using Prisma and want to run migrations manually:
```bash
docker-compose run --rm backend npx prisma migrate deploy
```

## 3. Deployment with Docker

Start all services (Database, AI Model, Backend) in detached mode:

```bash
docker-compose up -d --build
```

### Verify running containers
```bash
docker ps
```

## 4. Nginx Reverse Proxy & SSL

To make your app accessible via HTTPS, it's recommended to use Nginx as a reverse proxy.

### Install Nginx
```bash
sudo apt update
sudo apt install nginx
```

### Configure Nginx
Create a new configuration file: `/etc/nginx/sites-available/citylink`

```nginx
server {
    listen 80;
    server_name yourdomain.com; # Replace with your domain

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/citylink /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Install SSL with Certbot
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

## 6. Troubleshooting

### "column does not exist" Error (PostgreSQL/Prisma Sync)
If you get a `P2010` (column does not exist) error, your database schema might be out of sync.

1. **Force add the missing column**:
   ```bash
   docker-compose exec -T postgres psql -U postgres -d citylink -c "ALTER TABLE dumps ADD COLUMN IF NOT EXISTS description TEXT;"
   ```

2. **Regenerate Prisma Client**:
   Inside the `backend` container or on host:
   ```bash
   npx prisma generate
   ```

3. **Restart the containers**:
   ```bash
   docker-compose restart backend
   ```

### "module not found: form-data"
Ensure you have pulled the latest `package.json` and rebuilt the image:
```bash
docker-compose up -d --build backend
```
