(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml, driveImgUrl, driveViewUrl } = Helpers;

  // =========================================================================
  // ZERO-TYPING SMART GATE MODE (FOR SECURITY ROLE — แตะ & ถ่ายรูป ไม่ต้องพิมพ์!)
  // =========================================================================
  let gateState = {
    activeTab: 'entry', // 'entry' | 'inside' | 'pre'
    selectedUnitId: '',
    selectedPurpose: 'เยี่ยมญาติ / พบเจ้าของบ้าน',
    visitorName: '',
    vehiclePlate: '',
    platePhotoDataUrl: '',
    idScanned: false
  };

  const GATE_PURPOSES = [
    { value: 'เยี่ยมญาติ / พบเจ้าของบ้าน', label: 'เยี่ยมญาติ / พบเจ้าของ', icon: 'home' },
    { value: 'ส่งสินค้า / เฟอร์นิเจอร์', label: 'ส่งของ / พัสดุ', icon: 'package' },
    { value: 'ส่งอาหาร / เดลิเวอรี', label: 'ส่งอาหาร / ไรเดอร์', icon: 'bike' },
    { value: 'ช่างซ่อม / ผู้รับเหมา', label: 'ช่างซ่อม / ผู้รับเหมา', icon: 'wrench' },
    { value: 'ติดต่อธุระส่วนตัว', label: 'ติดต่อธุระอื่นๆ', icon: 'clipboard-list' }
  ];

  async function renderSecurityGateMode(container, user) {
    const [{ units }, { visitors }] = await Promise.all([
      API.get('/api/units'),
      API.get('/api/visitors?status=all')
    ]);

    const insideList = visitors.filter(v => v.status === 'checked_in');
    const preList = visitors.filter(v => v.status === 'pre_approved');

    container.innerHTML = `
      <div style="margin-bottom:14px">
        <button type="button" id="gate-scan-qr-btn" class="btn btn-gold" style="width:100%;min-height:58px;font-size:17px;font-weight:700;justify-content:center;border-radius:14px;box-shadow:var(--shadow-sm)">
          <i data-lucide="qr-code"></i><span>📷 สแกน QR Code บัตรผ่าน (Check-In / Check-Out)</span>
        </button>
      </div>
      <div class="gate-tabs">
        <button type="button" class="gate-tab-btn ${gateState.activeTab === 'entry' ? 'active' : ''}" data-gate-tab="entry">
          <i data-lucide="camera"></i>
          <span>บันทึกรถเข้า (ไม่ต้องพิมพ์)</span>
          <span class="gate-count">แตะ & ถ่ายรูป</span>
        </button>
        <button type="button" class="gate-tab-btn ${gateState.activeTab === 'inside' ? 'active' : ''}" data-gate-tab="inside">
          <i data-lucide="car"></i>
          <span>รถอยู่ในโครงการ</span>
          <span class="gate-count">${insideList.length} คัน</span>
        </button>
        <button type="button" class="gate-tab-btn ${gateState.activeTab === 'pre' ? 'active' : ''}" data-gate-tab="pre">
          <i data-lucide="user-check"></i>
          <span>ลงทะเบียนล่วงหน้า</span>
          <span class="gate-count">${preList.length} ราย</span>
        </button>
      </div>
      <div id="gate-tab-body"></div>
    `;

    document.getElementById('gate-scan-qr-btn').addEventListener('click', () => openQrScanModal());

    container.querySelectorAll('[data-gate-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        gateState.activeTab = btn.dataset.gateTab;
        renderSecurityGateMode(container, user);
      });
    });

    const body = document.getElementById('gate-tab-body');

    if (gateState.activeTab === 'entry') {
      renderGateEntryWizard(body, units, container, user);
    } else if (gateState.activeTab === 'inside') {
      body.innerHTML = insideList.length === 0
        ? `<div class="card">${UI.emptyStateHtml({ icon: 'shield-check', title: 'ไม่มีรถผู้มาติดต่อค้างในโครงการ', message: 'รถทุกคันออกจากโครงการเรียบร้อยแล้ว' })}</div>`
        : `<div class="gate-cards-grid">
            ${insideList.map(v => `
              <div class="gate-visitor-card">
                <div class="gate-visitor-top">
                  <div>
                    <div class="gate-plate-big">${esc(v.vehicle_plate || '-')}</div>
                    <div style="font-size:15px;font-weight:600;color:var(--text-secondary);margin-top:4px">${esc(v.visitor_name)}</div>
                    <div style="font-size:13px;color:var(--text-muted)">${esc(v.pass_code)} • ${esc(v.purpose)} • เข้า ${UI.formatDateTime(v.check_in_at)}</div>
                  </div>
                  <div class="gate-unit-pill">บ้าน ${esc(v.unit_number)}</div>
                </div>
                <div>
                  ${v.resident_stamped
                    ? UI.badge('success', `✅ เจ้าของบ้านสแกนประทับตราแล้ว (${UI.formatDateTime(v.resident_stamped_at)})`)
                    : UI.badge('warning', '⏳ รอเจ้าของบ้านปลายทางสแกนประทับตรา (E-Stamp)')}
                </div>
                ${v.plate_photo_url ? `<img src="${esc(driveImgUrl(v.plate_photo_url, 600))}" referrerpolicy="no-referrer" alt="รูปป้ายทะเบียน" style="width:100%;max-height:150px;object-fit:cover;border-radius:10px;border:1px solid var(--border);cursor:pointer" onclick="Views.openPlatePhotoModal('${esc(v.plate_photo_url)}', '${esc(v.vehicle_plate)}')" />` : ''}
                <div style="display:grid;grid-template-columns:auto 1fr;gap:8px">
                  <button type="button" class="btn btn-outline" style="min-height:52px" onclick='Views.openVisitorPassModal(${JSON.stringify(v).replace(/'/g, "&#39;")})'>
                    <i data-lucide="qr-code"></i><span>QR</span>
                  </button>
                  <button type="button" class="btn btn-success gate-action-big" onclick="Views.visitorCheckOut('${esc(v.id)}')">
                    <i data-lucide="log-out"></i><span>รถออกแล้ว (Check-Out)</span>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>`;
    } else {
      body.innerHTML = preList.length === 0
        ? `<div class="card">${UI.emptyStateHtml({ icon: 'user-check', title: 'ไม่มีรายการลงทะเบียนล่วงหน้า', message: 'เมื่อลูกบ้านแจ้งแขกล่วงหน้า รายการจะแสดงที่นี่' })}</div>`
        : `<div class="gate-cards-grid">
            ${preList.map(v => `
              <div class="gate-visitor-card">
                <div class="gate-visitor-top">
                  <div>
                    <div class="gate-plate-big">${esc(v.visitor_name)}</div>
                    <div style="font-size:15px;font-weight:600;color:var(--navy);margin-top:4px">ทะเบียน: ${esc(v.vehicle_plate || '-')}</div>
                    <div style="font-size:13px;color:var(--text-muted)">รหัส ${esc(v.pass_code)} • ${esc(v.purpose)}</div>
                  </div>
                  <div class="gate-unit-pill">บ้าน ${esc(v.unit_number)}</div>
                </div>
                <button type="button" class="btn btn-primary gate-action-big" onclick="Views.visitorCheckIn('${esc(v.id)}')">
                  <i data-lucide="log-in"></i><span>รถมาถึงแล้ว — เปิดไม้กั้น (Check-In)</span>
                </button>
              </div>
            `).join('')}
          </div>`;
    }

    UI.refreshIcons();
  }

  function renderGateEntryWizard(body, units, mainContainer, user) {
    body.innerHTML = `
      <div class="gate-step-box">
        <h4 class="gate-step-title"><span class="gate-step-num">1</span>แตะเลือกบ้านเลขที่ปลายทาง</h4>
        <div class="unit-tile-grid">
          ${units.map(u => `
            <button type="button" class="unit-tile ${String(gateState.selectedUnitId) === String(u.id) ? 'selected' : ''}" data-pick-unit="${esc(u.id)}">
              <strong>${esc(u.unit_number)}</strong>
              <span>${esc(u.zone || 'บ้านเลขที่')}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="gate-step-box">
        <h4 class="gate-step-title"><span class="gate-step-num">2</span>แตะเลือกวัตถุประสงค์</h4>
        <div class="purpose-tile-grid">
          ${GATE_PURPOSES.map(p => `
            <button type="button" class="purpose-tile ${gateState.selectedPurpose === p.value ? 'selected' : ''}" data-pick-purpose="${esc(p.value)}">
              <i data-lucide="${p.icon}"></i>
              <span>${esc(p.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="gate-step-box">
        <h4 class="gate-step-title"><span class="gate-step-num">3</span>ถ่ายรูปบัตร & ป้ายทะเบียน (AI อ่านและกรอกให้เองอัตโนมัติ)</h4>
        <div class="camera-grid">
          <div class="camera-card ${gateState.idScanned ? 'scanned' : ''}" id="cam-card-id">
            <input type="file" id="cam-id-input" accept="image/*" capture="environment" class="hidden" />
            <button type="button" id="cam-id-btn" class="camera-trigger-btn">
              <i data-lucide="credit-card"></i><span>📷 ถ่ายรูปบัตร (อ่านชื่อเอง)</span>
            </button>
            <div id="cam-id-status" style="font-size:13px;color:var(--text-muted)">
              ${gateState.idScanned ? UI.badge('success', 'อ่านชื่อสำเร็จ • ไม่เก็บรูปบัตร (PDPA)') : 'ระบบอ่านเฉพาะชื่อ-สกุล ไม่เก็บเลข 13 หลักและไม่เก็บรูปบัตร'}
            </div>
          </div>

          <div class="camera-card ${gateState.platePhotoDataUrl ? 'scanned' : ''}" id="cam-card-plate">
            <input type="file" id="cam-plate-input" accept="image/*" capture="environment" class="hidden" />
            <button type="button" id="cam-plate-btn" class="camera-trigger-btn gold">
              <i data-lucide="camera"></i><span>🚗 ถ่ายรูปป้ายทะเบียนรถ</span>
            </button>
            <img id="cam-plate-preview" src="${esc(gateState.platePhotoDataUrl)}" alt="ป้ายทะเบียน" class="plate-preview-img ${gateState.platePhotoDataUrl ? '' : 'hidden'}" />
            <div id="cam-plate-status" style="font-size:13px;color:var(--text-muted)">
              ${gateState.platePhotoDataUrl ? UI.badge('success', 'ถ่ายรูปป้ายทะเบียนแล้ว') : 'ถ่ายให้เห็นตัวอักษรและจังหวัดชัดเจน'}
            </div>
          </div>
        </div>
      </div>

      <div class="gate-step-box">
        <h4 class="gate-step-title"><span class="gate-step-num">4</span>ตรวจสอบข้อมูลที่ AI อ่านได้ แล้วกดบันทึก</h4>
        <div class="form-grid-2" style="margin-bottom:16px">
          <div class="form-group">
            <label>ชื่อผู้มาติดต่อ (AI เติมให้อัตโนมัติ)</label>
            <input type="text" id="gate-name-input" class="gate-big-input" value="${esc(gateState.visitorName)}" placeholder="ถ่ายรูปบัตรเพื่อเติมชื่ออัตโนมัติ" />
          </div>
          <div class="form-group">
            <label>ทะเบียนรถ (AI เติมให้อัตโนมัติ)</label>
            <input type="text" id="gate-plate-input" class="gate-big-input" value="${esc(gateState.vehiclePlate)}" placeholder="ถ่ายรูปป้ายทะเบียนเพื่อเติมอัตโนมัติ" />
          </div>
        </div>
        <button type="button" id="gate-submit-btn" class="btn btn-success gate-submit-btn">
          <i data-lucide="check-circle-2"></i><span>✅ บันทึกรถเข้าโครงการ (Check-In)</span>
        </button>
      </div>
    `;
    UI.refreshIcons();

    // Unit selection
    body.querySelectorAll('[data-pick-unit]').forEach(btn => {
      btn.addEventListener('click', () => {
        gateState.selectedUnitId = btn.dataset.pickUnit;
        body.querySelectorAll('[data-pick-unit]').forEach(b => b.classList.toggle('selected', b === btn));
      });
    });

    // Purpose selection
    body.querySelectorAll('[data-pick-purpose]').forEach(btn => {
      btn.addEventListener('click', () => {
        gateState.selectedPurpose = btn.dataset.pickPurpose;
        body.querySelectorAll('[data-pick-purpose]').forEach(b => b.classList.toggle('selected', b === btn));
      });
    });

    const nameInput = document.getElementById('gate-name-input');
    const plateInput = document.getElementById('gate-plate-input');
    nameInput.addEventListener('input', () => { gateState.visitorName = nameInput.value; });
    plateInput.addEventListener('input', () => { gateState.vehiclePlate = plateInput.value; });

    // Camera 1: ID Card -> AI OCR (Name ONLY, image discarded!)
    const idBtn = document.getElementById('cam-id-btn');
    const idFile = document.getElementById('cam-id-input');
    const idStatus = document.getElementById('cam-id-status');
    idBtn.addEventListener('click', () => idFile.click());
    idFile.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      idBtn.disabled = true;
      idStatus.innerHTML = '<span class="mini-spinner"></span> กำลังให้ AI อ่านชื่อจากบัตร (ไม่เก็บรูป)...';
      try {
        const dataUrl = await compressImageFile(file, 1000, 0.85);
        const res = await API.post('/api/ocr/scan', { type: 'id_card', image_data_url: dataUrl });
        if (res.visitor_name) {
          gateState.visitorName = res.visitor_name;
          gateState.idScanned = true;
          nameInput.value = res.visitor_name;
          document.getElementById('cam-card-id').classList.add('scanned');
          idStatus.innerHTML = UI.badge('success', `อ่านชื่อแล้ว: ${res.visitor_name} (ไม่เก็บรูปบัตร)`);
          UI.toast(res.message, 'success');
        } else {
          idStatus.innerHTML = UI.badge('warning', 'อ่านชื่อไม่ชัด กรุณาถ่ายใหม่ในที่สว่าง');
          UI.toast(res.message, 'info');
        }
      } catch (err) {
        idStatus.innerHTML = UI.badge('danger', err.message);
        UI.toast(err.message, 'error');
      } finally {
        idBtn.disabled = false;
        idFile.value = '';
      }
    });

    // Camera 2: License Plate -> AI OCR + keep plate thumbnail to store
    const plateBtn = document.getElementById('cam-plate-btn');
    const plateFile = document.getElementById('cam-plate-input');
    const plateImg = document.getElementById('cam-plate-preview');
    const plateStatus = document.getElementById('cam-plate-status');
    plateBtn.addEventListener('click', () => plateFile.click());
    plateFile.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      plateBtn.disabled = true;
      plateStatus.innerHTML = '<span class="mini-spinner"></span> กำลังให้ AI อ่านป้ายทะเบียนรถ...';
      try {
        const dataUrl = await compressImageFile(file, 900, 0.82);
        gateState.platePhotoDataUrl = dataUrl;
        plateImg.src = dataUrl;
        plateImg.classList.remove('hidden');
        document.getElementById('cam-card-plate').classList.add('scanned');

        const res = await API.post('/api/ocr/scan', { type: 'license_plate', image_data_url: dataUrl });
        if (res.vehicle_plate) {
          gateState.vehiclePlate = res.vehicle_plate;
          plateInput.value = res.vehicle_plate;
          plateStatus.innerHTML = UI.badge('success', `อ่านทะเบียนแล้ว: ${res.vehicle_plate}`);
          UI.toast(res.message, 'success');
        } else {
          plateStatus.innerHTML = UI.badge('warning', 'บันทึกรูปแล้ว (อ่านตัวอักษรไม่ชัด)');
        }
      } catch (err) {
        // Still keep the photo even if OCR API key isn't configured yet!
        plateStatus.innerHTML = UI.badge('warning', 'ถ่ายรูปทะเบียนแล้ว (' + err.message + ')');
        UI.toast('ถ่ายรูปป้ายทะเบียนแล้ว แต่ AI OCR ยังไม่พร้อม: ' + err.message, 'info');
      } finally {
        plateBtn.disabled = false;
        plateFile.value = '';
      }
    });

    // Giant Submit Check-In
    const submitBtn = document.getElementById('gate-submit-btn');
    submitBtn.addEventListener('click', async () => {
      if (!gateState.selectedUnitId) {
        UI.toast('กรุณาแตะเลือกบ้านเลขที่ในขั้นตอนที่ 1 ก่อนครับ', 'error');
        return;
      }
      const vName = (nameInput.value || '').trim() || 'ผู้มาติดต่อ (บันทึกด้วยภาพ)';
      const vPlate = (plateInput.value || '').trim() || '-';
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="mini-spinner"></span><span>กำลังบันทึกรถเข้าโครงการ...</span>';
      try {
        const res = await API.post('/api/visitors', {
          unit_id: gateState.selectedUnitId,
          visitor_name: vName,
          vehicle_plate: vPlate,
          purpose: gateState.selectedPurpose,
          plate_photo_data_url: gateState.platePhotoDataUrl || ''
        });
        UI.toast(res.message, 'success');
        // Reset wizard and switch to "รถอยู่ในโครงการ"
        gateState = {
          activeTab: 'inside',
          selectedUnitId: '',
          selectedPurpose: 'เยี่ยมญาติ / พบเจ้าของบ้าน',
          visitorName: '',
          vehiclePlate: '',
          platePhotoDataUrl: '',
          idScanned: false
        };
        await renderSecurityGateMode(mainContainer, user);
        if (res.visitor) openVisitorPassModal(res.visitor);
      } catch (err) {
        UI.toast(err.message, 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i data-lucide="check-circle-2"></i><span>✅ บันทึกรถเข้าโครงการ (Check-In)</span>';
        UI.refreshIcons();
      }
    });
  }

  // =========================================================================
  // STANDARD VISITOR TABLE VIEW (FOR ADMIN & RESIDENT)
  // =========================================================================
  async function renderVisitors(container, user, filters = { search: '', status: 'all', page: 1, pageSize: 10 }) {
    if (user.role === 'security') {
      return renderSecurityGateMode(container, user);
    }

    const qs = new URLSearchParams({ search: filters.search || '', status: filters.status || 'all' }).toString();
    const { visitors } = await API.get(`/api/visitors?${qs}`);
    const canGate = user.role !== 'resident';
    const pg = UI.paginate(visitors, filters.page || 1, filters.pageSize || 10);

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="vis-search" placeholder="ค้นหารหัสผ่าน, ชื่อผู้มาติดต่อ, ทะเบียนรถ..." value="${esc(filters.search)}" />
            </div>
            <select id="vis-status" class="filter-select">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>ทุกสถานะ</option>
              <option value="checked_in" ${filters.status === 'checked_in' ? 'selected' : ''}>อยู่ในโครงการ</option>
              <option value="pre_approved" ${filters.status === 'pre_approved' ? 'selected' : ''}>ลงทะเบียนล่วงหน้า</option>
              <option value="checked_out" ${filters.status === 'checked_out' ? 'selected' : ''}>ออกแล้ว</option>
            </select>
          </div>
          <div class="action-group">
            <button type="button" class="btn btn-gold" onclick="Views.openQrScanModal()">
              <i data-lucide="qr-code"></i><span>${user.role === 'resident' ? 'สแกน QR ประทับตราแขก (E-Stamp)' : 'สแกน QR บัตรผ่าน'}</span>
            </button>
            <button type="button" class="btn btn-primary" onclick="Views.openCreateVisitorModal()">
              <i data-lucide="user-plus"></i><span>${user.role === 'resident' ? 'ลงทะเบียนผู้มาติดต่อล่วงหน้า' : 'บันทึกผู้มาติดต่อเข้า'}</span>
            </button>
          </div>
        </div>
        <div class="card-body no-pad">
          ${visitors.length === 0
            ? UI.emptyStateHtml({ icon: 'shield', title: 'ไม่พบประวัติผู้มาติดต่อ' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>รหัส / ผู้มาติดต่อ</th>
                    <th>บ้านปลายทาง</th>
                    <th>ทะเบียนรถ / วัตถุประสงค์</th>
                    <th>เวลาเข้า - ออก</th>
                    <th>สถานะ / ประทับตราบ้าน</th>
                    <th>บัตรผ่าน / จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(v => `
                    <tr>
                      <td><span class="cell-primary">${esc(v.visitor_name)}</span><span class="cell-sub">${esc(v.pass_code)} • โทร ${esc(v.visitor_phone)}</span></td>
                      <td><span class="cell-primary">บ้าน ${esc(v.unit_number)}</span>${v.owner_name ? `<span class="cell-sub">${esc(v.owner_name)}</span>` : ''}</td>
                      <td><span>${esc(v.vehicle_plate)}</span><span class="cell-sub">${esc(v.purpose)}</span></td>
                      <td>
                        <span class="cell-sub">เข้า: ${UI.formatDateTime(v.check_in_at)}</span>
                        <span class="cell-sub">ออก: ${UI.formatDateTime(v.check_out_at)}</span>
                      </td>
                      <td>
                        ${UI.statusBadge(v.status)}
                        <div style="margin-top:4px">
                          ${v.resident_stamped
                            ? UI.badge('success', `ประทับตราแล้ว ✓`)
                            : (v.status !== 'checked_out' ? UI.badge('warning', 'รอเจ้าของบ้านสแกน') : '')}
                        </div>
                      </td>
                      <td>
                        <div class="action-group">
                          ${v.plate_photo_url ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openPlatePhotoModal('${esc(v.plate_photo_url)}', '${esc(v.vehicle_plate)}')"><i data-lucide="image"></i><span>รูปทะเบียน</span></button>` : ''}
                          ${v.status !== 'checked_out' ? `<button type="button" class="btn btn-outline btn-sm" onclick='Views.openVisitorPassModal(${JSON.stringify(v).replace(/'/g, "&#39;")})'><i data-lucide="qr-code"></i><span>บัตรผ่าน QR</span></button>` : ''}
                          ${user.role === 'resident' && v.status !== 'checked_out' && !v.resident_stamped
                            ? `<button type="button" class="btn btn-success btn-sm" onclick="Views.residentStampVisitor('${esc(v.id)}', '${esc(v.pass_code)}')"><i data-lucide="badge-check"></i><span>ประทับตรายืนยัน</span></button>`
                            : ''}
                          ${canGate ? (
                            v.status === 'pre_approved'
                              ? `<button type="button" class="btn btn-primary btn-sm" onclick="Views.visitorCheckIn('${esc(v.id)}')">Check-In</button>`
                              : v.status === 'checked_in'
                                ? `<button type="button" class="btn btn-success btn-sm" onclick="Views.visitorCheckOut('${esc(v.id)}')">Check-Out</button>`
                                : `<span class="cell-sub">เสร็จสิ้น</span>`
                          ) : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'vis-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    const trigger = (page = 1, pageSize = pg.pageSize) => renderVisitors(container, user, {
      search: document.getElementById('vis-search').value,
      status: document.getElementById('vis-status').value,
      page,
      pageSize
    });
    UI.bindPagination('vis-pg', (p, sz) => trigger(p, sz));
    document.getElementById('vis-status').addEventListener('change', () => trigger(1));
    let t;
    document.getElementById('vis-search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => trigger(1), 300); });
  }

  function openPlatePhotoModal(photoUrl, plate) {
    UI.openModal({
      title: `รูปถ่ายป้ายทะเบียน — ${plate || '-'}`,
      subtitle: 'จัดเก็บตามนโยบาย PDPA (ลบอัตโนมัติเมื่อครบ 90 วัน)',
      bodyHtml: `
        <div style="text-align:center;display:flex;flex-direction:column;gap:14px;align-items:center">
          <img src="${esc(driveImgUrl(photoUrl, 1200))}" referrerpolicy="no-referrer" alt="รูปป้ายทะเบียน" style="max-width:100%;max-height:60vh;border-radius:12px;border:1px solid var(--border)" />
          <div class="action-group">
            <a href="${esc(driveViewUrl(photoUrl))}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">เปิดรูปขนาดเต็ม</a>
            <button type="button" class="btn btn-primary btn-sm" onclick="UI.closeModal()">ปิด</button>
          </div>
        </div>
      `
    });
  }

  async function openCreateVisitorModal() {
    const user = App.getUser();
    const isResident = user.role === 'resident';
    const units = isResident ? [] : await fetchUnitsOptions();

    UI.openModal({
      title: isResident ? 'ลงทะเบียนผู้มาติดต่อล่วงหน้า (Pre-Approve)' : 'บันทึกผู้มาติดต่อเข้าโครงการ (Gate Check-In)',
      subtitle: isResident ? 'แจ้ง รปภ. ล่วงหน้าเพื่อให้ผู้มาติดต่อผ่านป้อมได้สะดวกรวดเร็ว' : 'บันทึกข้อมูลและทะเบียนรถเข้าโครงการ',
      bodyHtml: `
        <form id="vis-form" style="display:flex;flex-direction:column;gap:14px">
          ${!isResident ? `<div class="form-group"><label>บ้านปลายทาง *</label><select name="unit_id" required>${unitSelectHtml(units)}</select></div>` : ''}
          <div class="form-grid-2">
            <div class="form-group"><label>ชื่อผู้มาติดต่อ *</label><input name="visitor_name" required placeholder="ชื่อ-นามสกุล" /></div>
            <div class="form-group"><label>เบอร์โทรศัพท์</label><input name="visitor_phone" placeholder="08x-xxx-xxxx" /></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label>ทะเบียนรถ</label><input name="vehicle_plate" placeholder="เช่น 1กข 4567 กทม" /></div>
            <div class="form-group">
              <label>วัตถุประสงค์ *</label>
              <select name="purpose">
                <option value="เยี่ยมญาติ / พบเจ้าของบ้าน">เยี่ยมญาติ / พบเจ้าของบ้าน</option>
                <option value="ส่งสินค้า / เฟอร์นิเจอร์">ส่งสินค้า / เฟอร์นิเจอร์</option>
                <option value="ช่างซ่อม / ผู้รับเหมา">ช่างซ่อม / ผู้รับเหมา</option>
                <option value="ส่งอาหาร / เดลิเวอรี">ส่งอาหาร / เดลิเวอรี</option>
                <option value="ติดต่อธุระส่วนตัว">ติดต่อธุระส่วนตัว</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label>หมายเหตุ</label><input name="notes" placeholder="รายละเอียดเพิ่มเติม เช่น นัดเวลา 14:00 น." /></div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">${isResident ? 'ลงทะเบียนล่วงหน้า' : 'บันทึกเข้าโครงการ'}</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#vis-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = await API.post('/api/visitors', fd);
            UI.toast(res.message, 'success');
            UI.closeModal();
            App.reloadCurrentView();
          } catch (err) {
            UI.toast(err.message, 'error');
          }
        });
      }
    });
  }

  async function visitorCheckIn(id) {
    try {
      const res = await API.put(`/api/visitors/${id}/checkin`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }

  async function visitorCheckOut(id) {
    try {
      const res = await API.put(`/api/visitors/${id}/checkout`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }

  function openVisitorPassModal(v) {
    const st = App.getSettings();
    const village = st.village_name || 'หมู่บ้าน เดอะ แกรนด์ เฮอริเทจ';
    const qrPayload = `SVM-PASS|${v.pass_code}|UNIT:${v.unit_number}|NAME:${v.visitor_name}|PLATE:${v.vehicle_plate || '-'}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=6&data=${encodeURIComponent(qrPayload)}`;
    const shareText = `บัตรผ่านเข้าโครงการ ${village}\nรหัสผ่าน: ${v.pass_code}\nผู้มาติดต่อ: ${v.visitor_name}\nบ้านปลายทาง: ${v.unit_number}\nทะเบียนรถ: ${v.vehicle_plate || '-'}\nวัตถุประสงค์: ${v.purpose}\n(แสดงรหัสนี้ต่อเจ้าหน้าที่ รปภ. หน้าป้อม)`;

    UI.openModal({
      title: `บัตรผ่านผู้มาติดต่อ (E-Visitor Pass)`,
      subtitle: 'แสดง QR Code นี้ต่อเจ้าหน้าที่ รปภ. หน้าป้อมเพื่อความสะดวกรวดเร็ว',
      bodyHtml: `
        <div style="border:2px solid var(--navy);border-radius:16px;overflow:hidden;background:#fff;max-width:380px;margin:0 auto">
          <div style="background:var(--navy);color:#fff;padding:16px 18px;text-align:center;border-bottom:4px solid var(--gold)">
            <div style="font-size:11px;letter-spacing:1.4px;color:var(--gold);font-weight:700">E-VISITOR PASS</div>
            <div style="font-size:16px;font-weight:700;margin-top:2px">${esc(village)}</div>
          </div>
          <div style="padding:18px;text-align:center">
            <img src="${esc(qrUrl)}" alt="Visitor QR Code" style="width:185px;height:185px;border:1px solid var(--border);border-radius:10px;padding:6px;background:#fff" />
            <div style="font-size:20px;font-weight:700;color:var(--navy);margin:10px 0 4px;letter-spacing:0.06em">${esc(v.pass_code)}</div>
            <div style="margin-bottom:12px">${UI.statusBadge(v.status)}</div>
            <div style="text-align:left;background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px;padding:12px 14px;font-size:13.5px;display:flex;flex-direction:column;gap:4px">
              <div>ผู้มาติดต่อ: <strong>${esc(v.visitor_name)}</strong></div>
              <div>บ้านปลายทาง: <strong>บ้านเลขที่ ${esc(v.unit_number)}</strong></div>
              <div>ทะเบียนรถ: <strong>${esc(v.vehicle_plate || '-')}</strong></div>
              <div>วัตถุประสงค์: <strong>${esc(v.purpose)}</strong></div>
            </div>
          </div>
        </div>
        <div class="form-actions" style="justify-content:center">
          <button type="button" class="btn btn-gold" id="copy-pass-btn"><i data-lucide="copy"></i><span>คัดลอกข้อความส่ง LINE</span></button>
          <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ปิด</button>
        </div>
      `,
      onMount: (body) => {
        body.querySelector('#copy-pass-btn').addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(shareText);
            UI.toast('คัดลอกข้อมูลบัตรผ่านแล้ว พร้อมส่งให้แขกทาง LINE', 'success');
          } catch {
            UI.toast('ไม่สามารถคัดลอกอัตโนมัติได้', 'error');
          }
        });
      }
    });
  }

  async function residentStampVisitor(id, passCode) {
    try {
      const res = await API.put(`/api/visitors/${id}/stamp`);
      UI.toast(res.message || `ประทับตรา ${passCode} เรียบร้อยแล้ว`, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }

  function openQrScanModal() {
    const user = App.getUser();
    const isResident = user && user.role === 'resident';
    QrScanner.open({
      title: isResident ? 'สแกน QR ประทับตราผู้มาติดต่อ (E-Stamp)' : 'สแกน QR Code บัตรผ่านหน้าป้อม',
      subtitle: isResident
        ? 'สแกน QR บนบัตรผ่านของผู้มาติดต่อบ้านของคุณ เพื่อประทับตรายืนยันให้ รปภ.'
        : 'สแกน QR บัตรผ่านเพื่อตรวจสอบสิทธิ์และกด Check-In / Check-Out ทันที',
      onDetect: async (qrText) => {
        try {
          const res = await API.post('/api/visitors/scan-qr', { qr_data: qrText });
          const v = res.visitor;
          if (isResident) {
            UI.toast(res.message, 'success');
            App.reloadCurrentView();
            return;
          }
          // Security / Admin: show instant Gate Action Modal
          UI.openModal({
            title: `พบบัตรผ่าน ${v.pass_code}`,
            subtitle: `บ้านปลายทาง: บ้านเลขที่ ${v.unit_number}`,
            bodyHtml: `
              <div style="display:flex;flex-direction:column;gap:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;background:var(--surface-subtle);padding:14px 16px;border-radius:12px;border:1px solid var(--border)">
                  <div>
                    <div style="font-size:20px;font-weight:700;color:var(--navy)">${esc(v.vehicle_plate || '-')}</div>
                    <div style="font-size:15px;font-weight:600;color:var(--text-secondary)">${esc(v.visitor_name)}</div>
                    <div style="font-size:13px;color:var(--text-muted)">${esc(v.purpose)}</div>
                  </div>
                  <div class="gate-unit-pill">บ้าน ${esc(v.unit_number)}</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  ${UI.statusBadge(v.status)}
                  ${v.resident_stamped
                    ? UI.badge('success', `✅ เจ้าของบ้านสแกนประทับตราแล้ว (${UI.formatDateTime(v.resident_stamped_at)})`)
                    : UI.badge('warning', '⏳ ยังไม่ได้รับการสแกนประทับตราจากบ้านปลายทาง')}
                </div>
                <div style="display:flex;gap:10px;margin-top:4px">
                  ${v.status === 'pre_approved'
                    ? `<button type="button" id="qr-act-in" class="btn btn-primary" style="flex:1;min-height:52px;font-size:16px;justify-content:center"><i data-lucide="log-in"></i><span>ยืนยันเข้าโครงการ (Check-In)</span></button>`
                    : v.status === 'checked_in'
                      ? `<button type="button" id="qr-act-out" class="btn btn-success" style="flex:1;min-height:52px;font-size:16px;justify-content:center"><i data-lucide="log-out"></i><span>บันทึกออกโครงการ (Check-Out)</span></button>`
                      : `<div style="flex:1;text-align:center;color:var(--text-muted);padding:10px">รายการนี้ Check-Out ออกจากโครงการแล้ว</div>`}
                  <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ปิด</button>
                </div>
              </div>
            `,
            onMount: (body) => {
              const btnIn = body.querySelector('#qr-act-in');
              const btnOut = body.querySelector('#qr-act-out');
              if (btnIn) btnIn.addEventListener('click', async () => { UI.closeModal(); await visitorCheckIn(v.id); });
              if (btnOut) btnOut.addEventListener('click', async () => { UI.closeModal(); await visitorCheckOut(v.id); });
            }
          });
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      }
    });
  }

  Object.assign(window.Views, { renderVisitors, openCreateVisitorModal, openVisitorPassModal, openPlatePhotoModal, openQrScanModal, residentStampVisitor, visitorCheckIn, visitorCheckOut });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('visitors', renderVisitors);
    const act = new URLSearchParams(location.search).get('action');
    if (act === 'scan') {
      setTimeout(() => Views.openQrScanModal(), 400);
    } else if (act === 'create' && App.getUser()?.role !== 'security') {
      setTimeout(() => Views.openCreateVisitorModal(), 350);
    }
  });
})();
