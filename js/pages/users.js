(() => {
  const { esc, fetchUnitsOptions, unitSelectHtml } = Helpers;

  async function renderUsers(container, user, filters = { search: '', role: 'all', page: 1, pageSize: 10 }) {
    if (user.role !== 'admin') {
      container.innerHTML = UI.errorStateHtml('หน้าจัดการผู้ใช้งานสงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น');
      UI.refreshIcons();
      return;
    }

    const qs = new URLSearchParams({ search: filters.search || '', role: filters.role || 'all' }).toString();
    const { users } = await API.get(`/api/users?${qs}`);
    const pg = UI.paginate(users, filters.page || 1, filters.pageSize || 10);

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="users-search" placeholder="ค้นหา Username, ชื่อ, อีเมล..." value="${esc(filters.search)}" />
            </div>
            <select id="users-role" class="filter-select">
              <option value="all" ${filters.role === 'all' ? 'selected' : ''}>ทุกบทบาท</option>
              <option value="admin" ${filters.role === 'admin' ? 'selected' : ''}>นิติบุคคล (Admin)</option>
              <option value="staff" ${filters.role === 'staff' ? 'selected' : ''}>เจ้าหน้าที่ / ช่าง</option>
              <option value="resident" ${filters.role === 'resident' ? 'selected' : ''}>ลูกบ้าน</option>
              <option value="security" ${filters.role === 'security' ? 'selected' : ''}>รปภ. (Security)</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" onclick="Views.openUserModal()">
            <i data-lucide="user-plus"></i><span>เพิ่มบัญชีผู้ใช้งาน</span>
          </button>
        </div>
        <div class="card-body no-pad">
          ${users.length === 0
            ? UI.emptyStateHtml({ icon: 'users', title: 'ไม่พบบัญชีผู้ใช้งาน' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>ชื่อผู้ใช้งาน / Username</th>
                    <th>บทบาท</th>
                    <th>บ้านเลขที่</th>
                    <th>อีเมล / โทรศัพท์</th>
                    <th>สถานะ</th>
                    <th>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(u => `
                    <tr>
                      <td><span class="cell-primary">${esc(u.full_name)}</span><span class="cell-sub">@${esc(u.username)}${u.line_user_id ? ' • เชื่อม LINE แล้ว' : ''}</span></td>
                      <td>${UI.badge('navy', (UI.ROLE_META[u.role] || {}).short || u.role)}</td>
                      <td>${u.unit_number && u.unit_number !== '-' ? 'บ้าน ' + esc(u.unit_number) : '-'}</td>
                      <td><span>${esc(u.email)}</span><span class="cell-sub">${esc(u.phone || '-')}</span></td>
                      <td>${u.status === 'active' ? UI.badge('success', 'ใช้งานปกติ') : UI.badge('danger', 'ระงับใช้งาน')}</td>
                      <td>
                        <div class="action-group">
                          <button type="button" class="btn btn-outline btn-sm" onclick='Views.openUserModal(${JSON.stringify(u).replace(/'/g, "&#39;")})'>แก้ไข / รีเซ็ตรหัส</button>
                          ${u.id !== user.id ? `<button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.deleteUser('${esc(u.id)}', '${esc(u.username)}')">ลบ</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'users-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    const trigger = (page = 1, pageSize = pg.pageSize) => renderUsers(container, user, {
      search: document.getElementById('users-search').value,
      role: document.getElementById('users-role').value,
      page,
      pageSize
    });
    UI.bindPagination('users-pg', (p, sz) => trigger(p, sz));
    document.getElementById('users-role').addEventListener('change', () => trigger(1));
    let timer;
    document.getElementById('users-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => trigger(1), 300); });
  }

  async function openUserModal(u = null) {
    const isEdit = Boolean(u);
    const units = await fetchUnitsOptions();

    UI.openModal({
      title: isEdit ? `แก้ไขบัญชีผู้ใช้ @${u.username}` : 'สร้างบัญชีผู้ใช้งานใหม่',
      subtitle: 'รหัสผ่านจะถูกเข้ารหัสด้วย Salted SHA-256 ตามมาตรฐานความปลอดภัย PDPA',
      bodyHtml: `
        <form id="user-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-grid-2">
            <div class="form-group">
              <label>Username *</label>
              <input name="username" required value="${esc(u?.username || '')}" ${isEdit ? 'readonly style="background:var(--bg)"' : ''} placeholder="เช่น house88_01" />
            </div>
            <div class="form-group">
              <label>${isEdit ? 'รีเซ็ตรหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)' : 'รหัสผ่าน (อย่างน้อย 6 ตัว) *'}</label>
              <input type="password" name="${isEdit ? 'new_password' : 'password'}" ${isEdit ? '' : 'required'} minlength="6" placeholder="••••••" />
            </div>
          </div>
          <div class="form-group">
            <label>ชื่อ-นามสกุล *</label>
            <input name="full_name" required value="${esc(u?.full_name || '')}" placeholder="ชื่อที่แสดงในระบบ" />
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>บทบาทสิทธิ์ *</label>
              <select name="role" id="user-role-select">
                <option value="resident" ${u?.role === 'resident' || !u ? 'selected' : ''}>ลูกบ้าน (Resident)</option>
                <option value="staff" ${u?.role === 'staff' ? 'selected' : ''}>เจ้าหน้าที่ / ช่าง (Staff)</option>
                <option value="security" ${u?.role === 'security' ? 'selected' : ''}>รปภ. (Security)</option>
                <option value="admin" ${u?.role === 'admin' ? 'selected' : ''}>นิติบุคคล (Admin)</option>
              </select>
            </div>
            <div class="form-group" id="user-unit-wrap">
              <label>ผูกกับบ้านเลขที่ (สำหรับลูกบ้าน)</label>
              <select name="unit_id"><option value="">-- ไม่ระบุ --</option>${unitSelectHtml(units, u?.unit_id || '')}</select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>อีเมล (ใช้รับแจ้งเตือน) *</label>
              <input type="email" name="email" required value="${esc(u?.email || '')}" />
            </div>
            <div class="form-group">
              <label>เบอร์โทรศัพท์</label>
              <input name="phone" value="${esc(u?.phone || '')}" />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>LINE User ID (สำหรับรับแจ้งเตือน LINE OA)</label>
              <input name="line_user_id" value="${esc(u?.line_user_id || '')}" placeholder="Uxxxxxxxxxxxxxxxx (ไม่บังคับ)" />
            </div>
            <div class="form-group">
              <label>สถานะบัญชี</label>
              <select name="status">
                <option value="active" ${u?.status !== 'suspended' ? 'selected' : ''}>ใช้งานปกติ (Active)</option>
                <option value="suspended" ${u?.status === 'suspended' ? 'selected' : ''}>ระงับใช้งานชั่วคราว (Suspended)</option>
              </select>
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'บันทึกการแก้ไข' : 'สร้างบัญชีผู้ใช้'}</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        const roleSel = body.querySelector('#user-role-select');
        const unitWrap = body.querySelector('#user-unit-wrap');
        const toggleUnit = () => { unitWrap.style.opacity = roleSel.value === 'resident' ? '1' : '0.45'; };
        toggleUnit();
        roleSel.addEventListener('change', toggleUnit);

        body.querySelector('#user-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = isEdit
              ? await API.put(`/api/users/${u.id}`, fd)
              : await API.post('/api/users', fd);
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

  async function deleteUser(id, username) {
    const ok = await UI.confirmDialog({
      title: 'ยืนยันการลบบัญชีผู้ใช้',
      message: `ต้องการลบบัญชีผู้ใช้งาน @${username} ออกจากระบบหรือไม่?`,
      confirmText: 'ลบบัญชีผู้ใช้',
      variant: 'danger'
    });
    if (!ok) return;
    try {
      const res = await API.del(`/api/users/${id}`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }

  Object.assign(window.Views, { renderUsers, openUserModal, deleteUser });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('users', renderUsers);
  });
})();
