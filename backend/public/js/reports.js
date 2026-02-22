/**
 * Reporting Logic for CityLink
 */

const Reports = {
    currentBlob: null,

    init() {
        document.getElementById('navReportBtn')?.addEventListener('click', () => this.showReportOptions());
    },

    showReportOptions() {
        const html = `
            <h2 style="margin-bottom: 2rem; text-align: center;">What would you like to report?</h2>
            <div style="display: flex; flex-direction: column; gap: 1rem;">
                <button class="btn btn-secondary" style="height: 100px; justify-content: flex-start; padding: 0 1.5rem;" id="btnDumpFlow">
                    <span style="font-size: 1.75rem; background: rgba(230, 57, 70, 0.1); width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; border-radius: var(--radius-sm); margin-right: 1rem;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#E63946" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    </span>
                    <div style="text-align: left;">
                        <div style="font-weight: 700; color: var(--text-primary);">Illegal Dump</div>
                        <div style="font-size: 12px; color: var(--text-muted);">Report accumulated waste in public space</div>
                    </div>
                </button>
                <button class="btn btn-secondary" style="height: 100px; justify-content: flex-start; padding: 0 1.5rem;" id="btnTankFlow">
                    <span style="font-size: 1.75rem; background: rgba(252, 121, 1, 0.1); width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; border-radius: var(--radius-sm); margin-right: 1rem;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FC7901" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                    </span>
                    <div style="text-align: left;">
                        <div style="font-weight: 700; color: var(--text-primary);">Full Tank</div>
                        <div style="font-size: 12px; color: var(--text-muted);">Report a collection bin that is full or overflowing</div>
                    </div>
                </button>
            </div>
        `;
        UI.openSheet(html);

        document.getElementById('btnDumpFlow').addEventListener('click', () => this.showDumpFlow());
        document.getElementById('btnTankFlow').addEventListener('click', () => this.showTankFlow());
    },

    showDumpFlow() {
        this.currentBlob = null;
        const html = `
            <h2>Report Illegal Dump</h2>
            <p style="color: var(--text-muted); margin-bottom: 2rem;">Help us keep the city clean by reporting waste.</p>
            
            <form id="dumpForm">
                <div class="form-group">
                    <label>Capture Proof *</label>
                    <div id="dumpImagePreview" style="width: 100%; height: 200px; background: var(--bg-subtle); border: 2px dashed var(--color-border); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; overflow: hidden; position: relative;">
                        <span style="color: var(--text-muted); font-size: 14px;">No photo captured</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button type="button" class="btn btn-secondary" id="btnCaptureDump" style="flex: 1;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Take Photo
                        </button>
                        <input type="file" id="dumpImage" accept="image/*" style="display: none;">
                        <button type="button" class="btn btn-secondary" style="font-size: 12px; padding: 0 0.75rem;" onclick="document.getElementById('dumpImage').click()">Gallery</button>
                    </div>
                </div>

                <div class="form-group">
                    <label>Approximate Size</label>
                    <div style="display: flex; gap: 0.5rem;">
                        <label style="flex: 1; margin: 0;">
                            <input type="radio" name="size" value="Small" style="display: none;" checked>
                            <div class="size-btn">S</div>
                        </label>
                        <label style="flex: 1; margin: 0;">
                            <input type="radio" name="size" value="Medium" style="display: none;">
                            <div class="size-btn">M</div>
                        </label>
                        <label style="flex: 1; margin: 0;">
                            <input type="radio" name="size" value="Large" style="display: none;">
                            <div class="size-btn">L</div>
                        </label>
                    </div>
                </div>

                <div class="form-group">
                    <label>Description (Optional)</label>
                    <input type="text" id="dumpDesc" placeholder="e.g. Near the market entrance">
                </div>

                <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">Submit Report</button>
            </form>
            
            <style>
                .size-btn {
                        padding: 1rem;
                        background: var(--bg-subtle);
                        border: 1.5px solid var(--color-border);
                        border-radius: var(--radius-sm);
                        text-align: center;
                        font-weight: 700;
                        cursor: pointer;
                        color: var(--text-secondary);
                    }
                    input[type="radio"]:checked + .size-btn {
                        border-color: var(--color-primary);
                        background: rgba(11, 110, 79, 0.08);
                        color: var(--color-primary);
                    }
            </style>
        `;
        UI.openSheet(html);

        document.getElementById('dumpForm').addEventListener('submit', (e) => this.handleDumpSubmit(e));

        // Camera Button
        document.getElementById('btnCaptureDump').addEventListener('click', () => {
            AIScan.open((data) => {
                this.currentBlob = data.blob;
                const preview = document.getElementById('dumpImagePreview');
                preview.innerHTML = `<img src="${data.dataURL}" style="width: 100%; height: 100%; object-fit: cover;">`;
            }, "Capture Illegal Dump");
        });

        // Gallery Sync
        document.getElementById('dumpImage').addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                const file = e.target.files[0];
                this.currentBlob = file;
                const reader = new FileReader();
                reader.onload = (re) => {
                    const preview = document.getElementById('dumpImagePreview');
                    preview.innerHTML = `<img src="${re.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
                };
                reader.readAsDataURL(file);
            }
        });
    },

    async handleDumpSubmit(e) {
        e.preventDefault();

        // 1. Capture Data BEFORE showing loading screen (which clears DOM)
        const description = document.getElementById('dumpDesc').value;
        const center = MapEngine.map.getCenter();

        if (!this.currentBlob) {
            alert('Please take a photo or select an image first.');
            return;
        }

        UI.showLoading('Submitting report...');

        const formData = new FormData();
        formData.append('latitude', center.lat);
        formData.append('longitude', center.lng);
        formData.append('description', description);
        formData.append('image', this.currentBlob);

        try {
            const data = await API.reportDump(formData);
            this.currentBlob = null; // Clear after success
            if (data && data.dump) {
                UI.showSuccess(`Reported! AI identified this as: ${data.dump.waste_type} (${(data.dump.confidence * 100).toFixed(0)}%)`, () => {
                    LayerManager.loadData();
                });
            } else {
                throw new Error('Invalid response from server');
            }
        } catch (err) {
            console.error('Report Error:', err);
            alert('Submission failed: ' + err.message);
            this.showDumpFlow();
        }
    },

    showTankFlow() {
        this.currentBlob = null;
        const html = `
            <h2>Report Full Tank</h2>
            <p style="color: var(--text-muted); margin-bottom: 2rem;">Select the nearest tank and take a photo.</p>
            
            <form id="tankForm">
                <div class="form-group">
                    <label>Severity</label>
                    <select id="tankSeverity" class="form-control">
                        <option value="Near Full">Near Full</option>
                        <option value="Full" selected>Full</option>
                        <option value="Critical Overflow">Critical Overflow</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Proof Photo *</label>
                    <div id="tankImagePreview" style="width: 100%; height: 180px; background: var(--bg-subtle); border: 2px dashed var(--color-border); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; overflow: hidden; position: relative;">
                        <span style="color: var(--text-muted); font-size: 14px;">No photo captured</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button type="button" class="btn btn-secondary" id="btnCaptureTank" style="flex: 1;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Take Photo
                        </button>
                        <input type="file" id="tankImage" accept="image/*" style="display: none;">
                        <button type="button" class="btn btn-secondary" style="font-size: 12px; padding: 0 0.75rem;" onclick="document.getElementById('tankImage').click()">Gallery</button>
                    </div>
                </div>

                <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">Submit Report</button>
            </form>
        `;
        UI.openSheet(html);

        document.getElementById('tankForm').addEventListener('submit', (e) => this.handleTankSubmit(e));

        // Camera Button
        document.getElementById('btnCaptureTank').addEventListener('click', () => {
            AIScan.open((data) => {
                this.currentBlob = data.blob;
                const preview = document.getElementById('tankImagePreview');
                preview.innerHTML = `<img src="${data.dataURL}" style="width: 100%; height: 100%; object-fit: cover;">`;
            }, "Capture Tank Status");
        });

        // Gallery Sync
        document.getElementById('tankImage').addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                const file = e.target.files[0];
                this.currentBlob = file;
                const reader = new FileReader();
                reader.onload = (re) => {
                    const preview = document.getElementById('tankImagePreview');
                    preview.innerHTML = `<img src="${re.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
                };
                reader.readAsDataURL(file);
            }
        });
    },

    async handleTankSubmit(e) {
        e.preventDefault();

        // 1. Capture Data BEFORE showing loading screen
        const fillLevel = document.getElementById('tankSeverity').value;
        const center = MapEngine.map.getCenter();

        if (!this.currentBlob) {
            alert('Please take a photo or select an image first.');
            return;
        }

        UI.showLoading('Updating tank status...');

        const formData = new FormData();
        formData.append('latitude', center.lat);
        formData.append('longitude', center.lng);
        formData.append('fill_level', fillLevel);
        formData.append('image', this.currentBlob);
        formData.append('tank_type', 'General');

        try {
            const data = await API.reportTank(formData);
            this.currentBlob = null; // Clear after success
            if (data) {
                UI.showSuccess('Tank status updated!', () => LayerManager.loadData());
            } else {
                throw new Error('Invalid response from server');
            }
        } catch (err) {
            console.error('Tank Report Error:', err);
            alert('Update failed: ' + err.message);
            this.showTankFlow();
        }
    }
};

// Start Reports
document.addEventListener('DOMContentLoaded', () => Reports.init());
