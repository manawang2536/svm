// Reusable Live Camera + Photo + Manual QR Code Scanner (Native BarcodeDetector + jsQR fallback)
const QrScanner = (() => {
  let activeStream = null;
  let rafId = null;
  let jsQrPromise = null;

  function ensureJsQr() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (jsQrPromise) return jsQrPromise;
    jsQrPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
      s.onload = () => resolve(window.jsQR || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
    return jsQrPromise;
  }

  function stopCamera() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (activeStream) {
      activeStream.getTracks().forEach(t => { try { t.stop(); } catch {} });
      activeStream = null;
    }
  }

  async function decodeCanvasOrVideo(source, canvas, ctx, detector) {
    if (detector) {
      try {
        const codes = await detector.detect(source);
        if (codes && codes.length && codes[0].rawValue) return codes[0].rawValue;
      } catch {}
    }
    const jsQR = window.jsQR;
    if (jsQR) {
      const w = source.videoWidth || source.naturalWidth || source.width;
      const h = source.videoHeight || source.naturalHeight || source.height;
      if (w && h) {
        const scale = Math.min(1, 640 / w);
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const res = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'dontInvert' });
        if (res && res.data) return res.data;
      }
    }
    return '';
  }

  function open({ title = 'สแกน QR Code บัตรผ่าน', subtitle = 'หันกล้องไปที่ QR Code บัตรผ่านผู้มาติดต่อ', onDetect }) {
    stopCamera();
    let handled = false;

    const finish = (rawValue) => {
      if (handled || !rawValue) return;
      handled = true;
      stopCamera();
      UI.closeModal();
      if (typeof onDetect === 'function') onDetect(String(rawValue).trim());
    };

    UI.openModal({
      title,
      subtitle,
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:14px">
          <div id="qr-video-wrap" style="position:relative;border-radius:14px;overflow:hidden;background:#0F1E31;min-height:240px;display:flex;align-items:center;justify-content:center;border:2px solid var(--navy)">
            <video id="qr-video" playsinline muted style="width:100%;max-height:320px;object-fit:cover;display:block"></video>
            <div style="position:absolute;inset:0;pointer-events:none;display:flex;align-items:center;justify-content:center">
              <div style="width:190px;height:190px;border:3px solid var(--gold);border-radius:16px;box-shadow:0 0 0 9999px rgba(15,30,49,0.45)"></div>
            </div>
            <div id="qr-cam-status" style="position:absolute;bottom:10px;left:10px;right:10px;text-align:center;color:#fff;font-size:13px;background:rgba(15,30,49,0.78);padding:6px 10px;border-radius:8px">
              กำลังเปิดกล้องสแกน QR Code...
            </div>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <input type="file" id="qr-file-input" accept="image/*" capture="environment" class="hidden" />
            <button type="button" id="qr-file-btn" class="btn btn-outline" style="flex:1;justify-content:center">
              <i data-lucide="image"></i><span>เลือกรูป / ถ่ายรูป QR</span>
            </button>
          </div>

          <form id="qr-manual-form" style="display:flex;gap:8px;align-items:center;padding-top:10px;border-top:1px solid var(--border)">
            <input type="text" id="qr-manual-input" placeholder="หรือกรอกรหัสบัตรผ่าน เช่น VP-1214-02" style="flex:1;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:14px" />
            <button type="submit" class="btn btn-primary">ตรวจสอบรหัส</button>
          </form>
        </div>
      `,
      onMount: async (body) => {
        const video = body.querySelector('#qr-video');
        const statusEl = body.querySelector('#qr-cam-status');
        const fileInput = body.querySelector('#qr-file-input');
        const fileBtn = body.querySelector('#qr-file-btn');
        const manualForm = body.querySelector('#qr-manual-form');
        const manualInput = body.querySelector('#qr-manual-input');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        // Clean up camera whenever modal closes
        const overlay = document.getElementById('modal-overlay');
        const mo = new MutationObserver(() => {
          if (overlay && overlay.classList.contains('hidden')) {
            stopCamera();
            mo.disconnect();
          }
        });
        if (overlay) mo.observe(overlay, { attributes: true, attributeFilter: ['class'] });

        let detector = null;
        if ('BarcodeDetector' in window) {
          try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch { detector = null; }
        }
        if (!detector) await ensureJsQr();

        // Manual pass code submit
        manualForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = (manualInput.value || '').trim();
          if (!val) return UI.toast('กรุณากรอกรหัสบัตรผ่านก่อนครับ', 'error');
          finish(val);
        });

        // Scan from image file
        fileBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          statusEl.textContent = 'กำลังอ่าน QR Code จากรูปภาพ...';
          if (!detector) await ensureJsQr();
          const img = new Image();
          img.onload = async () => {
            const val = await decodeCanvasOrVideo(img, canvas, ctx, detector);
            if (val) finish(val);
            else {
              statusEl.textContent = 'ไม่พบ QR Code ในรูปภาพนี้ กรุณาลองใหม่หรือกรอกรหัสบัตรผ่าน';
              UI.toast('ไม่พบ QR Code ในรูปภาพนี้', 'error');
            }
          };
          img.src = URL.createObjectURL(file);
          fileInput.value = '';
        });

        // Start live rear camera
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          statusEl.textContent = 'เบราว์เซอร์ไม่รองรับกล้องสด — ใช้ปุ่มเลือกรูป QR หรือกรอกรหัสด้านล่างแทนได้ครับ';
          return;
        }
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false
          });
          video.srcObject = activeStream;
          await video.play();
          statusEl.textContent = 'เล็งกรอบสีทองไปที่ QR Code บัตรผ่าน';

          let lastTick = 0;
          const scanLoop = async (ts) => {
            if (handled || !activeStream) return;
            if (ts - lastTick > 180 && video.readyState >= 2) {
              lastTick = ts;
              const val = await decodeCanvasOrVideo(video, canvas, ctx, detector);
              if (val) return finish(val);
            }
            rafId = requestAnimationFrame(scanLoop);
          };
          rafId = requestAnimationFrame(scanLoop);
        } catch (err) {
          statusEl.textContent = 'ไม่สามารถเปิดกล้องได้ — กรุณาใช้ปุ่ม "เลือกรูป / ถ่ายรูป QR" หรือกรอกรหัสบัตรผ่านด้านล่าง';
        }
      }
    });
  }

  return { open, stopCamera };
})();

window.QrScanner = QrScanner;
