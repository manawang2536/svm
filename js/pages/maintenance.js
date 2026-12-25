(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml, driveImgUrl, driveViewUrl } = Helpers;

  // =========================================================================
  // 4. MAINTENANCE REQUESTS MODULE
  // =========================================================================
  async function renderMaintenance(container, user, filters = { search: '', status: 'all', priority: 'all', page: 1, pageSize: 10 }) {
    const qs = new URLSearchParams({ search: filters.search || '', status: filters.status || 'all', priority: filters.priority || 'all' }).toString();
    const { requests } = await API.get(`/api/maintenance?${qs}`);
    const canManage = user.role === 'admin' || user.role === 'staff';
    const pg = UI.paginate(requests, filters.page || 1, filters.pageSize || 10);

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="maint-search" placeholder="ค้นหารหัสงานซ่อม, หัวข้อ, บ้านเลขที่..." value="${esc(filters.search)}" />
            </div>
            <select id="maint-status" class="filter-select">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>ทุกสถานะ</option>
              <option value="pending" ${filters.status === 'pending' ? 'selected' : ''}>รอดำเนินการ</option>
              <option value="in_progress" ${filters.status === 'in_progress' ? 'selected' : ''}>กำลังดำเนินการ</option>
              <option value="completed" ${filters.status === 'completed' ? 'selected' : ''}>เสร็จสิ้น</option>
            </select>
            <select id="maint-priority" class="filter-select">
              <option value="all" ${filters.priority === 'all' ? 'selected' : ''}>ทุกระดับความสำคัญ</option>
              <option value="urgent" ${filters.priority === 'urgent' ? 'selected' : ''}>เร่งด่วน</option>
              <option value="high" ${filters.priority === 'high' ? 'selected' : ''}>สำคัญ</option>
              <option value="medium" ${filters.priority === 'medium' ? 'selected' : ''}>ปานกลาง</option>
              <option value="low" ${filters.priority === 'low' ? 'selected' : ''}>ปกติ</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" onclick="Views.openCreateMaintModal()">
            <i data-lucide="plus"></i><span>แจ้งซ่อมใหม่</span>
          </button>
        </div>
        <div class="card-body no-pad">
          ${requests.length === 0
            ? UI.emptyStateHtml({ icon: 'wrench', title: 'ไม่พบรายการแจ้งซ่อม', message: 'คุณสามารถสร้างคำร้องแจ้งซ่อมใหม่ได้จากปุ่มด้านบน' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>รหัส / รายละเอียด</th>
                    <th>บ้านเลขที่</th>
                    <th>หมวดหมู่</th>
                    <th>ความสำคัญ</th>
                    <th>สถานะ</th>
                    <th>วันที่แจ้ง</th>
                    <th>รูปภาพ / จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(m => `
                    <tr>
                      <td>
                        <span class="cell-primary">${esc(m.title)}</span>
                        <span class="cell-sub">${esc(m.ticket_no)} • ${esc(m.description)}</span>
                        ${m.resolution_notes ? `<span class="cell-sub" style="color:var(--success)">หมายเหตุช่าง: ${esc(m.resolution_notes)}</span>` : ''}
                      </td>
                      <td><span class="cell-primary">${esc(m.unit_number)}</span></td>
                      <td>${UI.badge('navy', m.category)}</td>
                      <td>${UI.priorityBadge(m.priority)}</td>
                      <td>${UI.statusBadge(m.status)}</td>
                      <td>${UI.formatDateTime(m.created_at)}</td>
                      <td>
                        <div class="action-group">
                          ${(m.photo_url || m.after_photo_url) ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openMaintPhotoModal('${esc(m.ticket_no)}', '${esc(m.title)}', '${esc(m.photo_url || '')}', '${esc(m.after_photo_url || '')}')"><i data-lucide="image"></i><span>ดูรูปภาพ</span></button>` : (!canManage ? '<span class="cell-sub">-</span>' : '')}
                          ${canManage ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openUpdateMaintModal('${esc(m.id)}', '${esc(m.ticket_no)}', '${esc(m.status)}', '${esc(m.priority)}', \`${esc(m.resolution_notes || '')}\`, '${esc(m.photo_url || '')}', '${esc(m.after_photo_url || '')}')">อัปเดตงาน</button>` : ''}
                          ${user.role === 'admin' ? `<button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.deleteMaint('${esc(m.id)}', '${esc(m.ticket_no)}')">ลบ</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'maint-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    const trigger = (page = 1, pageSize = pg.pageSize) => renderMaintenance(container, user, {
      search: document.getElementById('maint-search').value,
      status: document.getElementById('maint-status').value,
      priority: document.getElementById('maint-priority').value,
      page,
      pageSize
    });
    UI.bindPagination('maint-pg', (p, sz) => trigger(p, sz));
    document.getElementById('maint-status').addEventListener('change', () => trigger(1));
    document.getElementById('maint-priority').addEventListener('change', () => trigger(1));
    let t;
    document.getElementById('maint-search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => trigger(1), 300); });
  }

  async function openCreateMaintModal() {
    const user = App.getUser();
    const isResident = user.role === 'resident';
    const units = isResident ? [] : await fetchUnitsOptions();

    UI.openModal({
      title: 'สร้างคำร้องแจ้งซ่อมบำรุง',
      subtitle: isResident ? `สำหรับบ้านเลขที่ ${user.unit_number}` : 'บันทึกงานซ่อมเข้าสู่คิวทีมช่าง',
      bodyHtml: `
        <form id="maint-form" style="display:flex;flex-direction:column;gap:14px">
          ${!isResident ? `
            <div class="form-group">
              <label>บ้านเลขที่ *</label>
              <select name="unit_id" required>${unitSelectHtml(units)}</select>
            </div>
          ` : ''}
          <div class="form-group">
            <label>หัวข้อการแจ้งซ่อม *</label>
            <input name="title" required placeholder="เช่น ไฟรั้วหน้าบ้านดับ, ท่อน้ำรั่ว" />
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>หมวดหมู่งาน</label>
              <select name="category">
                <option value="ไฟฟ้า">ไฟฟ้า</option>
                <option value="ประปา">ประปา</option>
                <option value="โครงสร้าง/ประตู">โครงสร้าง / ประตูรั้ว</option>
                <option value="ระบบปรับอากาศ">ระบบปรับอากาศ</option>
                <option value="ภูมิทัศน์/สวน">ภูมิทัศน์ / สวน</option>
                <option value="ระบบสื่อสาร">ระบบสื่อสาร / อินเตอร์คอม</option>
              </select>
            </div>
            <div class="form-group">
              <label>ระดับความเร่งด่วน</label>
              <select name="priority">
                <option value="low">ปกติ</option>
                <option value="medium" selected>ปานกลาง</option>
                <option value="high">สำคัญ</option>
                <option value="urgent">เร่งด่วน</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>รายละเอียดอาการและจุดที่พบปัญหา *</label>
            <textarea name="description" rows="3" required placeholder="ระบุรายละเอียดเพื่อให้ช่างเตรียมอุปกรณ์ได้ถูกต้อง"></textarea>
          </div>
          <div class="form-group">
            <label>แนบรูปภาพจุดที่ชำรุด (ไม่บังคับ — ถ่ายรูปหรือเลือกไฟล์)</label>
            <input type="file" id="maint-photo-input" accept="image/*" capture="environment" class="hidden" />
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <button type="button" id="maint-photo-btn" class="btn btn-outline btn-sm">
                <i data-lucide="camera"></i><span>เลือกรูปภาพ / ถ่ายรูป</span>
              </button>
              <button type="button" id="maint-photo-clear" class="btn btn-ghost-danger btn-sm hidden">ลบรูป</button>
              <span id="maint-photo-status" style="font-size:12.5px;color:var(--text-muted)">รองรับ JPG, PNG, WEBP (บีบอัดอัตโนมัติ)</span>
            </div>
            <img id="maint-photo-preview" alt="ตัวอย่างรูปแจ้งซ่อม" class="hidden" style="margin-top:10px;max-width:100%;max-height:200px;object-fit:cover;border-radius:10px;border:1px solid var(--border)" />
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" id="maint-submit-btn" class="btn btn-primary">ส่งคำร้องแจ้งซ่อม</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        let photoDataUrl = '';
        const fileInput = body.querySelector('#maint-photo-input');
        const pickBtn = body.querySelector('#maint-photo-btn');
        const clearBtn = body.querySelector('#maint-photo-clear');
        const preview = body.querySelector('#maint-photo-preview');
        const statusEl = body.querySelector('#maint-photo-status');

        pickBtn.addEventListener('click', () => fileInput.click());
        clearBtn.addEventListener('click', () => {
          photoDataUrl = '';
          fileInput.value = '';
          preview.classList.add('hidden');
          clearBtn.classList.add('hidden');
          statusEl.textContent = 'รองรับ JPG, PNG, WEBP (บีบอัดอัตโนมัติ)';
        });
        fileInput.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          statusEl.textContent = 'กำลังย่อขนาดรูปภาพ...';
          try {
            photoDataUrl = await compressImageFile(file, 1000, 0.82);
            preview.src = photoDataUrl;
            preview.classList.remove('hidden');
            clearBtn.classList.remove('hidden');
            statusEl.textContent = `แนบรูปแล้ว: ${file.name}`;
          } catch (err) {
            UI.toast(err.message, 'error');
            statusEl.textContent = 'ไม่สามารถอ่านไฟล์รูปภาพได้';
          }
        });

        body.querySelector('#maint-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const submitBtn = body.querySelector('#maint-submit-btn');
          const fd = Object.fromEntries(new FormData(e.target).entries());
          if (photoDataUrl) fd.photo_data_url = photoDataUrl;
          submitBtn.disabled = true;
          submitBtn.innerHTML = `<span class="mini-spinner"></span><span>${photoDataUrl ? 'กำลังอัปโหลดรูปและส่งคำร้อง...' : 'กำลังส่งคำร้อง...'}</span>`;
          try {
            const res = await API.post('/api/maintenance', fd);
            UI.toast(res.message, 'success');
            UI.closeModal();
            App.reloadCurrentView();
            App.loadNotifications();
          } catch (err) {
            UI.toast(err.message, 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'ส่งคำร้องแจ้งซ่อม';
          }
        });
      }
    });
  }

  function openMaintPhotoModal(ticketNo, title, photoUrl, afterPhotoUrl) {
    UI.openModal({
      title: `รูปภาพประกอบงานซ่อม — ${ticketNo}`,
      subtitle: title || '',
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:16px">
          ${photoUrl ? `
            <div>
              <div style="font-size:13.5px;font-weight:700;color:var(--navy);margin-bottom:8px">📷 รูปภาพจุดที่แจ้งซ่อม (ก่อนดำเนินการ)</div>
              <img src="${esc(driveImgUrl(photoUrl, 1200))}" referrerpolicy="no-referrer" alt="รูปแจ้งซ่อม" style="width:100%;max-height:46vh;object-fit:contain;border-radius:12px;border:1px solid var(--border);background:var(--surface-subtle)" />
              <div style="margin-top:6px"><a href="${esc(driveViewUrl(photoUrl))}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">เปิดรูปขนาดเต็ม</a></div>
            </div>
          ` : ''}
          ${afterPhotoUrl ? `
            <div>
              <div style="font-size:13.5px;font-weight:700;color:var(--success);margin-bottom:8px">✅ รูปภาพหลังดำเนินการซ่อมเสร็จ</div>
              <img src="${esc(driveImgUrl(afterPhotoUrl, 1200))}" referrerpolicy="no-referrer" alt="รูปหลังซ่อม" style="width:100%;max-height:46vh;object-fit:contain;border-radius:12px;border:1px solid var(--border);background:var(--surface-subtle)" />
              <div style="margin-top:6px"><a href="${esc(driveViewUrl(afterPhotoUrl))}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">เปิดรูปขนาดเต็ม</a></div>
            </div>
          ` : ''}
          <div class="form-actions">
            <button type="button" class="btn btn-primary" onclick="UI.closeModal()">ปิดหน้าต่าง</button>
          </div>
        </div>
      `
    });
  }

  function openUpdateMaintModal(id, ticketNo, status, priority, notes, photoUrl = '', afterPhotoUrl = '') {
    UI.openModal({
      title: `อัปเดตงานซ่อม ${ticketNo}`,
      subtitle: 'ระบบจะแจ้งเตือนสถานะล่าสุดให้ลูกบ้านทราบโดยอัตโนมัติ',
      bodyHtml: `
        <form id="maint-update-form" style="display:flex;flex-direction:column;gap:14px">
          ${photoUrl ? `
            <div style="background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px;padding:10px">
              <div style="font-size:12.5px;font-weight:700;color:var(--navy);margin-bottom:6px">รูปภาพที่ลูกบ้านแนบมา:</div>
              <img src="${esc(driveImgUrl(photoUrl, 800))}" referrerpolicy="no-referrer" alt="รูปแจ้งซ่อม" style="width:100%;max-height:170px;object-fit:contain;border-radius:8px;cursor:pointer" onclick="window.open('${esc(driveViewUrl(photoUrl))}', '_blank')" />
            </div>
          ` : ''}
          <div class="form-grid-2">
            <div class="form-group">
              <label>สถานะการดำเนินงาน</label>
              <select name="status">
                <option value="pending" ${status === 'pending' ? 'selected' : ''}>รอดำเนินการ</option>
                <option value="in_progress" ${status === 'in_progress' ? 'selected' : ''}>กำลังดำเนินการ</option>
                <option value="completed" ${status === 'completed' ? 'selected' : ''}>เสร็จสิ้นแล้ว</option>
                <option value="cancelled" ${status === 'cancelled' ? 'selected' : ''}>ยกเลิก</option>
              </select>
            </div>
            <div class="form-group">
              <label>ระดับความสำคัญ</label>
              <select name="priority">
                <option value="low" ${priority === 'low' ? 'selected' : ''}>ปกติ</option>
                <option value="medium" ${priority === 'medium' ? 'selected' : ''}>ปานกลาง</option>
                <option value="high" ${priority === 'high' ? 'selected' : ''}>สำคัญ</option>
                <option value="urgent" ${priority === 'urgent' ? 'selected' : ''}>เร่งด่วน</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>บันทึกผลการดำเนินการ / หมายเหตุช่าง</label>
            <textarea name="resolution_notes" rows="3" placeholder="ระบุรายละเอียดการซ่อมหรือการนัดหมาย">${esc(notes)}</textarea>
          </div>
          <div class="form-group">
            <label>แนบรูปภาพหลังซ่อมเสร็จ (ไม่บังคับ)</label>
            <input type="file" id="maint-after-input" accept="image/*" capture="environment" class="hidden" />
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <button type="button" id="maint-after-btn" class="btn btn-outline btn-sm">
                <i data-lucide="camera"></i><span>ถ่ายรูป / เลือกรูปหลังซ่อม</span>
              </button>
              <span id="maint-after-status" style="font-size:12.5px;color:var(--text-muted)">${afterPhotoUrl ? 'มีรูปหลังซ่อมแล้ว (เลือกใหม่เพื่อเปลี่ยน)' : 'แนบหลักฐานการซ่อมให้ลูกบ้านดูได้'}</span>
            </div>
            <img id="maint-after-preview" src="${afterPhotoUrl ? esc(driveImgUrl(afterPhotoUrl, 800)) : ''}" referrerpolicy="no-referrer" alt="รูปหลังซ่อม" class="${afterPhotoUrl ? '' : 'hidden'}" style="margin-top:8px;max-width:100%;max-height:160px;object-fit:contain;border-radius:8px;border:1px solid var(--border)" />
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" id="maint-upd-btn" class="btn btn-primary">บันทึกการอัปเดต</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        let afterDataUrl = '';
        const aInput = body.querySelector('#maint-after-input');
        const aBtn = body.querySelector('#maint-after-btn');
        const aPrev = body.querySelector('#maint-after-preview');
        const aStatus = body.querySelector('#maint-after-status');

        aBtn.addEventListener('click', () => aInput.click());
        aInput.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          aStatus.textContent = 'กำลังย่อขนาดรูปภาพ...';
          try {
            afterDataUrl = await compressImageFile(file, 1000, 0.82);
            aPrev.src = afterDataUrl;
            aPrev.classList.remove('hidden');
            aStatus.textContent = `แนบรูปหลังซ่อมแล้ว: ${file.name}`;
          } catch (err) {
            UI.toast(err.message, 'error');
          }
        });

        body.querySelector('#maint-update-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = body.querySelector('#maint-upd-btn');
          const fd = Object.fromEntries(new FormData(e.target).entries());
          if (afterDataUrl) fd.after_photo_data_url = afterDataUrl;
          btn.disabled = true;
          btn.innerHTML = '<span class="mini-spinner"></span><span>กำลังบันทึก...</span>';
          try {
            const res = await API.put(`/api/maintenance/${id}`, fd);
            UI.toast(res.message, 'success');
            UI.closeModal();
            App.reloadCurrentView();
          } catch (err) {
            UI.toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'บันทึกการอัปเดต';
          }
        });
      }
    });
  }

  async function deleteMaint(id, ticketNo) {
    const ok = await UI.confirmDialog({
      title: 'ยืนยันการลบงานแจ้งซ่อม',
      message: `ต้องการลบคำร้องแจ้งซ่อมเลขที่ ${ticketNo} หรือไม่?`,
      confirmText: 'ลบรายการแจ้งซ่อม',
      variant: 'danger'
    });
    if (!ok) return;
    try {
      const res = await API.del(`/api/maintenance/${id}`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }


  Object.assign(window.Views, { renderMaintenance, openCreateMaintModal, openMaintPhotoModal, openUpdateMaintModal, deleteMaint });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('maintenance', renderMaintenance);
    if (new URLSearchParams(location.search).get('action') === 'create') setTimeout(() => Views.openCreateMaintModal(), 350);
  });
})();
