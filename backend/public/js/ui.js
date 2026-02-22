/**
 * UI Controller for CityLink
 * Manages modals, bottom sheets, navigation, and professional role flows.
 */

const UI = {
    cache: {
        overlay: document.getElementById('sheetOverlay'),
        sheet: document.getElementById('mainBottomSheet'),
        content: document.getElementById('sheetContent'),
        username: document.getElementById('usernameDisplay')
    },

    init() {
        this.bindEvents();
        this.updateUserDisplay();
        this.updateNavigation();
    },

    bindEvents() {
        // Overlay close
        this.cache.overlay.addEventListener('click', (e) => {
            if (e.target === this.cache.overlay) this.closeSheet();
        });

        // Layer Panel
        const layerPanel = document.getElementById('layerPanel');
        document.getElementById('openLayersBtn')?.addEventListener('click', () => layerPanel.classList.add('active'));
        document.getElementById('closeLayersBtn')?.addEventListener('click', () => layerPanel.classList.remove('active'));

        // Profile button (top-right header)
        document.getElementById('userProfileBtn')?.addEventListener('click', () => this.showProfile());

        // ─── Citizen Nav Buttons (Scan + Chat) ───
        document.getElementById('navScanBtn')?.addEventListener('click', () => {
            document.querySelectorAll('#appBottomNav .nav-item').forEach(b => b.classList.remove('active'));
            document.getElementById('navScanBtn')?.classList.add('active');
            AIScan.open(null, 'Scan Waste');
        });

        document.getElementById('navChatBtn')?.addEventListener('click', () => {
            document.querySelectorAll('#appBottomNav .nav-item').forEach(b => b.classList.remove('active'));
            document.getElementById('navChatBtn')?.classList.add('active');
            this.closeSheet();
            AIChat.open();
        });

        // Global Action Delegation (for dynamically injected HTML)
        this.cache.content.addEventListener('click', (e) => {
            const logoutBtn = e.target.closest('[data-action="logout"]');
            if (logoutBtn) AUTH.logout();

            const closeBtn = e.target.closest('[data-action="closeSheet"]');
            if (closeBtn) this.closeSheet();

            const claimBtn = e.target.closest('[data-action="claim"]');
            if (claimBtn) {
                const id = claimBtn.getAttribute('data-id');
                Recyclables.claim(id);
            }
        });
    },

    updateUserDisplay() {
        const user = AUTH.getUser();
        if (user && this.cache.username) {
            this.cache.username.textContent = user.username || 'User';
        }
    },

    openSheet(contentHtml) {
        this.cache.content.innerHTML = contentHtml;
        this.cache.overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    },

    closeSheet() {
        this.cache.overlay.classList.remove('active');
        document.body.style.overflow = '';
    },

    // ─────────────────────────────────────────────
    // NAVIGATION — Role-based nav ADDITIONS (never replace)
    // ─────────────────────────────────────────────

    updateNavigation() {
        const user = AUTH.getUser();
        const nav = document.getElementById('appBottomNav');
        if (!user || !nav) return;

        const role = user.role || 'citizen';

        // Always bind existing citizen buttons (they remain in the HTML)
        document.getElementById('navProfileBtn')?.addEventListener('click', () => this.showProfile());

        if (role === 'scrap_dealer') {
            // Hide citizen-specific buttons, inject pro buttons
            this._hideCitizenButtons();
            this._injectProButtons('♻️', 'Recyclables', '📊', 'Stats');
        } else if (role === 'sanitation_service') {
            this._hideCitizenButtons();
            this._injectProButtons('🧹', 'Operations', '📊', 'Reports');
        }
        // Citizens: buttons stay as-is in HTML, bound by other modules (Reports, Recyclables, Chat, Scan)
    },

    _hideCitizenButtons() {
        // Hide buttons that citizen has but pro doesn't use
        ['navReportBtn', 'navScanBtn', 'navRecycleBtn', 'navChatBtn'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.style.display = 'none';
        });
    },

    _injectProButtons(mapIcon, mapLabel, statsIcon, statsLabel) {
        const nav = document.getElementById('appBottomNav');
        const profileBtn = document.getElementById('navProfileBtn');
        if (!nav || !profileBtn) return;

        // Create map button
        const mapBtn = document.createElement('button');
        mapBtn.className = 'nav-item active';
        mapBtn.id = 'navMapBtn';
        mapBtn.innerHTML = `<span class="icon">${mapIcon}</span><span>${mapLabel}</span>`;
        nav.insertBefore(mapBtn, profileBtn);

        // Create stats button
        const statsBtn = document.createElement('button');
        statsBtn.className = 'nav-item';
        statsBtn.id = 'navStatsBtn';
        statsBtn.innerHTML = `<span class="icon">${statsIcon}</span><span>${statsLabel}</span>`;
        nav.insertBefore(statsBtn, profileBtn);

        this._bindProNav();
    },

    _bindProNav() {
        const user = AUTH.getUser();
        const role = user?.role;

        document.getElementById('navMapBtn')?.addEventListener('click', () => {
            this.closeSheet();
            document.querySelectorAll('.feature-container.active').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('#appBottomNav .nav-item').forEach(btn => btn.classList.remove('active'));
            document.getElementById('navMapBtn')?.classList.add('active');
        });

        document.getElementById('navStatsBtn')?.addEventListener('click', () => {
            document.querySelectorAll('#appBottomNav .nav-item').forEach(btn => btn.classList.remove('active'));
            document.getElementById('navStatsBtn')?.classList.add('active');
            if (role === 'scrap_dealer') this.showScrapDealerDashboard();
            else if (role === 'sanitation_service') this.showSanitationDashboard();
        });
    },

    // ─────────────────────────────────────────────
    // PROFILE — Shows user info + upgrade options
    // ─────────────────────────────────────────────

    showProfile() {
        const user = AUTH.getUser();
        if (!user) return;

        let roleSection = '';
        if (user.role === 'citizen') {
            roleSection = `
                <div style="margin-top: 2rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem;">
                        <span style="font-size: 18px;">🚀</span>
                        <h4 style="font-size: 0.95rem; margin: 0; color: var(--text-primary);">Become a Partner</h4>
                    </div>
                    <p style="font-size: 12px; color: var(--text-muted); margin-bottom: 1rem; line-height: 1.6;">
                        Upgrade to a professional role and access operational tools.
                    </p>
                    <div style="display: flex; gap: 0.75rem;">
                        <button class="btn btn-primary" style="flex: 1; padding: 0.75rem; font-size: 12px;" onclick="UI.showScrapDealerSignup()">
                            ♻️ Scrap Dealer
                        </button>
                        <button class="btn btn-secondary" style="flex: 1; padding: 0.75rem; font-size: 12px;" onclick="UI.showSanitationSignup()">
                            🧹 Sanitation
                        </button>
                    </div>
                </div>
            `;
        } else {
            const roleName = user.role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            const roleIcon = user.role === 'scrap_dealer' ? '♻️' : '🧹';
            const roleColor = user.role === 'scrap_dealer' ? '#9C6CFE' : 'var(--color-primary)';
            roleSection = `
                <div style="margin-top: 2rem; padding: 1rem; background: ${roleColor}12; border-radius: var(--radius-md); border: 1.5px solid ${roleColor}35; display: flex; align-items: center; gap: 0.75rem;">
                    <span style="font-size: 24px;">${roleIcon}</span>
                    <div>
                        <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: ${roleColor}; letter-spacing: 0.05em;">Professional Role</div>
                        <div style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary);">${roleName}</div>
                    </div>
                </div>
            `;
        }

        const html = `
            <div style="text-align: center; position: relative;">
                <div style="width: 80px; height: 80px; background: var(--color-primary); border-radius: 50%; margin: 0 auto 1rem auto; display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: bold; color: white; box-shadow: var(--shadow-primary);">
                    ${user.username ? user.username[0].toUpperCase() : 'U'}
                </div>
                <h2 style="margin-bottom: 0.25rem; color: var(--text-primary);">${user.username}</h2>
                <span style="font-size: 11px; color: var(--text-muted); background: var(--bg-subtle); padding: 3px 12px; border-radius: var(--radius-full); font-weight: 600;">${user.role}</span>

                <div style="display: flex; justify-content: center; gap: 2.5rem; margin-top: 1.5rem;">
                    <div>
                        <div style="font-size: 1.5rem; font-weight: 800; color: var(--color-primary); font-family: var(--font-display);">${user.reputation || 0}</div>
                        <div style="font-size: 10px; color: var(--text-muted); text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em;">Reputation</div>
                    </div>
                </div>

                ${roleSection}

                <div style="margin-top: 2rem;">
                    <button class="btn btn-secondary" style="width: 100%; border-color: var(--danger); color: var(--danger);" data-action="logout">
                        Logout
                    </button>
                </div>
            </div>
        `;
        this.openSheet(html);
    },

    // ─────────────────────────────────────────────
    // SCRAP DEALER SIGNUP
    // ─────────────────────────────────────────────

    showScrapDealerSignup() {
        const wasteOptions = ['Plastic', 'Metal', 'Glass', 'Paper', 'E-Waste', 'Organic', 'Textile'];
        const chipHtml = wasteOptions.map(type => `
            <label class="chip-label">
                <input type="checkbox" name="wasteType" value="${type}" class="chip-input">
                <span class="chip">${type}</span>
            </label>
        `).join('');

        this.openSheet(`
            <div style="padding: 0.5rem 0;">
                <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem;">
                    <span style="display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; background: rgba(156, 108, 254, 0.1); border-radius: var(--radius-sm);">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9C6CFE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><polyline points="23 20 23 14 17 14"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/></svg>
                    </span>
                    <div>
                        <h2 style="margin: 0; font-size: 1.2rem; color: var(--text-primary);">Scrap Dealer Setup</h2>
                        <p style="font-size: 11px; color: var(--text-muted); margin: 0;">Start collecting recyclables in your area</p>
                    </div>
                </div>

                <form id="scrapDealerForm">
                    <div class="form-group">
                        <label>Business Name *</label>
                        <input type="text" id="sdBusinessName" placeholder="e.g. Green Recyclage Yaoundé" required>
                    </div>

                    <div style="display: flex; gap: 0.75rem;">
                        <div class="form-group" style="flex: 1;">
                            <label>Type</label>
                            <select id="sdType" class="form-control">
                                <option value="individual">Individual</option>
                                <option value="organization">Organization</option>
                            </select>
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label>WhatsApp *</label>
                            <input type="tel" id="sdWhatsapp" placeholder="+237 6XX..." required>
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Waste Types Handled</label>
                        <div class="chip-group">
                            ${chipHtml}
                        </div>
                    </div>

                    <div style="display: flex; gap: 0.75rem; margin-bottom: 1.5rem;">
                        <div class="form-group" style="flex: 1;">
                            <label>Latitude *</label>
                            <input type="number" step="any" id="sdLat" placeholder="e.g. 3.8480" required>
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label>Longitude *</label>
                            <input type="number" step="any" id="sdLng" placeholder="e.g. 11.5021" required>
                        </div>
                    </div>

                    <div style="background: rgba(6, 105, 69, 0.05); border: 1px solid rgba(6, 105, 69, 0.1); border-radius: var(--radius-md); padding: 0.75rem 1rem; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 0.75rem;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        <div style="font-size: 11px; color: var(--text-muted);">
                            Enter coordinates manually for your business location
                            <button type="button" style="display: block; background: none; border: none; color: var(--color-primary); padding: 0; font-size: 11px; text-decoration: underline; margin-top: 4px; font-weight: 600; cursor: pointer;" onclick="const pos = MapEngine.userLocation || MapEngine.map.getCenter(); document.getElementById('sdLat').value = pos.lat.toFixed(6); document.getElementById('sdLng').value = pos.lng.toFixed(6);">
                            Auto-set to current map center
                            </button>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary" style="width: 100%; padding: 1rem; font-size: 1rem;">
                        Upgrade to Scrap Dealer
                    </button>
                </form>
            </div>
        `);

        document.getElementById('scrapDealerForm').addEventListener('submit', async (e) => {
            e.preventDefault();

            // Capture ALL form data BEFORE showing loading
            const businessName = document.getElementById('sdBusinessName').value;
            const type = document.getElementById('sdType').value;
            const whatsappNumber = document.getElementById('sdWhatsapp').value;
            const wasteTypes = Array.from(document.querySelectorAll('input[name="wasteType"]:checked')).map(el => el.value);
            const lat = document.getElementById('sdLat').value;
            const lng = document.getElementById('sdLng').value;

            if (!businessName || !whatsappNumber || !lat || !lng) {
                alert('Please fill in all required fields.');
                return;
            }

            this.showLoading('Setting up your profile...');

            try {
                const data = await API.upgradeToScrapDealer({
                    businessName,
                    type,
                    whatsappNumber,
                    wasteTypes,
                    lat: parseFloat(lat),
                    lng: parseFloat(lng)
                });

                if (data && data.token) {
                    AUTH.saveSession(data.token, data.user);
                    this.showSuccess('You are now a Scrap Dealer! 🎉', () => location.reload());
                } else {
                    throw new Error('Upgrade failed — no token received');
                }
            } catch (err) {
                console.error('Upgrade error:', err);
                this.closeSheet();
                setTimeout(() => {
                    alert('Upgrade failed: ' + err.message);
                    this.showScrapDealerSignup();
                }, 300);
            }
        });
    },

    // ─────────────────────────────────────────────
    // SANITATION SERVICE SIGNUP
    // ─────────────────────────────────────────────

    showSanitationSignup() {
        const pos = MapEngine.userLocation || MapEngine.map?.getCenter() || { lat: 'N/A', lng: 'N/A' };
        const locDisplay = typeof pos.lat === 'number' ? `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}` : 'Acquiring...';

        this.openSheet(`
            <div style="padding: 0.5rem 0;">
                <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem;">
                    <span style="display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; background: rgba(6, 105, 69, 0.1); border-radius: var(--radius-sm);">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M5 12h14"/><path d="M18 12a6 6 0 0 1-6 6 6 6 0 0 1-6-6 6 6 0 0 1 6-6 6 6 0 0 1 6 6z"/></svg>
                    </span>
                    <div>
                        <h2 style="margin: 0; font-size: 1.2rem; color: var(--text-primary);">Sanitation Service</h2>
                        <p style="font-size: 11px; color: var(--text-muted); margin: 0;">Register to manage dumps and tanks</p>
                    </div>
                </div>

                <form id="sanitationForm">
                    <div class="form-group">
                        <label>Organization Name *</label>
                        <input type="text" id="ssOrgName" placeholder="e.g. HYSACAM Yaoundé" required>
                    </div>

                    <div style="background: var(--bg-subtle); border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1rem; margin-bottom: 1.5rem;">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            <span style="font-size: 12px; font-weight: 700; color: var(--text-primary);">Service Center Location</span>
                        </div>
                        <div style="font-size: 13px; color: var(--color-primary); font-family: monospace; font-weight: 700; background: white; padding: 0.5rem 0.75rem; border-radius: var(--radius-xs); border: 1px solid var(--color-border);">
                            ${locDisplay}
                        </div>
                        <p style="font-size: 11px; color: var(--text-muted); margin-top: 0.5rem; margin-bottom: 0;">
                            Your current GPS coordinates will be registered
                        </p>
                    </div>

                    <div style="background: var(--bg-subtle); border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1rem; margin-bottom: 1.5rem;">
                        <div style="font-size: 12px; font-weight: 700; margin-bottom: 0.5rem; color: var(--text-primary);">What you'll be able to do:</div>
                        <div style="font-size: 12px; color: var(--text-muted); line-height: 1.8;">
                            <span style="color: var(--color-primary); margin-right: 4px;">✔</span> Resolve illegal dump reports<br>
                            <span style="color: var(--color-primary); margin-right: 4px;">✔</span> Reset tank fill levels<br>
                            <span style="color: var(--color-primary); margin-right: 4px;">✔</span> Bulk operations on map<br>
                            <span style="color: var(--color-primary); margin-right: 4px;">✔</span> View operational stats dashboard
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary" style="width: 100%; padding: 1rem; font-size: 1rem;">
                        Register as Sanitation Service
                    </button>
                </form>
            </div>
        `);

        document.getElementById('sanitationForm').addEventListener('submit', async (e) => {
            e.preventDefault();

            const organizationName = document.getElementById('ssOrgName').value;
            const position = MapEngine.userLocation || MapEngine.map.getCenter();

            if (!organizationName) {
                alert('Please enter your organization name.');
                return;
            }

            this.showLoading('Registering service...');

            try {
                const data = await API.upgradeToSanitationService({
                    organizationName,
                    lat: position.lat,
                    lng: position.lng
                });

                if (data && data.token) {
                    AUTH.saveSession(data.token, data.user);
                    this.showSuccess('Sanitation Service registered! 🎉', () => location.reload());
                } else {
                    throw new Error('Registration failed — no token received');
                }
            } catch (err) {
                console.error('Registration error:', err);
                this.closeSheet();
                setTimeout(() => {
                    alert('Registration failed: ' + err.message);
                    this.showSanitationSignup();
                }, 300);
            }
        });
    },

    // ─────────────────────────────────────────────
    // SCRAP DEALER DASHBOARD
    // ─────────────────────────────────────────────

    async showScrapDealerDashboard() {
        const dashboard = document.getElementById('scrapDealerDashboard');
        const content = document.getElementById('scrapDealerStatsContent');
        if (!dashboard || !content) return;
        dashboard.classList.add('active');
        content.innerHTML = `
            <div style="text-align: center; padding: 3rem 0;">
                <div class="loading-spinner" style="width: 36px; height: 36px; border-top-color: var(--primary); margin: 0 auto 1rem auto;"></div>
                <p style="color: var(--text-muted); font-size: 13px;">Loading your stats...</p>
            </div>
        `;

        try {
            const stats = await API.getScrapDealerStats();
            content.innerHTML = `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.5rem;">
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: #9C6CFE;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                        </div>
                        <div class="stat-value">${stats.totalKg || 0}</div>
                        <div class="stat-label">Total KG</div>
                    </div>
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: var(--color-primary);">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                        </div>
                        <div class="stat-value">${stats.activeClaims || 0}</div>
                        <div class="stat-label">Active Claims</div>
                    </div>
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: var(--color-primary);">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </div>
                        <div class="stat-value">${stats.completedDeliveries || 0}</div>
                        <div class="stat-label">Completed</div>
                    </div>
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: #0B6E4F;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                        </div>
                        <div class="stat-value" style="color: var(--color-primary);">${(stats.estimatedRevenue || 0).toFixed(0)} XAF</div>
                        <div class="stat-label">Est. Revenue</div>
                    </div>
                </div>

                <h3 style="margin-bottom: 0.75rem; font-size: 0.95rem;">Quick Actions</h3>
                <button class="btn btn-secondary" style="width: 100%; margin-bottom: 0.5rem;" onclick="document.getElementById('scrapDealerDashboard').classList.remove('active'); LayerManager.loadData();">
                    🔄 Refresh Map Data
                </button>
            `;
        } catch (err) {
            content.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <div style="font-size: 48px; margin-bottom: 1rem;">⚠️</div>
                    <p style="color: var(--danger); margin-bottom: 1rem;">${err.message}</p>
                    <button class="btn btn-secondary" onclick="UI.showScrapDealerDashboard()">Retry</button>
                </div>
            `;
        }
    },

    // ─────────────────────────────────────────────
    // SANITATION DASHBOARD
    // ─────────────────────────────────────────────

    async showSanitationDashboard() {
        const dashboard = document.getElementById('sanitationDashboard');
        const content = document.getElementById('sanitationStatsContent');
        if (!dashboard || !content) return;
        dashboard.classList.add('active');
        content.innerHTML = `
            <div style="text-align: center; padding: 3rem 0;">
                <div class="loading-spinner" style="width: 36px; height: 36px; border-top-color: var(--primary); margin: 0 auto 1rem auto;"></div>
                <p style="color: var(--text-muted); font-size: 13px;">Loading reports...</p>
            </div>
        `;

        try {
            const stats = await API.getSanitationStats();
            content.innerHTML = `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.5rem;">
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: var(--color-accent);">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        </div>
                        <div class="stat-value">${stats.pendingDumps || 0}</div>
                        <div class="stat-label">Pending Dumps</div>
                    </div>
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: var(--color-danger);">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                        </div>
                        <div class="stat-value">${stats.criticalTanks || 0}</div>
                        <div class="stat-label">Critical Tanks</div>
                    </div>
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: var(--color-primary);">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                        </div>
                        <div class="stat-value">${stats.verifiedDumps || 0}</div>
                        <div class="stat-label">Verified Dumps</div>
                    </div>
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: var(--color-primary);">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M5 12h14"/><path d="M18 12a6 6 0 0 1-6 6 6 0 0 1-6-6 6 6 0 0 1 6-6 6 6 0 0 1 6 6z"/></svg>
                        </div>
                        <div class="stat-value" style="color: var(--color-primary);">${stats.resolvedToday || 0}</div>
                        <div class="stat-label">Resolved Today</div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.5rem;">
                    <div class="stat-card" style="background: rgba(252, 121, 1, 0.05); border-color: rgba(252, 121, 1, 0.1);">
                        <div style="margin-bottom: 0.5rem; color: #FC7901;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                        </div>
                        <div class="stat-value" style="color: #FC7901;">${stats.fullTanks || 0}</div>
                        <div class="stat-label">Full Tanks</div>
                    </div>
                    <div class="stat-card">
                        <div style="margin-bottom: 0.5rem; color: var(--color-primary);">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                        </div>
                        <div class="stat-value">${(stats.pendingDumps || 0) + (stats.verifiedDumps || 0)}</div>
                        <div class="stat-label">Total Active</div>
                    </div>
                </div>

                <h3 style="margin-bottom: 0.75rem; font-size: 0.95rem;">Quick Actions</h3>
                <button class="btn btn-secondary" style="width: 100%; margin-bottom: 0.5rem;" onclick="document.getElementById('sanitationDashboard').classList.remove('active'); LayerManager.loadData();">
                    🔄 Refresh Map Data
                </button>
            `;
        } catch (err) {
            content.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <div style="font-size: 48px; margin-bottom: 1rem;">⚠️</div>
                    <p style="color: var(--danger); margin-bottom: 1rem;">${err.message}</p>
                    <button class="btn btn-secondary" onclick="UI.showSanitationDashboard()">Retry</button>
                </div>
            `;
        }
    },

    // ─────────────────────────────────────────────
    // UTILITY METHODS
    // ─────────────────────────────────────────────

    showLoading(message = 'Processing...') {
        this.openSheet(`
            <div style="text-align: center; padding: 2rem 0;">
                <div class="loading-spinner" style="width: 40px; height: 40px; border-top-color: var(--primary); margin: 0 auto 1.5rem auto;"></div>
                <p style="color: var(--text-muted);">${message}</p>
            </div>
        `);
    },

    showSuccess(message, callback) {
        this.openSheet(`
            <div style="text-align: center; padding: 2.5rem 0 1rem 0;">
                <div style="width: 80px; height: 80px; background: rgba(6, 105, 69, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem auto;">
                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h3 style="margin-bottom: 0.5rem; color: var(--text-primary); font-family: 'Outfit', sans-serif; font-size: 1.5rem;">Success!</h3>
                <p style="color: var(--text-muted); margin-bottom: 2rem; max-width: 80%; margin-left: auto; margin-right: auto;">${message}</p>
                <button class="btn btn-primary" style="width: 100%;" data-action="closeSheet">Done</button>
            </div>
        `);
        if (callback) setTimeout(callback, 2000);
    }
};

// Start UI
document.addEventListener('DOMContentLoaded', () => UI.init());
