(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml } = Helpers;

  // =========================================================================
  // 7. FACILITIES & BOOKINGS MODULE
  // =========================================================================
  async function renderFacilities(container, user, statusFilter = 'all', page = 1, pageSize = 10) {
    const [{ facilities }, { bookings }] = await Promise.all([
      API.get('/api/facilities'),
      API.get(`/api/bookings?status=${statusFilter}`)
    ]);
    const canApprove = user.role === 'admin' || user.role === 'staff';
    const pg = UI.paginate(bookings, page, pageSize);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h3>พื้นที่ส่วนกลางและสิ่งอำนวยความสะดวก</h3>
          <p>เลือกพื้นที่ที่ต้องการจองใช้งานสำหรับลูกบ้านโครงการ เดอะ แกรนด์ เฮอริเทจ</p>
        </div>
        <button type="button" class="btn btn-primary" onclick="Views.openCreateBookingModal()">
          <i data-lucide="calendar-plus"></i><span>จองพื้นที่ส่วนกลาง</span>
        </button>
      </div>

      <div class="cards-grid-2" style="margin-bottom:24px">
        ${facilities.map(f => `
          <div class="facility-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
              <strong style="font-size:16px;color:var(--navy)">${esc(f.name)}</strong>
              ${UI.statusBadge(f.status)}
            </div>
            <div class="facility-meta">
              <span><i data-lucide="map-pin"></i>${esc(f.location)}</span>
              <span><i data-lucide="users"></i>รองรับ ${f.capacity} ท่าน</span>
              <span><i data-lucide="clock"></i>${esc(f.open_hours)}</span>
              <span><i data-lucide="tag"></i>${f.fee_per_slot > 0 ? UI.formatCurrency(f.fee_per_slot) + '/รอบ' : 'ฟรีสำหรับลูกบ้าน'}</span>
            </div>
            <div style="margin-top:4px">
              <button type="button" class="btn btn-outline btn-sm" onclick="Views.openCreateBookingModal('${esc(f.id)}')">เลือกจองพื้นที่นี้</button>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <strong style="color:var(--navy)">รายการจองพื้นที่ส่วนกลาง</strong>
            <select id="booking-status" class="filter-select">
              <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>ทุกสถานะ</option>
              <option value="pending" ${statusFilter === 'pending' ? 'selected' : ''}>รออนุมัติ</option>
              <option value="approved" ${statusFilter === 'approved' ? 'selected' : ''}>อนุมัติแล้ว</option>
              <option value="rejected" ${statusFilter === 'rejected' ? 'selected' : ''}>ไม่อนุมัติ</option>
            </select>
          </div>
        </div>
        <div class="card-body no-pad">
          ${bookings.length === 0
            ? UI.emptyStateHtml({ icon: 'calendar', title: 'ยังไม่มีรายการจอง' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr><th>รหัสการจอง</th><th>พื้นที่ส่วนกลาง</th><th>บ้านเลขที่</th><th>วันที่ / ช่วงเวลา</th><th>ผู้เข้าร่วม</th><th>สถานะ</th><th>จัดการ</th></tr>
                </thead>
                <tbody>
                  ${pg.items.map(b => `
                    <tr>
                      <td class="cell-primary">${esc(b.booking_no)}</td>
                      <td><span class="cell-primary">${esc(b.facility_name)}</span><span class="cell-sub">${esc(b.purpose || '-')}</span></td>
                      <td>บ้าน ${esc(b.unit_number)}</td>
                      <td><span>${UI.formatDate(b.booking_date)}</span><span class="cell-sub">${esc(b.time_slot)}</span></td>
                      <td>${b.guest_count} ท่าน</td>
                      <td>${UI.statusBadge(b.status)}</td>
                      <td>
                        <div class="action-group">
                          ${canApprove && b.status === 'pending' ? `
                            <button type="button" class="btn btn-success btn-sm" onclick="Views.updateBookingStatus('${esc(b.id)}', 'approved')">อนุมัติ</button>
                            <button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.updateBookingStatus('${esc(b.id)}', 'rejected')">ไม่อนุมัติ</button>
                          ` : ''}
                          ${user.role === 'resident' && (b.status === 'pending' || b.status === 'approved') ? `
                            <button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.updateBookingStatus('${esc(b.id)}', 'cancelled')">ยกเลิก</button>
                          ` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'book-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();
    UI.bindPagination('book-pg', (p, sz) => renderFacilities(container, user, statusFilter, p, sz));
    document.getElementById('booking-status').addEventListener('change', (e) => renderFacilities(container, user, e.target.value, 1, pg.pageSize));
  }

  async function openCreateBookingModal(preselectFacilityId = '') {
    const user = App.getUser();
    const isResident = user.role === 'resident';
    const [{ facilities }, units] = await Promise.all([
      API.get('/api/facilities'),
      isResident ? Promise.resolve([]) : fetchUnitsOptions()
    ]);

    UI.openModal({
      title: 'จองพื้นที่ส่วนกลาง',
      subtitle: 'เลือกสถานที่ วันที่ และช่วงเวลาที่ต้องการใช้งาน',
      bodyHtml: `
        <form id="booking-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-group">
            <label>พื้นที่ส่วนกลาง *</label>
            <select name="facility_id" required>
              ${facilities.map(f => `<option value="${f.id}" ${String(f.id) === String(preselectFacilityId) ? 'selected' : ''}>${esc(f.name)} (${esc(f.location)})</option>`).join('')}
            </select>
          </div>
          ${!isResident ? `
            <div class="form-group">
              <label>บ้านเลขที่ผู้จอง *</label>
              <select name="unit_id" required>${unitSelectHtml(units)}</select>
            </div>
          ` : ''}
          <div class="form-grid-2">
            <div class="form-group">
              <label>วันที่ใช้งาน *</label>
              <input type="date" name="booking_date" value="2026-12-22" required />
            </div>
            <div class="form-group">
              <label>ช่วงเวลา *</label>
              <select name="time_slot">
                <option value="09:00 - 11:00">09:00 - 11:00 น.</option>
                <option value="13:00 - 15:00">13:00 - 15:00 น.</option>
                <option value="15:00 - 17:00">15:00 - 17:00 น.</option>
                <option value="17:00 - 20:00">17:00 - 20:00 น.</option>
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>จำนวนผู้เข้าร่วม (ท่าน)</label>
              <input type="number" name="guest_count" value="4" min="1" max="50" />
            </div>
            <div class="form-group">
              <label>วัตถุประสงค์การใช้งาน</label>
              <input name="purpose" placeholder="เช่น ประชุม, จัดเลี้ยงครอบครัว" />
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">ส่งคำขอจอง</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#booking-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = await API.post('/api/bookings', fd);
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

  async function updateBookingStatus(id, status) {
    try {
      const res = await API.put(`/api/bookings/${id}`, { status });
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }


  Object.assign(window.Views, { renderFacilities, openCreateBookingModal, updateBookingStatus });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('facilities', renderFacilities);
    
  });
})();
