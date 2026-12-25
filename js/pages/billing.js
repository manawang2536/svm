(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml, driveImgUrl, driveViewUrl, exportCsv } = Helpers;

  // =========================================================================
  // 3. BILLING & PAYMENTS MODULE
  // =========================================================================
  async function renderBilling(container, user, filters = { search: '', status: 'all', month: 'all', page: 1, pageSize: 10 }) {
    const qs = new URLSearchParams({ search: filters.search || '', status: filters.status || 'all', month: filters.month || 'all' }).toString();
    const { bills } = await API.get(`/api/bills?${qs}`);
    const isAdmin = user.role === 'admin';

    const paidBills = bills.filter(b => b.status === 'paid');
    const paidTotal = paidBills.reduce((s, b) => s + b.amount, 0);
    const unpaidTotal = bills.filter(b => b.status !== 'paid').reduce((s, b) => s + b.amount, 0);
    window.__SVM_CURRENT_PAID_BILLS__ = paidBills;
    window.__SVM_CURRENT_ALL_BILLS__ = bills;
    const pg = UI.paginate(bills, filters.page || 1, filters.pageSize || 10);

    container.innerHTML = `
      <div class="stats-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">จำนวนใบแจ้งหนี้ที่แสดง</span><div class="stat-icon navy"><i data-lucide="file-text"></i></div></div>
          <div class="stat-value">${bills.length} รายการ</div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">ยอดชำระแล้ว</span><div class="stat-icon success"><i data-lucide="check-circle-2"></i></div></div>
          <div class="stat-value">${UI.formatCurrency(paidTotal)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">ยอดรอชำระ / ค้างชำระ</span><div class="stat-icon danger"><i data-lucide="clock"></i></div></div>
          <div class="stat-value">${UI.formatCurrency(unpaidTotal)}</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="bills-search" placeholder="ค้นหาเลขที่ใบแจ้งหนี้, บ้านเลขที่..." value="${esc(filters.search)}" />
            </div>
            <select id="bills-status" class="filter-select">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>ทุกสถานะ</option>
              <option value="verifying" ${filters.status === 'verifying' ? 'selected' : ''}>รอตรวจสอบสลิป</option>
              <option value="pending" ${filters.status === 'pending' ? 'selected' : ''}>รอชำระ</option>
              <option value="overdue" ${filters.status === 'overdue' ? 'selected' : ''}>ค้างชำระ</option>
              <option value="paid" ${filters.status === 'paid' ? 'selected' : ''}>ชำระแล้ว</option>
            </select>
            <select id="bills-month" class="filter-select">
              <option value="all" ${filters.month === 'all' ? 'selected' : ''}>ทุกเดือน</option>
              <option value="2027-01" ${filters.month === '2027-01' ? 'selected' : ''}>ม.ค. 2570</option>
              <option value="2026-12" ${filters.month === '2026-12' ? 'selected' : ''}>ธ.ค. 2569</option>
              <option value="2026-11" ${filters.month === '2026-11' ? 'selected' : ''}>พ.ย. 2569</option>
              <option value="2026-10" ${filters.month === '2026-10' ? 'selected' : ''}>ต.ค. 2569</option>
            </select>
          </div>
          <div class="action-group">
            ${isAdmin && bills.length > 0 ? `<button type="button" class="btn btn-outline" onclick="Views.exportBillsCsv()"><i data-lucide="download"></i><span>Export Excel</span></button>` : ''}
            ${paidBills.length > 0 ? `<button type="button" class="btn btn-gold" onclick="Views.openBatchReceiptModal()"><i data-lucide="printer"></i><span>พิมพ์ใบเสร็จทั้งหมด (${paidBills.length} ใบ)</span></button>` : ''}
            ${isAdmin ? `<button type="button" class="btn btn-outline" onclick="Views.openBulkBillModal()"><i data-lucide="layers"></i><span>ออกบิลทั้งโครงการ</span></button>` : ''}
            ${isAdmin ? `<button type="button" class="btn btn-primary" onclick="Views.openCreateBillModal()"><i data-lucide="plus"></i><span>ออกบิลรายบ้าน</span></button>` : ''}
          </div>
        </div>
        <div class="card-body no-pad">
          ${bills.length === 0
            ? UI.emptyStateHtml({ icon: 'receipt', title: 'ไม่พบใบแจ้งหนี้', message: 'ไม่มีรายการที่ตรงกับเงื่อนไขการค้นหา' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>เลขที่ใบแจ้งหนี้</th>
                    <th>บ้านเลขที่ / เจ้าของ</th>
                    <th>รอบเดือน / รายการ</th>
                    <th>ครบกำหนด</th>
                    <th>จำนวนเงิน</th>
                    <th>สถานะ</th>
                    <th>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(b => `
                    <tr>
                      <td><span class="cell-primary">${esc(b.invoice_no)}</span>${b.payment_ref ? `<span class="cell-sub">Ref: ${esc(b.payment_ref)}</span>` : ''}</td>
                      <td><span class="cell-primary">บ้าน ${esc(b.unit_number)}</span><span class="cell-sub">${esc(b.owner_name)}</span></td>
                      <td><span>${esc(b.billing_month)}</span><span class="cell-sub">${esc(b.category)}</span></td>
                      <td>${UI.formatDate(b.due_date)}</td>
                      <td class="num-cell">${UI.formatCurrency(b.amount)}</td>
                      <td>${UI.statusBadge(b.status)}</td>
                      <td>
                        <div class="action-group">
                          ${b.status === 'paid'
                            ? `<button type="button" class="btn btn-primary btn-sm" onclick='Views.openReceiptModal(${JSON.stringify(b).replace(/'/g, "&#39;")})'><i data-lucide="printer"></i><span>ใบเสร็จ</span></button>
                               ${b.payment_slip_url ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openSlipPreviewModal('${esc(b.payment_slip_url)}', '${esc(b.invoice_no)}')"><i data-lucide="image"></i><span>สลิป</span></button>` : ''}
                               ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm" style="color:var(--danger);border-color:rgba(217,83,79,0.35)" onclick="Views.verifyBillPayment('${esc(b.id)}', '${esc(b.invoice_no)}', 'revoke')" title="ยกเลิกใบเสร็จเพื่อให้ลูกบ้านส่งหลักฐานใหม่"><i data-lucide="rotate-ccw"></i><span>ยกเลิกใบเสร็จ</span></button>` : ''}`
                            : b.status === 'verifying'
                              ? `${b.payment_slip_url ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openSlipPreviewModal('${esc(b.payment_slip_url)}', '${esc(b.invoice_no)}')"><i data-lucide="image"></i><span>สลิป</span></button>` : ''}
                                 ${isAdmin
                                   ? `<button type="button" class="btn btn-success btn-sm" onclick="Views.verifyBillPayment('${esc(b.id)}', '${esc(b.invoice_no)}', 'approve')">อนุมัติ</button>
                                      <button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.verifyBillPayment('${esc(b.id)}', '${esc(b.invoice_no)}', 'reject')">ปฏิเสธ</button>`
                                   : `<span class="cell-sub" style="color:var(--info)">รอนิติฯ ยืนยันเพื่อออกใบเสร็จ</span>`
                                 }`
                              : `<button type="button" class="btn btn-success btn-sm" onclick="Views.openPayBillModal('${esc(b.id)}', '${esc(b.invoice_no)}', ${b.amount})">ชำระเงิน</button>
                                 ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.sendBillReminder('${esc(b.id)}', '${esc(b.invoice_no)}')" title="ส่งอีเมลแจ้งเตือนลูกบ้าน"><i data-lucide="mail"></i><span>ส่งเมล</span></button>` : ''}`
                          }
                          ${isAdmin ? `<button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.deleteBill('${esc(b.id)}', '${esc(b.invoice_no)}')">ลบ</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'bills-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    const trigger = (page = 1, pageSize = pg.pageSize) => renderBilling(container, user, {
      search: document.getElementById('bills-search').value,
      status: document.getElementById('bills-status').value,
      month: document.getElementById('bills-month').value,
      page,
      pageSize
    });
    UI.bindPagination('bills-pg', (p, sz) => trigger(p, sz));
    document.getElementById('bills-status').addEventListener('change', () => trigger(1));
    document.getElementById('bills-month').addEventListener('change', () => trigger(1));
    let t;
    document.getElementById('bills-search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => trigger(1), 300); });
  }

  async function openBulkBillModal() {
    let st = App.getSettings();
    if (!st || !st.default_due_day) {
      await App.loadSettings();
      st = App.getSettings();
    }
    const dueDay = String(st.default_due_day || '20').padStart(2, '0');

    UI.openModal({
      title: 'ออกใบแจ้งหนี้พร้อมกันทั้งโครงการ',
      subtitle: 'ระบบจะคำนวณจากค่าส่วนกลางรายเดือนของแต่ละบ้าน และข้ามบ้านที่ออกบิลรอบนี้ไปแล้วโดยอัตโนมัติ (ไม่ซ้ำ)',
      bodyHtml: `
        <form id="bulk-bill-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-grid-2">
            <div class="form-group">
              <label>รอบเดือน (YYYY-MM) *</label>
              <input name="billing_month" value="2027-01" required placeholder="เช่น 2027-01" />
            </div>
            <div class="form-group">
              <label>วันครบกำหนดชำระ *</label>
              <input type="date" name="due_date" value="2027-01-${dueDay}" required />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>ประเภทค่าใช้จ่าย</label>
              <select name="category">
                <option value="ค่าส่วนกลาง">ค่าส่วนกลาง</option>
                <option value="ค่าขยะและภูมิทัศน์">ค่าขยะและภูมิทัศน์</option>
                <option value="ค่าบำรุงสระว่ายน้ำ/ส่วนเสริม">ค่าบำรุงสระว่ายน้ำ/ส่วนเสริม</option>
              </select>
            </div>
            <div class="form-group">
              <label>กลุ่มบ้านที่จะออกใบแจ้งหนี้</label>
              <select name="unit_scope">
                <option value="all">ทุกยูนิตในโครงการ (รวมบ้านว่าง)</option>
                <option value="occupied_only">เฉพาะบ้านที่เข้าอยู่และปล่อยเช่า</option>
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>จำนวนเดือน (คูณค่าส่วนกลางอัตโนมัติ)</label>
              <input type="number" name="months_count" value="1" min="1" max="12" required />
            </div>
            <div class="form-group">
              <label>ส่วนลดต่อหลัง (บาท)</label>
              <input type="number" name="discount" value="0" min="0" />
            </div>
          </div>
          <div class="form-group">
            <label>หมายเหตุ (แสดงบนใบเสร็จ)</label>
            <input name="notes" value="รวมค่าจัดเก็บขยะแล้ว" />
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary"><i data-lucide="layers"></i><span>ยืนยันออกใบแจ้งหนี้ทั้งโครงการ</span></button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#bulk-bill-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = await API.post('/api/bills/bulk', fd);
            UI.toast(res.message, 'success');
            UI.closeModal();
            App.reloadCurrentView();
            App.loadNotifications();
          } catch (err) {
            UI.toast(err.message, 'error');
          }
        });
      }
    });
  }

  async function openCreateBillModal() {
    const units = await fetchUnitsOptions();
    UI.openModal({
      title: 'ออกใบแจ้งหนี้ใหม่',
      subtitle: 'ระบบจะส่งการแจ้งเตือนไปยังลูกบ้านโดยอัตโนมัติ',
      bodyHtml: `
        <form id="bill-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-group">
            <label>เลือกบ้านเลขที่ *</label>
            <select name="unit_id" id="bill-unit-select" required>${unitSelectHtml(units)}</select>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>รอบเดือน *</label>
              <input name="billing_month" value="2026-12" required placeholder="YYYY-MM" />
            </div>
            <div class="form-group">
              <label>วันครบกำหนดชำระ *</label>
              <input type="date" name="due_date" value="2026-12-28" required />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>ประเภทค่าใช้จ่าย</label>
              <select name="category">
                <option value="ค่าส่วนกลาง">ค่าส่วนกลาง</option>
                <option value="ค่าบำรุงสระว่ายน้ำ/ส่วนเสริม">ค่าบำรุงสระว่ายน้ำ/ส่วนเสริม</option>
                <option value="ค่าขยะและภูมิทัศน์">ค่าขยะและภูมิทัศน์</option>
              </select>
            </div>
            <div class="form-group">
              <label>จำนวนเงินรวม (บาท) *</label>
              <input type="number" name="amount" id="bill-amount-input" value="${units[0]?.monthly_fee || 4000}" required min="1" />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>ส่วนลด (บาท)</label>
              <input type="number" name="discount" value="0" min="0" />
            </div>
            <div class="form-group">
              <label>จำนวนเดือน</label>
              <input type="number" name="months_count" value="1" min="1" max="24" />
            </div>
          </div>
          <div class="form-group">
            <label>หมายเหตุ (แสดงบนใบเสร็จ)</label>
            <input name="notes" placeholder="เช่น รวมค่าจัดเก็บขยะแล้ว" />
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">ออกใบแจ้งหนี้</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#bill-unit-select').addEventListener('change', (e) => {
          const found = units.find(u => String(u.id) === e.target.value);
          if (found) body.querySelector('#bill-amount-input').value = found.monthly_fee;
        });
        body.querySelector('#bill-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          try {
            const res = await API.post('/api/bills', fd);
            UI.toast(res.message, 'success');
            UI.closeModal();
            App.reloadCurrentView();
            App.loadNotifications();
          } catch (err) {
            UI.toast(err.message, 'error');
          }
        });
      }
    });
  }

  function buildReceiptPaperHtml(bill, st) {
    const months = Math.max(Number(bill.months_count || 1), 1);
    const subtotal = Number(bill.amount || 0);
    const discount = Number(bill.discount || 0);
    const netTotal = Math.max(subtotal - discount, 0);
    const perUnitRate = subtotal / months;
    const fmt2 = (v) => Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const receiptDate = UI.formatThaiLongDate(bill.paid_at || bill.created_at || new Date().toISOString());
    const periodLabel = bill.billing_month ? `(งวดเดือน ${bill.billing_month})` : '';
    const payMethodThai = {
      'PromptPay QR': 'โอนเงินผ่านพร้อมเพย์ (PromptPay QR)',
      'Bank Transfer': 'โอนเงินเข้าบัญชีออมทรัพย์',
      'Card': 'ชำระผ่านบัตรเครดิต/เดบิต',
      'Office': 'ชำระ ณ สำนักงานนิติบุคคล'
    }[bill.payment_method] || (bill.payment_method || 'โอนเงินเข้าบัญชีออมทรัพย์');

    return `
      <div class="receipt-paper receipt-page-break">
        <div class="receipt-org">
          <div class="receipt-org-name">${esc(st.village_name || 'นิติบุคคลหมู่บ้านจัดสรร เดอะ แกรนด์ เฮอริเทจ')}</div>
          <div class="receipt-org-addr">${esc(st.village_address || '')}</div>
        </div>

        <div class="receipt-main-title">ใบเสร็จรับเงิน / RECEIPT</div>

        <div class="receipt-meta-grid">
          <div>
            <div>ชื่อสมาชิก: <strong>${esc(bill.owner_name || '-')}</strong></div>
            <div>ที่อยู่: บ้านเลขที่ ${esc(bill.unit_number || '-')} ${esc(st.village_address || '')}</div>
          </div>
          <div class="receipt-meta-right">
            <div><strong>${esc(bill.invoice_no || '-')}</strong></div>
            <div>${esc(receiptDate)}</div>
          </div>
        </div>

        <table class="receipt-table">
          <thead>
            <tr>
              <th style="width:7%">ลำดับ</th>
              <th style="width:45%">รายการ</th>
              <th style="width:12%">เลขที่โฉนด</th>
              <th style="width:11%">แปลงละ</th>
              <th style="width:11%">จำนวนเดือน</th>
              <th style="width:14%">จำนวนเงิน</th>
            </tr>
          </thead>
          <tbody>
            <tr class="receipt-item-row">
              <td class="rc-center rc-top">1</td>
              <td class="rc-top">
                <div class="receipt-desc-wrap">
                  <div class="receipt-desc-text">
                    <div>${esc(bill.category || 'ค่าใช้จ่ายส่วนกลาง')}</div>
                    <div>${esc(periodLabel)}</div>
                    ${bill.notes ? `<div>(${esc(bill.notes)})</div>` : '<div>(รวมค่าจัดเก็บขยะแล้ว)</div>'}
                  </div>
                  ${bill.payment_slip_url ? `<img src="${esc(driveImgUrl(bill.payment_slip_url, 600))}" referrerpolicy="no-referrer" alt="หลักฐานการโอนเงิน" class="receipt-embedded-slip" />` : ''}
                </div>
              </td>
              <td class="rc-center rc-top">${esc(bill.title_deed_no || '-')}</td>
              <td class="rc-right rc-top">${fmt2(perUnitRate)}</td>
              <td class="rc-center rc-top">${months}</td>
              <td class="rc-right rc-top">${fmt2(subtotal)}</td>
            </tr>
            <tr>
              <td colspan="2" rowspan="4" class="rc-no-border"></td>
              <td colspan="3" class="rc-right rc-bold">รวม</td>
              <td class="rc-right rc-yellow">${fmt2(subtotal)}</td>
            </tr>
            <tr>
              <td colspan="3" class="rc-right rc-bold">ส่วนลด</td>
              <td class="rc-right rc-yellow rc-red">${fmt2(discount)}</td>
            </tr>
            <tr>
              <td colspan="3" class="rc-right rc-bold">รวมทั้งสิ้น</td>
              <td class="rc-right rc-yellow rc-bold">${fmt2(netTotal)}</td>
            </tr>
            <tr>
              <td colspan="3" class="rc-center rc-bold">จำนวนเงินทั้งสิ้น(ตัวอักษร)</td>
              <td class="rc-center">${esc(UI.bahtText(netTotal))}</td>
            </tr>
          </tbody>
        </table>

        <div class="receipt-footer">
          <div class="receipt-pay-info">
            <div>ชำระโดย : ${esc(payMethodThai)} ${esc(st.bank_name || '')} เลขที่บัญชี ${esc(st.bank_account_no || '-')}</div>
            <div>ชื่อบัญชี ${esc(st.bank_account_name || '-')}</div>
            ${bill.payment_ref ? `<div style="font-size:12px;color:#555;margin-top:2px">เลขอ้างอิงการโอน: ${esc(bill.payment_ref)}</div>` : ''}
          </div>
          <div class="receipt-signature">
            <div>ผู้รับ/จัดทำ</div>
            <div class="receipt-sig-box">
              ${st.signature_url
                ? `<img src="${esc(driveImgUrl(st.signature_url, 600))}" referrerpolicy="no-referrer" alt="ลายเซ็นผู้รับเงิน" class="receipt-sig-img" />`
                : `<div style="height:46px"></div>`
              }
            </div>
            <div class="receipt-sig-line"></div>
            <div class="receipt-sig-name">${esc(st.receiver_name || '')}</div>
          </div>
        </div>
      </div>
    `;
  }

  let html2canvasPromise = null;
  function ensureHtml2Canvas() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (html2canvasPromise) return html2canvasPromise;
    html2canvasPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
      s.onload = () => (window.html2canvas ? resolve(window.html2canvas) : reject(new Error('โหลดเครื่องมือสร้างรูปภาพไม่สำเร็จ')));
      s.onerror = () => reject(new Error('ไม่สามารถโหลดไลบรารีสร้างรูปภาพได้ กรุณาตรวจสอบอินเทอร์เน็ต'));
      document.head.appendChild(s);
    });
    return html2canvasPromise;
  }

  async function downloadReceiptAsImage(invoiceNo, btnEl) {
    const target = document.querySelector('#printable-receipt .receipt-paper') || document.getElementById('printable-receipt');
    if (!target) return;
    const origHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = '<span class="mini-spinner"></span><span>กำลังสร้างรูปภาพ...</span>';
    }
    try {
      const h2c = await ensureHtml2Canvas();
      const canvas = await h2c(target, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#FFFFFF',
        logging: false
      });
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `Receipt_${String(invoiceNo || 'SVM').replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      UI.toast(`บันทึกรูปภาพใบเสร็จ ${invoiceNo} เรียบร้อยแล้ว`, 'success');
    } catch (err) {
      UI.toast('ไม่สามารถบันทึกเป็นรูปภาพได้: ' + err.message, 'error');
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = origHtml;
        UI.refreshIcons();
      }
    }
  }

  async function openReceiptModal(bill) {
    let st = App.getSettings();
    if (!st || !st.village_name) {
      await App.loadSettings();
      st = App.getSettings();
    }

    UI.openModal({
      title: `ใบเสร็จรับเงิน — ${bill.invoice_no}`,
      subtitle: 'รูปแบบใบเสร็จรับเงินอย่างเป็นทางการ (รองรับการบันทึกเป็นรูปภาพ PNG และพิมพ์ PDF)',
      bodyHtml: `
        <div class="no-print" style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          <button type="button" id="receipt-save-img-btn" class="btn btn-gold btn-sm">
            <i data-lucide="image-down"></i><span>บันทึกเป็นรูปภาพ (PNG)</span>
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
            <i data-lucide="printer"></i><span>พิมพ์ / บันทึกเป็น PDF</span>
          </button>
          <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">ปิดหน้าต่าง</button>
        </div>
        <div id="printable-receipt">${buildReceiptPaperHtml(bill, st)}</div>
      `,
      onMount: (body) => {
        const imgBtn = body.querySelector('#receipt-save-img-btn');
        if (imgBtn) imgBtn.addEventListener('click', () => downloadReceiptAsImage(bill.invoice_no, imgBtn));
      }
    });

    const box = document.getElementById('modal-box');
    if (box) box.classList.add('modal-wide');
  }

  async function openBatchReceiptModal() {
    const paidBills = window.__SVM_CURRENT_PAID_BILLS__ || [];
    if (!paidBills.length) {
      UI.toast('ไม่มีใบแจ้งหนี้ที่ชำระแล้วในตัวกรองปัจจุบัน', 'info');
      return;
    }
    let st = App.getSettings();
    if (!st || !st.village_name) {
      await App.loadSettings();
      st = App.getSettings();
    }

    UI.openModal({
      title: `พิมพ์ใบเสร็จรับเงินทั้งหมด (${paidBills.length} ฉบับ)`,
      subtitle: 'จัดหน้าอัตโนมัติ 1 ใบเสร็จต่อ 1 หน้ากระดาษ — กดพิมพ์หรือเลือก Save as PDF เพื่อเก็บเป็นแฟ้มรวม',
      bodyHtml: `
        <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;background:var(--gold-soft);padding:12px 14px;border-radius:10px;border:1px solid var(--gold-border)">
          <span style="font-size:13.5px;color:var(--navy)"><strong>พร้อมพิมพ์ ${paidBills.length} ฉบับ</strong> (หากต้องการพิมพ์เฉพาะเดือน ให้เลือกตัวกรองเดือนก่อนกดปุ่มนี้)</span>
          <div class="action-group">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
              <i data-lucide="printer"></i><span>พิมพ์ / บันทึก PDF ทั้งหมด (${paidBills.length} ใบ)</span>
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">ปิด</button>
          </div>
        </div>
        <div id="printable-receipt" class="receipt-batch-stack">
          ${paidBills.map(b => buildReceiptPaperHtml(b, st)).join('')}
        </div>
      `
    });

    const box = document.getElementById('modal-box');
    if (box) box.classList.add('modal-wide');
  }

  function openSlipPreviewModal(slipUrl, invoiceNo) {
    const imgSrc = driveImgUrl(slipUrl, 1200);
    const fullLink = driveViewUrl(slipUrl);
    UI.openModal({
      title: `หลักฐานการชำระเงิน — ${invoiceNo}`,
      subtitle: 'สลิปการโอนเงินที่จัดเก็บใน Google Drive',
      bodyHtml: `
        <div style="text-align:center;display:flex;flex-direction:column;gap:14px;align-items:center">
          <img src="${esc(imgSrc)}" referrerpolicy="no-referrer" alt="Payment Slip"
               onerror="this.onerror=null;this.src='${esc(slipUrl)}';"
               style="max-width:100%;max-height:62vh;border-radius:12px;border:1px solid var(--border);object-fit:contain;background:#f8fafc" />
          <div class="action-group">
            <a href="${esc(fullLink)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">เปิดรูปขนาดเต็ม (Google Drive)</a>
            <button type="button" class="btn btn-primary btn-sm" onclick="UI.closeModal()">ปิดหน้าต่าง</button>
          </div>
        </div>
      `
    });
  }

  async function openPayBillModal(billId, invoiceNo, amount) {
    let st = App.getSettings();
    if (!st || !st.bank_name) {
      await App.loadSettings();
      st = App.getSettings();
    }
    let slipDataUrl = '';

    UI.openModal({
      title: `ชำระเงินใบแจ้งหนี้ ${invoiceNo}`,
      subtitle: `กรุณาโอนเงินและแนบสลิปหลักฐานการโอนเงิน`,
      bodyHtml: `
        <form id="pay-form" style="display:flex;flex-direction:column;gap:14px">
          <div style="background:var(--gold-soft);border:1px solid var(--gold-border);border-radius:10px;padding:14px;display:flex;justify-content:space-between;align-items:center">
            <span style="font-weight:600;color:var(--navy)">ยอดชำระสุทธิ</span>
            <strong style="font-size:22px;color:var(--navy)">${UI.formatCurrency(amount)}</strong>
          </div>

          <div style="background:var(--surface-subtle);border:1px solid var(--border);border-radius:12px;padding:14px;display:flex;gap:14px;align-items:center;flex-wrap:wrap">
            ${st.qr_code_url
              ? `<img src="${esc(driveImgUrl(st.qr_code_url, 600))}" referrerpolicy="no-referrer" alt="QR Code รับชำระเงิน" style="width:128px;height:128px;object-fit:contain;border-radius:10px;border:1px solid var(--border);background:#fff;padding:4px" />`
              : `<div style="width:110px;height:110px;border-radius:10px;border:1px dashed var(--border);display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--text-muted);font-size:11.5px;text-align:center;padding:8px"><i data-lucide="qr-code"></i><span>ยังไม่ได้ตั้งค่า QR Code</span></div>`
            }
            <div style="flex:1;min-width:190px;font-size:13.5px;display:flex;flex-direction:column;gap:3px">
              <strong style="color:var(--navy);font-size:14.5px">${esc(st.bank_name || 'บัญชีธนาคารนิติบุคคล')}</strong>
              <span>ชื่อบัญชี: <strong>${esc(st.bank_account_name || '-')}</strong></span>
              <span>เลขที่บัญชี: <strong style="color:var(--navy);font-size:15px">${esc(st.bank_account_no || '-')}</strong></span>
              ${st.promptpay_id ? `<span>พร้อมเพย์: <strong>${esc(st.promptpay_id)}</strong></span>` : ''}
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label>ช่องทางการชำระเงิน</label>
              <select name="payment_method">
                <option value="PromptPay QR">PromptPay QR Code</option>
                <option value="โอนผ่านธนาคาร">โอนผ่านธนาคาร (Mobile Banking)</option>
                <option value="ชำระที่สำนักงานนิติบุคคล">ชำระที่สำนักงานนิติบุคคล</option>
              </select>
            </div>
            <div class="form-group">
              <label>เลขอ้างอิงสลิป (ไม่บังคับ)</label>
              <input name="payment_ref" placeholder="เช่น 20261214XXXX" />
            </div>
          </div>

          <div class="form-group">
            <label>แนบหลักฐานการโอนเงิน (สลิป) * <span style="color:var(--danger);font-weight:500">(จำเป็นต้องแนบ)</span></label>
            <input type="file" id="pay-slip-input" accept="image/*" required />
            <div id="pay-slip-preview" class="hidden" style="margin-top:8px;text-align:center;background:var(--surface-subtle);padding:10px;border-radius:10px;border:1px solid var(--border)">
              <img id="pay-slip-img" src="" alt="Preview" style="max-height:180px;max-width:100%;border-radius:8px;object-fit:contain" />
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" id="pay-submit-btn" class="btn btn-success"><i data-lucide="upload"></i><span>ส่งหลักฐานและยืนยันชำระเงิน</span></button>
          </div>
        </form>
      `,
      onMount: (body) => {
        const fileInput = body.querySelector('#pay-slip-input');
        const previewBox = body.querySelector('#pay-slip-preview');
        const previewImg = body.querySelector('#pay-slip-img');
        const submitBtn = body.querySelector('#pay-submit-btn');

        fileInput.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) { slipDataUrl = ''; previewBox.classList.add('hidden'); return; }
          try {
            slipDataUrl = await compressImageFile(file, 1000, 0.82);
            previewImg.src = slipDataUrl;
            previewBox.classList.remove('hidden');
          } catch (err) {
            slipDataUrl = '';
            UI.toast(err.message, 'error');
          }
        });

        body.querySelector('#pay-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          if (!slipDataUrl) {
            UI.toast('กรุณาแนบรูปภาพหลักฐานการโอนเงิน (สลิป) ก่อนยืนยัน', 'error');
            return;
          }
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span>กำลังอัปโหลดหลักฐาน...</span>';
          const fd = Object.fromEntries(new FormData(e.target).entries());
          fd.payment_slip_data_url = slipDataUrl;
          try {
            const res = await API.put(`/api/bills/${billId}/pay`, fd);
            UI.toast(res.message, 'success');
            UI.closeModal();
            App.reloadCurrentView();
            App.loadNotifications();
          } catch (err) {
            UI.toast(err.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i data-lucide="upload"></i><span>ส่งหลักฐานและยืนยันชำระเงิน</span>';
            UI.refreshIcons();
          }
        });
      }
    });
  }

  function exportBillsCsv() {
    const bills = window.__SVM_CURRENT_ALL_BILLS__ || [];
    if (!bills.length) { UI.toast('ไม่มีข้อมูลสำหรับส่งออก', 'info'); return; }
    const headers = ['เลขที่ใบแจ้งหนี้', 'บ้านเลขที่', 'เจ้าของบ้าน', 'เลขที่โฉนด', 'รอบเดือน', 'รายการ', 'จำนวนเดือน', 'ยอดเงิน', 'ส่วนลด', 'ยอดสุทธิ', 'วันครบกำหนด', 'สถานะ', 'วันที่ชำระ', 'ช่องทางชำระ', 'เลขอ้างอิง'];
    const rows = bills.map(b => [
      b.invoice_no, b.unit_number, b.owner_name, b.title_deed_no || '-', b.billing_month,
      b.category, b.months_count || 1, b.amount, b.discount || 0,
      Math.max(Number(b.amount || 0) - Number(b.discount || 0), 0),
      b.due_date, b.status, b.paid_at || '', b.payment_method || '', b.payment_ref || ''
    ]);
    exportCsv(`SVM_Billing_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    UI.toast(`ส่งออกไฟล์ Excel/CSV สำเร็จ (${bills.length} รายการ)`, 'success');
  }

  async function verifyBillPayment(id, invoiceNo, action) {
    const runVerify = async (reason) => {
      try {
        const res = await API.put(`/api/bills/${id}/verify`, { action, reason: reason || '' });
        UI.toast(res.message, action === 'approve' ? 'success' : 'info');
        App.reloadCurrentView();
        App.loadNotifications(true);
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    };

    if (action === 'revoke') {
      await UI.promptDialog({
        title: `ยกเลิกใบเสร็จรับเงิน (${invoiceNo})`,
        message: `ใบแจ้งหนี้นี้จะถูกปรับสถานะกลับเป็น "รอชำระ" และล้างสลิปเดิมเพื่อให้ลูกบ้านส่งหลักฐานการโอนเงินใหม่ได้ กรุณาระบุเหตุผล:`,
        defaultValue: 'สลิปไม่ชัดเจนหรือข้อมูลไม่ถูกต้อง กรุณาส่งหลักฐานการชำระเงินใหม่',
        confirmText: 'ยืนยันยกเลิกใบเสร็จ',
        loadingText: 'กำลังยกเลิกใบเสร็จและแจ้งลูกบ้าน...',
        variant: 'danger',
        icon: 'rotate-ccw',
        onConfirm: (reason) => runVerify(reason)
      });
    } else if (action === 'reject') {
      await UI.promptDialog({
        title: `ปฏิเสธหลักฐานการโอนเงิน`,
        message: `ระบุเหตุผลสำหรับใบแจ้งหนี้ ${invoiceNo} เพื่อให้ลูกบ้านแนบสลิปใหม่อีกครั้ง`,
        defaultValue: 'สลิปไม่ชัดเจนหรือยอดเงินไม่ตรง กรุณาแนบหลักฐานใหม่',
        confirmText: 'ยืนยันปฏิเสธสลิป',
        loadingText: 'กำลังบันทึกและแจ้งลูกบ้าน...',
        variant: 'danger',
        icon: 'alert-triangle',
        onConfirm: (reason) => runVerify(reason)
      });
    } else {
      await UI.confirmDialog({
        title: 'ยืนยันอนุมัติการชำระเงิน',
        message: `อนุมัติสลิปและออกใบเสร็จรับเงินอย่างเป็นทางการสำหรับ ${invoiceNo} ใช่หรือไม่?`,
        confirmText: 'อนุมัติและออกใบเสร็จ',
        loadingText: 'กำลังอนุมัติและออกใบเสร็จ...',
        variant: 'success',
        icon: 'check-circle-2',
        onConfirm: () => runVerify('')
      });
    }
  }

  async function sendBillReminder(id, invoiceNo) {
    try {
      const res = await API.post(`/api/bills/${id}/remind`, {});
      UI.toast(res.message, 'success');
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }

  async function deleteBill(id, invoiceNo) {
    await UI.confirmDialog({
      title: 'ยืนยันการลบใบแจ้งหนี้',
      message: `ต้องการลบใบแจ้งหนี้เลขที่ ${invoiceNo} ออกจากรายการหรือไม่?`,
      confirmText: 'ลบใบแจ้งหนี้',
      loadingText: 'กำลังลบใบแจ้งหนี้...',
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await API.del(`/api/bills/${id}`);
          UI.toast(res.message, 'success');
          App.reloadCurrentView();
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      }
    });
  }


  Object.assign(window.Views, { renderBilling, openCreateBillModal, openBulkBillModal, openPayBillModal, exportBillsCsv, verifyBillPayment, sendBillReminder, openReceiptModal, openBatchReceiptModal, openSlipPreviewModal, deleteBill });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('billing', renderBilling);
    if (new URLSearchParams(location.search).get('action') === 'create') setTimeout(() => Views.openCreateBillModal(), 350);
  });
})();
