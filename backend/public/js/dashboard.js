/**
 * CityLink Dashboard Controller
 * Manages UI interactions, modals, and user state.
 */

const Dashboard = {
    init() {
        this.cacheDOM();
        this.bindEvents();
        this.updateUserInfo();
        console.log('🚀 Dashboard Initialized');
    },

    cacheDOM() {
        this.modals = {
            dump: document.getElementById('dumpModal'),
            tank: document.getElementById('tankModal'),
            recyclable: document.getElementById('recyclableModal')
        };

        this.forms = {
            dump: document.getElementById('dumpForm'),
            tank: document.getElementById('tankForm'),
            recyclable: document.getElementById('recyclableForm')
        };

        this.displays = {
            username: document.getElementById('usernameDisplay'),
            reputation: document.getElementById('reputationDisplay'),
            dumpLocation: document.getElementById('dumpLocation'),
            tankLocation: document.getElementById('tankLocation'),
            recyclableLocation: document.getElementById('recyclableLocation')
        };

        this.states = {
            isSubmitting: false
        };
    },

    bindEvents() {
        // Report Buttons
        document.getElementById('reportDumpBtn').addEventListener('click', () => this.openModal('dump'));
        document.getElementById('reportTankBtn').addEventListener('click', () => this.openModal('tank'));
        document.getElementById('declareRecyclableBtn').addEventListener('click', () => this.openModal('recyclable'));

        // Close Buttons
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', () => this.closeAllModals());
        });

        // Click outside modal to close
        window.addEventListener('click', (e) => {
            if (Object.values(this.modals).includes(e.target)) {
                this.closeAllModals();
            }
        });

        // Form Submissions
        this.forms.dump.addEventListener('submit', (e) => this.handleDumpSubmit(e));
        this.forms.tank.addEventListener('submit', (e) => this.handleTankSubmit(e));
        this.forms.recyclable.addEventListener('submit', (e) => this.handleRecyclableSubmit(e));

        // Logout
        document.getElementById('logoutBtn').addEventListener('click', () => AUTH.logout());
    },

    updateUserInfo() {
        const user = AUTH.getUser();
        if (user) {
            this.displays.username.textContent = user.username;
            this.displays.reputation.textContent = `${user.reputation || 0} Points`;
        }
    },

    openModal(type) {
        this.closeAllModals();
        const modal = this.modals[type];
        if (modal) {
            modal.classList.add('active');
            // Reset location display if no location selected
            if (!this.selectedLocation) {
                this.displays[`${type}Location`].textContent = 'Select a point on the map first';
                this.displays[`${type}Location`].style.borderColor = 'var(--danger)';
            }
        }
    },

    closeAllModals() {
        Object.values(this.modals).forEach(modal => {
            if (modal) modal.classList.remove('active');
        });
    },

    updateLocationDisplay(latlng) {
        this.selectedLocation = latlng;
        const text = `${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}`;

        ['dump', 'tank', 'recyclable'].forEach(type => {
            const display = this.displays[`${type}Location`];
            if (display) {
                display.textContent = `📍 ${text}`;
                display.style.borderColor = 'var(--primary)';
            }
        });

        // Update hidden inputs if they exist
        ['dump', 'tank', 'recyclable'].forEach(type => {
            const latInput = document.getElementById(`${type}Lat`);
            const lngInput = document.getElementById(`${type}Lng`);
            if (latInput) latInput.value = latlng.lat;
            if (lngInput) lngInput.value = latlng.lng;
        });
    },

    async handleDumpSubmit(e) {
        e.preventDefault();
        if (this.states.isSubmitting) return;

        if (!this.selectedLocation) {
            this.showAlert('Please select a location on the map first.', 'error');
            return;
        }

        const submitBtn = this.forms.dump.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;

        try {
            this.setLoading(submitBtn, true);
            const formData = new FormData(this.forms.dump);

            const result = await API.reportDump(formData);
            if (result) {
                this.showAlert(`Reported! AI Prediction: ${result.dump.waste_type} (${(result.dump.confidence * 100).toFixed(0)}%)`, 'success');
                this.closeAllModals();
                this.forms.dump.reset();
                if (typeof MapEngine !== 'undefined') MapEngine.loadMarkers();
                this.updateUserInfo(); // Refresh reputation if awarded
            }
        } catch (err) {
            this.showAlert('Failed to report dump. Please try again.', 'error');
        } finally {
            this.setLoading(submitBtn, false, originalText);
        }
    },

    async handleTankSubmit(e) {
        e.preventDefault();
        if (this.states.isSubmitting) return;

        const submitBtn = this.forms.tank.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;

        try {
            this.setLoading(submitBtn, true);
            const formData = new FormData();
            formData.append('latitude', document.getElementById('tankLat').value);
            formData.append('longitude', document.getElementById('tankLng').value);
            formData.append('tank_type', document.getElementById('tankType').value);
            formData.append('fill_level', document.getElementById('fillLevel').value);
            formData.append('image', document.getElementById('tankImage').files[0]);

            const result = await API.reportTank(formData);
            if (result) {
                this.showAlert('Tank status updated!', 'success');
                this.closeAllModals();
                this.forms.tank.reset();
                if (typeof MapEngine !== 'undefined') MapEngine.loadMarkers();
            }
        } catch (err) {
            this.showAlert('Failed to update tank status.', 'error');
        } finally {
            this.setLoading(submitBtn, false, originalText);
        }
    },

    async handleRecyclableSubmit(e) {
        e.preventDefault();
        if (this.states.isSubmitting) return;

        const submitBtn = this.forms.recyclable.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;

        try {
            this.setLoading(submitBtn, true);
            const formData = new FormData();
            formData.append('latitude', document.getElementById('recyclableLat').value);
            formData.append('longitude', document.getElementById('recyclableLng').value);
            formData.append('description', document.getElementById('recyclableDesc').value);
            formData.append('category', document.getElementById('recyclableCategory').value);

            const img = document.getElementById('recyclableImage').files[0];
            if (img) formData.append('image', img);

            const result = await API.declareRecyclable(formData);
            if (result) {
                this.showAlert('Item declared for recycling!', 'success');
                this.closeAllModals();
                this.forms.recyclable.reset();
                if (typeof MapEngine !== 'undefined') MapEngine.loadMarkers();
            }
        } catch (err) {
            this.showAlert('Failed to declare item.', 'error');
        } finally {
            this.setLoading(submitBtn, false, originalText);
        }
    },

    setLoading(btn, isLoading, originalText = '') {
        this.states.isSubmitting = isLoading;
        if (isLoading) {
            btn.disabled = true;
            btn.innerHTML = '<span class="loading-spinner"></span> Processing...';
        } else {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    },

    showAlert(message, type = 'info') {
        // Create custom toast
        const toast = document.createElement('div');
        toast.className = `toast glass-panel ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${type === 'success' ? '✅' : '❌'}</span>
            <span class="toast-message">${message}</span>
        `;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => toast.remove(), 300);
            }, 5000);
        }, 100);
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => Dashboard.init());
