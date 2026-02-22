const API = {
    baseUrl: '/api',

    async fetch(endpoint, options = {}) {
        const token = localStorage.getItem('citylink_token');
        const headers = { ...options.headers };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        if (!(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, config);

            if (response.status === 401) {
                localStorage.removeItem('citylink_token');
                localStorage.removeItem('citylink_user');
                window.location.href = 'login.html';
                return null;
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || errorData.message || `API Error ${response.status}`);
            }

            return response;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    async post(endpoint, data) {
        const res = await this.fetch(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
        return res ? res.json() : null;
    },

    async postForm(endpoint, formData) {
        const res = await this.fetch(endpoint, {
            method: 'POST',
            body: formData
        });
        return res ? res.json() : null;
    },

    async get(endpoint) {
        const res = await this.fetch(endpoint);
        return res ? res.json() : null;
    },

    async patch(endpoint, data) {
        const res = await this.fetch(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
        return res ? res.json() : null;
    },

    // Auth
    login: (username, pin) => API.post('/auth/login', { username, pin }),
    register: (data) => API.post('/auth/register', data),
    getProfile: () => API.get('/auth/profile'),

    // Reports
    getDumps: () => API.get('/dumps'),
    reportDump: (formData) => API.postForm('/dumps', formData),

    getTanks: () => API.get('/tanks'),
    reportTank: (formData) => API.postForm('/tanks', formData),

    // Recyclables
    getRecyclables: () => API.get('/recyclables'),
    declareRecyclable: (formData) => API.postForm('/recyclables', formData),
    claimRecyclable: (id) => API.post(`/recyclables/${id}/claim`),


    // AI Features
    aiChat: (message) => API.post('/ai/chat', { message }),
    aiScan: (formData) => API.postForm('/ai/scan', formData),

    // Professionals
    upgradeToScrapDealer: (data) => API.post('/professionals/upgrade/scrap-dealer', data),
    upgradeToSanitationService: (data) => API.post('/professionals/upgrade/sanitation-service', data),
    getScrapDealerStats: () => API.get('/professionals/stats/scrap-dealer'),
    getSanitationStats: () => API.get('/professionals/stats/sanitation-service'),
    getScrapDealers: () => API.get('/professionals/scrap-dealers'),

    // Operations
    resolveDump: (id) => API.post(`/dumps/${id}/resolve`),
    bulkResolveDumps: (ids) => API.post('/dumps/bulk-resolve', { ids }),
    resetTank: (id) => API.post(`/tanks/${id}/reset`),
    updateTankFillLevel: (id, fillLevel) => API.patch(`/tanks/${id}/status`, { fillLevel }),
    collectRecyclable: (id) => API.post(`/recyclables/${id}/collect`)
};
