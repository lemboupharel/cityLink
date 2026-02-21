/**
 * Reporting Logic for CityLink
 */

const Reports = {
    currentBlob: null,

    init() {
        document.getElementById('navReportBtn').addEventListener('click', () => this.showReportOptions());
    },

    showReportOptions() {
        const html = `
            <h2 style="margin-bottom: 2rem; text-align: center;">What would you like to report?</h2>
            <div style="display: flex; flex-direction: column; gap: 1rem;">
                <button class="btn btn-secondary" style="height: 100px; justify-content: flex-start; padding: 0 1.5rem;" id="btnDumpFlow">
                    <span style="font-size: 32px; background: rgba(239, 68, 68, 0.1); width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; border-radius: 12px; margin-right: 1rem;">🚨</span>
                    <div style="text-align: left;">
                        <div style="font-weight: 700;">Illegal Dump</div>
                        <div style="font-size: 12px; color: var(--text-muted);">Report accumulated waste in public space</div>
                    </div>
                </button>
                <button class="btn btn-secondary" style="height: 100px; justify-content: flex-start; padding: 0 1.5rem;" id="btnTankFlow">
                    <span style="font-size: 32px; background: rgba(245, 158, 11, 0.1); width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; border-radius: 12px; margin-right: 1rem;">🟠</span>
                    <div style="text-align: left;">
                        <div style="font-weight: 700;">Full Tank</div>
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
                    <div id="dumpImagePreview" style="width: 100%; height: 200px; background: rgba(0,0,0,0.2); border: 1px dashed var(--border-glass); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; overflow: hidden; position: relative;">
                        <span style="color: var(--text-muted); font-size: 14px;">No photo captured</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button type="button" class="btn btn-secondary" id="btnCaptureDump" style="flex: 1; border-color: var(--primary); color: var(--primary);">📷 Take Photo</button>
                        <input type="file" id="dumpImage" accept="image/*" style="display: none;">
                        <button type="button" class="btn btn-secondary" style="font-size: 12px; padding: 0 0.5rem;" onclick="document.getElementById('dumpImage').click()">📁 Gallery</button>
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
                    background: rgba(255,255,255,0.05);
                    border: 1px solid var(--border-glass);
                    border-radius: 12px;
                    text-align: center;
                    font-weight: 700;
                    cursor: pointer;
                }
                input[type="radio"]:checked + .size-btn {
                    border-color: var(--primary);
                    background: rgba(0, 132, 255, 0.1);
                    color: var(--primary);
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
            }, "Capture Illegal Dump 📷");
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
                    <select id="tankSeverity" style="width: 100%; padding: 1rem; background: rgba(0,0,0,0.3); border: 1px solid var(--border-glass); border-radius: 12px; color: white; outline: none;">
                        <option value="Near Full">Near Full</option>
                        <option value="Full" selected>Full</option>
                        <option value="Critical Overflow">Critical Overflow</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Proof Photo *</label>
                    <div id="tankImagePreview" style="width: 100%; height: 180px; background: rgba(0,0,0,0.2); border: 1px dashed var(--border-glass); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; overflow: hidden; position: relative;">
                        <span style="color: var(--text-muted); font-size: 14px;">No photo captured</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button type="button" class="btn btn-secondary" id="btnCaptureTank" style="flex: 1; border-color: var(--primary); color: var(--primary);">📷 Take Photo</button>
                        <input type="file" id="tankImage" accept="image/*" style="display: none;">
                        <button type="button" class="btn btn-secondary" style="font-size: 12px; padding: 0 0.5rem;" onclick="document.getElementById('tankImage').click()">📁 Gallery</button>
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
            }, "Capture Tank Status 📷");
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
