# Hybrid Local/Docker Setup

If you want to run the database in Docker but develop the backend locally with `npm run dev`, follow these steps.

## 1. Start the Database and AI Model
You only need the database (and optionally the AI service) running in Docker.

```bash
# Start only the database
docker-compose up -d postgres

# (Optional) Start the AI service too if you need classification
docker-compose up -d ai_service
```

## 2. Configure Backend
Ensure your `backend/.env` file points to `localhost`.

```dotenv
DB_HOST=localhost
DB_PORT=5432
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/citylink?schema=public"
AI_SERVICE_URL=http://localhost:8001
```

> [!NOTE]
> When running the backend locally, use `localhost` instead of the service name `postgres` because the backend is not inside the Docker network.

## 3. Run Backend Locally

```bash
cd backend
npm install   # Only needed the first time
npm run dev
```

## 4. Run Mobile App (Optional)
If you are developing the Flutter app, ensure it points to your computer's IP address instead of `localhost` so the device/emulator can reach the server.
