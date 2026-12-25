(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml, driveImgUrl } = Helpers;

  // =========================================================================
  // 8C. ADMIN PROJECT SETTINGS (VILLAGE INFO, BANK ACCOUNT, QR CODE, POLICY)
  // =========================================================================
  async function renderSettings(container, user) {
    if (user.role !== 'admin') {
      container.innerHTML = UI.errorStateHtml('หน้าตั้งค่าโครงการสงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น');
      UI.refreshIcons();
      return;
    }

    const { settings: st } = await API.get('/api/settings');
    App.setSettings(st || {});
    let newQrDataUrl = '';

    container.innerHTML = `
      <form id="settings-form" style="display:flex;flex-direction:column;gap:20px">
        <div class="section-header" style="margin-bottom:0">
          <div>
            <h3>ตั้งค่าข้อมูลโครงการและช่องทางรับชำระเงิน</h3>
            <p>ข้อมูลที่บันทึกจะแสดงผลทันทีทั้งบนแถบเมนู หน้าเข้าสู่ระบบ และหน้าชำระค่าส่วนกลางของลูกบ้าน</p>
          </div>
          <button type="submit" id="settings-save-btn" class="btn btn-primary">
            <i data-lucide="save"></i><span>บันทึกการตั้งค่าทั้งหมด</span>
          </button>
        </div>

        <div class="dashboard-grid-equal" style="margin-bottom:0">
          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="building-2"></i>ข้อมูลหมู่บ้านและสำนักงานนิติบุคคล</h4>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
              <div class="form-group">
                <label>ชื่อโครงการหมู่บ้าน (ภาษาไทย) *</label>
                <input name="village_name" required value="${esc(st.village_name || '')}" placeholder="เช่น หมู่บ้าน เดอะ แกรนด์ เฮอริเทจ" />
              </div>
              <div class="form-group">
                <label>ชื่อแบรนด์โครงการ (ภาษาอังกฤษ)</label>
                <input name="village_brand" value="${esc(st.village_brand || '')}" placeholder="เช่น THE GRAND HERITAGE" />
              </div>
              <div class="form-group">
                <label>ที่อยู่โครงการ</label>
                <textarea name="village_address" rows="2">${esc(st.village_address || '')}</textarea>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>เบอร์โทรสำนักงานนิติบุคคล</label>
                  <input name="office_phone" value="${esc(st.office_phone || '')}" />
                </div>
                <div class="form-group">
                  <label>เบอร์ฉุกเฉินป้อม รปภ. (24 ชม.)</label>
                  <input name="security_phone" value="${esc(st.security_phone || '')}" />
                </div>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>อีเมลติดต่อนิติบุคคล</label>
                  <input type="email" name="office_email" value="${esc(st.office_email || '')}" />
                </div>
                <div class="form-group">
                  <label>เวลาทำการนิติบุคคล</label>
                  <input name="office_hours" value="${esc(st.office_hours || '')}" />
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="qr-code"></i>บัญชีธนาคาร & QR Code รับชำระค่าส่วนกลาง</h4>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
              <div class="form-group">
                <label>ชื่อธนาคาร *</label>
                <input name="bank_name" required value="${esc(st.bank_name || '')}" placeholder="เช่น ธนาคารกสิกรไทย (KBANK)" />
              </div>
              <div class="form-group">
                <label>ชื่อบัญชีนิติบุคคล *</label>
                <input name="bank_account_name" required value="${esc(st.bank_account_name || '')}" />
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>เลขที่บัญชีธนาคาร *</label>
                  <input name="bank_account_no" required value="${esc(st.bank_account_no || '')}" placeholder="xxx-x-xxxxx-x" />
                </div>
                <div class="form-group">
                  <label>หมายเลขพร้อมเพย์ (PromptPay)</label>
                  <input name="promptpay_id" value="${esc(st.promptpay_id || '')}" placeholder="เลขประจำตัวผู้เสียภาษี / เบอร์โทร" />
                </div>
              </div>
              <div class="form-group">
                <label>อัปโหลดรูปภาพ QR Code รับชำระเงิน (JPG / PNG)</label>
                <input type="file" id="qr-file-input" accept="image/*" />
                <div style="margin-top:10px;display:flex;align-items:center;gap:14px">
                  <img id="qr-preview-img" src="${esc(driveImgUrl(st.qr_code_url, 600))}" referrerpolicy="no-referrer" alt="QR Code Preview" class="${st.qr_code_url ? '' : 'hidden'}" style="width:110px;height:110px;object-fit:contain;border-radius:10px;border:1px solid var(--border);background:#fff;padding:4px" />
                  <span id="qr-status-text" style="font-size:12.5px;color:var(--text-muted)">${st.qr_code_url ? 'มีรูป QR Code ใช้งานอยู่ในระบบแล้ว (เลือกไฟล์ใหม่เพื่อเปลี่ยน)' : 'ยังไม่ได้อัปโหลดรูป QR Code'}</span>
                </div>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label>ชื่อ/ตำแหน่งผู้รับเงินบนใบเสร็จ</label>
                  <input name="receiver_name" value="${esc(st.receiver_name || 'ผู้จัดการนิติบุคคลหมู่บ้านจัดสรร')}" />
                </div>
                <div class="form-group">
                  <label>อัปโหลดรูปลายเซ็น (PNG / JPG)</label>
                  <input type="file" id="sig-file-input" accept="image/*" />
                </div>
              </div>
              <div class="form-group">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <label>หรือเซ็นลายเซ็นอิเล็กทรอนิกส์สดบนหน้าจอ (รองรับเมาส์ / ปากกา / มือถือ)</label>
                  <button type="button" id="sig-clear-btn" class="btn btn-outline btn-sm">ล้างลายเซ็น</button>
                </div>
                <div class="sig-pad-wrap">
                  <canvas id="sig-pad-canvas" width="440" height="130" class="sig-pad-canvas"></canvas>
                  <span id="sig-pad-placeholder" class="sig-pad-placeholder">เซ็นชื่อที่นี่ด้วยเมาส์ ปากกา หรือนิ้วมือ...</span>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:14px">
                <img id="sig-preview-img" src="${esc(driveImgUrl(st.signature_url, 600))}" referrerpolicy="no-referrer" alt="Signature Preview" class="${st.signature_url ? '' : 'hidden'}" style="height:54px;max-width:170px;object-fit:contain;border-radius:8px;border:1px solid var(--border);background:#fff;padding:4px" />
                <span id="sig-status-text" style="font-size:12.5px;color:var(--text-muted)">${st.signature_url ? 'มีลายเซ็นอิเล็กทรอนิกส์ใช้งานอยู่บนใบเสร็จแล้ว (เซ็นใหม่หรืออัปโหลดไฟล์เพื่อเปลี่ยน)' : 'ยังไม่ได้ตั้งค่าลายเซ็นอิเล็กทรอนิกส์'}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h4 class="card-title"><i data-lucide="sliders"></i>นโยบาย การแจ้งเตือนอีเมล และ PDPA</h4>
            <button type="button" id="test-email-btn" class="btn btn-outline btn-sm">
              <i data-lucide="mail"></i><span>ส่งอีเมลทดสอบ</span>
            </button>
          </div>
          <div class="card-body">
            <div class="form-grid-2" style="grid-template-columns:repeat(2,minmax(0,1fr))">
              <div class="form-group">
                <label>แจ้งเตือนลูกบ้านทางอีเมลอัตโนมัติ (Google MailApp)</label>
                <select name="email_notifications_enabled">
                  <option value="true" ${st.email_notifications_enabled !== 'false' ? 'selected' : ''}>เปิดใช้งาน (แจ้งใบแจ้งหนี้, พัสดุ, งานซ่อม, จองพื้นที่, ประกาศ)</option>
                  <option value="false" ${st.email_notifications_enabled === 'false' ? 'selected' : ''}>ปิดชั่วคราว</option>
                </select>
              </div>
              <div class="form-group">
                <label>อัตราค่าส่วนกลางมาตรฐาน (บาท / ตร.ว.)</label>
                <input type="number" name="default_fee_per_sqw" min="0" value="${esc(st.default_fee_per_sqw || '50')}" />
              </div>
              <div class="form-group">
                <label>วันที่ครบกำหนดชำระของทุกเดือน</label>
                <input type="number" name="default_due_day" min="1" max="28" value="${esc(st.default_due_day || '20')}" />
              </div>
              <div class="form-group">
                <label>อายุจัดเก็บข้อมูลผู้มาติดต่อตาม PDPA (วัน)</label>
                <input type="number" name="visitor_retention_days" min="30" max="365" value="${esc(st.visitor_retention_days || '90')}" />
              </div>
              <div class="form-group">
                <label>แจ้งเตือนลูกบ้านผ่าน LINE OA (Messaging API)</label>
                <select name="line_notifications_enabled">
                  <option value="false" ${st.line_notifications_enabled !== 'true' ? 'selected' : ''}>ปิดใช้งาน</option>
                  <option value="true" ${st.line_notifications_enabled === 'true' ? 'selected' : ''}>เปิดใช้งาน (ส่งแจ้งเตือนเมื่อมีพัสดุ/อนุมัติใบเสร็จ)</option>
                </select>
              </div>
            </div>
            <div class="form-group" style="margin-top:14px">
              <label>LINE Channel Access Token (Long-lived — สำหรับ LINE OA Messaging API)</label>
              <input type="password" name="line_channel_token" value="${esc(st.line_channel_token || '')}" placeholder="วาง Channel Access Token จาก LINE Developers Console (เว้นว่างหากยังไม่ใช้)" autocomplete="off" />
            </div>
          </div>
        </div>
      </form>
    `;
    UI.refreshIcons();

    const qrInput = document.getElementById('qr-file-input');
    const qrImg = document.getElementById('qr-preview-img');
    const qrText = document.getElementById('qr-status-text');
    const sigInput = document.getElementById('sig-file-input');
    const sigImg = document.getElementById('sig-preview-img');
    const sigText = document.getElementById('sig-status-text');
    const sigCanvas = document.getElementById('sig-pad-canvas');
    const sigPlaceholder = document.getElementById('sig-pad-placeholder');
    const sigClearBtn = document.getElementById('sig-clear-btn');
    const saveBtn = document.getElementById('settings-save-btn');
    let newSigDataUrl = '';

    // Interactive E-Signature Pad (transparent PNG, blue ballpoint ink)
    if (sigCanvas) {
      const ctx = sigCanvas.getContext('2d');
      ctx.strokeStyle = '#1B4F9C';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      let drawing = false;
      let hasDrawn = false;

      const getPos = (ev) => {
        const rect = sigCanvas.getBoundingClientRect();
        return {
          x: (ev.clientX - rect.left) * (sigCanvas.width / rect.width),
          y: (ev.clientY - rect.top) * (sigCanvas.height / rect.height)
        };
      };

      sigCanvas.addEventListener('pointerdown', (ev) => {
        drawing = true;
        sigCanvas.setPointerCapture(ev.pointerId);
        const p = getPos(ev);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        if (sigPlaceholder) sigPlaceholder.classList.add('hidden');
      });

      sigCanvas.addEventListener('pointermove', (ev) => {
        if (!drawing) return;
        const p = getPos(ev);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        hasDrawn = true;
      });

      const finishStroke = () => {
        if (!drawing) return;
        drawing = false;
        if (hasDrawn) {
          newSigDataUrl = sigCanvas.toDataURL('image/png');
          sigImg.src = newSigDataUrl;
          sigImg.classList.remove('hidden');
          sigText.textContent = 'พร้อมบันทึกลายเซ็นอิเล็กทรอนิกส์ใหม่เมื่อกดบันทึก';
        }
      };
      sigCanvas.addEventListener('pointerup', finishStroke);
      sigCanvas.addEventListener('pointercancel', finishStroke);

      sigClearBtn.addEventListener('click', () => {
        ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
        hasDrawn = false;
        newSigDataUrl = '';
        if (sigPlaceholder) sigPlaceholder.classList.remove('hidden');
        if (st.signature_url) {
          sigImg.src = st.signature_url;
          sigText.textContent = 'ล้างกระดานแล้ว (คงใช้ลายเซ็นเดิมจนกว่าจะเซ็นใหม่)';
        } else {
          sigImg.classList.add('hidden');
          sigText.textContent = 'ล้างกระดานลายเซ็นแล้ว';
        }
      });
    }

    qrInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) { newQrDataUrl = ''; return; }
      try {
        newQrDataUrl = await compressImageFile(file, 800, 0.9);
        qrImg.src = newQrDataUrl;
        qrImg.classList.remove('hidden');
        qrText.textContent = 'พร้อมอัปโหลด QR Code ใหม่เมื่อกดบันทึก';
      } catch (err) {
        newQrDataUrl = '';
        UI.toast(err.message, 'error');
      }
    });

    sigInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) { newSigDataUrl = ''; return; }
      try {
        if (file.type === 'image/png') {
          newSigDataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ PNG ได้'));
            r.readAsDataURL(file);
          });
        } else {
          newSigDataUrl = await compressImageFile(file, 500, 0.92);
        }
        sigImg.src = newSigDataUrl;
        sigImg.classList.remove('hidden');
        sigText.textContent = 'พร้อมอัปโหลดรูปลายเซ็นใหม่เมื่อกดบันทึก';
      } catch (err) {
        newSigDataUrl = '';
        UI.toast(err.message, 'error');
      }
    });

    const testEmailBtn = document.getElementById('test-email-btn');
    if (testEmailBtn) {
      testEmailBtn.addEventListener('click', async () => {
        await UI.promptDialog({
          title: 'ส่งอีเมลทดสอบระบบ',
          message: 'ระบุอีเมลปลายทางเพื่อทดสอบการเชื่อมต่อ Google MailApp',
          defaultValue: user.email || '',
          placeholder: 'example@domain.com',
          confirmText: 'ส่งอีเมลทดสอบ',
          loadingText: 'กำลังส่งอีเมลทดสอบ...',
          variant: 'gold',
          icon: 'mail',
          inputType: 'email',
          onConfirm: async (target) => {
            if (!target || !target.trim()) return;
            try {
              const res = await API.post('/api/settings/test-email', { email: target.trim() });
              UI.toast(res.message, 'success');
            } catch (err) {
              UI.toast(err.message, 'error');
            }
          }
        });
      });
    }

    document.getElementById('settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span>กำลังบันทึกการตั้งค่า...</span>';
      const fd = Object.fromEntries(new FormData(e.target).entries());
      if (newQrDataUrl) fd.qr_code_data_url = newQrDataUrl;
      if (newSigDataUrl) fd.signature_data_url = newSigDataUrl;
      try {
        const res = await API.put('/api/settings', fd);
        App.setSettings(res.settings);
        UI.toast(res.message, 'success');
        newQrDataUrl = '';
        newSigDataUrl = '';
        renderSettings(container, user);
      } catch (err) {
        UI.toast(err.message, 'error');
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<i data-lucide="save"></i><span>บันทึกการตั้งค่าทั้งหมด</span>';
        UI.refreshIcons();
      }
    });
  }


  Object.assign(window.Views, { renderSettings });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('settings', renderSettings);
    
  });
})();
