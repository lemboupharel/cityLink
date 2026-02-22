/**
 * Recyclables Logic for CityLink
 */

const Recyclables = {
    currentBlob: null,

    init() {
        document.getElementById('navRecycleBtn')?.addEventListener('click', () => this.showDeclarationFlow());
    },

    showDeclarationFlow() {
        this.currentBlob = null;
        const html = `
            <h2>Declare Recyclable</h2>
            <p style="color: var(--text-muted); margin-bottom: 2rem;">Take a photo to analyze your waste.</p>
            
            <form id="recycleForm">
                <div class="form-group">
                    <label>Capture Image *</label>
                    <div id="recycleImagePreview" style="width: 100%; height: 200px; background: var(--bg-subtle); border: 2px dashed var(--color-border); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; overflow: hidden; position: relative;">
                        <span style="color: var(--text-muted); font-size: 14px;">No photo captured</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button type="button" class="btn btn-secondary" id="btnCaptureRecycle" style="flex: 1;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Take Photo
                        </button>
                        <input type="file" id="recycleImage" accept="image/*" style="display: none;">
                        <button type="button" class="btn btn-secondary" style="font-size: 12px; padding: 0 0.75rem;" onclick="document.getElementById('recycleImage').click()">Gallery</button>
                    </div>
                </div>

                <div id="aiAnalysisResult" style="display: none; margin-bottom: 1.5rem;">
                    <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.2); border-radius: 12px; padding: 1rem;">
                        <span style="font-size: 11px; color: var(--secondary); font-weight: 700; text-transform: uppercase;">AI Suggestion</span>
                        <h4 id="aiWasteType" style="margin: 0.25rem 0;">Analyzing...</h4>
                        <p style="font-size: 12px; color: var(--text-muted); margin-bottom: 0.75rem;">Please confirm or change the category below.</p>
                    </div>
                </div>

                <div class="form-group">
                    <label>Category</label>
                    <select id="recycleCategory" class="form-control">
                        <option value="Plastic">Plastic</option>
                        <option value="Metal">Metal</option>
                        <option value="Paper">Paper</option>
                        <option value="Glass">Glass</option>
                        <option value="Electronics">Electronics</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Approximate Weight (kg)</label>
                    <input type="number" id="recycleWeight" placeholder="e.g. 2.5" step="0.1" required>
                </div>

                <div class="form-group" style="display: flex; align-items: center; justify-content: space-between;">
                    <label style="margin: 0;">I need pickup</label>
                    <label class="switch"><input type="checkbox" id="needPickup" checked><span class="slider"></span></label>
                </div>

                <div class="form-group">
                    <label>Brief Description</label>
                    <input type="text" id="recycleDesc" placeholder="e.g. 20 PET bottles">
                </div>

                <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">Declare Item</button>
            </form>
        `;
        UI.openSheet(html);

        document.getElementById('recycleForm').addEventListener('submit', (e) => this.handleDeclareSubmit(e));

        // Camera Button
        document.getElementById('btnCaptureRecycle').addEventListener('click', () => {
            AIScan.open((data) => {
                this.currentBlob = data.blob;
                const preview = document.getElementById('recycleImagePreview');
                preview.innerHTML = `<img src="${data.dataURL}" style="width: 100%; height: 100%; object-fit: cover;">`;
                preview.style.borderColor = 'var(--primary)';
                this.analyzeImage(data.blob);
            }, "Capture Item");
        });

        // Gallery Sync
        document.getElementById('recycleImage').addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                const file = e.target.files[0];
                this.currentBlob = file;
                const reader = new FileReader();
                reader.onload = (re) => {
                    const preview = document.getElementById('recycleImagePreview');
                    preview.innerHTML = `<img src="${re.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
                    preview.style.borderColor = 'var(--primary)';
                    this.analyzeImage(file);
                };
                reader.readAsDataURL(file);
            }
        });
    },

    async analyzeImage(file) {
        const resultDiv = document.getElementById('aiAnalysisResult');
        const wasteText = document.getElementById('aiWasteType');
        const categorySelect = document.getElementById('recycleCategory');

        resultDiv.style.display = 'block';
        wasteText.textContent = '✨ Analyzing waste...';
        wasteText.style.color = 'var(--primary)';

        try {
            const formData = new FormData();
            formData.append('image', file);
            const data = await API.aiScan(formData);

            if (data && data.waste_type) {
                wasteText.textContent = `Detected: ${data.waste_type} (${(data.confidence * 100).toFixed(0)}%)`;
                wasteText.style.color = 'var(--secondary)';

                // Show annotated image in preview if available
                if (data.image_base64) {
                    const preview = document.getElementById('recycleImagePreview');
                    preview.innerHTML = `<img src="${data.image_base64}" style="width: 100%; height: 100%; object-fit: cover;">`;
                }

                // Auto-select category if it matches our options
                const type = data.waste_type.toLowerCase();
                if (type.includes('plastic')) categorySelect.value = 'Plastic';
                else if (type.includes('metal') || type.includes('aluminum')) categorySelect.value = 'Metal';
                else if (type.includes('paper')) categorySelect.value = 'Paper';
                else if (type.includes('glass')) categorySelect.value = 'Glass';
                else if (type.includes('cardboard')) categorySelect.value = 'Paper';
            }
        } catch (err) {
            console.warn('AI Analysis failed:', err);
            wasteText.textContent = 'AI service unavailable. Please select category manually.';
            wasteText.style.color = 'var(--danger)';
        }
    },

    async handleDeclareSubmit(e) {
        e.preventDefault();

        // 1. Capture Data BEFORE showing loading screen
        const desc = document.getElementById('recycleDesc').value;
        const category = document.getElementById('recycleCategory').value;
        const weight = document.getElementById('recycleWeight').value;
        const center = MapEngine.map.getCenter();

        if (!this.currentBlob) {
            alert('Please take a photo or select an image first.');
            return;
        }

        UI.showLoading('Registering your item...');

        const formData = new FormData();
        formData.append('latitude', center.lat);
        formData.append('longitude', center.lng);
        formData.append('description', desc);
        formData.append('category', category);
        formData.append('weight', weight);
        formData.append('image', this.currentBlob);

        try {
            const data = await API.declareRecyclable(formData);
            this.currentBlob = null; // Clear after success
            if (data && data.recyclable) {
                UI.showSuccess('Item declared! Check the map for your Yellow marker.', () => LayerManager.loadData());
            } else {
                throw new Error('Invalid response from server');
            }
        } catch (err) {
            console.error('Declaration Error:', err);
            alert('Declaration failed: ' + err.message);
            this.showDeclarationFlow();
        }
    },

    async claim(id) {
        if (!confirm('Claim this item for pickup? You will be responsible for transporting it to an agency.')) return;

        UI.showLoading('Claiming item...');
        try {
            const data = await API.claimRecyclable(id);
            if (data) {
                UI.showSuccess('Item claimed! Check your Profile for delivery instructions.', () => LayerManager.loadData());
            } else {
                alert('Claim failed.');
                UI.closeSheet();
            }
        } catch (err) {
            alert('Error claiming item.');
            UI.closeSheet();
        }
    }
};

// Start Recyclables
document.addEventListener('DOMContentLoaded', () => Recyclables.init());
