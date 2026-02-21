/**
 * UI Controller for CityLink
 * Manages modals, bottom sheets, and common UI elements.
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
    },

    bindEvents() {
        // Overlay close
        this.cache.overlay.addEventListener('click', (e) => {
            if (e.target === this.cache.overlay) this.closeSheet();
        });

        // Layer Panel
        const layerPanel = document.getElementById('layerPanel');
        document.getElementById('openLayersBtn').addEventListener('click', () => layerPanel.classList.add('active'));
        document.getElementById('closeLayersBtn').addEventListener('click', () => layerPanel.classList.remove('active'));

        // Profile Button (top right)
        document.getElementById('userProfileBtn').addEventListener('click', () => this.showProfile());
        document.getElementById('navProfileBtn').addEventListener('click', () => this.showProfile());

        // AI Feature Buttons
        document.getElementById('navChatBtn').addEventListener('click', () => AIChat.open());
        document.getElementById('navScanBtn').addEventListener('click', () => AIScan.open());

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
        document.body.style.overflow = 'hidden'; // Prevent scroll
    },

    closeSheet() {
        this.cache.overlay.classList.remove('active');
        document.body.style.overflow = '';
    },

    showProfile() {
        const user = AUTH.getUser();
        const html = `
            <div style="text-align: center;">
                <div style="width: 80px; height: 80px; background: var(--primary); border-radius: 50%; margin: 0 auto 1rem auto; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: bold;">
                    ${user.username ? user.username[0].toUpperCase() : 'U'}
                </div>
                <h2 style="margin-bottom: 0.5rem;">${user.username}</h2>
                <div style="display: flex; justify-content: center; gap: 2rem; margin-top: 1.5rem;">
                    <div>
                        <div style="font-size: 1.5rem; font-weight: 800; color: var(--primary);">${user.reputation || 0}</div>
                        <div style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Reputation</div>
                    </div>
                </div>
                <div style="margin-top: 2rem;">
                    <button class="btn btn-secondary" style="width: 100%; border-color: var(--danger); color: var(--danger);" data-action="logout">Logout</button>
                </div>
            </div>
        `;
        this.openSheet(html);
    },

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
            <div style="text-align: center; padding: 2rem 0;">
                <div style="font-size: 64px; margin-bottom: 1rem;">✅</div>
                <h3 style="margin-bottom: 0.5rem;">Success!</h3>
                <p style="color: var(--text-muted); margin-bottom: 2rem;">${message}</p>
                <button class="btn btn-primary" style="width: 100%;" data-action="closeSheet">Done</button>
            </div>
        `);
        if (callback) setTimeout(callback, 2000);
    }
};

// Start UI
document.addEventListener('DOMContentLoaded', () => UI.init());
