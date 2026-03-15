// ===== QR Code Generator App =====

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const typeSelector = document.getElementById('typeSelector');
    const generateBtn = document.getElementById('generateBtn');
    const qrPlaceholder = document.getElementById('qrPlaceholder');
    const qrResult = document.getElementById('qrResult');
    const qrCodeDiv = document.getElementById('qrCode');
    const downloadActions = document.getElementById('downloadActions');
    const downloadPNG = document.getElementById('downloadPNG');
    const copyBtn = document.getElementById('copyBtn');
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');

    // Customization Elements
    const fgColor = document.getElementById('fgColor');
    const bgColor = document.getElementById('bgColor');
    const fgColorValue = document.getElementById('fgColorValue');
    const bgColorValue = document.getElementById('bgColorValue');
    const sizeRange = document.getElementById('sizeRange');
    const sizeValue = document.getElementById('sizeValue');
    const correctionButtons = document.querySelectorAll('.correction-btn');

    let currentType = 'url';
    let currentCorrection = 'M';
    let qrInstance = null;

    // ===== Type Selector =====
    typeSelector.addEventListener('click', (e) => {
        const btn = e.target.closest('.type-btn');
        if (!btn) return;

        const type = btn.dataset.type;
        currentType = type;

        // Update active button
        document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Show correct input group
        document.querySelectorAll('.input-group').forEach(g => g.classList.remove('active'));
        document.getElementById(`input-${type}`).classList.add('active');
    });

    // ===== Color Pickers =====
    fgColor.addEventListener('input', () => {
        fgColorValue.textContent = fgColor.value;
    });

    bgColor.addEventListener('input', () => {
        bgColorValue.textContent = bgColor.value;
    });

    // ===== Size Range =====
    sizeRange.addEventListener('input', () => {
        sizeValue.textContent = sizeRange.value;
    });

    // ===== Correction Level =====
    correctionButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            correctionButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCorrection = btn.dataset.level;
        });
    });

    // ===== Build QR Data =====
    function getQRData() {
        switch (currentType) {
            case 'url':
                return document.getElementById('urlInput').value.trim();

            case 'text':
                return document.getElementById('textInput').value.trim();

            case 'email': {
                const email = document.getElementById('emailInput').value.trim();
                const subject = document.getElementById('emailSubject').value.trim();
                const body = document.getElementById('emailBody').value.trim();
                if (!email) return '';
                let mailto = `mailto:${email}`;
                const params = [];
                if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
                if (body) params.push(`body=${encodeURIComponent(body)}`);
                if (params.length) mailto += `?${params.join('&')}`;
                return mailto;
            }

            case 'wifi': {
                const ssid = document.getElementById('wifiSSID').value.trim();
                const password = document.getElementById('wifiPassword').value.trim();
                const encryption = document.getElementById('wifiEncryption').value;
                if (!ssid) return '';
                return `WIFI:T:${encryption};S:${ssid};P:${password};;`;
            }

            case 'phone': {
                const phone = document.getElementById('phoneInput').value.trim();
                if (!phone) return '';
                return `tel:${phone}`;
            }

            default:
                return '';
        }
    }

    // ===== Correction Level Map =====
    function getCorrectionLevel() {
        const levels = {
            'L': QRCode.CorrectLevel.L,
            'M': QRCode.CorrectLevel.M,
            'Q': QRCode.CorrectLevel.Q,
            'H': QRCode.CorrectLevel.H
        };
        return levels[currentCorrection] || QRCode.CorrectLevel.M;
    }

    // ===== Generate QR Code =====
    generateBtn.addEventListener('click', () => {
        const data = getQRData();

        if (!data) {
            // Shake the input area
            const activeInput = document.querySelector('.input-group.active');
            activeInput.classList.add('shake');
            setTimeout(() => activeInput.classList.remove('shake'), 500);
            showToast('⚠️ Veuillez saisir du contenu !', true);
            return;
        }

        const size = parseInt(sizeRange.value);

        // Clear previous QR code
        qrCodeDiv.innerHTML = '';

        // Generate new QR code
        try {
            qrInstance = new QRCode(qrCodeDiv, {
                text: data,
                width: size,
                height: size,
                colorDark: fgColor.value,
                colorLight: bgColor.value,
                correctLevel: getCorrectionLevel()
            });

            // Show result
            qrPlaceholder.classList.add('hidden');
            qrResult.classList.remove('hidden');
            downloadActions.classList.remove('hidden');

            showToast('✅ QR code généré avec succès !');
        } catch (error) {
            showToast('❌ Erreur lors de la génération', true);
            console.error('QR Generation Error:', error);
        }
    });

    // ===== Download PNG =====
    downloadPNG.addEventListener('click', () => {
        const canvas = qrCodeDiv.querySelector('canvas');
        const img = qrCodeDiv.querySelector('img');

        if (canvas) {
            downloadFromCanvas(canvas);
        } else if (img) {
            // Convert img to canvas for download
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = img.naturalWidth || img.width;
            tempCanvas.height = img.naturalHeight || img.height;
            const ctx = tempCanvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            downloadFromCanvas(tempCanvas);
        }
    });

    function downloadFromCanvas(canvas) {
        const link = document.createElement('a');
        link.download = `qrcode-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast('📥 Image téléchargée !');
    }

    // ===== Copy to Clipboard =====
    copyBtn.addEventListener('click', async () => {
        const canvas = qrCodeDiv.querySelector('canvas');
        const img = qrCodeDiv.querySelector('img');

        let targetCanvas = canvas;

        if (!targetCanvas && img) {
            targetCanvas = document.createElement('canvas');
            targetCanvas.width = img.naturalWidth || img.width;
            targetCanvas.height = img.naturalHeight || img.height;
            const ctx = targetCanvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
        }

        if (targetCanvas) {
            try {
                const blob = await new Promise(resolve =>
                    targetCanvas.toBlob(resolve, 'image/png')
                );
                await navigator.clipboard.write([
                    new ClipboardItem({ 'image/png': blob })
                ]);
                showToast('📋 Copié dans le presse-papiers !');
            } catch (err) {
                // Fallback: copy data URL
                const dataUrl = targetCanvas.toDataURL('image/png');
                try {
                    await navigator.clipboard.writeText(dataUrl);
                    showToast('📋 Lien de l\'image copié !');
                } catch (err2) {
                    showToast('❌ Impossible de copier', true);
                }
            }
        }
    });

    // ===== Toast Notification =====
    let toastTimeout;
    function showToast(message, isError = false) {
        clearTimeout(toastTimeout);
        toastMessage.textContent = message;
        toast.classList.remove('hidden');

        // Trigger reflow for animation
        toast.offsetHeight;
        toast.classList.add('show');

        toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.classList.add('hidden'), 300);
        }, 2500);
    }

    // ===== Enter Key Support =====
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            const activeElement = document.activeElement;
            if (activeElement.tagName === 'INPUT') {
                e.preventDefault();
                generateBtn.click();
            }
        }
    });
});
