(() => {
  const { esc, exportCsv } = Helpers;

  function actionBadge(action) {
    const map = {
      CREATE: ['success', 'CREATE'],
      UPDATE: ['info', 'UPDATE'],
      DELETE: ['danger', 'DELETE'],
      LOGIN: ['navy', 'LOGIN'],
      LOGOUT: ['neutral', 'LOGOUT'],
      EMAIL: ['gold', 'EMAIL'],
      BACKUP: ['gold', 'BACKUP'],
      RESTORE: ['warning', 'RESTORE'],
      MIGRATE: ['navy', 'MIGRATE'],
      ANONYMIZE: ['warning', 'PDPA'],
      SETUP: ['neutral', 'SETUP']
    };
    const [cls, label] = map[action] || ['neutral', action];
    return UI.badge(cls, label);
  }

  async function renderAudit(container, user, filters = { search: '', action: 'all', table: 'all', page: 1, pageSize: 25 }) {
    if (user.role !== 'admin') {
      container.innerHTML = UI.errorStateHtml('หน้าประวัติการใช้งานสงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น');
      UI.refreshIcons();
      return;
    }

    const qs = new URLSearchParams({
      search: filters.search || '',
      action: filters.action || 'all',
      table: filters.table || 'all'
    }).toString();
    const { logs } = await API.get(`/api/audit-logs?${qs}`);
    window.__SVM_CURRENT_AUDIT_LOGS__ = logs || [];
    const pg = UI.paginate(logs, filters.page || 1, filters.pageSize || 25);

    const loginCnt = logs.filter(l => l.action === 'LOGIN').length;
    const writeCnt = logs.filter(l => ['CREATE', 'UPDATE', 'DELETE'].includes(l.action)).length;
    const sysCnt = logs.filter(l => ['EMAIL', 'BACKUP', 'RESTORE', 'ANONYMIZE'].includes(l.action)).length;

    container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card highlight">
          <div class="stat-top"><span class="stat-label">บันทึกเหตุการณ์ที่แสดง</span><div class="stat-icon"><i data-lucide="file-clock"></i></div></div>
          <div class="stat-value">${logs.length.toLocaleString('th-TH')} รายการ</div>
          <div class="stat-sub">เรียงจากเหตุการณ์ล่าสุด</div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">การเข้าสู่ระบบ (Login)</span><div class="stat-icon navy"><i data-lucide="log-in"></i></div></div>
          <div class="stat-value">${loginCnt} ครั้ง</div>
          <div class="stat-sub">ติดตามการเข้าถึงระบบ</div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">การสร้าง / แก้ไข / ลบ</span><div class="stat-icon success"><i data-lucide="edit-3"></i></div></div>
          <div class="stat-value">${writeCnt} รายการ</div>
          <div class="stat-sub">ตรวจสอบย้อนหลังได้ทุกตาราง</div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">อีเมล / Backup / PDPA</span><div class="stat-icon gold"><i data-lucide="shield-check"></i></div></div>
          <div class="stat-value">${sysCnt} รายการ</div>
          <div class="stat-sub">งานอัตโนมัติและความปลอดภัย</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="audit-search" placeholder="ค้นหาผู้ดำเนินการ, รหัสเอกสาร, รายละเอียด..." value="${esc(filters.search)}" />
            </div>
            <select id="audit-action" class="filter-select">
              <option value="all" ${filters.action === 'all' ? 'selected' : ''}>ทุกประเภทกิจกรรม</option>
              <option value="LOGIN" ${filters.action === 'LOGIN' ? 'selected' : ''}>LOGIN</option>
              <option value="CREATE" ${filters.action === 'CREATE' ? 'selected' : ''}>CREATE</option>
              <option value="UPDATE" ${filters.action === 'UPDATE' ? 'selected' : ''}>UPDATE</option>
              <option value="DELETE" ${filters.action === 'DELETE' ? 'selected' : ''}>DELETE</option>
              <option value="EMAIL" ${filters.action === 'EMAIL' ? 'selected' : ''}>EMAIL</option>
              <option value="BACKUP" ${filters.action === 'BACKUP' ? 'selected' : ''}>BACKUP</option>
              <option value="ANONYMIZE" ${filters.action === 'ANONYMIZE' ? 'selected' : ''}>PDPA ANONYMIZE</option>
            </select>
            <select id="audit-table" class="filter-select">
              <option value="all" ${filters.table === 'all' ? 'selected' : ''}>ทุกตาราง</option>
              <option value="bills" ${filters.table === 'bills' ? 'selected' : ''}>bills (ค่าส่วนกลาง)</option>
              <option value="finance_ledger" ${filters.table === 'finance_ledger' ? 'selected' : ''}>finance_ledger (รายรับ-จ่าย)</option>
              <option value="units" ${filters.table === 'units' ? 'selected' : ''}>units (บ้าน/ยูนิต)</option>
              <option value="users" ${filters.table === 'users' ? 'selected' : ''}>users (ผู้ใช้งาน)</option>
              <option value="maintenance_requests" ${filters.table === 'maintenance_requests' ? 'selected' : ''}>maintenance_requests</option>
              <option value="parcels" ${filters.table === 'parcels' ? 'selected' : ''}>parcels (พัสดุ)</option>
              <option value="visitors" ${filters.table === 'visitors' ? 'selected' : ''}>visitors (ผู้มาติดต่อ)</option>
              <option value="system_settings" ${filters.table === 'system_settings' ? 'selected' : ''}>system_settings (ตั้งค่า)</option>
            </select>
          </div>
          <div class="action-group">
            <button type="button" class="btn btn-outline" onclick="Views.exportAuditCsv()">
              <i data-lucide="download"></i><span>Export Excel</span>
            </button>
            <button type="button" class="btn btn-primary" onclick="Views.triggerBackupNow()">
              <i data-lucide="database-backup"></i><span>สำรองฐานข้อมูลทันที</span>
            </button>
          </div>
        </div>
        <div class="card-body no-pad">
          ${logs.length === 0
            ? UI.emptyStateHtml({ icon: 'file-clock', title: 'ไม่พบประวัติการใช้งาน', message: 'ไม่มีบันทึกเหตุการณ์ที่ตรงกับตัวกรอง' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>วัน - เวลา</th>
                    <th>ผู้ดำเนินการ</th>
                    <th>กิจกรรม</th>
                    <th>ตาราง / รหัสอ้างอิง</th>
                    <th>รายละเอียดเหตุการณ์</th>
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(l => `
                    <tr>
                      <td style="white-space:nowrap">${UI.formatDateTime(l.event_at)}</td>
                      <td><span class="cell-primary">${esc(l.actor_name)}</span><span class="cell-sub">${esc(l.actor_role)}</span></td>
                      <td>${actionBadge(l.action)}</td>
                      <td><span class="cell-primary">${esc(l.table_name)}</span><span class="cell-sub">${esc(l.record_id)}</span></td>
                      <td>${esc(l.summary)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'audit-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    const trigger = (page = 1, pageSize = pg.pageSize) => renderAudit(container, user, {
      search: document.getElementById('audit-search').value,
      action: document.getElementById('audit-action').value,
      table: document.getElementById('audit-table').value,
      page,
      pageSize
    });
    UI.bindPagination('audit-pg', (p, sz) => trigger(p, sz));
    document.getElementById('audit-action').addEventListener('change', () => trigger(1));
    document.getElementById('audit-table').addEventListener('change', () => trigger(1));
    let timer;
    document.getElementById('audit-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => trigger(1), 300); });
  }

  function exportAuditCsv() {
    const logs = window.__SVM_CURRENT_AUDIT_LOGS__ || [];
    if (!logs.length) { UI.toast('ไม่มีข้อมูล Log สำหรับส่งออก', 'info'); return; }
    const headers = ['รหัส Log', 'วัน-เวลา', 'ผู้ดำเนินการ', 'บทบาท', 'กิจกรรม', 'ตาราง', 'รหัสอ้างอิง', 'รายละเอียด'];
    const rows = logs.map(l => [l.id, l.event_at, l.actor_name, l.actor_role, l.action, l.table_name, l.record_id, l.summary]);
    exportCsv(`SVM_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    UI.toast(`ส่งออก Audit Logs สำเร็จ (${logs.length} รายการ)`, 'success');
  }

  async function triggerBackupNow() {
    await UI.confirmDialog({
      title: 'สำรองฐานข้อมูลลง Google Drive',
      message: 'ระบบจะคัดลอกไฟล์ Google Sheets ทั้งหมดเก็บไว้ในโฟลเดอร์สำรองข้อมูลอย่างปลอดภัย',
      confirmText: 'เริ่มสำรองข้อมูล',
      loadingText: 'กำลังสำรองฐานข้อมูล...',
      variant: 'gold',
      icon: 'database-backup',
      onConfirm: async () => {
        try {
          const res = await API.post('/api/system/backup', {});
          UI.toast(res.message, 'success');
          App.reloadCurrentView();
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      }
    });
  }

  Object.assign(window.Views, { renderAudit, exportAuditCsv, triggerBackupNow });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('audit', renderAudit);
  });
})();
