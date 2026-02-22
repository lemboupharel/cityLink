const AIScan = {
    cache: {
        container: document.getElementById('scanContainer'),
        video: document.getElementById('cameraPreview'),
        captureBtn: document.getElementById('captureBtn'),
        closeBtn: document.getElementById('closeScan'),
        scanningLine: document.getElementById('scanningLine'),
        headerTitle: document.querySelector('#scanContainer .feature-header div')
    },
    stream: null,
    onCapture: null, // Callback for manual capture mode

    init() {
        this.bindEvents();
    },

    bindEvents() {
        this.cache.captureBtn.addEventListener('click', () => this.capture());
        this.cache.closeBtn.addEventListener('click', () => this.close());
    },

    async open(onCaptureCallback = null, title = "Scan Waste") {
        this.onCapture = onCaptureCallback;
        if (this.cache.headerTitle) this.cache.headerTitle.textContent = title;
        this.cache.container.classList.add('active');

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' },
                audio: false
            });
            this.cache.video.srcObject = this.stream;
        } catch (err) {
            console.error('Camera access denied:', err);
            alert('Camera access is required for Scan Mode.');
            this.close();
        }
    },

    close() {
        this.cache.container.classList.remove('active');
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        this.onCapture = null;
        this.reset();
    },

    async capture() {
        if (!this.stream) return;

        // 1. Show scanning animation
        this.cache.scanningLine.style.display = 'block';

        // 2. Capture frame from video
        const canvas = document.createElement('canvas');
        canvas.width = this.cache.video.videoWidth;
        canvas.height = this.cache.video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(this.cache.video, 0, 0);

        // 3. Freeze video
        this.cache.video.pause();

        // 4. If in manual capture mode (callback), return immediately
        if (this.onCapture) {
            canvas.toBlob((blob) => {
                this.onCapture({
                    blob: blob,
                    dataURL: canvas.toDataURL('image/jpeg')
                });
                this.close();
            }, 'image/jpeg', 0.8);
            return;
        }

        // 5. Default Auto Scan behavior
        canvas.toBlob(async (blob) => {
            const formData = new FormData();
            formData.append('image', blob, 'scan.jpg');

            try {
                const result = await API.aiScan(formData);
                const resultImage = result.image_base64 || canvas.toDataURL('image/jpeg');
                this.showResult(resultImage, result);
            } catch (err) {
                alert('Analysis failed: ' + err.message);
                this.reset();
            }
        }, 'image/jpeg', 0.7);
    },

    showResult(imageSrc, data) {
        this.close(); // Close camera and container immediately
        this.cache.scanningLine.style.display = 'none';

        const html = `
            <div style="text-align: center; padding: 1rem;">
                <h3 style="margin-bottom: 1.5rem;">Scan Result</h3>
                <img src="${imageSrc}" style="width: 100%; border-radius: 12px; margin-bottom: 2rem; border: 2px solid var(--color-primary);">
                
                <div style="background: var(--bg-surface); padding: 1.5rem; border-radius: 16px; border: 1px solid var(--color-border); text-align: left; margin-bottom: 2rem;">
                    <div style="margin-bottom: 1.5rem;">
                        <span style="color: var(--text-muted); font-size: 11px; text-transform: uppercase; font-weight: 700;">Detection</span>
                        <div style="font-size: 1.5rem; font-weight: 800; color: var(--color-primary);">${data.waste_type || 'Unknown'}</div>
                    </div>
                    
                    <div style="margin-bottom: 1.5rem;">
                        <span style="color: var(--text-muted); font-size: 11px; text-transform: uppercase; font-weight: 700;">Confidence</span>
                        <div style="font-weight: 700;">${data.confidence != null ? (data.confidence * 100).toFixed(0) : 0}%</div>
                    </div>

                    <div>
                        <span style="color: var(--text-muted); font-size: 11px; text-transform: uppercase; font-weight: 700;">Recycling Tip</span>
                        <p style="color: var(--text-muted); line-height: 1.5;">${data.recycling_tip || 'Check local recycling guidelines for this item.'}</p>
                    </div>
                </div>

                <button class="btn btn-primary" style="width: 100%;" id="scanAgainBtn">Scan Again</button>
            </div>
        `;

        UI.openSheet(html);
        document.getElementById('scanAgainBtn').addEventListener('click', () => {
            UI.closeSheet();
            this.reset();
        });
    },

    reset() {
        if (this.cache.video) this.cache.video.play();
        if (this.cache.scanningLine) this.cache.scanningLine.style.display = 'none';
    }
};

AIScan.init();
