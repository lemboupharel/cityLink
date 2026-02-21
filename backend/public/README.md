# Frontend README

CityLink web application with Leaflet maps.

## Structure

- `index.html` - Main dashboard with interactive map
- `login.html` - Login page
- `register.html` - Registration page
- `css/` - Stylesheets
- `js/` - JavaScript modules
  - `api.js` - API wrapper functions
  - `map.js` - Map initialization and interactions
  - `auth.js` - Authentication helpers

## Development

Serve the frontend with any static file server:

```bash
# Python
python3 -m http.server 8080

# Node.js (http-server)
npx http-server -p 8080

# PHP
php -S localhost:8080
```

## Configuration

Update API_BASE_URL in `js/api.js` to point to your backend:

```javascript
const API_BASE_URL = 'http://localhost:3000';
```

## Features

- JWT authentication with localStorage
- Interactive Leaflet map
- 4 marker layers with clustering
- Real-time data updates
- Modal forms for reporting
- Mobile-responsive design

## Dependencies

All dependencies are loaded via CDN:
- Leaflet 1.9.4
- Leaflet.markercluster 1.5.3
