(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml } = Helpers;

  // =========================================================================
  // 2. UNITS & RESIDENTS MODULE
  // =========================================================================
  async function renderUnits(container, user, filters = { search: '', status: 'all', page: 1, pageSize: 10 }) {
    const qs = new URLSearchParams({ search: filters.search || '', status: filters.status || 'all' }).toString();
    const { units } = await API.get(`/api/units?${qs}`);
    const isAdmin = user.role === 'admin';
    const pg = UI.paginate(units, filters.page || 1, filters.pageSize || 10);
    const totalResidents = units.reduce((sum, u) => sum + Number(u.resident_count || 0), 0);
    const occupiedCount = units.filter(u => u.status === 'occupied' || u.status === 'rented').length;
    const vacantCount = units.filter(u => u.status === 'vacant').length;

    container.innerHTML = `
      <div class="stats-grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));margin-bottom:18px">
        <div class="stat-card">
          <div class="stat-top">
            <span class="stat-label">ผู้อยู่อาศัยรวมทั้งหมด</span>
            <div class="stat-icon success"><i data-lucide="users"></i></div>
          </div>
          <div class="stat-value">${totalResidents.toLocaleString('th-TH')} คน</div>
          <div class="stat-sub">คำนวณจากจำนวนสมาชิกทุกหลังที่แสดง</div>
        </div>
        <div class="stat-card">
          <div class="stat-top">
            <span class="stat-label">จำนวนบ้าน / ยูนิตทั้งหมด</span>
            <div class="stat-icon navy"><i data-lucide="home"></i></div>
          </div>
          <div class="stat-value">${units.length.toLocaleString('th-TH')} หลัง</div>
          <div class="stat-sub">เข้าอยู่/เช่า ${occupiedCount} หลัง • บ้านว่าง ${vacantCount} หลัง</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="units-search" placeholder="ค้นหาบ้านเลขที่, ชื่อเจ้าของบ้าน, โซน..." value="${esc(filters.search)}" />
            </div>
            <select id="units-status" class="filter-select">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>สถานะทั้งหมด</option>
              <option value="occupied" ${filters.status === 'occupied' ? 'selected' : ''}>เข้าอยู่อาศัย</option>
              <option value="rented" ${filters.status === 'rented' ? 'selected' : ''}>ปล่อยเช่า</option>
              <option value="vacant" ${filters.status === 'vacant' ? 'selected' : ''}>บ้านว่าง</option>
            </select>
          </div>
          ${isAdmin ? `<button type="button" class="btn btn-primary" onclick="Views.openUnitModal()"><i data-lucide="plus"></i><span>เพิ่มบ้าน / ยูนิต</span></button>` : ''}
        </div>
        <div class="card-body no-pad">
          ${units.length === 0
            ? UI.emptyStateHtml({ icon: 'home', title: 'ไม่พบข้อมูลบ้าน/ยูนิต', message: 'ลองปรับเปลี่ยนคำค้นหาหรือเงื่อนไขตัวกรอง' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>บ้านเลขที่ / โซน</th>
                    <th>แบบบ้าน / พื้นที่</th>
                    <th>เจ้าของบ้าน / เบอร์โทร</th>
                    <th>ผู้อยู่อาศัย</th>
                    <th>ค่าส่วนกลาง/เดือน</th>
                    <th>สถานะ</th>
                    ${isAdmin ? '<th>จัดการ</th>' : ''}
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(u => `
                    <tr>
                      <td><span class="cell-primary">บ้าน ${esc(u.unit_number)}</span><span class="cell-sub">${esc(u.zone)}</span></td>
                      <td><span>${esc(u.house_type)}</span><span class="cell-sub">${u.area_sqw} ตร.ว.</span></td>
                      <td><span class="cell-primary">${esc(u.owner_name)}</span><span class="cell-sub">${esc(u.owner_phone)}</span></td>
                      <td>${u.resident_count} คน</td>
                      <td class="num-cell">${UI.formatCurrency(u.monthly_fee)}</td>
                      <td>${UI.statusBadge(u.status)}</td>
                      ${isAdmin ? `
                        <td>
                          <div class="action-group">
                            <button type="button" class="btn btn-outline btn-sm" onclick='Views.openUnitModal(${JSON.stringify(u).replace(/'/g, "&#39;")})'>แก้ไข</button>
                            <button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.deleteUnit('${esc(u.id)}', '${esc(u.unit_number)}')">ลบ</button>
                          </div>
                        </td>
                      ` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'units-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    const triggerFilter = (page = 1, pageSize = pg.pageSize) => renderUnits(container, user, {
      search: document.getElementById('units-search').value,
      status: document.getElementById('units-status').value,
      page,
      pageSize
    });
    UI.bindPagination('units-pg', (p, sz) => triggerFilter(p, sz));
    document.getElementById('units-status').addEventListener('change', () => triggerFilter(1));
    let timer;
    document.getElementById('units-search').addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => triggerFilter(1), 300);
    });
  }

  function openUnitModal(unit = null) {
    const isEdit = Boolean(unit);
    UI.openModal({
      title: isEdit ? `แก้ไขข้อมูลบ้านเลขที่ ${unit.unit_number}` : 'เพิ่มข้อมูลบ้าน / ยูนิตใหม่',
      subtitle: 'ข้อมูลจะถูกบันทึกในฐานข้อมูลทะเบียนลูกบ้านทันที',
      bodyHtml: `
        <form id="unit-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-grid-2">
            <div class="form-group">
              <label>บ้านเลขที่ *</label>
              <input name="unit_number" required value="${esc(unit?.unit_number || '')}" placeholder="เช่น 88/40" />
            </div>
            <div class="form-group">
              <label>เลขที่โฉนด</label>
              <input name="title_deed_no" value="${esc(unit?.title_deed_no || '')}" placeholder="เช่น 72886" />
            </div>
          </div>
          <div class="form-group">
            <label>โซน *</label>
            <input name="zone" required value="${esc(unit?.zone || 'Zone A - Royal Park')}" />
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>แบบบ้าน</label>
              <input name="house_type" value="${esc(unit?.house_type || 'บ้านเดี่ยว 2 ชั้น (Type A)')}" />
            </div>
            <div class="form-group">
              <label>พื้นที่ (ตร.ว.)</label>
              <input type="number" step="0.5" name="area_sqw" value="${unit?.area_sqw ?? 80}" required />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>ชื่อเจ้าของบ้าน *</label>
              <input name="owner_name" required value="${esc(unit?.owner_name || '')}" placeholder="ชื่อ-นามสกุล" />
            </div>
            <div class="form-group">
              <label>เบอร์โทรศัพท์ *</label>
              <input name="owner_phone" required value="${esc(unit?.owner_phone || '')}" placeholder="08x-xxx-xxxx" />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>ค่าส่วนกลาง/เดือน (บาท)</label>
              <input type="number" name="monthly_fee" value="${unit?.monthly_fee ?? 4000}" required />
            </div>
            <div class="form-group">
              <label>จำนวนผู้อยู่อาศัย</label>
              <input type="number" name="resident_count" value="${unit?.resident_count ?? 2}" min="0" />
            </div>
          </div>
          <div class="form-group">
            <label>สถานะการเข้าอยู่</label>
            <select name="status">
              <option value="occupied" ${unit?.status === 'occupied' ? 'selected' : ''}>เข้าอยู่อาศัย</option>
              <option value="rented" ${unit?.status === 'rented' ? 'selected' : ''}>ปล่อยเช่า</option>
              <option value="vacant" ${unit?.status === 'vacant' ? 'selected' : ''}>บ้านว่าง</option>
            </select>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มยูนิต'}</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#unit-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = isEdit
              ? await API.put(`/api/units/${unit.id}`, fd)
              : await API.post('/api/units', fd);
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

  async function deleteUnit(id, unitNumber) {
    const ok = await UI.confirmDialog({
      title: 'ยืนยันการลบข้อมูลบ้าน',
      message: `ต้องการลบข้อมูลบ้านเลขที่ ${unitNumber} ออกจากทะเบียนโครงการหรือไม่?`,
      confirmText: 'ลบข้อมูลบ้าน',
      variant: 'danger'
    });
    if (!ok) return;
    try {
      const res = await API.del(`/api/units/${id}`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }


  Object.assign(window.Views, { renderUnits, openUnitModal, deleteUnit });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('units', renderUnits);
    
  });
})();
