/**
 * Layer Management for CityLink
 */

const LayerManager = {
    layers: {
        dumps: L.markerClusterGroup(),
        tanks: L.markerClusterGroup(),
        recyclables: L.markerClusterGroup(),
        scrap_dealers: L.markerClusterGroup()
    },

    init() {
        // Add layers to map based on role-based defaults
        const user = AUTH.getUser();
        const role = user?.role || 'citizen';

        // Visibility defaults
        const visibility = {
            dumps: (role === 'sanitation_service' || role === 'citizen'),
            tanks: (role === 'sanitation_service' || role === 'citizen'),
            recyclables: (role === 'scrap_dealer' || role === 'citizen'),
            scrap_dealers: true
        };

        Object.entries(this.layers).forEach(([key, layer]) => {
            if (visibility[key]) {
                layer.addTo(MapEngine.map);
            }
        });

        this.bindToggles(visibility);
        this.loadData();
    },

    bindToggles(initialVisibility) {
        const configs = [
            { id: 'toggleDumps', layer: 'dumps', key: 'dumps' },
            { id: 'toggleTanks', layer: 'tanks', key: 'tanks' },
            { id: 'toggleRecyclables', layer: 'recyclables', key: 'recyclables' },
            { id: 'toggleScrapDealers', layer: 'scrap_dealers', key: 'scrap_dealers' }
        ];

        configs.forEach(({ id, layer, key }) => {
            const el = document.getElementById(id);
            if (!el) return;

            // Set initial checkbox state
            el.checked = initialVisibility[key];

            el.addEventListener('change', (e) => {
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
                API.getScrapDealers()
            ]);

            if (results[0].status === 'fulfilled') this.renderDumps(results[0].value?.dumps);
            if (results[1].status === 'fulfilled') this.renderTanks(results[1].value?.tanks);
            if (results[2].status === 'fulfilled') this.renderRecyclables(results[2].value?.recyclables);
            if (results[3].status === 'fulfilled') this.renderScrapDealers(results[3].value?.scrap_dealers);
        } catch (err) {
            console.error('Failed to load layer data:', err);
        }
    },

    renderDumps(data) {
        if (!data) return;
        this.layers.dumps.clearLayers();
        data.forEach(item => {
            // Hide resolved dumps from map
            if (item.status === 'resolved') return;

            const html = `
                <div class="sheet-popup">
                    <span class="status-badge marker-dump">Illegal Dump</span>
                    <h2 style="margin-top: 1rem;">${item.waste_type || 'Unclassified'}</h2>
                    <p style="color: var(--text-muted); margin-bottom: 1.5rem;">${item.description || 'Reported at this location.'}</p>
                    ${item.image_url ? `<img src="${item.image_url}" style="width: 100%; border-radius: 12px; margin-bottom: 1.5rem;">` : ''}
                    <div style="display: flex; gap: 1rem; font-size: 14px; margin-bottom: 2rem;">
                        <div style="flex: 1; background: var(--bg-subtle); border: 1px solid var(--color-border); padding: 0.75rem; border-radius: 8px;">
                            <div style="color: var(--text-muted); font-size: 10px; text-transform: uppercase; margin-bottom: 4px;">Confidence</div>
                            <div style="font-weight: 700; color: var(--text-primary);">${item.confidence != null ? (item.confidence * 100).toFixed(0) : 0}%</div>
                        </div>
                        <div style="flex: 1; background: var(--bg-subtle); border: 1px solid var(--color-border); padding: 0.75rem; border-radius: 8px;">
                            <div style="color: var(--text-muted); font-size: 10px; text-transform: uppercase; margin-bottom: 4px;">Verifications</div>
                            <div style="font-weight: 700; color: var(--text-primary);">${item.verification_count || 0}</div>
                        </div>
                    </div>
                    ${(item.latitude && item.longitude) ? `
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="MapEngine.showRoute(${item.latitude}, ${item.longitude})">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:8px"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        Get Directions
                    </button>` : ''}
                    ${AUTH.getUser()?.role === 'sanitation_service' && item.status !== 'resolved' ? `
                        <button class="btn btn-primary" style="width: 100%; margin-top: 0.5rem; background: var(--color-primary);" onclick="LayerManager.resolveDump(${item.id})">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:8px"><polyline points="20 6 9 17 4 12"/></svg>
                            Mark Resolved
                        </button>
                    ` : ''}
                </div>
            `;
            MapEngine.addMarker(item.latitude, item.longitude, 'dump', html, this.layers.dumps);
        });
    },

    renderTanks(data) {
        if (!data) return;
        this.layers.tanks.clearLayers();
        data.forEach(item => {
            const isSanitation = AUTH.getUser()?.role === 'sanitation_service';
            const html = `
                <div class="sheet-popup">
                    <span class="status-badge marker-tank">Collection Tank</span>
                    <h2 style="margin-top: 1rem;">${item.tank_type} Tank</h2>
                    <p style="color: var(--text-muted); margin-bottom: 1.5rem;">Fill level: <strong style="color: var(--text-primary);">${item.fill_level || 'Unknown'}</strong></p>
                    
                    ${item.image_url ? `<img src="${item.image_url}" style="width: 100%; border-radius: 12px; margin-bottom: 1.5rem;">` : ''}
                    
                    ${(item.latitude && item.longitude) ? `
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="MapEngine.showRoute(${item.latitude}, ${item.longitude})">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:8px"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        Get Directions
                    </button>` : ''}
                    
                    ${isSanitation ? `
                        <div style="margin-top: 1.5rem; border-top: 1px solid var(--color-border); padding-top: 1rem;">
                            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted); margin-bottom: 0.75rem;">Set Level</div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
                                <button class="btn btn-secondary" style="font-size: 10px; padding: 0.5rem; justify-content: flex-start; gap: 6px;" onclick="LayerManager.updateTankFill(${item.id}, 'Empty')">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="2"><path d="M12 2v20"/><path d="M5 12h14"/><path d="M18 12a6 6 0 0 1-6 6 6 0 0 1-6-6 6 6 0 0 1 6-6 6 6 0 0 1 6 6z"/></svg> Empty
                                </button>
                                <button class="btn btn-secondary" style="font-size: 10px; padding: 0.5rem; justify-content: flex-start; gap: 6px;" onclick="LayerManager.updateTankFill(${item.id}, 'Near Full')">
                                    <circle cx="12" cy="12" r="6" fill="#fbbf24" stroke="none"/> Near Full
                                </button>
                                <button class="btn btn-secondary" style="font-size: 10px; padding: 0.5rem; justify-content: flex-start; gap: 6px;" onclick="LayerManager.updateTankFill(${item.id}, 'Full')">
                                    <circle cx="12" cy="12" r="6" fill="#f59e0b" stroke="none"/> Full
                                </button>
                                <button class="btn btn-secondary" style="font-size: 10px; padding: 0.5rem; justify-content: flex-start; gap: 6px;" onclick="LayerManager.updateTankFill(${item.id}, 'Critical Overflow')">
                                    <circle cx="12" cy="12" r="6" fill="var(--color-danger)" stroke="none"/> Critical
                                </button>
                            </div>
                        </div>
                    ` : ''}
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
                    <p style="color: var(--text-muted); margin-bottom: 1.5rem;">${item.description || 'No description'}</p>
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
                    ${AUTH.getUser()?.role === 'scrap_dealer' && item.status === 'open' ? `
                        <button class="btn btn-primary" style="width: 100%; margin-top: 0.5rem;" onclick="LayerManager.collectRecyclable(${item.id})">
                            🚛 Mark Collected
                        </button>
                    ` : ''}
                </div>
            `;
            MapEngine.addMarker(item.latitude, item.longitude, 'recyclable', html, this.layers.recyclables);
        });
    },



    renderScrapDealers(data) {
        if (!data) return;
        this.layers.scrap_dealers.clearLayers();
        data.forEach(item => {
            const wasteTypes = Array.isArray(item.waste_types) ? item.waste_types.join(', ') : (item.waste_types || 'Various');
            const html = `
                <div class="sheet-popup">
                    <span class="status-badge" style="background: #a855f7;">Scrap Dealer</span>
                    <h2 style="margin-top: 1rem;">${item.business_name || 'Unnamed'}</h2>
                    <p style="color: var(--text-muted); margin-bottom: 1rem;">Accepts: ${wasteTypes}</p>
                    <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 12px; font-size: 14px;">
                        <div style="margin-bottom: 0.5rem;">📱 WhatsApp: ${item.whatsapp_number || 'N/A'}</div>
                        <div style="font-weight: 700; color: var(--secondary);">Best Prices Guaranteed</div>
                    </div>
                    ${(item.latitude && item.longitude) ? `
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="MapEngine.showRoute(${item.latitude}, ${item.longitude})">
                        📍 Get Directions
                    </button>` : ''}
                    ${item.whatsapp_number ? `
                        <a href="https://wa.me/${item.whatsapp_number.replace(/\s+/g, '')}" target="_blank" class="btn btn-primary" style="width: 100%; margin-top: 0.5rem; display: block; text-align: center; background: #25D366; border: none;">
                            💬 Chat on WhatsApp
                        </a>
                    ` : ''}
                </div>
            `;
            MapEngine.addMarker(item.latitude, item.longitude, 'scrap_dealer', html, this.layers.scrap_dealers);
        });
    },

    async resolveDump(id) {
        try {
            UI.showLoading('Resolving...');
            await API.resolveDump(id);
            UI.showSuccess('Dump resolved!');
            this.loadData();
        } catch (err) {
            alert(err.message);
            UI.closeSheet();
        }
    },

    async updateTankFill(id, level) {
        try {
            UI.showLoading(`Updating level to ${level}...`);
            await API.updateTankFillLevel(id, level);
            UI.showSuccess('Tank status updated!');
            this.loadData();
        } catch (err) {
            alert(err.message);
            UI.closeSheet();
        }
    },

    async resetTank(id) {
        try {
            UI.showLoading('Cleaning...');
            await API.resetTank(id);
            UI.showSuccess('Tank emptied!');
            this.loadData();
        } catch (err) {
            alert(err.message);
            UI.closeSheet();
        }
    },

    async collectRecyclable(id) {
        try {
            UI.showLoading('Collecting...');
            await API.collectRecyclable(id);
            UI.showSuccess('Item collected!');
            this.loadData();
        } catch (err) {
            alert(err.message);
            UI.closeSheet();
        }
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
