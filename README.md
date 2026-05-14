# CityLink - Waste Management & AI Classification Platform

![CityLink Preview](preview.png)

CityLink is a comprehensive waste visibility and coordination platform featuring illegal dump reporting, waste tank monitoring, recyclable item exchange, and AI-powered waste classification.

## 🚀 Overview

CityLink aims to solve modern waste management challenges through community participation and AI technology. By providing a real-time dashboard for citizens and sanitation services, we bridge the gap between waste generation and collection.

## 🏗️ Architecture

- **Backend**: Node.js + Express + PostgreSQL + PostGIS (Prisma ORM)
- **AI Service**: Python FastAPI + YOLOv8
- **Frontend**: HTML5/CSS3/Vanilla JavaScript + Leaflet Maps
- **Mobile**: Flutter WebView wrapper
- **Deployment**: Docker + Nginx + PM2

## 🔑 Core Features

### 1. Illegal Dump Reporting
- Users report dumps with photos.
- **AI classification** (waste type + confidence) using YOLOv8.
- Multi-user verification system (auto-verify based on proximity).

### 2. Waste Collection Tank Monitoring
- Real-time tank status and fill levels.
- Historical data tracking for collection optimization.

### 3. Recyclable Item Exchange
- Community marketplace for recyclables.
- **Reputation system** rewarding active participants with points.

### 4. Interactive Map
- Dynamic Leaflet + OpenStreetMap integration.
- Layer management for Dumps, Tanks, Recyclables, and Agencies.

## 📂 Project Structure

```
CityLink/
├── backend/              # Node.js Express API
│   ├── src/
│   │   ├── controllers/  # Business logic
│   │   ├── routes/       # API routes
│   │   └── config/       # Database & Security config
│   ├── prisma/           # Database schema & migrations
│   └── Dockerfile
├── AI_model/             # Python AI classification service
│   ├── main.py           # FastAPI server
│   └── weights/          # YOLOv8 model weights
├── app/                  # Flutter mobile wrapper
├── docker-compose.yml    # Multi-container orchestration
└── preview.png           # Project preview image
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+, Python 3.10+, PostgreSQL 15+ with PostGIS.

### Setup (Docker)

1. **Configure Environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

2. **Start Services:**
   ```bash
   docker-compose up -d --build
   ```

3. **Access:**
   - GUI: http://localhost:3000
   - API: http://localhost:3000/api

## 🛡️ Security & Privacy

- **No Hardcoded Secrets**: All credentials managed via environment variables.
- **Data Protection**: 4-digit PINs are securely hashed; JWTs handle stateless sessions.
- **Proximity Validation**: GIS-based verification prevents fraudulent reports.

## 📝 License
MIT License

---
*Developed for the WasteHack 2026 Hackathon.*
