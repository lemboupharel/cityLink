# CityLink - Waste Management Platform

CityLink is a comprehensive waste visibility and coordination platform featuring illegal dump reporting, waste tank monitoring, recyclable item exchange, and AI-powered waste classification.

## 🏗️ Architecture

- **Backend**: Node.js + Express + PostgreSQL + PostGIS
- **AI Service**: Python FastAPI + YOLOv8
- **Frontend**: HTML/CSS/Vanilla JavaScript + Leaflet Maps
- **Mobile**: Flutter WebView wrapper
- **Deployment**: Docker + Nginx + PM2

## 📂 Project Structure

```
CityLink/
├── backend/              # Node.js Express API
│   ├── src/
│   │   ├── controllers/  # Business logic
│   │   ├── routes/       # API routes
│   │   ├── middleware/   # Auth, validation, errors
│   │   ├── config/       # Database config
│   │   └── utils/        # Helper functions
│   ├── database/         # SQL schema
│   └── Dockerfile
├── AI_model/             # Python AI classification service
│   ├── main.py           # FastAPI server
│   ├── weights/          # YOLOv8 model
│   └── Dockerfile
├── frontend/             # Web application
│   ├── index.html        # Main dashboard
│   ├── login.html        # Authentication
│   ├── register.html
│   ├── css/
│   └── js/
├── app/                  # Flutter mobile wrapper
│   └── lib/main.dart
├── docs/                 # Documentation & YOLOv8 project
├── docker-compose.yml    # Multi-container setup
├── nginx.conf.example    # Nginx configuration
└── ecosystem.config.js   # PM2 configuration
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- PostgreSQL 15+ with PostGIS
- Docker & Docker Compose (optional)

### Option 1: Docker Deployment (Recommended)

1. **Clone and setup environment:**
```bash
cd /home/pharel/Projects/hackaton/CityLink
cp .env.example .env
# Edit .env with your configuration
```

2. **Start all services:**
```bash
docker-compose up -d
```

3. **Initialize database** (first time only):
```bash
docker-compose exec postgres psql -U postgres -d citylink -f /docker-entrypoint-initdb.d/schema.sql
```

4. **Access the application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3000/api
- Health check: http://localhost:3000/health

### Option 2: Manual Deployment

#### 1. Database Setup

```bash
# Install PostgreSQL with PostGIS
sudo apt-get install postgresql postgis

# Create database
createdb citylink
psql citylink < backend/database/schema.sql
```

#### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with database credentials

# Start server
npm start
# Or for development:
npm run dev
```

#### 3. AI Service Setup

```bash
cd AI_model

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start service
python main.py
```

#### 4. Frontend Setup

Simply serve the `frontend/` directory with any web server:

```bash
cd frontend
python3 -m http.server 8080
```

Or use Nginx, Apache, or any static file server.

## 🔑 Core Features

### 1. Illegal Dump Reporting
- Users report dumps with photos
- AI classification (waste type + confidence)
- Geo-location with PostGIS
- Multi-user verification (2+ users within 20m radius)
- Auto status update to "verified"

### 2. Waste Collection Tank Monitoring
- Report tank locations
- Fill level tracking
- Type categorization
- Time-based aggregation

### 3. Recyclable Item Exchange
- Declare recyclable items
- Open → Claimed → Delivered lifecycle
- Reputation system rewards
- Community-driven recycling

### 4. Interactive Map
- Leaflet + OpenStreetMap
- 4 marker layers (Dumps, Tanks, Recyclables, Agencies)
- Marker clustering
- Real-time updates

### 5. Authentication
- JWT with 20-year expiration
- 4-digit PIN (bcrypt hashed)
- Role-based access

### 6. Reputation System
- Points for reporting
- Points for verification
- Points for recyclable completion
- Tracked in user profile

## 🗺️ API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT
- `GET /api/auth/profile` - Get user profile

### Dumps
- `GET /api/dumps` - Get all dumps
- `GET /api/dumps/nearby?lat=X&lng=Y&radius=Z` - Get nearby dumps
- `POST /api/dumps` - Report new dump (with image upload)
- `POST /api/dumps/:id/verify` - Verify existing dump

### Tanks
- `GET /api/tanks` - Get all tanks
- `POST /api/tanks` - Report tank
- `PATCH /api/tanks/:id/status` - Update tank status

### Recyclables
- `GET /api/recyclables` - Get recyclables
- `POST /api/recyclables` - Declare recyclable
- `POST /api/recyclables/:id/claim` - Claim item
- `POST /api/recyclables/:id/deliver` - Mark as delivered

### Agencies
- `GET /api/agencies` - Get all waste management agencies

## 🛡️ Security Features

- Helmet middleware for HTTP headers
- Rate limiting (100 req/15min per IP)
- CORS configuration
- JWT authentication
- Input validation
- Image size limits (5MB)
- AI service bound to localhost only
- SQL injection prevention (parameterized queries)

## 🌍 Deployment to Production

### VPS Deployment

1. **Prepare VPS** (Ubuntu 22.04 recommended):
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install docker-compose -y
```

2. **Clone repository:**
```bash
git clone <your-repo-url>
cd CityLink
```

3. **Configure environment:**
```bash
cp .env.example .env
nano .env
# Set production values:
# - Strong DB_PASSWORD
# - Random JWT_SECRET (32+ characters)
# - CORS_ORIGIN to your domain
```

4. **Start services:**
```bash
docker-compose up -d
```

5. **Setup Nginx reverse proxy:**
```bash
sudo apt install nginx -y
sudo cp nginx.conf.example /etc/nginx/sites-available/citylink
sudo ln -s /etc/nginx/sites-available/citylink /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

6. **Setup SSL with Let's Encrypt:**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

### PM2 Deployment (Alternative to Docker)

```bash
npm install -g pm2

# Copy ecosystem config
cp ecosystem.config.js /path/to/deployment/

# Start services
pm2 start ecosystem.config.js

# Setup startup script
pm2 startup
pm2 save
```

## 📱 Mobile App

The Flutter app is a WebView wrapper:

```bash
cd app
flutter pub get

# Update lib/main.dart with production URL
# const String webUrl = 'https://your-domain.com';

# Build
flutter build apk --release  # Android
flutter build ios --release  # iOS
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### AI Service Test
```bash
curl -X POST http://localhost:8001/classify \
  -F "file=@test_image.jpg"
```

### Manual Testing Checklist
- [ ] User registration and login
- [ ] JWT token persistence
- [ ] Report dump with AI classification
- [ ] Verify dump from different location
- [ ] Report tank with fill level
- [ ] Declare recyclable item
- [ ] Claim and deliver recyclable
- [ ] View all markers on map
- [ ] Layer toggles work
- [ ] Mobile responsiveness
- [ ] Flutter WebView displays correctly

## 🔧 Configuration

### Environment Variables (Backend)

```env
NODE_ENV=production
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=citylink
DB_USER=postgres
DB_PASSWORD=<secure-password>
JWT_SECRET=<random-32+-character-string>
JWT_EXPIRES_IN=20y
AI_SERVICE_URL=http://127.0.0.1:8001
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880
CORS_ORIGIN=*
```

### Database Configuration

PostGIS extension is required for geospatial queries:
- ST_GeogFromText - Create geography points
- ST_DWithin - Radius search (20m for dump verification)
- GIST indexes for performance

## 📊 Database Schema

Key tables:
- `users` - Authentication and reputation
- `dumps` - Illegal dump reports
- `dump_verifications` - Multi-user verifications
- `tanks` - Collection tank reports
- `recyclables` - Recyclable items
- `agencies` - Waste management agencies
- `reputation_history` - Reputation tracking

## 🤖 AI Classification

The YOLOv8 model classifies waste into:
- Plastic
- Metal
- Paper
- Glass
- Cardboard
- Biodegradable
- Trash (general)

Model location: `AI_model/weights/best.pt`

## 📝 License

MIT License

## 👥 Support

For issues and questions, please refer to the documentation PDFs in the `docs/` directory.

## 🎯 Future Enhancements

- Real-time notifications
- Admin dashboard
- Analytics and reporting
- Route optimization for collection
- Mobile app native features (camera, GPS)
- Multi-language support
