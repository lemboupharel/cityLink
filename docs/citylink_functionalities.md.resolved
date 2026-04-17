# CityLink - Waste Management Platform

## 1. Introduction
CityLink is an innovative waste visibility and coordination platform designed to bridge the gap between citizens, waste management agencies, and the community. By leveraging AI technology and geospatial data, CityLink provides a comprehensive solution for reporting illegal dumps, monitoring waste collection tanks, and facilitating the exchange of recyclable materials.

## 2. Core Functionalities

### 2.1 Illegal Dump Reporting & AI Analysis
One of CityLink's primary missions is to eliminate illegal waste accumulation.
*   **Photo Reporting:** Users can capture and upload photos of illegal dumps directly through the mobile or web interface.
*   **AI-Powered Classification:** The platform utilizes a YOLOv8-based AI model to automatically classify the type of waste (Plastic, Metal, Paper, Glass, etc.) and estimate the severity.
*   **Geospatial Tracking:** Every report is tagged with high-precision GPS coordinates using PostGIS for accurate mapping.
*   **Collaborative Verification:** To ensure data integrity, a multi-user verification system requires at least two users within a 20-meter radius to verify a report before it is flagged as "Actionable."

### 2.2 Waste Collection Tank Monitoring
CityLink streamlines waste collection by providing real-time visibility into collection points.
*   **Status Tracking:** Users can report the fill level of public waste tanks.
*   **Dynamic Mapping:** Collection agencies can view a heat map of pending collections based on reported fill levels (Empty, Half-Full, Overloaded).
*   **Historical Data:** Aggregated data allows agencies to optimize collection routes and schedules.

### 2.3 Recyclable Item Exchange
The platform fosters a circular economy by connecting people with recyclable items to those who need them.
*   **Item Declaration:** Users can list recyclable items (e.g., old electronics, furniture, plastic containers) for others to pick up.
*   **Lifecycle Management:** Items move through a structured lifecycle: *Open* → *Claimed* → *Delivered*.
*   **Community Rewards:** The system integrates a reputation system that rewards users for successful recycling contributions.

### 2.4 Interactive Geospatial Dashboard
The central hub for all users is the interactive map, built with Leaflet and OpenStreetMap.
*   **Multi-Layer Visualisation:** Users can toggle between layers for Dumps, Tanks, Recyclables, and Agency locations.
*   **Marker Clustering:** For areas with high activity, markers are clustered to maintain dashboard clarity.
*   **Real-time Interaction:** Users can interact with markers to view photos, verification status, and contribute updates.

## 3. User Engagement & Gamification

### 3.1 Reputation System
To encourage positive community participation, CityLink includes a merit-based reputation system.
*   **Earning Points:** Users earn points for reporting new issues, verifying existing ones, and successfully completing recyclable exchanges.
*   **Public Profile:** High-reputation users are recognized as "Community Guardians," increasing the trust level of their future reports.
*   **Activity History:** A detailed history of contributions is maintained for each user.

### 3.2 Secure Multi-Platform Access
*   **Universal Access:** Available as a responsive web application and a Flutter-based mobile app.
*   **Secure Authentication:** Utilizes JWT (JSON Web Tokens) with encrypted PIN authentication (bcrypt) for data security.

## 4. Technical Architecture Overview
*   **Backend:** High-performance Node.js & Express API.
*   **Database:** PostgreSQL with PostGIS for advanced geospatial capabilities.
*   **AI Service:** FastAPI server running YOLOv8 for real-time image processing.
*   **Frontend:** Vanilla JavaScript and Leaflet for a fast, dependency-light user experience.
*   **Mobile:** Cross-platform Flutter WebView wrapper for Android and iOS.

---
*CityLink - Empowering Communities for a Cleaner Tomorrow.*
