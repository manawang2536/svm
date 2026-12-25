// UI Helpers: Formatters, Badges, Toasts, Modals, Loading/Empty/Error States, Role Menus
const UI = (() => {
  const ROLE_META = {
    admin: { label: 'นิติบุคคล / ผู้ดูแลระบบ', short: 'Admin' },
    staff: { label: 'เจ้าหน้าที่ / ช่างซ่อมบำรุง', short: 'Staff' },
    resident: { label: 'ลูกบ้านโครงการ', short: 'Resident' },
    security: { label: 'เจ้าหน้าที่รักษาความปลอดภัย', short: 'Security' }
  };

  const ROLE_MENUS = {
    admin: [
      { section: 'ภาพรวมบริหาร' },
      { id: 'dashboard', label: 'แดชบอร์ดนิติบุคคล', icon: 'layout-dashboard', subtitle: 'ภาพรวมการเงิน การเข้าอยู่อาศัย และงานบริการโครงการ' },
      { section: 'การจัดการโครงการ' },
      { id: 'units', label: 'บ้านและลูกบ้าน', icon: 'home', subtitle: 'ทะเบียนยูนิต ข้อมูลเจ้าของบ้าน และสถานะการเข้าอยู่' },
      { id: 'billing', label: 'ค่าส่วนกลางและใบแจ้งหนี้', icon: 'receipt', subtitle: 'ออกใบแจ้งหนี้ ติดตามยอดค้างชำระ และบันทึกการรับเงิน' },
      { id: 'finance', label: 'รายรับ-รายจ่ายหมู่บ้าน', icon: 'landmark', subtitle: 'บัญชีรายรับ-รายจ่ายโครงการแบบโปร่งใส เปิดเผยต่อลูกบ้าน' },
      { id: 'maintenance', label: 'งานแจ้งซ่อมบำรุง', icon: 'wrench', subtitle: 'ติดตามคำร้องแจ้งซ่อม กำหนดความเร่งด่วน และปิดงาน' },
      { section: 'บริการและชุมชน' },
      { id: 'parcels', label: 'จัดการพัสดุ', icon: 'package', subtitle: 'รับฝากและส่งมอบพัสดุให้ลูกบ้าน' },
      { id: 'visitors', label: 'ผู้มาติดต่อ (Visitor)', icon: 'shield-check', subtitle: 'ประวัติการเข้า-ออกผู้มาติดต่อภายในโครงการ' },
      { id: 'facilities', label: 'จองพื้นที่ส่วนกลาง', icon: 'calendar-check', subtitle: 'อนุมัติและจัดการตารางการใช้สโมสรและสิ่งอำนวยความสะดวก' },
      { id: 'announcements', label: 'ประกาศข่าวสาร', icon: 'megaphone', subtitle: 'เผยแพร่ข่าวสาร กิจกรรม และประกาศสำคัญถึงลูกบ้าน' },
      { section: 'ตั้งค่าระบบ' },
      { id: 'users', label: 'จัดการผู้ใช้งาน', icon: 'users', subtitle: 'สร้างบัญชีลูกบ้าน/เจ้าหน้าที่ รีเซ็ตรหัสผ่าน และเชื่อม LINE User ID' },
      { id: 'audit', label: 'ประวัติการใช้งาน (Log)', icon: 'file-clock', subtitle: 'ตรวจสอบประวัติการเข้าสู่ระบบ การแก้ไขข้อมูล และการสำรองฐานข้อมูล (Audit Trail)' },
      { id: 'cloud-guide', label: 'คู่มือ Google Cloud', icon: 'cloud-cog', subtitle: 'ขั้นตอนตั้งค่า Google Cloud API + Node.js เพื่อเพิ่มความเร็วระบบ 5-15 เท่า' },
      { id: 'settings', label: 'ตั้งค่าโครงการ', icon: 'settings', subtitle: 'กำหนดชื่อหมู่บ้าน ข้อมูลติดต่อ บัญชีธนาคาร และ QR Code รับชำระเงิน' }
    ],
    staff: [
      { section: 'งานปฏิบัติการ' },
      { id: 'dashboard', label: 'แดชบอร์ดเจ้าหน้าที่', icon: 'layout-dashboard', subtitle: 'คิวงานซ่อมบำรุง พัสดุรอส่งมอบ และคำขอพื้นที่ส่วนกลาง' },
      { id: 'maintenance', label: 'คิวงานแจ้งซ่อม', icon: 'wrench', subtitle: 'รับเรื่อง อัปเดตสถานะ และบันทึกผลการซ่อมบำรุง' },
      { id: 'parcels', label: 'รับ-ส่งมอบพัสดุ', icon: 'package', subtitle: 'บันทึกพัสดุเข้าใหม่และยืนยันการรับพัสดุ' },
      { id: 'facilities', label: 'ตารางจองพื้นที่ส่วนกลาง', icon: 'calendar-check', subtitle: 'ตรวจสอบและอนุมัติการจองสโมสร' },
      { section: 'ข้อมูลอ้างอิง' },
      { id: 'units', label: 'ทำเนียบบ้านและลูกบ้าน', icon: 'home', subtitle: 'ค้นหาข้อมูลบ้านเลขที่และเบอร์ติดต่อลูกบ้าน' },
      { id: 'announcements', label: 'ประกาศข่าวสาร', icon: 'megaphone', subtitle: 'ประกาศแจ้งเตือนและข่าวสารโครงการ' }
    ],
    resident: [
      { section: 'บ้านของฉัน' },
      { id: 'dashboard', label: 'หน้าหลักลูกบ้าน', icon: 'layout-dashboard', subtitle: 'สรุปค่าส่วนกลาง พัสดุ งานซ่อม และประกาศล่าสุด' },
      { id: 'billing', label: 'ค่าส่วนกลางของฉัน', icon: 'credit-card', subtitle: 'ตรวจสอบใบแจ้งหนี้และชำระค่าส่วนกลางออนไลน์' },
      { id: 'finance', label: 'รายรับ-รายจ่ายหมู่บ้าน', icon: 'landmark', subtitle: 'รายงานการเงินส่วนกลางแบบโปร่งใส ตรวจสอบได้ทุกเดือน' },
      { id: 'maintenance', label: 'แจ้งซ่อมออนไลน์', icon: 'wrench', subtitle: 'ส่งคำร้องแจ้งซ่อมและติดตามความคืบหน้า' },
      { section: 'บริการลูกบ้าน' },
      { id: 'parcels', label: 'พัสดุของฉัน', icon: 'package', subtitle: 'ตรวจสอบพัสดุที่รอรับ ณ สำนักงานนิติบุคคล' },
      { id: 'visitors', label: 'ลงทะเบียนผู้มาติดต่อ', icon: 'user-check', subtitle: 'แจ้งรายชื่อผู้มาติดต่อล่วงหน้าเพื่อความสะดวกรวดเร็ว' },
      { id: 'facilities', label: 'จองพื้นที่ส่วนกลาง', icon: 'calendar-check', subtitle: 'จองห้องประชุม สนามเทนนิส และพื้นที่สโมสร' },
      { id: 'announcements', label: 'ประกาศจากนิติบุคคล', icon: 'megaphone', subtitle: 'ติดตามข่าวสารและกำหนดการสำคัญของหมู่บ้าน' }
    ],
    security: [
      { section: 'ศูนย์รักษาความปลอดภัย' },
      { id: 'dashboard', label: 'แดชบอร์ด รปภ.', icon: 'shield', subtitle: 'ภาพรวมผู้มาติดต่อภายในโครงการและรายการลงทะเบียนล่วงหน้า' },
      { id: 'visitors', label: 'บันทึกผู้มาติดต่อ (Gate)', icon: 'scan-line', subtitle: 'Check-In / Check-Out รถและผู้มาติดต่อหน้าป้อม' },
      { id: 'parcels', label: 'รับฝากพัสดุหน้าป้อม', icon: 'package', subtitle: 'บันทึกพัสดุที่มาส่งนอกเวลาทำการนิติบุคคล' },
      { section: 'ข้อมูลอ้างอิง' },
      { id: 'units', label: 'ค้นหาบ้านและเบอร์ติดต่อ', icon: 'home', subtitle: 'ตรวจสอบรายชื่อเจ้าของบ้านเพื่อยืนยันการเข้าพบ' },
      { id: 'announcements', label: 'ประกาศและมาตรการ', icon: 'megaphone', subtitle: 'ประกาศด้านความปลอดภัยและกิจกรรมโครงการ' }
    ]
  };

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(val) {
    return '฿' + Number(val || 0).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function formatDate(str) {
    if (!str) return '-';
    const d = new Date(str.replace(' ', 'T'));
    if (isNaN(d.getTime())) return escapeHtml(str);
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
  }

  function formatThaiLongDate(str) {
    if (!str) return '-';
    const d = new Date(String(str).replace(' ', 'T'));
    if (isNaN(d.getTime())) return escapeHtml(str);
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function bahtText(num) {
    const val = Number(num || 0);
    if (!isFinite(val) || val === 0) return 'ศูนย์บาทถ้วน';
    const digits = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
    const positions = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];
    function readInt(nStr) {
      let out = '';
      const len = nStr.length;
      for (let i = 0; i < len; i++) {
        const d = Number(nStr[i]);
        const pos = (len - i - 1) % 6;
        const isMillionBoundary = (len - i - 1) > 0 && pos === 0;
        if (d !== 0) {
          if (pos === 1 && d === 1) out += 'สิบ';
          else if (pos === 1 && d === 2) out += 'ยี่สิบ';
          else if (pos === 0 && d === 1 && len > 1 && nStr[i - 1] !== '0') out += 'เอ็ด';
          else out += digits[d] + positions[pos];
        }
        if (isMillionBoundary) out += 'ล้าน';
      }
      return out;
    }
    const [intPart, decPart] = val.toFixed(2).split('.');
    let result = (intPart === '0' ? '' : readInt(intPart) + 'บาท');
    if (decPart === '00') result += 'ถ้วน';
    else result += readInt(decPart) + 'สตางค์';
    return result;
  }

  function formatDateTime(str) {
    if (!str) return '-';
    const d = new Date(str.replace(' ', 'T'));
    if (isNaN(d.getTime())) return escapeHtml(str);
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' }) +
      ' ' + d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
  }

  function badge(type, text) {
    return `<span class="badge badge-${type}">${escapeHtml(text)}</span>`;
  }

  function statusBadge(status) {
    const map = {
      occupied: ['success', 'เข้าอยู่อาศัย'],
      rented: ['info', 'ปล่อยเช่า'],
      vacant: ['neutral', 'บ้านว่าง'],
      paid: ['success', 'ชำระแล้ว'],
      verifying: ['info', 'รอตรวจสอบสลิป'],
      pending: ['warning', 'รอดำเนินการ'],
      overdue: ['danger', 'ค้างชำระ'],
      in_progress: ['info', 'กำลังดำเนินการ'],
      completed: ['success', 'เสร็จสิ้น'],
      cancelled: ['neutral', 'ยกเลิก'],
      arrived: ['gold', 'รอรับพัสดุ'],
      picked_up: ['success', 'รับแล้ว'],
      pre_approved: ['gold', 'ลงทะเบียนล่วงหน้า'],
      checked_in: ['info', 'อยู่ในโครงการ'],
      checked_out: ['neutral', 'ออกจากโครงการแล้ว'],
      approved: ['success', 'อนุมัติแล้ว'],
      rejected: ['danger', 'ไม่อนุมัติ'],
      available: ['success', 'เปิดให้บริการ'],
      maintenance: ['warning', 'ปิดปรับปรุง']
    };
    const [cls, label] = map[status] || ['neutral', status];
    return badge(cls, label);
  }

  function priorityBadge(p) {
    const map = {
      low: ['neutral', 'ปกติ'],
      medium: ['info', 'ปานกลาง'],
      high: ['warning', 'สำคัญ'],
      urgent: ['danger', 'เร่งด่วน'],
      normal: ['neutral', 'ทั่วไป'],
      important: ['gold', 'สำคัญ']
    };
    const [cls, label] = map[p] || ['neutral', p];
    return badge(cls, label);
  }

  function refreshIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  function toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const iconName = type === 'error' ? 'alert-circle' : (type === 'info' ? 'info' : 'check-circle-2');
    el.innerHTML = `<i data-lucide="${iconName}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    refreshIcons();
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 250);
    }, 3400);
  }

  function openModal({ title, subtitle = '', bodyHtml, onMount }) {
    const overlay = document.getElementById('modal-overlay');
    const titleEl = document.getElementById('modal-title');
    const subEl = document.getElementById('modal-subtitle');
    const bodyEl = document.getElementById('modal-body');

    titleEl.textContent = title;
    if (subtitle) {
      subEl.textContent = subtitle;
      subEl.classList.remove('hidden');
    } else {
      subEl.classList.add('hidden');
    }
    bodyEl.innerHTML = bodyHtml;
    overlay.classList.remove('hidden');
    refreshIcons();
    if (onMount) onMount(bodyEl);
  }

  function confirmDialog({
    title = 'ยืนยันการดำเนินการ',
    message = '',
    confirmText = 'ยืนยัน',
    cancelText = 'ยกเลิก',
    loadingText = 'กำลังดำเนินการ...',
    variant = 'primary', // 'primary' | 'success' | 'danger' | 'gold'
    icon = '',
    onConfirm = null
  } = {}) {
    return new Promise((resolve) => {
      const iconName = icon || (variant === 'danger' ? 'trash-2' : variant === 'success' ? 'check-circle-2' : variant === 'gold' ? 'sparkles' : 'help-circle');
      const btnCls = variant === 'danger' ? 'btn-danger' : variant === 'success' ? 'btn-success' : variant === 'gold' ? 'btn-gold' : 'btn-primary';
      const overlay = document.createElement('div');
      overlay.className = 'dialog-overlay';
      overlay.innerHTML = `
        <div class="dialog-card" role="alertdialog" aria-modal="true">
          <div class="dialog-icon ${variant}"><i data-lucide="${iconName}"></i></div>
          <h4 class="dialog-title">${escapeHtml(title)}</h4>
          <p class="dialog-message">${escapeHtml(message)}</p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-dlg="cancel">${escapeHtml(cancelText)}</button>
            <button type="button" class="btn ${btnCls}" data-dlg="ok">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
      refreshIcons();

      let busy = false;
      const cancelBtn = overlay.querySelector('[data-dlg="cancel"]');
      const okBtn = overlay.querySelector('[data-dlg="ok"]');

      const cleanup = (val) => {
        document.removeEventListener('keydown', onKey);
        overlay.remove();
        resolve(val);
      };

      const handleConfirm = async () => {
        if (busy) return;
        if (typeof onConfirm !== 'function') {
          cleanup(true);
          return;
        }
        busy = true;
        okBtn.disabled = true;
        cancelBtn.disabled = true;
        okBtn.innerHTML = `<span class="mini-spinner"></span><span>${escapeHtml(loadingText)}</span>`;
        try {
          const result = await onConfirm();
          cleanup(result !== false);
        } catch (err) {
          cleanup(false);
        }
      };

      const onKey = (e) => {
        if (busy) return;
        if (e.key === 'Escape') cleanup(false);
        if (e.key === 'Enter') handleConfirm();
      };
      document.addEventListener('keydown', onKey);
      overlay.addEventListener('click', (e) => { if (!busy && e.target === overlay) cleanup(false); });
      cancelBtn.addEventListener('click', () => { if (!busy) cleanup(false); });
      okBtn.addEventListener('click', handleConfirm);
      okBtn.focus();
    });
  }

  function promptDialog({
    title = 'กรอกข้อมูล',
    message = '',
    defaultValue = '',
    placeholder = '',
    confirmText = 'ยืนยัน',
    cancelText = 'ยกเลิก',
    loadingText = 'กำลังดำเนินการ...',
    variant = 'primary',
    icon = 'edit-3',
    inputType = 'text',
    onConfirm = null
  } = {}) {
    return new Promise((resolve) => {
      const btnCls = variant === 'danger' ? 'btn-danger' : variant === 'success' ? 'btn-success' : variant === 'gold' ? 'btn-gold' : 'btn-primary';
      const overlay = document.createElement('div');
      overlay.className = 'dialog-overlay';
      overlay.innerHTML = `
        <div class="dialog-card" role="dialog" aria-modal="true">
          <div class="dialog-icon ${variant}"><i data-lucide="${icon}"></i></div>
          <h4 class="dialog-title">${escapeHtml(title)}</h4>
          ${message ? `<p class="dialog-message">${escapeHtml(message)}</p>` : ''}
          <input type="${escapeHtml(inputType)}" class="dialog-input" value="${escapeHtml(defaultValue)}" placeholder="${escapeHtml(placeholder)}" />
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-dlg="cancel">${escapeHtml(cancelText)}</button>
            <button type="button" class="btn ${btnCls}" data-dlg="ok">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
      refreshIcons();

      let busy = false;
      const inputEl = overlay.querySelector('.dialog-input');
      const cancelBtn = overlay.querySelector('[data-dlg="cancel"]');
      const okBtn = overlay.querySelector('[data-dlg="ok"]');

      const cleanup = (val) => {
        document.removeEventListener('keydown', onKey);
        overlay.remove();
        resolve(val);
      };

      const submit = async () => {
        if (busy) return;
        const val = inputEl.value;
        if (typeof onConfirm !== 'function') {
          cleanup(val);
          return;
        }
        busy = true;
        inputEl.disabled = true;
        okBtn.disabled = true;
        cancelBtn.disabled = true;
        okBtn.innerHTML = `<span class="mini-spinner"></span><span>${escapeHtml(loadingText)}</span>`;
        try {
          await onConfirm(val);
          cleanup(val);
        } catch (err) {
          cleanup(null);
        }
      };

      const onKey = (e) => {
        if (busy) return;
        if (e.key === 'Escape') cleanup(null);
        if (e.key === 'Enter') submit();
      };
      document.addEventListener('keydown', onKey);
      overlay.addEventListener('click', (e) => { if (!busy && e.target === overlay) cleanup(null); });
      cancelBtn.addEventListener('click', () => { if (!busy) cleanup(null); });
      okBtn.addEventListener('click', submit);
      inputEl.focus();
      inputEl.select();
    });
  }

  function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    const box = document.getElementById('modal-box');
    if (box) box.classList.remove('modal-wide');
    document.getElementById('modal-body').innerHTML = '';
  }

  const loadedCssSet = new Set();

  function loadPageCss(names) {
    const list = Array.isArray(names) ? names : [names];
    const promises = list.map(name => {
      if (loadedCssSet.has(name)) return Promise.resolve();
      loadedCssSet.add(name);
      return new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        const prefix = window.location.pathname.includes('/pages/') ? '../css/pages/' : 'css/pages/';
        link.href = `${prefix}${name}.css?v=20261214-6`;
        link.onload = resolve;
        link.onerror = resolve;
        document.head.appendChild(link);
      });
    });
    return Promise.all(promises);
  }

  let activeLoadingCount = 0;
  let lastActionBtn = null;
  let lastActionTs = 0;

  // Track the most recently clicked button or submitted form button globally
  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('button') : null;
    if (btn && !btn.disabled) {
      lastActionBtn = btn;
      lastActionTs = Date.now();
    }
  }, true);

  document.addEventListener('submit', (e) => {
    const submitBtn = e.submitter || (e.target && e.target.querySelector ? e.target.querySelector('button[type="submit"]') : null);
    if (submitBtn && !submitBtn.disabled) {
      lastActionBtn = submitBtn;
      lastActionTs = Date.now();
    }
  }, true);

  function inferButtonLoadingText(btn, method) {
    const txt = (btn.textContent || '').trim();
    if (/ลบ/.test(txt) || method === 'DELETE') return 'กำลังลบ...';
    if (/อนุมัติ/.test(txt)) return 'กำลังอนุมัติ...';
    if (/ยกเลิก/.test(txt)) return 'กำลังยกเลิก...';
    if (/ส่งมอบ|Check-In|Check-Out/i.test(txt)) return 'กำลังอัปเดต...';
    if (/ชำระ/.test(txt)) return 'กำลังบันทึก...';
    if (/เพิ่ม|สร้าง|ออกใบแจ้งหนี้|ส่งคำร้อง|ส่งคำขอ|เผยแพร่|ลงทะเบียน|จอง/.test(txt)) {
      return method === 'GET' ? 'กำลังโหลด...' : 'กำลังสร้าง...';
    }
    if (/บันทึก|อัปเดต/.test(txt)) return 'กำลังบันทึก...';
    if (method === 'POST') return 'กำลังสร้าง...';
    if (method === 'PUT') return 'กำลังบันทึก...';
    return 'กำลังโหลด...';
  }

  function lockActiveButton(method) {
    // Allow up to 6s window for buttons that trigger confirm() before calling API
    if (!lastActionBtn || (Date.now() - lastActionTs) > 6000) return () => {};
    const btn = lastActionBtn;
    lastActionBtn = null; // consume once
    if (!document.body.contains(btn) || btn.disabled) return () => {};
    if (btn.classList.contains('nav-item') || btn.classList.contains('icon-btn') || btn.classList.contains('profile-trigger') || btn.classList.contains('demo-btn')) {
      return () => {};
    }

    const originalHtml = btn.innerHTML;
    const label = inferButtonLoadingText(btn, method);
    btn.disabled = true;
    btn.innerHTML = `<span class="mini-spinner"></span><span>${escapeHtml(label)}</span>`;

    return () => {
      if (document.body.contains(btn)) {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
        refreshIcons();
      }
    };
  }

  function setGlobalLoading(active, message = 'กำลังดำเนินการ...') {
    const bar = document.getElementById('global-progress-bar');
    const pill = document.getElementById('global-status-pill');
    const textEl = document.getElementById('global-status-text');
    if (active) {
      activeLoadingCount++;
      if (textEl && message) textEl.textContent = message;
      if (bar) bar.classList.remove('hidden');
      if (pill) pill.classList.remove('hidden');
    } else {
      activeLoadingCount = Math.max(0, activeLoadingCount - 1);
      if (activeLoadingCount === 0) {
        if (bar) bar.classList.add('hidden');
        if (pill) pill.classList.add('hidden');
      }
    }
  }

  function loadingHtml(message = 'กำลังโหลดข้อมูลจาก Google Sheets...') {
    return `
      <div class="loading-banner">
        <span class="mini-spinner"></span>
        <span>${escapeHtml(message)}</span>
      </div>
      <div class="skeleton-grid">
        <div class="skeleton-box"></div>
        <div class="skeleton-box"></div>
        <div class="skeleton-box"></div>
        <div class="skeleton-box"></div>
      </div>
      <div class="skeleton-box skeleton-tall"></div>
    `;
  }

  function paginate(items, page = 1, pageSize = 10) {
    const total = (items || []).length;
    const size = Math.max(Number(pageSize) || 10, 1);
    const totalPages = Math.max(Math.ceil(total / size), 1);
    const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
    const startIdx = (safePage - 1) * size;
    const pageItems = (items || []).slice(startIdx, startIdx + size);
    return {
      items: pageItems,
      total,
      page: safePage,
      pageSize: size,
      totalPages,
      from: total === 0 ? 0 : startIdx + 1,
      to: Math.min(startIdx + size, total)
    };
  }

  function paginationHtml(pg, idPrefix = 'pg') {
    if (!pg || pg.total === 0) return '';
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(1, pg.page - Math.floor(maxButtons / 2));
    let end = Math.min(pg.totalPages, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) start = Math.max(1, end - maxButtons + 1);

    if (start > 1) {
      pages.push(`<button type="button" class="pg-btn" data-pg-goto="1">1</button>`);
      if (start > 2) pages.push(`<span class="pg-dots">...</span>`);
    }
    for (let p = start; p <= end; p++) {
      pages.push(`<button type="button" class="pg-btn ${p === pg.page ? 'active' : ''}" data-pg-goto="${p}">${p}</button>`);
    }
    if (end < pg.totalPages) {
      if (end < pg.totalPages - 1) pages.push(`<span class="pg-dots">...</span>`);
      pages.push(`<button type="button" class="pg-btn" data-pg-goto="${pg.totalPages}">${pg.totalPages}</button>`);
    }

    return `
      <div class="pagination-bar" id="${idPrefix}-bar">
        <div class="pagination-info">
          <span>แสดง <strong>${pg.from}–${pg.to}</strong> จากทั้งหมด <strong>${pg.total.toLocaleString('th-TH')}</strong> รายการ</span>
          <label class="pg-size-wrap">
            <span>ต่อหน้า</span>
            <select id="${idPrefix}-size" class="pg-size-select">
              ${[10, 25, 50, 100].map(n => `<option value="${n}" ${pg.pageSize === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="pagination-controls">
          <button type="button" class="pg-btn" data-pg-goto="${pg.page - 1}" ${pg.page <= 1 ? 'disabled' : ''}>ก่อนหน้า</button>
          ${pages.join('')}
          <button type="button" class="pg-btn" data-pg-goto="${pg.page + 1}" ${pg.page >= pg.totalPages ? 'disabled' : ''}>ถัดไป</button>
        </div>
      </div>
    `;
  }

  function bindPagination(idPrefix, onChange) {
    const bar = document.getElementById(`${idPrefix}-bar`);
    if (!bar) return;
    bar.querySelectorAll('[data-pg-goto]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const sizeEl = document.getElementById(`${idPrefix}-size`);
        onChange(Number(btn.dataset.pgGoto), sizeEl ? Number(sizeEl.value) : 10);
      });
    });
    const sizeEl = document.getElementById(`${idPrefix}-size`);
    if (sizeEl) {
      sizeEl.addEventListener('change', () => onChange(1, Number(sizeEl.value)));
    }
  }

  function emptyStateHtml({ icon = 'inbox', title = 'ไม่พบข้อมูล', message = 'ยังไม่มีรายการที่ตรงกับเงื่อนไขในขณะนี้', actionHtml = '' }) {
    return `
      <div class="state-box">
        <div class="state-icon"><i data-lucide="${icon}"></i></div>
        <h4>${escapeHtml(title)}</h4>
        <p>${escapeHtml(message)}</p>
        ${actionHtml}
      </div>
    `;
  }

  function errorStateHtml(message, retryFnName = 'App.reloadCurrentView()') {
    return `
      <div class="card">
        <div class="state-box">
          <div class="state-icon error"><i data-lucide="alert-triangle"></i></div>
          <h4>ไม่สามารถโหลดข้อมูลได้</h4>
          <p>${escapeHtml(message || 'เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์')}</p>
          <button type="button" class="btn btn-primary" onclick="${retryFnName}">
            <i data-lucide="refresh-cw"></i><span>ลองใหม่อีกครั้ง</span>
          </button>
        </div>
      </div>
    `;
  }

  return {
    ROLE_META,
    ROLE_MENUS,
    escapeHtml,
    formatCurrency,
    formatDate,
    formatThaiLongDate,
    bahtText,
    formatDateTime,
    badge,
    statusBadge,
    priorityBadge,
    refreshIcons,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    promptDialog,
    loadPageCss,
    lockActiveButton,
    setGlobalLoading,
    loadingHtml,
    paginate,
    paginationHtml,
    bindPagination,
    emptyStateHtml,
    errorStateHtml
  };
})();
window.UI = UI;
