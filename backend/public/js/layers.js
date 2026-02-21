/**
 * Layer Management for CityLink
 */

const LayerManager = {
    layers: {
        dumps: L.markerClusterGroup(),
        tanks: L.markerClusterGroup(),
        recyclables: L.markerClusterGroup(),
        agencies: L.markerClusterGroup()
    },

    init() {
        // Add all layers to map by default
        Object.values(this.layers).forEach(layer => layer.addTo(MapEngine.map));
        this.bindToggles();
        this.loadData();
    },

    bindToggles() {
        const configs = [
            { id: 'toggleDumps', layer: 'dumps' },
            { id: 'toggleTanks', layer: 'tanks' },
            { id: 'toggleRecyclables', layer: 'recyclables' },
            { id: 'toggleAgencies', layer: 'agencies' }
        ];

        configs.forEach(({ id, layer }) => {
            document.getElementById(id).addEventListener('change', (e) => {
                if (e.target.checked) MapEngine.map.addLayer(this.layers[layer]);
                else MapEngine.map.removeLayer(this.layers[layer]);
            });
        });
    },

    async loadData() {
        try {
            const results = await Promise.allSettled([
                API.getDumps(),
                API.getTanks(),
                API.getRecyclables(),
                API.getAgencies()
            ]);

            if (results[0].status === 'fulfilled') this.renderDumps(results[0].value?.dumps);
            if (results[1].status === 'fulfilled') this.renderTanks(results[1].value?.tanks);
            if (results[2].status === 'fulfilled') this.renderRecyclables(results[2].value?.recyclables);
            if (results[3].status === 'fulfilled') this.renderAgencies(results[3].value?.agencies);
        } catch (err) {
            console.error('Failed to load layer data:', err);
        }
    },

    renderDumps(data) {
        if (!data) return;
        this.layers.dumps.clearLayers();
        data.forEach(item => {
            const html = `
                <div class="sheet-popup">
                    <span class="status-badge marker-dump">Illegal Dump</span>
                    <h2 style="margin-top: 1rem;">${item.waste_type || 'Unclassified'}</h2>
                    <p style="color: var(--text-muted); margin-bottom: 1.5rem;">${item.description || 'Reported at this location.'}</p>
                    ${item.image_url ? `<img src="${item.image_url}" style="width: 100%; border-radius: 12px; margin-bottom: 1.5rem;">` : ''}
                    <div style="display: flex; gap: 1rem; font-size: 14px; margin-bottom: 2rem;">
                        <div style="flex: 1; background: rgba(255,255,255,0.05); padding: 0.75rem; border-radius: 8px;">
                            <div style="color: var(--text-muted); font-size: 10px; text-transform: uppercase;">Confidence</div>
                            <div style="font-weight: 700;">${(item.confidence * 100).toFixed(0)}%</div>
                        </div>
                        <div style="flex: 1; background: rgba(255,255,255,0.05); padding: 0.75rem; border-radius: 8px;">
                            <div style="color: var(--text-muted); font-size: 10px; text-transform: uppercase;">Verifications</div>
                            <div style="font-weight: 700;">${item.verification_count}</div>
                        </div>
                    </div>
                    ${(item.latitude && item.longitude) ? `
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="MapEngine.showRoute(${item.latitude}, ${item.longitude})">
                        📍 Get Directions
                    </button>` : ''}
                </div>
            `;
            MapEngine.addMarker(item.latitude, item.longitude, 'dump', html, this.layers.dumps);
        });
    },

    renderTanks(data) {
        if (!data) return;
        this.layers.tanks.clearLayers();
        data.forEach(item => {
            const html = `
                <div class="sheet-popup">
                    <span class="status-badge marker-tank">Collection Tank</span>
                    <h2 style="margin-top: 1rem;">${item.tank_type} Tank</h2>
                    <p style="color: var(--text-muted); margin-bottom: 1.5rem;">Detected fill level: ${item.fill_level}</p>
                    ${item.image_url ? `<img src="${item.image_url}" style="width: 100%; border-radius: 12px; margin-bottom: 1.5rem;">` : ''}
                    ${(item.latitude && item.longitude) ? `
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="MapEngine.showRoute(${item.latitude}, ${item.longitude})">
                        📍 Get Directions
                    </button>` : ''}
                </div>
            `;
            MapEngine.addMarker(item.latitude, item.longitude, 'tank', html, this.layers.tanks);
        });
    },

    renderRecyclables(data) {
        if (!data) return;
        this.layers.recyclables.clearLayers();
        data.forEach(item => {
            const isOwner = item.user_id === AUTH.getUser()?.id;
            const html = `
                <div class="sheet-popup">
                    <span class="status-badge marker-recyclable">Recyclable Item</span>
                    <h2 style="margin-top: 1rem;">${item.category}</h2>
                    <p style="color: var(--text-muted); margin-bottom: 1.5rem;">${item.description}</p>
                    ${item.image_url ? `<img src="${item.image_url}" style="width: 100%; border-radius: 12px; margin-bottom: 1.5rem;">` : ''}
                    ${item.status === 'open' && !isOwner ? `
                        <button class="btn btn-primary" style="width: 100%;" data-action="claim" data-id="${item.id}">Claim for Pickup</button>
                    ` : `
                        <div style="text-align: center; color: var(--text-muted); font-style: italic;">Status: ${item.status}</div>
                    `}
                    ${(item.latitude && item.longitude) ? `
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="MapEngine.showRoute(${item.latitude}, ${item.longitude})">
                        📍 Get Directions
                    </button>` : ''}
                </div>
            `;
            MapEngine.addMarker(item.latitude, item.longitude, 'recyclable', html, this.layers.recyclables);
        });
    },

    renderAgencies(data) {
        if (!data) return;
        this.layers.agencies.clearLayers();
        data.forEach(item => {
            const html = `
                <div class="sheet-popup">
                    <span class="status-badge marker-agency">Agency</span>
                    <h2 style="margin-top: 1rem;">${item.name}</h2>
                    <p style="color: var(--text-muted); margin-bottom: 1rem;">${item.agency_type}</p>
                    <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 12px; font-size: 14px;">
                        <div style="margin-bottom: 0.5rem;">📞 ${item.phone || 'N/A'}</div>
                        <div>📧 ${item.email || 'N/A'}</div>
                    </div>
                    ${(item.latitude && item.longitude) ? `
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="MapEngine.showRoute(${item.latitude}, ${item.longitude})">
                        📍 Get Directions
                    </button>` : ''}
                </div>
            `;
            MapEngine.addMarker(item.latitude, item.longitude, 'agency', html, this.layers.agencies);
        });
    }
};

// Start Layers after Map
// Wait for MapEngine to initialize
const checkMapInterval = setInterval(() => {
    if (typeof MapEngine !== 'undefined' && MapEngine.map) {
        console.log('✅ Map initialized, loading layers...');
        LayerManager.init();
        clearInterval(checkMapInterval);

        // Start auto-refresh cycle
        setInterval(() => {
            console.log('🔄 Auto-refreshing map data...');
            LayerManager.loadData();
        }, 30000);
    }
}, 200);
