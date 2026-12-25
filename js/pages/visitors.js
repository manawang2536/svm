(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml } = Helpers;

  // =========================================================================
  // 6. VISITOR MANAGEMENT MODULE
  // =========================================================================
  async function renderVisitors(container, user, filters = { search: '', status: 'all', page: 1, pageSize: 10 }) {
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
          <button type="button" class="btn btn-primary" onclick="Views.openCreateVisitorModal()">
            <i data-lucide="user-plus"></i><span>${user.role === 'resident' ? 'ลงทะเบียนผู้มาติดต่อล่วงหน้า' : 'บันทึกผู้มาติดต่อเข้า'}</span>
          </button>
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
                    <th>สถานะ</th>
                    <th>บัตรผ่าน / จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(v => `
                    <tr>
                      <td><span class="cell-primary">${esc(v.visitor_name)}</span><span class="cell-sub">${esc(v.pass_code)} • โทร ${esc(v.visitor_phone)}</span></td>
                      <td><span class="cell-primary">บ้าน ${esc(v.unit_number)}</span><span class="cell-sub">${esc(v.owner_name)}</span></td>
                      <td><span>${esc(v.vehicle_plate)}</span><span class="cell-sub">${esc(v.purpose)}</span></td>
                      <td>
                        <span class="cell-sub">เข้า: ${UI.formatDateTime(v.check_in_at)}</span>
                        <span class="cell-sub">ออก: ${UI.formatDateTime(v.check_out_at)}</span>
                      </td>
                      <td>${UI.statusBadge(v.status)}</td>
                      <td>
                        <div class="action-group">
                          ${v.status !== 'checked_out' ? `<button type="button" class="btn btn-outline btn-sm" onclick='Views.openVisitorPassModal(${JSON.stringify(v).replace(/'/g, "&#39;")})'><i data-lucide="qr-code"></i><span>บัตรผ่าน QR</span></button>` : ''}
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

  async function openCreateVisitorModal() {
    const user = App.getUser();
    const isResident = user.role === 'resident';
    const units = isResident ? [] : await fetchUnitsOptions();

    UI.openModal({
      title: isResident ? 'ลงทะเบียนผู้มาติดต่อล่วงหน้า (Pre-Approve)' : 'บันทึกผู้มาติดต่อเข้าโครงการ (Gate Check-In)',
      subtitle: isResident ? 'แจ้ง รปภ. ล่วงหน้าเพื่อให้ผู้มาติดต่อผ่านป้อมได้สะดวกรวดเร็ว' : 'บันทึกข้อมูลและทะเบียนรถเข้าโครงการ',
      bodyHtml: `
        <form id="vis-form" style="display:flex;flex-direction:column;gap:14px">
          ${!isResident ? `
            <div class="form-group">
              <label>บ้านปลายทาง *</label>
              <select name="unit_id" required>${unitSelectHtml(units)}</select>
            </div>
          ` : ''}
          <div class="form-grid-2">
            <div class="form-group">
              <label>ชื่อผู้มาติดต่อ *</label>
              <input name="visitor_name" required placeholder="ชื่อ-นามสกุล" />
            </div>
            <div class="form-group">
              <label>เบอร์โทรศัพท์</label>
              <input name="visitor_phone" placeholder="08x-xxx-xxxx" />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>ทะเบียนรถ</label>
              <input name="vehicle_plate" placeholder="เช่น 1กข 4567 กทม" />
            </div>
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
          <div class="form-group">
            <label>หมายเหตุ</label>
            <input name="notes" placeholder="รายละเอียดเพิ่มเติม เช่น นัดเวลา 14:00 น." />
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

  Object.assign(window.Views, { renderVisitors, openCreateVisitorModal, openVisitorPassModal, visitorCheckIn, visitorCheckOut });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('visitors', renderVisitors);
    if (new URLSearchParams(location.search).get('action') === 'create') setTimeout(() => Views.openCreateVisitorModal(), 350);
  });
})();
