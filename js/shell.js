// Shared Multi-Page App Shell (Sidebar, Topbar, Auth Guard, Profile, Notifications, Search)
const App = (() => {
  const USER_CACHE_KEY = 'svm_user_cache';
  const SETTINGS_CACHE_KEY = 'svm_settings_cache';
  const SETTINGS_TS_KEY = 'svm_settings_ts';
  const NOTIF_CACHE_KEY = 'svm_notif_cache';
  const NOTIF_TS_KEY = 'svm_notif_ts';
  const SETTINGS_TTL_MS = 10 * 60 * 1000; // 10 minutes
  const NOTIF_TTL_MS = 60 * 1000;         // 60 seconds

  const PAGE_FILES = {
    dashboard: 'dashboard.html',
    units: 'units.html',
    billing: 'billing.html',
    finance: 'finance.html',
    maintenance: 'maintenance.html',
    parcels: 'parcels.html',
    visitors: 'visitors.html',
    facilities: 'facilities.html',
    announcements: 'announcements.html',
    users: 'users.html',
    audit: 'audit.html',
    'cloud-guide': 'cloud-guide.html',
    settings: 'settings.html'
  };

  let currentUser = null;
  let currentPageId = 'dashboard';
  let currentRenderFn = null;
  let systemSettings = {};

  function readCachedJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  }

  function getUser() { return currentUser; }
  function setUser(u) {
    currentUser = u;
    if (u) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_CACHE_KEY);
    updateShellUserInfo();
  }

  function getSettings() { return systemSettings; }
  function setSettings(st) {
    systemSettings = st || {};
    localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(systemSettings));
    localStorage.setItem(SETTINGS_TS_KEY, String(Date.now()));
    applyBranding();
  }

  function applyBranding() {
    const name = systemSettings.village_name || 'The Grand Heritage';
    document.title = `SMART VILLAGE — ${name}`;
    const sub = document.querySelector('.brand-sub');
    if (sub) sub.textContent = name;
  }

  async function loadSettings(force = false) {
    const ts = Number(localStorage.getItem(SETTINGS_TS_KEY) || 0);
    if (!force && ts && (Date.now() - ts) < SETTINGS_TTL_MS && Object.keys(systemSettings).length > 0) {
      return; // Skip redundant GAS call — settings still fresh!
    }
    try {
      const { settings } = await API.get('/api/settings', { silent: true, noCache: force });
      setSettings(settings || {});
    } catch {}
  }

  function navigate(viewId, queryStr = '') {
    const file = PAGE_FILES[viewId] || 'dashboard.html';
    window.location.href = queryStr ? `${file}?${queryStr}` : file;
  }

  function injectShellDom() {
    const root = document.getElementById('app-shell');
    if (!root) return;
    root.innerHTML = `
      <div id="sidebar-backdrop" class="sidebar-backdrop hidden"></div>
      <aside id="sidebar" class="sidebar" aria-label="เมนูหลัก">
        <div class="sidebar-header">
          <div class="sidebar-brand">
            <div class="brand-emblem small"><i data-lucide="building-2"></i></div>
            <div class="brand-text">
              <span class="brand-name">SMART VILLAGE</span>
              <span class="brand-sub">The Grand Heritage</span>
            </div>
          </div>
          <button type="button" id="sidebar-close-btn" class="icon-btn mobile-only" aria-label="ปิดเมนู"><i data-lucide="x"></i></button>
        </div>
        <div class="sidebar-role-pill"><span class="role-dot"></span><span id="sidebar-role-label">กำลังโหลด...</span></div>
        <nav id="sidebar-nav" class="sidebar-nav"></nav>
        <div class="sidebar-footer">
          <button type="button" id="logout-btn" class="sidebar-logout">
            <i data-lucide="log-out"></i><span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      <div class="main-wrapper">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" id="menu-toggle-btn" class="icon-btn" aria-label="เปิด/ปิดเมนู"><i data-lucide="menu"></i></button>
            <div class="page-heading">
              <h2 id="topbar-title">กำลังโหลด...</h2>
              <p id="topbar-subtitle"></p>
            </div>
          </div>
          <div class="topbar-right">
            <div class="global-search" id="global-search-box">
              <i data-lucide="search"></i>
              <input type="text" id="global-search-input" placeholder="ค้นหาบ้านเลขที่, งานซ่อม, ประกาศ..." autocomplete="off" />
              <div id="global-search-results" class="search-dropdown hidden"></div>
            </div>
            <div class="topbar-dropdown-wrap">
              <button type="button" id="notif-toggle-btn" class="icon-btn notif-btn" aria-label="ศูนย์การแจ้งเตือน">
                <i data-lucide="bell"></i>
                <span id="notif-badge" class="notif-badge hidden">0</span>
              </button>
              <div id="notif-dropdown" class="dropdown-panel notif-panel hidden">
                <div class="dropdown-header">
                  <strong>ศูนย์การแจ้งเตือน</strong>
                  <button type="button" id="notif-read-all-btn" class="link-btn">อ่านทั้งหมด</button>
                </div>
                <div id="notif-list" class="notif-list"></div>
              </div>
            </div>
            <button type="button" id="profile-btn" class="profile-trigger" aria-label="โปรไฟล์ผู้ใช้งาน">
              <div class="avatar-circle" id="topbar-avatar">SV</div>
              <div class="profile-meta">
                <span class="profile-name" id="topbar-username">ผู้ใช้งาน</span>
                <span class="profile-role" id="topbar-role">บทบาท</span>
              </div>
              <i data-lucide="chevron-right" class="profile-chevron"></i>
            </button>
            <button type="button" id="topbar-logout-btn" class="icon-btn" title="ออกจากระบบ" aria-label="ออกจากระบบ" style="color:var(--danger);border-color:rgba(217,83,79,0.28)">
              <i data-lucide="log-out"></i>
            </button>
          </div>
        </header>
        <main id="page-content" class="page-content"></main>
      </div>
      <nav id="mobile-bottom-nav" class="mobile-bottom-nav" aria-label="เมนูหลักมือถือ"></nav>
    `;
  }

  function updateShellUserInfo() {
    if (!currentUser) return;
    const roleMeta = UI.ROLE_META[currentUser.role] || { label: currentUser.role, short: currentUser.role };
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('sidebar-role-label', roleMeta.label);
    setTxt('topbar-avatar', currentUser.avatar_initials || 'SV');
    setTxt('topbar-username', currentUser.full_name);
    setTxt('topbar-role', currentUser.unit_number ? `${roleMeta.short} • บ้าน ${currentUser.unit_number}` : roleMeta.label);
  }

  function renderSidebar() {
    const nav = document.getElementById('sidebar-nav');
    const items = UI.ROLE_MENUS[currentUser.role] || [];
    nav.innerHTML = items.map(item => {
      if (item.section) return `<div class="nav-section-label">${UI.escapeHtml(item.section)}</div>`;
      const isActive = item.id === currentPageId;
      const href = PAGE_FILES[item.id] || 'dashboard.html';
      return `<a class="nav-item ${isActive ? 'active' : ''}" href="${href}"><i data-lucide="${item.icon}"></i><span>${UI.escapeHtml(item.label)}</span></a>`;
    }).join('');

    const menuMeta = items.find(i => i.id === currentPageId);
    if (menuMeta) {
      document.getElementById('topbar-title').textContent = menuMeta.label;
      document.getElementById('topbar-subtitle').textContent = menuMeta.subtitle || '';
    }

    // Render Mobile Bottom Navigation Bar (top 4 role-specific tabs + "เมนูอื่น")
    const bottomNav = document.getElementById('mobile-bottom-nav');
    if (bottomNav) {
      const mobileTabsByRole = {
        admin: ['dashboard', 'billing', 'finance', 'maintenance'],
        resident: ['dashboard', 'billing', 'visitors', 'maintenance'],
        staff: ['dashboard', 'maintenance', 'parcels', 'facilities'],
        security: ['dashboard', 'visitors', 'parcels', 'announcements']
      };
      const shortLabels = {
        dashboard: 'หน้าหลัก', billing: 'ค่าส่วนกลาง', finance: 'รายรับ-จ่าย',
        maintenance: 'แจ้งซ่อม', parcels: 'พัสดุ', visitors: 'ผู้มาติดต่อ',
        facilities: 'จองพื้นที่', units: 'บ้าน/ลูกบ้าน', announcements: 'ประกาศ'
      };
      const tabIds = mobileTabsByRole[currentUser.role] || ['dashboard'];
      const tabLinks = tabIds.map(id => {
        const meta = items.find(i => i.id === id);
        if (!meta) return '';
        const active = id === currentPageId ? 'active' : '';
        return `<a class="mbn-item ${active}" href="${PAGE_FILES[id] || 'dashboard.html'}"><i data-lucide="${meta.icon}"></i><span>${shortLabels[id] || meta.label}</span></a>`;
      }).join('');
      bottomNav.innerHTML = `${tabLinks}<button type="button" id="mbn-more-btn" class="mbn-item"><i data-lucide="menu"></i><span>เมนูอื่น</span></button>`;
    }

    UI.refreshIcons();
  }

  function renderNotificationsDom(notifications, unreadCount) {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    if (unreadCount > 0) {
      badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
    const listEl = document.getElementById('notif-list');
    if (!notifications.length) {
      listEl.innerHTML = UI.emptyStateHtml({ icon: 'bell-off', title: 'ไม่มีการแจ้งเตือน', message: 'คุณได้ตรวจสอบการแจ้งเตือนทั้งหมดแล้ว' });
      UI.refreshIcons();
      return;
    }
    listEl.innerHTML = notifications.map(n => `
      <div class="notif-item ${n.is_read ? '' : 'unread'}" data-notif-id="${UI.escapeHtml(n.id)}" data-link="${UI.escapeHtml(n.link_view || 'dashboard')}">
        <span class="notif-dot ${UI.escapeHtml(n.type || 'info')}"></span>
        <div class="notif-content">
          <strong>${UI.escapeHtml(n.title)}</strong>
          <p>${UI.escapeHtml(n.message)}</p>
          <time>${UI.formatDateTime(n.created_at)}</time>
        </div>
      </div>
    `).join('');
    listEl.querySelectorAll('.notif-item').forEach(item => {
      item.addEventListener('click', () => {
        API.put(`/api/notifications/${item.dataset.notifId}/read`, {}, { silent: true, keepalive: true }).catch(() => {});
        navigate(item.dataset.link);
      });
    });
  }

  async function loadNotifications(force = false) {
    if (!currentUser) return;
    const ts = Number(sessionStorage.getItem(NOTIF_TS_KEY) || 0);
    if (!force && ts && (Date.now() - ts) < NOTIF_TTL_MS) {
      try {
        const cached = JSON.parse(sessionStorage.getItem(NOTIF_CACHE_KEY) || 'null');
        if (cached) {
          renderNotificationsDom(cached.notifications || [], cached.unreadCount || 0);
          return; // Skip redundant GAS call!
        }
      } catch {}
    }
    try {
      const res = await API.get('/api/notifications', { silent: true, noCache: force });
      sessionStorage.setItem(NOTIF_CACHE_KEY, JSON.stringify(res));
      sessionStorage.setItem(NOTIF_TS_KEY, String(Date.now()));
      renderNotificationsDom(res.notifications || [], res.unreadCount || 0);
    } catch {}
  }

  function openProfileModal() {
    const user = currentUser;
    if (!user) return;
    const roleInfo = UI.ROLE_META[user.role] || { label: user.role };
    UI.openModal({
      title: 'โปรไฟล์ผู้ใช้งาน',
      subtitle: `${roleInfo.label}${user.unit_number ? ' • บ้านเลขที่ ' + user.unit_number : ''}`,
      bodyHtml: `
        <form id="profile-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-group"><label>ชื่อ-นามสกุล *</label><input name="full_name" required value="${UI.escapeHtml(user.full_name)}" /></div>
          <div class="form-grid-2">
            <div class="form-group"><label>อีเมล *</label><input type="email" name="email" required value="${UI.escapeHtml(user.email)}" /></div>
            <div class="form-group"><label>เบอร์โทรศัพท์ *</label><input name="phone" required value="${UI.escapeHtml(user.phone)}" /></div>
          </div>
          <div class="form-group"><label>เปลี่ยนรหัสผ่านใหม่ (เว้นว่างหากไม่ต้องการเปลี่ยน)</label><input type="password" name="new_password" minlength="6" placeholder="อย่างน้อย 6 ตัวอักษร" /></div>
          <div class="form-actions" style="justify-content:space-between">
            <button type="button" id="modal-logout-btn" class="btn btn-ghost-danger"><i data-lucide="log-out"></i><span>ออกจากระบบ</span></button>
            <div class="action-group">
              <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
              <button type="submit" class="btn btn-primary">บันทึกโปรไฟล์</button>
            </div>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#modal-logout-btn').addEventListener('click', doLogout);
        body.querySelector('#profile-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = await API.put('/api/profile', fd);
            setUser(res.user);
            UI.toast(res.message, 'success');
            UI.closeModal();
          } catch (err) {
            UI.toast(err.message, 'error');
          }
        });
      }
    });
  }

  function doLogout() {
    const oldToken = API.getToken();
    if (oldToken) API.post('/api/auth/logout', {}, { silent: true, keepalive: true }).catch(() => {});
    API.setToken(null);
    localStorage.removeItem(USER_CACHE_KEY);
    window.location.href = 'login.html';
  }

  function bindShellEvents() {
    const openDrawer = () => {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebar-backdrop').classList.remove('hidden');
    };
    const closeDrawer = () => {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebar-backdrop').classList.add('hidden');
    };

    document.getElementById('menu-toggle-btn').addEventListener('click', openDrawer);
    const mbnMore = document.getElementById('mbn-more-btn');
    if (mbnMore) mbnMore.addEventListener('click', openDrawer);
    document.getElementById('sidebar-close-btn').addEventListener('click', closeDrawer);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeDrawer);
    document.getElementById('profile-btn').addEventListener('click', openProfileModal);

    // Instant Logout (Sidebar + Topbar)
    document.getElementById('logout-btn').addEventListener('click', doLogout);
    const topLogout = document.getElementById('topbar-logout-btn');
    if (topLogout) topLogout.addEventListener('click', doLogout);

    // Notifications
    const notifBtn = document.getElementById('notif-toggle-btn');
    const notifDropdown = document.getElementById('notif-dropdown');
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('hidden');
      if (!notifDropdown.classList.contains('hidden')) loadNotifications(true);
    });
    document.getElementById('notif-read-all-btn').addEventListener('click', async () => {
      try {
        await API.put('/api/notifications/read-all');
        UI.toast('อ่านการแจ้งเตือนทั้งหมดแล้ว', 'success');
        loadNotifications(true);
      } catch (err) { UI.toast(err.message, 'error'); }
    });

    // Global Search
    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    let searchTimer;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      const q = searchInput.value.trim();
      if (!q) { searchResults.classList.add('hidden'); return; }
      searchTimer = setTimeout(async () => {
        try {
          const { results } = await API.get(`/api/search?q=${encodeURIComponent(q)}`, { silent: true });
          if (!results.length) {
            searchResults.innerHTML = `<div class="search-result-item"><span>ไม่พบข้อมูลที่ตรงกับ "${UI.escapeHtml(q)}"</span></div>`;
          } else {
            searchResults.innerHTML = results.map(r => `
              <div class="search-result-item" data-view="${UI.escapeHtml(r.view)}">
                <strong>${UI.escapeHtml(r.label)}</strong><span>${UI.escapeHtml(r.sub)}</span>
              </div>
            `).join('');
            searchResults.querySelectorAll('.search-result-item[data-view]').forEach(el => {
              el.addEventListener('click', () => navigate(el.dataset.view));
            });
          }
          searchResults.classList.remove('hidden');
        } catch {}
      }, 250);
    });

    document.addEventListener('click', (e) => {
      if (!notifDropdown.contains(e.target) && !notifBtn.contains(e.target)) notifDropdown.classList.add('hidden');
      if (!document.getElementById('global-search-box').contains(e.target)) searchResults.classList.add('hidden');
    });

    document.getElementById('modal-close-btn').addEventListener('click', UI.closeModal);
    document.getElementById('modal-overlay').addEventListener('click', (e) => { if (e.target.id === 'modal-overlay') UI.closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') UI.closeModal(); });
    window.addEventListener('svm:unauthorized', () => {
      localStorage.removeItem(USER_CACHE_KEY);
      window.location.href = 'login.html';
    });
  }

  async function reloadCurrentView() {
    if (!currentRenderFn || !currentUser) return;
    const container = document.getElementById('page-content');
    if (window.Charts) Charts.destroyAll();
    container.innerHTML = UI.loadingHtml();
    try {
      await currentRenderFn(container, currentUser);
    } catch (err) {
      container.innerHTML = UI.errorStateHtml(err.message);
      UI.refreshIcons();
    }
  }

  async function bootPage(pageId, renderFn) {
    currentPageId = pageId;
    currentRenderFn = renderFn;

    const token = API.getToken();
    if (!token) {
      window.location.href = 'login.html';
      return;
    }

    // Load cached settings & user immediately for 0ms instant shell render
    systemSettings = readCachedJson(SETTINGS_CACHE_KEY) || {};
    currentUser = readCachedJson(USER_CACHE_KEY);

    if (!currentUser) {
      try {
        const res = await API.get('/api/auth/me');
        currentUser = res.user;
        localStorage.setItem(USER_CACHE_KEY, JSON.stringify(currentUser));
      } catch {
        API.setToken(null);
        window.location.href = 'login.html';
        return;
      }
    }

    // Role guard: redirect to dashboard if page not allowed for role
    const allowed = (UI.ROLE_MENUS[currentUser.role] || []).filter(i => i.id).map(i => i.id);
    if (!allowed.includes(pageId)) {
      window.location.href = 'dashboard.html';
      return;
    }

    injectShellDom();
    applyBranding();
    updateShellUserInfo();
    renderSidebar();
    bindShellEvents();

    // Register lightweight PWA Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('../sw.js').catch(() => {});
    }

    // Load page content immediately; refresh notifications & settings in background
    reloadCurrentView();
    loadNotifications();
    loadSettings();
  }

  return {
    bootPage,
    getUser,
    setUser,
    getSettings,
    setSettings,
    loadSettings,
    navigate,
    reloadCurrentView,
    loadNotifications
  };
})();
