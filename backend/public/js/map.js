/**
 * Map Controller for CityLink
 */

const MapEngine = {
    userLocation: null,
    routingControl: null,
    icons: {},

    init() {
        this.initMap();
        this.initIcons();
        this.initGeolocation();
        console.log('🗺️ Map Engine Ready');
    },

    initMap() {
        this.map = L.map('map', {
            zoomControl: false,
            attributionControl: false
        }).setView([3.8480, 11.5021], 13); // Yaoundé Default

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            crossOrigin: true
        }).addTo(this.map);

        // Relocate zoom control
        L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    },

    initIcons() {
        const types = ['dump', 'tank', 'recyclable', 'agency', 'scrap_dealer'];
        types.forEach(type => {
            this.icons[type] = L.divIcon({
                className: 'custom-marker',
                html: `<div class="marker-circle marker-${type}"></div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12],
                popupAnchor: [0, -12]
            });
        });
    },

    initGeolocation() {
        if ("geolocation" in navigator) {
            navigator.geolocation.watchPosition((position) => {
                const { latitude, longitude } = position.coords;
                this.userLocation = { lat: latitude, lng: longitude };

                // If this is the first fix, center map
                if (!this.userMarker) {
                    this.map.setView([latitude, longitude], 15);

                    // Add "You are here" marker
                    this.userMarker = L.circleMarker([latitude, longitude], {
                        radius: 8,
                        color: '#fff',
                        weight: 3,
                        fillColor: '#0084ff',
                        fillOpacity: 1
                    }).addTo(this.map).bindPopup('You are here');
                } else {
                    this.userMarker.setLatLng([latitude, longitude]);
                }
            }, (err) => {
                console.warn('Geolocation error:', err);
            }, {
                enableHighAccuracy: true
            });
        }
    },

    addMarker(lat, lng, type, popupHtml, layerGroup) {
        const marker = L.marker([lat, lng], { icon: this.icons[type] });
        // Store coordinates for routing
        marker.dataLat = lat;
        marker.dataLng = lng;

        if (popupHtml) {
            marker.on('click', () => {
                // Add routing button to popup if not already present
                // We'll handle this in layers.js by injecting the button into the HTML
                UI.openSheet(popupHtml)
            });
        }
        if (layerGroup) {
            layerGroup.addLayer(marker);
        } else {
            marker.addTo(this.map);
        }
        return marker;
    },

    showRoute(destLat, destLng) {
        console.log('📍 Route requested to:', destLat, destLng);

        if (!this.userLocation) {
            alert('Waiting for your location...');
            return;
        }

        if (!L.Routing) {
            console.error('❌ Leaflet Routing Machine is not loaded.');
            alert('Routing service is currently unavailable.');
            return;
        }

        if (destLat === undefined || destLng === undefined) {
            console.error('❌ Invalid destination coordinates:', destLat, destLng);
            return;
        }

        // Remove existing route
        if (this.routingControl) {
            this.map.removeControl(this.routingControl);
        }

        console.log('🚀 Calculating route from:', this.userLocation, 'to:', { lat: destLat, lng: destLng });

        try {
            // Create new route
            this.routingControl = L.Routing.control({
                waypoints: [
                    L.latLng(this.userLocation.lat, this.userLocation.lng),
                    L.latLng(destLat, destLng)
                ],
                router: L.Routing.osrmv1({
                    serviceUrl: '/api/proxy/route/v1'
                }),
                routeWhileDragging: true,
                showAlternatives: false,
                fitSelectedRoutes: true,
                lineOptions: {
                    styles: [{ color: '#0084ff', opacity: 0.7, weight: 5 }]
                },
                createMarker: function () { return null; } // Don't create default markers
            }).addTo(this.map);

            console.log('✅ Routing control added to map');
        } catch (err) {
            console.error('❌ Error creating route:', err);
        }

        // Hide the instruction container for cleaner UI (optional, or style it)
        // For now let's keep it but maybe minimize it or we can hide it via CSS
    }
};

// Start Map
document.addEventListener('DOMContentLoaded', () => MapEngine.init());
