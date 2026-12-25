(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml } = Helpers;

  // =========================================================================
  // 5. PARCEL MANAGEMENT MODULE
  // =========================================================================
  async function renderParcels(container, user, filters = { search: '', status: 'all', page: 1, pageSize: 10 }) {
    const qs = new URLSearchParams({ search: filters.search || '', status: filters.status || 'all' }).toString();
    const { parcels } = await API.get(`/api/parcels?${qs}`);
    const canLog = user.role !== 'resident';
    const pg = UI.paginate(parcels, filters.page || 1, filters.pageSize || 10);

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="parcel-search" placeholder="ค้นหาเลขพัสดุ, ขนส่ง, บ้านเลขที่..." value="${esc(filters.search)}" />
            </div>
            <select id="parcel-status" class="filter-select">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>ทุกสถานะ</option>
              <option value="arrived" ${filters.status === 'arrived' ? 'selected' : ''}>รอรับพัสดุ</option>
              <option value="picked_up" ${filters.status === 'picked_up' ? 'selected' : ''}>รับแล้ว</option>
            </select>
          </div>
          ${canLog ? `<button type="button" class="btn btn-primary" onclick="Views.openCreateParcelModal()"><i data-lucide="plus"></i><span>บันทึกพัสดุเข้าใหม่</span></button>` : ''}
        </div>
        <div class="card-body no-pad">
          ${parcels.length === 0
            ? UI.emptyStateHtml({ icon: 'package', title: 'ไม่มีรายการพัสดุ', message: 'ยังไม่มีพัสดุที่ตรงกับเงื่อนไขการค้นหา' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>เลขพัสดุ / ลักษณะ</th>
                    <th>${user.role === 'security' ? 'บ้านเลขที่' : 'บ้านเลขที่ / ผู้รับ'}</th>
                    <th>บริษัทขนส่ง</th>
                    <th>เวลารับเข้า</th>
                    <th>สถานะ</th>
                    ${canLog ? '<th>จัดการ</th>' : ''}
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(p => `
                    <tr>
                      <td><span class="cell-primary">${esc(p.tracking_no)}</span><span class="cell-sub">${esc(p.parcel_type)}${p.notes ? ' • ' + esc(p.notes) : ''}</span></td>
                      <td><span class="cell-primary">บ้าน ${esc(p.unit_number)}</span>${user.role !== 'security' && p.recipient_name ? `<span class="cell-sub">${esc(p.recipient_name)}</span>` : ''}</td>
                      <td>${UI.badge('navy', p.courier)}</td>
                      <td>${UI.formatDateTime(p.arrived_at)}</td>
                      <td>
                        ${UI.statusBadge(p.status)}
                        ${p.picked_up_at ? `<span class="cell-sub">รับเมื่อ ${UI.formatDateTime(p.picked_up_at)}</span>` : ''}
                      </td>
                      ${canLog ? `
                        <td>
                          <div class="action-group">
                            ${p.status === 'arrived'
                              ? `<button type="button" class="btn btn-success btn-sm" onclick="Views.confirmPickupParcel('${esc(p.id)}', '${esc(p.tracking_no)}')">ส่งมอบพัสดุ</button>`
                              : `<span class="cell-sub">${esc(p.picked_up_by || '-')}</span>`
                            }
                            ${user.role === 'admin' ? `<button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.deleteParcel('${esc(p.id)}')">ลบ</button>` : ''}
                          </div>
                        </td>
                      ` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'parcel-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    const trigger = (page = 1, pageSize = pg.pageSize) => renderParcels(container, user, {
      search: document.getElementById('parcel-search').value,
      status: document.getElementById('parcel-status').value,
      page,
      pageSize
    });
    UI.bindPagination('parcel-pg', (p, sz) => trigger(p, sz));
    document.getElementById('parcel-status').addEventListener('change', () => trigger(1));
    let t;
    document.getElementById('parcel-search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => trigger(1), 300); });
  }

  async function openCreateParcelModal() {
    const units = await fetchUnitsOptions();
    UI.openModal({
      title: 'บันทึกพัสดุเข้าสำนักงานนิติบุคคล',
      subtitle: 'ระบบจะแจ้งเตือนไปยังลูกบ้านทันทีที่บันทึก',
      bodyHtml: `
        <form id="parcel-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-group">
            <label>บ้านเลขที่ปลายทาง *</label>
            <select name="unit_id" required>${unitSelectHtml(units)}</select>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>เลขพัสดุ (Tracking No.) *</label>
              <input name="tracking_no" required placeholder="เช่น TH019928374" />
            </div>
            <div class="form-group">
              <label>บริษัทขนส่ง *</label>
              <select name="courier">
                <option value="Kerry Express">Kerry Express</option>
                <option value="Flash Express">Flash Express</option>
                <option value="J&T Express">J&T Express</option>
                <option value="ไปรษณีย์ไทย (EMS)">ไปรษณีย์ไทย (EMS)</option>
                <option value="Shopee Express">Shopee Express</option>
                <option value="Lazada Express">Lazada Express</option>
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>ประเภทพัสดุ</label>
              <select name="parcel_type">
                <option value="กล่องพัสดุขนาดเล็ก">กล่องพัสดุขนาดเล็ก</option>
                <option value="กล่องพัสดุขนาดกลาง">กล่องพัสดุขนาดกลาง</option>
                <option value="กล่องพัสดุขนาดใหญ่">กล่องพัสดุขนาดใหญ่</option>
                <option value="ซองเอกสารสำคัญ">ซองเอกสารสำคัญ</option>
              </select>
            </div>
            <div class="form-group">
              <label>ชั้นวาง / หมายเหตุ</label>
              <input name="notes" placeholder="เช่น ชั้น A-02" />
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">บันทึกพัสดุ</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#parcel-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = await API.post('/api/parcels', fd);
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

  async function confirmPickupParcel(id, trackingNo) {
    try {
      const res = await API.put(`/api/parcels/${id}/pickup`, { picked_up_by: 'ลูกบ้านมารับด้วยตนเอง' });
      UI.toast(`${res.message} (${trackingNo})`, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }

  async function deleteParcel(id) {
    const ok = await UI.confirmDialog({
      title: 'ยืนยันการลบรายการพัสดุ',
      message: 'ต้องการลบรายการพัสดุนี้ออกจากระบบหรือไม่?',
      confirmText: 'ลบรายการพัสดุ',
      variant: 'danger'
    });
    if (!ok) return;
    try {
      const res = await API.del(`/api/parcels/${id}`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }


  Object.assign(window.Views, { renderParcels, openCreateParcelModal, confirmPickupParcel, deleteParcel });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('parcels', renderParcels);
    if (new URLSearchParams(location.search).get('action') === 'create') setTimeout(() => Views.openCreateParcelModal(), 350);
  });
})();
