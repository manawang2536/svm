(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml, driveImgUrl, exportCsv } = Helpers;

  // =========================================================================
  // 8B. TRANSPARENT VILLAGE FINANCE (INCOME & EXPENSE)
  // =========================================================================
  async function renderFinance(container, user, filters = { search: '', type: 'all', month: 'all', page: 1, pageSize: 10 }) {
    const qs = new URLSearchParams({ search: filters.search || '', type: filters.type || 'all', month: filters.month || 'all' }).toString();
    const data = await API.get(`/api/finance?${qs}`);
    const txs = data.transactions || [];
    const s = data.summary || { totalIncome: 0, totalExpense: 0, netBalance: 0 };
    const isAdmin = user.role === 'admin';
    window.__SVM_FINANCE_REPORT__ = { transactions: txs, summary: s, filters };
    const pg = UI.paginate(txs, filters.page || 1, filters.pageSize || 10);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h3>รายงานรายรับ-รายจ่ายหมู่บ้าน (Financial Transparency)</h3>
          <p>${isAdmin ? 'บันทึกรายรับ-รายจ่ายส่วนกลางและพิมพ์รายงานการเงินอย่างเป็นทางการสำหรับกรรมการและลูกบ้าน' : 'เปิดเผยข้อมูลรายรับ-รายจ่ายส่วนกลางจากนิติบุคคลแบบเรียลไทม์ เพื่อความโปร่งใสตรวจสอบได้'}</p>
        </div>
        ${isAdmin
          ? `<div class="action-group">
               <button type="button" class="btn btn-outline" onclick="Views.exportFinanceCsv()"><i data-lucide="download"></i><span>Export Excel</span></button>
               <button type="button" class="btn btn-gold" onclick="Views.openFinanceReportModal()"><i data-lucide="printer"></i><span>พิมพ์รายงานรายรับ-รายจ่าย</span></button>
               <button type="button" class="btn btn-primary" onclick="Views.openCreateFinanceModal()"><i data-lucide="plus"></i><span>บันทึกรายรับ-รายจ่าย</span></button>
             </div>`
          : UI.badge('gold', 'รายงานการเงินโปร่งใส • ตรวจสอบได้')
        }
      </div>

      <div class="stats-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="stat-card">
          <div class="stat-top">
            <span class="stat-label">รายรับรวม (ตามตัวกรอง)</span>
            <div class="stat-icon success"><i data-lucide="trending-up"></i></div>
          </div>
          <div class="stat-value" style="color:var(--success)">+${UI.formatCurrency(s.totalIncome)}</div>
          <div class="stat-sub">ค่าส่วนกลางและรายได้พื้นที่ส่วนกลาง</div>
        </div>
        <div class="stat-card">
          <div class="stat-top">
            <span class="stat-label">รายจ่ายรวม (ตามตัวกรอง)</span>
            <div class="stat-icon danger"><i data-lucide="trending-down"></i></div>
          </div>
          <div class="stat-value" style="color:var(--danger)">-${UI.formatCurrency(s.totalExpense)}</div>
          <div class="stat-sub">รปภ. ดูแลสวน ไฟฟ้า-ประปา และซ่อมบำรุง</div>
        </div>
        <div class="stat-card highlight">
          <div class="stat-top">
            <span class="stat-label">ยอดคงเหลือสุทธิ</span>
            <div class="stat-icon"><i data-lucide="landmark"></i></div>
          </div>
          <div class="stat-value">${UI.formatCurrency(s.netBalance)}</div>
          <div class="stat-sub">${s.netBalance >= 0 ? 'สถานะการเงินส่วนกลางสมดุล' : 'รายจ่ายสูงกว่ารายรับในช่วงนี้'}</div>
        </div>
      </div>

      <div class="dashboard-grid-2">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title"><i data-lucide="bar-chart-3"></i>เปรียบเทียบรายรับ-รายจ่ายรายเดือน</h4>
          </div>
          <div class="card-body">
            <div class="chart-wrap"><canvas id="chart-finance-trend"></canvas></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h4 class="card-title"><i data-lucide="pie-chart"></i>สัดส่วนรายจ่ายแยกตามหมวดหมู่</h4>
          </div>
          <div class="card-body">
            ${(data.charts?.expenseByCategory || []).length === 0
              ? UI.emptyStateHtml({ icon: 'pie-chart', title: 'ไม่มีข้อมูลรายจ่ายในช่วงที่เลือก' })
              : `<div class="chart-wrap"><canvas id="chart-finance-expense"></canvas></div>`
            }
          </div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="text" id="fin-search" placeholder="ค้นหารายการ, หมวดหมู่, เลขที่ใบสำคัญ..." value="${esc(filters.search)}" />
            </div>
            <select id="fin-type" class="filter-select">
              <option value="all" ${filters.type === 'all' ? 'selected' : ''}>รายรับและรายจ่ายทั้งหมด</option>
              <option value="income" ${filters.type === 'income' ? 'selected' : ''}>เฉพาะรายรับ</option>
              <option value="expense" ${filters.type === 'expense' ? 'selected' : ''}>เฉพาะรายจ่าย</option>
            </select>
            <select id="fin-month" class="filter-select">
              <option value="all" ${filters.month === 'all' ? 'selected' : ''}>ทุกเดือน</option>
              <option value="2026-12" ${filters.month === '2026-12' ? 'selected' : ''}>ธ.ค. 2569</option>
              <option value="2026-11" ${filters.month === '2026-11' ? 'selected' : ''}>พ.ย. 2569</option>
              <option value="2026-10" ${filters.month === '2026-10' ? 'selected' : ''}>ต.ค. 2569</option>
            </select>
          </div>
        </div>
        <div class="card-body no-pad">
          ${txs.length === 0
            ? UI.emptyStateHtml({ icon: 'landmark', title: 'ไม่พบรายการบัญชี', message: 'ไม่มีรายการรายรับ-รายจ่ายที่ตรงกับเงื่อนไขที่เลือก' })
            : `<div class="table-responsive"><table class="data-table">
                <thead>
                  <tr>
                    <th>วันที่ / เลขที่เอกสาร</th>
                    <th>ประเภท</th>
                    <th>หมวดหมู่ / รายละเอียด</th>
                    <th>ผู้รับเงิน / แหล่งที่มา</th>
                    <th style="text-align:right">จำนวนเงิน</th>
                    ${isAdmin ? '<th>จัดการ</th>' : ''}
                  </tr>
                </thead>
                <tbody>
                  ${pg.items.map(t => `
                    <tr>
                      <td><span class="cell-primary">${UI.formatDate(t.tx_date)}</span><span class="cell-sub">${esc(t.receipt_no)}</span></td>
                      <td>${t.tx_type === 'income' ? UI.badge('success', 'รายรับ') : UI.badge('danger', 'รายจ่าย')}</td>
                      <td>
                        <span class="cell-primary">${esc(t.title)}</span>
                        <span class="cell-sub">${esc(t.category)}${t.notes ? ' • ' + esc(t.notes) : ''}</span>
                      </td>
                      <td>${esc(t.vendor_or_payer || '-')}</td>
                      <td class="num-cell" style="text-align:right;color:${t.tx_type === 'income' ? 'var(--success)' : 'var(--danger)'}">
                        ${t.tx_type === 'income' ? '+' : '-'}${UI.formatCurrency(t.amount)}
                      </td>
                      ${isAdmin ? `<td><button type="button" class="btn btn-ghost-danger btn-sm" onclick="Views.deleteFinanceTx('${esc(t.id)}', '${esc(t.receipt_no)}')">ลบ</button></td>` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>${UI.paginationHtml(pg, 'fin-pg')}`
          }
        </div>
      </div>
    `;
    UI.refreshIcons();

    Charts.renderFinanceTrendChart('chart-finance-trend', data.charts?.monthlyTrend || []);
    if ((data.charts?.expenseByCategory || []).length > 0) {
      Charts.renderExpenseCategoryDoughnut('chart-finance-expense', data.charts.expenseByCategory);
    }

    const trigger = (page = 1, pageSize = pg.pageSize) => renderFinance(container, user, {
      search: document.getElementById('fin-search').value,
      type: document.getElementById('fin-type').value,
      month: document.getElementById('fin-month').value,
      page,
      pageSize
    });
    UI.bindPagination('fin-pg', (p, sz) => trigger(p, sz));
    document.getElementById('fin-type').addEventListener('change', () => trigger(1));
    document.getElementById('fin-month').addEventListener('change', () => trigger(1));
    let timer;
    document.getElementById('fin-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => trigger(1), 300); });
  }

  function openCreateFinanceModal() {
    UI.openModal({
      title: 'บันทึกรายรับ-รายจ่ายส่วนกลาง',
      subtitle: 'รายการที่เปิดเผยจะแสดงให้ลูกบ้านตรวจสอบได้ทันทีในหน้ารายงานการเงินโปร่งใส',
      bodyHtml: `
        <form id="finance-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-grid-2">
            <div class="form-group">
              <label>ประเภทรายการ *</label>
              <select name="tx_type" id="fin-modal-type" required>
                <option value="expense">รายจ่าย (Expense)</option>
                <option value="income">รายรับ (Income)</option>
              </select>
            </div>
            <div class="form-group">
              <label>วันที่ทำรายการ *</label>
              <input type="date" name="tx_date" value="2026-12-14" required />
            </div>
          </div>
          <div class="form-group">
            <label>หมวดหมู่ *</label>
            <select name="category" id="fin-modal-cat" required>
              <option value="ค่ารักษาความปลอดภัย (รปภ.)">ค่ารักษาความปลอดภัย (รปภ.)</option>
              <option value="ค่าดูแลสวนและทำความสะอาด">ค่าดูแลสวนและทำความสะอาด</option>
              <option value="ค่าไฟฟ้า-น้ำประปาส่วนกลาง">ค่าไฟฟ้า-น้ำประปาส่วนกลาง</option>
              <option value="ค่าซ่อมบำรุงและอะไหล่">ค่าซ่อมบำรุงและอะไหล่</option>
              <option value="ค่าบริหารนิติบุคคลและสำนักงาน">ค่าบริหารนิติบุคคลและสำนักงาน</option>
              <option value="ค่าส่วนกลางรับรวม">ค่าส่วนกลางรับรวม</option>
              <option value="รายได้พื้นที่ส่วนกลาง">รายได้พื้นที่ส่วนกลาง</option>
              <option value="รายได้อื่นๆ">รายได้อื่นๆ</option>
            </select>
          </div>
          <div class="form-group">
            <label>รายละเอียดรายการ *</label>
            <input name="title" required placeholder="เช่น ค่าซ่อมปั๊มน้ำสระว่ายน้ำ, รายรับค่าส่วนกลางงวดที่ 2" />
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label>คู่ค้า / ผู้รับเงิน / แหล่งที่มา</label>
              <input name="vendor_or_payer" placeholder="เช่น บจก. เอ็นจิเนียริ่ง จำกัด" />
            </div>
            <div class="form-group">
              <label>จำนวนเงิน (บาท) *</label>
              <input type="number" name="amount" required min="1" step="0.01" placeholder="0.00" />
            </div>
          </div>
          <div class="form-group">
            <label>หมายเหตุเพิ่มเติม</label>
            <input name="notes" placeholder="เช่น มีใบเสร็จรับเงินแนบที่สำนักงานนิติฯ" />
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer">
            <input type="checkbox" name="is_public" value="1" checked /> เปิดเผยรายการนี้ในรายงานการเงินโปร่งใสสำหรับลูกบ้าน
          </label>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="UI.closeModal()">ยกเลิก</button>
            <button type="submit" class="btn btn-primary">บันทึกรายการ</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#finance-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          fd.is_public = Boolean(fd.is_public);
          try {
            const res = await API.post('/api/finance', fd);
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

  async function openFinanceReportModal() {
    const rep = window.__SVM_FINANCE_REPORT__;
    if (!rep || !rep.transactions || rep.transactions.length === 0) {
      UI.toast('ไม่มีรายการรายรับ-รายจ่ายสำหรับพิมพ์ในตัวกรองปัจจุบัน', 'info');
      return;
    }
    let st = App.getSettings();
    if (!st || !st.village_name) {
      await App.loadSettings();
      st = App.getSettings();
    }

    const { transactions: txs, summary: s, filters } = rep;
    const fmt2 = (v) => Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const monthLabel = filters.month && filters.month !== 'all' ? `ประจำเดือน ${filters.month}` : 'สรุปรวมทุกรอบเดือน';
    const typeLabel = filters.type === 'income' ? ' (เฉพาะรายรับ)' : (filters.type === 'expense' ? ' (เฉพาะรายจ่าย)' : '');
    const printedAt = UI.formatThaiLongDate(new Date().toISOString());
    const netAbs = Math.abs(s.netBalance);
    const netText = (s.netBalance < 0 ? 'ติดลบ ' : '') + UI.bahtText(netAbs);

    UI.openModal({
      title: `รายงานสรุปรายรับ-รายจ่าย — ${monthLabel}`,
      subtitle: 'เอกสารทางการสำหรับนิติบุคคล คณะกรรมการหมู่บ้าน และบอร์ดประชาสัมพันธ์ลูกบ้าน',
      bodyHtml: `
        <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <span style="font-size:13px;color:var(--text-muted)">แสดงทั้งหมด ${txs.length} รายการ (เลือกตัวกรองเดือน/ประเภทก่อนกดพิมพ์ได้)</span>
          <div class="action-group">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
              <i data-lucide="printer"></i><span>พิมพ์ / บันทึกเป็น PDF</span>
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">ปิดหน้าต่าง</button>
          </div>
        </div>

        <div id="printable-receipt" class="receipt-paper">
          <div class="receipt-org" style="text-align:center">
            <div class="receipt-org-name" style="font-size:17px">${esc(st.village_name || 'นิติบุคคลหมู่บ้านจัดสรร เดอะ แกรนด์ เฮอริเทจ')}</div>
            <div class="receipt-org-addr">${esc(st.village_address || '')}</div>
          </div>

          <div class="receipt-main-title" style="margin:10px 0 4px">รายงานสรุปรายรับ-รายจ่ายโครงการ (INCOME & EXPENSE REPORT)</div>
          <div style="text-align:center;font-size:13.5px;margin-bottom:14px;color:#333">
            ${esc(monthLabel)}${esc(typeLabel)} • วันที่ออกรายงาน: ${esc(printedAt)}
          </div>

          <table class="receipt-table" style="margin-bottom:14px">
            <thead>
              <tr>
                <th style="width:33.3%">รวมรายรับทั้งสิ้น (บาท)</th>
                <th style="width:33.3%">รวมรายจ่ายทั้งสิ้น (บาท)</th>
                <th style="width:33.4%">ยอดคงเหลือสุทธิ (บาท)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="rc-center rc-bold" style="font-size:15px;color:#15803D">+${fmt2(s.totalIncome)}</td>
                <td class="rc-center rc-bold rc-red" style="font-size:15px">-${fmt2(s.totalExpense)}</td>
                <td class="rc-center rc-bold rc-yellow" style="font-size:15px">${fmt2(s.netBalance)}</td>
              </tr>
            </tbody>
          </table>

          <table class="receipt-table">
            <thead>
              <tr>
                <th style="width:6%">ลำดับ</th>
                <th style="width:12%">วันที่</th>
                <th style="width:14%">เลขที่เอกสาร</th>
                <th style="width:28%">หมวดหมู่ / รายละเอียด</th>
                <th style="width:16%">คู่ค้า / แหล่งที่มา</th>
                <th style="width:12%">รายรับ (บาท)</th>
                <th style="width:12%">รายจ่าย (บาท)</th>
              </tr>
            </thead>
            <tbody>
              ${txs.map((t, idx) => `
                <tr>
                  <td class="rc-center">${idx + 1}</td>
                  <td class="rc-center">${UI.formatDate(t.tx_date)}</td>
                  <td class="rc-center">${esc(t.receipt_no)}</td>
                  <td>
                    <div class="rc-bold">${esc(t.title)}</div>
                    <div style="font-size:12px;color:#444">${esc(t.category)}${t.notes ? ' • ' + esc(t.notes) : ''}</div>
                  </td>
                  <td>${esc(t.vendor_or_payer || '-')}</td>
                  <td class="rc-right">${t.tx_type === 'income' ? fmt2(t.amount) : '-'}</td>
                  <td class="rc-right">${t.tx_type === 'expense' ? fmt2(t.amount) : '-'}</td>
                </tr>
              `).join('')}
              <tr>
                <td colspan="5" class="rc-right rc-bold">รวมทั้งสิ้น (${txs.length} รายการ)</td>
                <td class="rc-right rc-bold" style="color:#15803D">${fmt2(s.totalIncome)}</td>
                <td class="rc-right rc-bold rc-red">${fmt2(s.totalExpense)}</td>
              </tr>
              <tr>
                <td colspan="5" class="rc-right rc-bold">ยอดคงเหลือสุทธิ (${esc(netText)})</td>
                <td colspan="2" class="rc-right rc-bold rc-yellow">${fmt2(s.netBalance)}</td>
              </tr>
            </tbody>
          </table>

          <div class="finance-sig-grid">
            <div class="receipt-signature">
              <div>ผู้จัดทำรายงาน</div>
              <div class="receipt-sig-box">
                ${st.signature_url ? `<img src="${esc(driveImgUrl(st.signature_url, 600))}" referrerpolicy="no-referrer" alt="ลายเซ็นผู้จัดทำ" class="receipt-sig-img" />` : '<div style="height:46px"></div>'}
              </div>
              <div class="receipt-sig-line"></div>
              <div class="receipt-sig-name">(${esc(st.receiver_name || 'ผู้จัดการนิติบุคคลหมู่บ้านจัดสรร')})</div>
              <div class="receipt-sig-name">วันที่ ${esc(printedAt)}</div>
            </div>
            <div class="receipt-signature">
              <div>ผู้ตรวจสอบ / อนุมัติ</div>
              <div class="receipt-sig-box"><div style="height:46px"></div></div>
              <div class="receipt-sig-line"></div>
              <div class="receipt-sig-name">(ประธาน / คณะกรรมการนิติบุคคลหมู่บ้านจัดสรร)</div>
              <div class="receipt-sig-name">วันที่ ........../........../..........</div>
            </div>
          </div>
        </div>
      `
    });

    const box = document.getElementById('modal-box');
    if (box) box.classList.add('modal-wide');
  }

  function exportFinanceCsv() {
    const rep = window.__SVM_FINANCE_REPORT__;
    const txs = rep && rep.transactions ? rep.transactions : [];
    if (!txs.length) { UI.toast('ไม่มีรายการบัญชีสำหรับส่งออก', 'info'); return; }
    const headers = ['วันที่', 'เลขที่เอกสาร', 'รอบเดือน', 'ประเภท', 'หมวดหมู่', 'รายละเอียด', 'คู่ค้า/แหล่งที่มา', 'รายรับ (บาท)', 'รายจ่าย (บาท)', 'หมายเหตุ'];
    const rows = txs.map(t => [
      t.tx_date, t.receipt_no, t.billing_month, t.tx_type === 'income' ? 'รายรับ' : 'รายจ่าย',
      t.category, t.title, t.vendor_or_payer || '-',
      t.tx_type === 'income' ? t.amount : 0,
      t.tx_type === 'expense' ? t.amount : 0,
      t.notes || ''
    ]);
    exportCsv(`SVM_Finance_Ledger_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    UI.toast(`ส่งออกรายงานรายรับ-รายจ่ายสำเร็จ (${txs.length} รายการ)`, 'success');
  }

  async function deleteFinanceTx(id, receiptNo) {
    const ok = await UI.confirmDialog({
      title: 'ยืนยันการลบรายการบัญชี',
      message: `ต้องการลบรายการรายรับ-รายจ่ายเลขที่ ${receiptNo} หรือไม่?`,
      confirmText: 'ลบรายการบัญชี',
      variant: 'danger'
    });
    if (!ok) return;
    try {
      const res = await API.del(`/api/finance/${id}`);
      UI.toast(res.message, 'success');
      App.reloadCurrentView();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  }


  Object.assign(window.Views, { renderFinance, openCreateFinanceModal, openFinanceReportModal, exportFinanceCsv, deleteFinanceTx });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('finance', renderFinance);
    
  });
})();
