const express = require('express');
const axios = require('axios');
const router = express.Router();

/**
 * Encodes a list of coordinates into a Google Polyline string
 */
function encodePolyline(coordinates) {
    let lastLat = 0;
    let lastLng = 0;
    let result = '';

    function encode(v) {
        v = v < 0 ? ~(v << 1) : v << 1;
        while (v >= 0x20) {
            result += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
            v >>= 5;
        }
        result += String.fromCharCode(v + 63);
    }

    coordinates.forEach(point => {
        const lat = Math.round(point[1] * 1e5);
        const lng = Math.round(point[0] * 1e5);
        encode(lat - lastLat);
        encode(lng - lastLng);
        lastLat = lat;
        lastLng = lng;
    });

    return result;
}

/**
 * Proxy route for Directions
 */
router.get('/route/v1/driving/:coords', async (req, res) => {
    try {
        const { coords } = req.params;
        const apiKey = process.env.ORS_API_KEY;

        if (!apiKey) {
            console.error('[Proxy] Missing ORS_API_KEY');
            return res.status(500).json({ error: 'ORS_API_KEY not configured' });
        }

        const points = coords.split(';');
        if (points.length < 2) return res.status(400).json({ error: 'Invalid coords' });

        const start = points[0];
        const end = points[1];

        const orsUrl = `https://api.openrouteservice.org/v2/directions/driving-car`;
        const response = await axios.get(orsUrl, {
            params: {
                api_key: apiKey,
                start: start,
                end: end
            },
            timeout: 10000
        });

        const orsData = response.data;
        if (!orsData.features || orsData.features.length === 0) {
            return res.json({ code: 'NoRoute', routes: [], waypoints: [] });
        }

        const feature = orsData.features[0];
        const segment = feature.properties.segments[0];
        const coordinates = feature.geometry.coordinates;

        // Encode geometry
        const polyline = encodePolyline(coordinates);

        // OSRM v5 Response
        // Note: LRM often expects waypoints as [lat, lng] even if OSRM spec says [lng, lat]
        // Let's try sending them as objects to see if Leaflet likes it better
        const normalizedResponse = {
            code: 'Ok',
            routes: [
                {
                    geometry: polyline,
                    duration: segment.duration,
                    distance: segment.distance,
                    legs: [
                        {
                            distance: segment.distance,
                            duration: segment.duration,
                            summary: 'Route',
                            steps: [] // Empty steps for now to isolate the error
                        }
                    ]
                }
            ],
            waypoints: [
                {
                    location: [coordinates[0][1], coordinates[0][0]], // Trying [lat, lng]
                    name: 'Start'
                },
                {
                    location: [coordinates[coordinates.length - 1][1], coordinates[coordinates.length - 1][0]], // Trying [lat, lng]
                    name: 'Destination'
                }
            ]
        };

        res.json(normalizedResponse);
    } catch (error) {
        console.error('ORS Routing Error:', error.message);
        res.status(502).json({ error: 'Routing service error' });
    }
});

module.exports = router;
