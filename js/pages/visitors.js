(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml, driveImgUrl, driveViewUrl } = Helpers;

  // =========================================================================
  // SMART GATE MODE (FOR SECURITY ROLE — เลือกบ้าน + กรอกชื่อ ทะเบียน จังหวัด)
  // =========================================================================
  const THAI_PROVINCES = [
    'กรุงเทพมหานคร', 'นนทบุรี', 'ปทุมธานี', 'สมุทรปราการ', 'สมุทรสาคร', 'นครปฐม',
    'กระบี่', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร', 'ขอนแก่น', 'จันทบุรี', 'ฉะเชิงเทรา',
    'ชลบุรี', 'ชัยนาท', 'ชัยภูมิ', 'ชุมพร', 'เชียงราย', 'เชียงใหม่', 'ตรัง', 'ตราด', 'ตาก',
    'นครนายก', 'นครพนม', 'นครราชสีมา', 'นครศรีธรรมราช', 'นครสวรรค์', 'นราธิวาส', 'น่าน',
    'บึงกาฬ', 'บุรีรัมย์', 'ประจวบคีรีขันธ์', 'ปราจีนบุรี', 'ปัตตานี', 'พระนครศรีอยุธยา',
    'พะเยา', 'พังงา', 'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์', 'แพร่',
    'ภูเก็ต', 'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน', 'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง',
    'ระยอง', 'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย', 'ศรีสะเกษ', 'สกลนคร', 'สงขลา',
    'สตูล', 'สมุทรสงคราม', 'สระแก้ว', 'สระบุรี', 'สิงห์บุรี', 'สุโขทัย', 'สุพรรณบุรี',
    'สุราษฎร์ธานี', 'สุรินทร์', 'หนองคาย', 'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ',
    'อุดรธานี', 'อุตรดิตถ์', 'อุทัยธานี', 'อุบลราชธานี'
  ];

  function provinceOptionsHtml(selected = 'กรุงเทพมหานคร') {
    return `<option value="">-- ไม่ระบุจังหวัด --</option>` + THAI_PROVINCES.map(p =>
      `<option value="${esc(p)}" ${p === selected ? 'selected' : ''}>${esc(p)}</option>`
    ).join('');
  }

  function residentResponseBadge(v) {
    const r = v.resident_response || (v.resident_stamped ? 'confirmed' : 'pending');
    if (r === 'confirmed') return UI.badge('success', `✅ เจ้าของบ้านยืนยันแล้ว${v.resident_stamped_at ? ' (' + UI.formatDateTime(v.resident_stamped_at) + ')' : ''}`);
    if (r === 'not_home') return UI.badge('navy', '🏠 บ้านปลายทางแจ้งว่าไม่อยู่บ้าน');
    if (r === 'wrong_house') return UI.badge('danger', '🚨 บ้านแจ้งว่ามาผิดบ้าน / ไม่รู้จัก!');
    if (r === 'checkout_not_found') return UI.badge('muted', '🏠 ออกแล้ว (ไม่พบเจ้าของบ้าน)');
    if (r === 'checkout_wrong_house') return UI.badge('muted', '↩️ ออกแล้ว (มาผิดบ้าน)');
    return v.status === 'checked_out' ? '' : UI.badge('warning', '⏳ รอเจ้าของบ้านกดยืนยัน');
  }

  let gateState = {
    activeTab: 'entry', // 'entry' | 'inside' | 'pre'
    selectedUnitId: '',
    selectedPurpose: 'เยี่ยมญาติ / พบเจ้าของบ้าน',
    visitorName: '',
    vehiclePlate: '',
    vehicleProvince: 'กรุงเทพมหานคร'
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
          <i data-lucide="user-plus"></i>
          <span>บันทึกรถเข้าโครงการ</span>
          <span class="gate-count">กรอกข้อมูล</span>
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
              <div class="gate-visitor-card" style="${v.resident_response === 'wrong_house' ? 'border:2px solid var(--danger);background:#FFF8F8' : ''}">
                <div class="gate-visitor-top">
                  <div>
                    <div class="gate-plate-big">${esc(v.vehicle_plate || '-')}</div>
                    <div style="font-size:15px;font-weight:600;color:var(--text-secondary);margin-top:4px">${esc(v.visitor_name)}</div>
                    <div style="font-size:13px;color:var(--text-muted)">${esc(v.pass_code)} • ${esc(v.purpose)} • เข้า ${UI.formatDateTime(v.check_in_at)}</div>
                  </div>
                  <div class="gate-unit-pill">บ้าน ${esc(v.unit_number)}</div>
                </div>
                <div>${residentResponseBadge(v)}</div>
                <div style="display:grid;grid-template-columns:auto auto 1fr;gap:8px">
                  <button type="button" class="btn btn-outline" style="min-height:52px" title="แสดง QR บัตรผ่าน" onclick='Views.openVisitorPassModal(${JSON.stringify(v).replace(/'/g, "&#39;")})'>
                    <i data-lucide="qr-code"></i><span>QR</span>
                  </button>
                  <button type="button" class="btn ${v.resident_response === 'wrong_house' ? 'btn-gold' : 'btn-outline'}" style="min-height:52px" onclick="Views.openChangeUnitModal('${esc(v.id)}', '${esc(v.unit_number)}', '${esc(v.pass_code)}')">
                    <i data-lucide="arrow-left-right"></i><span>เปลี่ยนบ้าน</span>
                  </button>
                  <button type="button" class="btn btn-success gate-action-big" onclick="Views.visitorCheckOut('${esc(v.id)}', '${esc(v.resident_response || 'pending')}')">
                    <i data-lucide="log-out"></i><span>รถออกแล้ว</span>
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
        <h4 class="gate-step-title"><span class="gate-step-num">3</span>กรอกชื่อผู้มาติดต่อ เลขทะเบียนรถ และจังหวัด</h4>
        <div class="form-group" style="margin-bottom:14px">
          <label>ชื่อผู้มาติดต่อ *</label>
          <input type="text" id="gate-name-input" class="gate-big-input" value="${esc(gateState.visitorName)}" placeholder="เช่น นายสมชาย ใจดี" autocomplete="off" />
        </div>
        <div class="form-grid-2" style="margin-bottom:18px">
          <div class="form-group">
            <label>เลขทะเบียนรถ</label>
            <input type="text" id="gate-plate-input" class="gate-big-input" value="${esc(gateState.vehiclePlate)}" placeholder="เช่น 1กข 4567" autocomplete="off" />
          </div>
          <div class="form-group">
            <label>จังหวัด</label>
            <select id="gate-province-select" class="gate-big-input">
              ${provinceOptionsHtml(gateState.vehicleProvince)}
            </select>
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
    const provinceSelect = document.getElementById('gate-province-select');
    nameInput.addEventListener('input', () => { gateState.visitorName = nameInput.value; });
    plateInput.addEventListener('input', () => { gateState.vehiclePlate = plateInput.value; });
    provinceSelect.addEventListener('change', () => { gateState.vehicleProvince = provinceSelect.value; });

    // Giant Submit Check-In
    const submitBtn = document.getElementById('gate-submit-btn');
    submitBtn.addEventListener('click', async () => {
      if (!gateState.selectedUnitId) {
        UI.toast('กรุณาแตะเลือกบ้านเลขที่ในขั้นตอนที่ 1 ก่อนครับ', 'error');
        return;
      }
      const vName = (nameInput.value || '').trim();
      if (!vName) {
        UI.toast('กรุณากรอกชื่อผู้มาติดต่อก่อนครับ', 'error');
        nameInput.focus();
        return;
      }
      const plateNo = (plateInput.value || '').trim();
      const prov = (provinceSelect.value || '').trim();
      const fullPlate = plateNo ? (prov ? `${plateNo} ${prov}` : plateNo) : '-';

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="mini-spinner"></span><span>กำลังบันทึกรถเข้าโครงการ...</span>';
      try {
        const res = await API.post('/api/visitors', {
          unit_id: gateState.selectedUnitId,
          visitor_name: vName,
          vehicle_plate: fullPlate,
          purpose: gateState.selectedPurpose
        });
        UI.toast(res.message, 'success');
        gateState = {
          activeTab: 'inside',
          selectedUnitId: '',
          selectedPurpose: 'เยี่ยมญาติ / พบเจ้าของบ้าน',
          visitorName: '',
          vehiclePlate: '',
          vehicleProvince: 'กรุงเทพมหานคร'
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
    const pendingForResident = user.role === 'resident'
      ? visitors.filter(v => v.status === 'checked_in' && (v.resident_response || 'pending') === 'pending')
      : [];

    const residentBannerHtml = pendingForResident.length === 0 ? '' : `
      <div class="card" style="border:2px solid var(--gold);background:linear-gradient(135deg,#FFFDF7 0%,#FFFFFF 100%);margin-bottom:18px">
        <div class="card-header" style="border-bottom-color:rgba(214,181,109,0.28)">
          <h4 class="card-title"><i data-lucide="bell-ring" style="color:var(--gold-dark)"></i>ผู้มาติดต่อที่กำลังรอคุณยืนยัน (${pendingForResident.length} ราย)</h4>
        </div>
        <div class="card-body" style="display:flex;flex-direction:column;gap:12px">
          ${pendingForResident.map(v => `
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border-radius:12px;background:#fff;border:1px solid var(--border)">
              <div>
                <div style="font-size:16px;font-weight:700;color:var(--navy)">${esc(v.visitor_name)} <span style="color:var(--gold-dark)">• ทะเบียน ${esc(v.vehicle_plate || '-')}</span></div>
                <div style="font-size:13.5px;color:var(--text-secondary)">${esc(v.purpose)} • ผ่านป้อมเมื่อ ${UI.formatDateTime(v.check_in_at)} • รหัส ${esc(v.pass_code)}</div>
              </div>
              <div class="action-group" style="flex-wrap:wrap">
                <button type="button" class="btn btn-success" onclick="Views.residentStampVisitor('${esc(v.id)}', '${esc(v.pass_code)}', 'confirm')">
                  <i data-lucide="check-circle-2"></i><span>ยืนยันมาติดต่อแล้ว</span>
                </button>
                <button type="button" class="btn btn-outline" onclick="Views.residentStampVisitor('${esc(v.id)}', '${esc(v.pass_code)}', 'not_home')">
                  <i data-lucide="home"></i><span>ไม่อยู่บ้าน</span>
                </button>
                <button type="button" class="btn btn-ghost-danger" onclick="Views.residentStampVisitor('${esc(v.id)}', '${esc(v.pass_code)}', 'wrong_house')">
                  <i data-lucide="alert-triangle"></i><span>มาผิดบ้าน / ไม่รู้จัก</span>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    container.innerHTML = `
      ${residentBannerHtml}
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
                        <div style="margin-top:4px">${residentResponseBadge(v)}</div>
                      </td>
                      <td>
                        <div class="action-group">
                          ${v.status !== 'checked_out' ? `<button type="button" class="btn btn-outline btn-sm" onclick='Views.openVisitorPassModal(${JSON.stringify(v).replace(/'/g, "&#39;")})'><i data-lucide="qr-code"></i><span>บัตรผ่าน QR</span></button>` : ''}
                          ${user.role === 'resident' && v.status !== 'checked_out' && (v.resident_response || 'pending') === 'pending'
                            ? `<button type="button" class="btn btn-success btn-sm" onclick="Views.residentStampVisitor('${esc(v.id)}', '${esc(v.pass_code)}', 'confirm')"><i data-lucide="badge-check"></i><span>ยืนยันมาติดต่อแล้ว</span></button>`
                            : ''}
                          ${canGate ? (
                            v.status === 'pre_approved'
                              ? `<button type="button" class="btn btn-primary btn-sm" onclick="Views.visitorCheckIn('${esc(v.id)}')">Check-In</button>`
                              : v.status === 'checked_in'
                                ? `<button type="button" class="btn btn-success btn-sm" onclick="Views.visitorCheckOut('${esc(v.id)}', '${esc(v.resident_response || 'pending')}')">Check-Out</button>`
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
            <div class="form-group"><label>เลขทะเบียนรถ</label><input name="vehicle_plate_no" placeholder="เช่น 1กข 4567" /></div>
            <div class="form-group">
              <label>จังหวัด</label>
              <select name="vehicle_province">${provinceOptionsHtml('กรุงเทพมหานคร')}</select>
            </div>
          </div>
          <div class="form-grid-2">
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
            <div class="form-group"><label>หมายเหตุ</label><input name="notes" placeholder="รายละเอียดเพิ่มเติม เช่น นัดเวลา 14:00 น." /></div>
          </div>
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
          const plateNo = (fd.vehicle_plate_no || '').trim();
          const prov = (fd.vehicle_province || '').trim();
          fd.vehicle_plate = plateNo ? (prov ? `${plateNo} ${prov}` : plateNo) : '-';
          delete fd.vehicle_plate_no;
          delete fd.vehicle_province;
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

  async function doCheckOut(id, reason = 'normal') {
    try {
      const res = await API.put(`/api/visitors/${id}/checkout`, { reason });
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }

  async function visitorCheckOut(id, residentResponse = 'confirmed') {
    if (residentResponse === 'confirmed' || residentResponse === 'not_home') {
      return doCheckOut(id, 'normal');
    }
    UI.openModal({
      title: 'บ้านปลายทางยังไม่ได้กดยืนยันการเข้าพบ',
      subtitle: 'กรุณาแตะเลือกเหตุผลก่อนปล่อยรถออกโครงการ (ไม่ต้องพิมพ์)',
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:10px">
          <button type="button" id="co-not-found" class="btn btn-primary" style="min-height:54px;font-size:15.5px;justify-content:center">
            <i data-lucide="home"></i><span>🏠 ไม่พบเจ้าของบ้าน (ไม่มีคนอยู่บ้าน) — แจ้งเตือนบ้าน</span>
          </button>
          <button type="button" id="co-wrong-house" class="btn btn-gold" style="min-height:54px;font-size:15.5px;justify-content:center">
            <i data-lucide="undo-2"></i><span>↩️ มาผิดบ้าน / กลับออกไปแล้ว</span>
          </button>
          <button type="button" id="co-normal" class="btn btn-success" style="min-height:54px;font-size:15.5px;justify-content:center">
            <i data-lucide="check-circle-2"></i><span>📞 ยืนยันทางอื่นแล้ว / ปล่อยรถออกปกติ</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:center" onclick="UI.closeModal()">ยกเลิก</button>
        </div>
      `,
      onMount: (body) => {
        body.querySelector('#co-not-found').addEventListener('click', () => { UI.closeModal(); doCheckOut(id, 'not_found'); });
        body.querySelector('#co-wrong-house').addEventListener('click', () => { UI.closeModal(); doCheckOut(id, 'wrong_house'); });
        body.querySelector('#co-normal').addEventListener('click', () => { UI.closeModal(); doCheckOut(id, 'normal'); });
      }
    });
  }

  async function openChangeUnitModal(visitorId, currentUnitNo, passCode) {
    const units = await fetchUnitsOptions();
    UI.openModal({
      title: `เปลี่ยนบ้านเลขที่ปลายทาง (${passCode})`,
      subtitle: `ปัจจุบัน: บ้าน ${currentUnitNo} — แตะเลือกบ้านเลขที่ใหม่ที่ถูกต้อง`,
      bodyHtml: `
        <div class="unit-tile-grid" style="max-height:55vh;overflow-y:auto;padding:4px">
          ${units.map(u => `
            <button type="button" class="unit-tile ${String(u.unit_number) === String(currentUnitNo) ? 'selected' : ''}" data-new-unit="${esc(u.id)}">
              <strong>${esc(u.unit_number)}</strong>
              <span>${esc(u.zone || 'บ้านเลขที่')}</span>
            </button>
          `).join('')}
        </div>
        <div class="form-actions" style="margin-top:14px">
          <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
        </div>
      `,
      onMount: (body) => {
        body.querySelectorAll('[data-new-unit]').forEach(btn => {
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
              const res = await API.put(`/api/visitors/${visitorId}/change-unit`, { unit_id: btn.dataset.newUnit });
              UI.toast(res.message, 'success');
              UI.closeModal();
              App.reloadCurrentView();
            } catch (err) {
              UI.toast(err.message, 'error');
              btn.disabled = false;
            }
          });
        });
      }
    });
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

  async function residentStampVisitor(id, passCode, action = 'confirm') {
    try {
      const res = await API.put(`/api/visitors/${id}/stamp`, { action });
      UI.toast(res.message || `อัปเดตสถานะ ${passCode} เรียบร้อยแล้ว`, action === 'wrong_house' ? 'info' : 'success');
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
                  ${residentResponseBadge(v)}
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
              if (btnOut) btnOut.addEventListener('click', async () => { UI.closeModal(); await visitorCheckOut(v.id, v.resident_response || 'pending'); });
            }
          });
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      }
    });
  }

  Object.assign(window.Views, { renderVisitors, openCreateVisitorModal, openVisitorPassModal, openPlatePhotoModal, openQrScanModal, openChangeUnitModal, residentStampVisitor, visitorCheckIn, visitorCheckOut });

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
