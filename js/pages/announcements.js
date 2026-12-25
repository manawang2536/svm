(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml } = Helpers;

  // =========================================================================
  // 8. ANNOUNCEMENTS MODULE
  // =========================================================================
  async function renderAnnouncements(container, user, filters = { search: '', category: 'all' }) {
    const qs = new URLSearchParams(filters).toString();
    const { announcements } = await API.get(`/api/announcements?${qs}`);
    const canPost = user.role === 'admin' || user.role === 'staff';

    container.innerHTML = `
      <div class="card" style="margin-bottom:20px">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="ann-search" placeholder="ค้นหาประกาศข่าวสาร..." value="${esc(filters.search)}" />
            </div>
            <select id="ann-category" class="filter-select">
              <option value="all" ${filters.category === 'all' ? 'selected' : ''}>ทุกหมวดหมู่</option>
              <option value="บำรุงรักษา" ${filters.category === 'บำรุงรักษา' ? 'selected' : ''}>บำรุงรักษา</option>
              <option value="กิจกรรมหมู่บ้าน" ${filters.category === 'กิจกรรมหมู่บ้าน' ? 'selected' : ''}>กิจกรรมหมู่บ้าน</option>
              <option value="ความปลอดภัย" ${filters.category === 'ความปลอดภัย' ? 'selected' : ''}>ความปลอดภัย</option>
              <option value="ประกาศทั่วไป" ${filters.category === 'ประกาศทั่วไป' ? 'selected' : ''}>ประกาศทั่วไป</option>
            </select>
          </div>
          ${canPost ? `<button type="button" class="btn btn-primary" onclick="Views.openCreateAnnModal()"><i data-lucide="megaphone"></i><span>สร้างประกาศใหม่</span></button>` : ''}
        </div>
      </div>

      ${announcements.length === 0
        ? `<div class="card">${UI.emptyStateHtml({ icon: 'megaphone', title: 'ไม่พบประกาศข่าวสาร' })}</div>`
        : `<div style="display:flex;flex-direction:column;gap:14px">
            ${announcements.map(a => `
              <div class="announcement-card ${a.is_pinned ? 'pinned' : ''}">
                <div class="announcement-meta">
                  <div class="action-group">
                    ${a.is_pinned ? UI.badge('gold', 'ปักหมุด') : ''}
                    ${UI.badge('navy', a.category)}
                    ${UI.priorityBadge(a.priority)}
                  </div>
                  <div class="action-group">
                    <span>โดย ${esc(a.author_name || 'นิติบุคคล')} • ${UI.formatDateTime(a.created_at)}</span>
                    ${user.role === 'admin' ? `<button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.deleteAnn('${esc(a.id)}')">ลบ</button>` : ''}
                  </div>
                </div>
                <h4 style="margin:2px 0;font-size:17px;color:var(--navy)">${esc(a.title)}</h4>
                <p style="margin:0;color:var(--text-secondary);white-space:pre-line">${esc(a.content)}</p>
              </div>
            `).join('')}
          </div>`
      }
    `;
    UI.refreshIcons();

    const trigger = () => renderAnnouncements(container, user, {
      search: document.getElementById('ann-search').value,
      category: document.getElementById('ann-category').value
    });
    document.getElementById('ann-category').addEventListener('change', trigger);
    let t;
    document.getElementById('ann-search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(trigger, 300); });
  }

  function openCreateAnnModal() {
    UI.openModal({
      title: 'สร้างประกาศข่าวสารโครงการ',
      subtitle: 'ประกาศจะแสดงให้ลูกบ้านและเจ้าหน้าที่ทุกคนเห็นพร้อมส่งการแจ้งเตือน',
      bodyHtml: `
        <form id="ann-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-group">
            <label>หัวข้อประกาศ *</label>
            <input name="title" required placeholder="ระบุหัวข้อข่าวสารหรือประกาศสำคัญ" />
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>หมวดหมู่</label>
              <select name="category">
                <option value="ประกาศทั่วไป">ประกาศทั่วไป</option>
                <option value="บำรุงรักษา">บำรุงรักษา</option>
                <option value="กิจกรรมหมู่บ้าน">กิจกรรมหมู่บ้าน</option>
                <option value="ความปลอดภัย">ความปลอดภัย</option>
              </select>
            </div>
            <div class="form-group">
              <label>ความสำคัญ</label>
              <select name="priority">
                <option value="normal">ทั่วไป</option>
                <option value="important">สำคัญ</option>
                <option value="urgent">เร่งด่วน</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>เนื้อหาประกาศ *</label>
            <textarea name="content" rows="4" required placeholder="ระบุรายละเอียด วัน-เวลา และข้อปฏิบัติ"></textarea>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer">
            <input type="checkbox" name="is_pinned" value="1" /> ปักหมุดประกาศนี้ไว้ด้านบนสุด
          </label>
          <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer">
            <input type="checkbox" name="send_email" value="1" checked /> ส่งอีเมลแจ้งเตือนประกาศนี้ให้ลูกบ้านทุกคน (แบบ BCC ตาม PDPA)
          </label>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">เผยแพร่ประกาศ</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#ann-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          fd.is_pinned = Boolean(fd.is_pinned);
          fd.send_email = Boolean(fd.send_email);
          try {
            const res = await API.post('/api/announcements', fd);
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

  async function deleteAnn(id) {
    const ok = await UI.confirmDialog({
      title: 'ยืนยันการลบประกาศ',
      message: 'ต้องการลบประกาศข่าวสารนี้ออกจากหน้ากระดานโครงการหรือไม่?',
      confirmText: 'ลบประกาศ',
      variant: 'danger'
    });
    if (!ok) return;
    try {
      const res = await API.del(`/api/announcements/${id}`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }


  Object.assign(window.Views, { renderAnnouncements, openCreateAnnModal, deleteAnn });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('announcements', renderAnnouncements);
    
  });
})();
