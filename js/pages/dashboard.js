(() => {
  const { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml } = Helpers;

  // =========================================================================
  // 1. ROLE-SPECIFIC DASHBOARDS
  // =========================================================================
  async function renderDashboard(container, user) {
    const data = await API.get('/api/dashboard');

    if (data.role === 'admin') {
      const s = data.stats;
      container.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card highlight">
            <div class="stat-top">
              <span class="stat-label">รายรับค่าส่วนกลางเดือนนี้</span>
              <div class="stat-icon"><i data-lucide="wallet"></i></div>
            </div>
            <div class="stat-value">${UI.formatCurrency(s.monthlyCollected)}</div>
            <div class="stat-sub">จัดเก็บแล้ว ${s.collectionRate}% จากยอด ${UI.formatCurrency(s.monthlyBilled)}</div>
          </div>

          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">ผู้อยู่อาศัยในหมู่บ้านทั้งหมด</span>
              <div class="stat-icon success"><i data-lucide="users"></i></div>
            </div>
            <div class="stat-value">${Number(s.totalResidents || 0).toLocaleString('th-TH')} คน</div>
            <div class="stat-sub">เข้าอยู่/เช่า ${s.occupiedUnits}/${s.totalUnits} ยูนิต (${s.occupancyRate}%) • ผู้มาติดต่อ ${s.activeVisitors}</div>
          </div>

          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">ยอดค้างชำระเกินกำหนด</span>
              <div class="stat-icon danger"><i data-lucide="alert-circle"></i></div>
            </div>
            <div class="stat-value">${UI.formatCurrency(s.overdueAmount)}</div>
            <div class="stat-sub">จำนวน ${s.overdueCount} ใบแจ้งหนี้ค้างชำระ</div>
          </div>

          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">งานซ่อมบำรุงที่เปิดอยู่</span>
              <div class="stat-icon gold"><i data-lucide="wrench"></i></div>
            </div>
            <div class="stat-value">${s.openMaintenance} รายการ</div>
            <div class="stat-sub">บ้านว่าง ${s.vacantUnits} ยูนิต • พัสดุรอรับ ${s.pendingParcels} ชิ้น</div>
          </div>
        </div>

        <div class="dashboard-grid-2">
          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="bar-chart-3"></i>สถิติการจัดเก็บค่าส่วนกลาง (6 เดือนล่าสุด)</h4>
              <button type="button" class="btn btn-outline btn-sm" onclick="App.navigate('billing')">จัดการใบแจ้งหนี้</button>
            </div>
            <div class="card-body">
              <div class="chart-wrap"><canvas id="chart-admin-revenue"></canvas></div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="pie-chart"></i>สัดส่วนสถานะงานแจ้งซ่อม</h4>
              <button type="button" class="btn btn-outline btn-sm" onclick="App.navigate('maintenance')">ดูงานทั้งหมด</button>
            </div>
            <div class="card-body">
              <div class="chart-wrap"><canvas id="chart-admin-maint"></canvas></div>
            </div>
          </div>
        </div>

        <div class="dashboard-grid-equal">
          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="receipt"></i>ใบแจ้งหนี้รอชำระ / ค้างชำระล่าสุด</h4>
              <button type="button" class="btn btn-primary btn-sm" onclick="Views.openCreateBillModal()">
                <i data-lucide="plus"></i><span>ออกใบแจ้งหนี้</span>
              </button>
            </div>
            <div class="card-body no-pad">
              ${data.overdueBills.length === 0
                ? UI.emptyStateHtml({ icon: 'check-circle', title: 'ไม่มีรายการค้างชำระ', message: 'ลูกบ้านทุกรายชำระค่าส่วนกลางครบถ้วนแล้ว' })
                : `<div class="table-responsive"><table class="data-table">
                    <thead><tr><th>บ้านเลขที่</th><th>เดือน</th><th>จำนวนเงิน</th><th>สถานะ</th><th></th></tr></thead>
                    <tbody>
                      ${data.overdueBills.map(b => `
                        <tr>
                          <td><span class="cell-primary">${esc(b.unit_number)}</span><span class="cell-sub">${esc(b.owner_name)}</span></td>
                          <td>${esc(b.billing_month)}</td>
                          <td class="num-cell">${UI.formatCurrency(b.amount)}</td>
                          <td>${UI.statusBadge(b.status)}</td>
                          <td><button type="button" class="btn btn-success btn-sm" onclick="Views.openPayBillModal('${esc(b.id)}', '${esc(b.invoice_no)}', ${b.amount})">รับชำระ</button></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table></div>`
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="clipboard-list"></i>รายการแจ้งซ่อมล่าสุด</h4>
              <button type="button" class="btn btn-outline btn-sm" onclick="App.navigate('maintenance')">จัดการทั้งหมด</button>
            </div>
            <div class="card-body no-pad">
              ${data.recentMaint.length === 0
                ? UI.emptyStateHtml({ icon: 'wrench', title: 'ไม่มีรายการแจ้งซ่อม' })
                : `<div class="table-responsive"><table class="data-table">
                    <thead><tr><th>รหัส / หัวข้อ</th><th>บ้าน</th><th>ความสำคัญ</th><th>สถานะ</th></tr></thead>
                    <tbody>
                      ${data.recentMaint.map(m => `
                        <tr>
                          <td><span class="cell-primary">${esc(m.title)}</span><span class="cell-sub">${esc(m.ticket_no)} • ${esc(m.category)}</span></td>
                          <td>${esc(m.unit_number)}</td>
                          <td>${UI.priorityBadge(m.priority)}</td>
                          <td>${UI.statusBadge(m.status)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table></div>`
              }
            </div>
          </div>
        </div>
      `;
      UI.refreshIcons();
      Charts.renderRevenueChart('chart-admin-revenue', data.charts.revenueTrend);
      Charts.renderMaintenanceDoughnut('chart-admin-maint', data.charts.maintenanceBreakdown);
      return;
    }

    if (data.role === 'staff') {
      const s = data.stats;
      container.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card highlight">
            <div class="stat-top">
              <span class="stat-label">งานซ่อมรอดำเนินการ</span>
              <div class="stat-icon"><i data-lucide="clock"></i></div>
            </div>
            <div class="stat-value">${s.pendingJobs} งาน</div>
            <div class="stat-sub">งานเร่งด่วน ${s.urgentJobs} รายการ</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">กำลังดำเนินการซ่อม</span>
              <div class="stat-icon navy"><i data-lucide="wrench"></i></div>
            </div>
            <div class="stat-value">${s.inProgressJobs} งาน</div>
            <div class="stat-sub">ปิดงานแล้วทั้งหมด ${s.completedJobs} งาน</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">พัสดุรอส่งมอบ</span>
              <div class="stat-icon gold"><i data-lucide="package"></i></div>
            </div>
            <div class="stat-value">${s.parcelArrived} ชิ้น</div>
            <div class="stat-sub">เก็บไว้ที่ห้องพัสดุสำนักงานนิติฯ</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">งานซ่อมที่ปิดงานแล้ว</span>
              <div class="stat-icon success"><i data-lucide="check-circle-2"></i></div>
            </div>
            <div class="stat-value">${s.completedJobs} งาน</div>
            <div class="stat-sub">ดำเนินการซ่อมบำรุงเสร็จสมบูรณ์</div>
          </div>
        </div>

        <div class="dashboard-grid-2">
          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="wrench"></i>คิวงานซ่อมบำรุงที่ต้องดำเนินการ</h4>
              <button type="button" class="btn btn-primary btn-sm" onclick="App.navigate('maintenance')">ไปหน้าคิวงาน</button>
            </div>
            <div class="card-body no-pad">
              ${data.workQueue.length === 0
                ? UI.emptyStateHtml({ icon: 'check-circle', title: 'ไม่มีงานซ่อมค้าง', message: 'ดำเนินการซ่อมบำรุงครบทุกคำร้องแล้ว' })
                : `<div class="table-responsive"><table class="data-table">
                    <thead><tr><th>งานซ่อม</th><th>บ้านเลขที่</th><th>ระดับ</th><th>สถานะ</th><th>จัดการ</th></tr></thead>
                    <tbody>
                      ${data.workQueue.map(m => `
                        <tr>
                          <td><span class="cell-primary">${esc(m.title)}</span><span class="cell-sub">${esc(m.ticket_no)} • ${esc(m.category)}</span></td>
                          <td>${esc(m.unit_number)}</td>
                          <td>${UI.priorityBadge(m.priority)}</td>
                          <td>${UI.statusBadge(m.status)}</td>
                          <td><button type="button" class="btn btn-outline btn-sm" onclick="Views.openUpdateMaintModal('${esc(m.id)}', '${esc(m.ticket_no)}', '${esc(m.status)}', '${esc(m.priority)}', \`${esc(m.resolution_notes || '')}\`)">อัปเดต</button></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table></div>`
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="bar-chart-2"></i>งานแจ้งซ่อมแยกตามหมวดหมู่</h4>
            </div>
            <div class="card-body">
              <div class="chart-wrap"><canvas id="chart-staff-cat"></canvas></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h4 class="card-title"><i data-lucide="package"></i>พัสดุรอส่งมอบให้ลูกบ้าน</h4>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openCreateParcelModal()">
              <i data-lucide="plus"></i><span>บันทึกพัสดุเข้าใหม่</span>
            </button>
          </div>
          <div class="card-body no-pad">
            ${data.waitingParcels.length === 0
              ? UI.emptyStateHtml({ icon: 'package', title: 'ไม่มีพัสดุรอรับ' })
              : `<div class="table-responsive"><table class="data-table">
                  <thead><tr><th>เลขพัสดุ</th><th>บ้านเลขที่</th><th>ผู้รับ</th><th>ขนส่ง</th><th>เวลารับเข้า</th><th></th></tr></thead>
                  <tbody>
                    ${data.waitingParcels.map(p => `
                      <tr>
                        <td class="cell-primary">${esc(p.tracking_no)}</td>
                        <td>${esc(p.unit_number)}</td>
                        <td>${esc(p.recipient_name)}</td>
                        <td>${esc(p.courier)}</td>
                        <td>${UI.formatDateTime(p.arrived_at)}</td>
                        <td><button type="button" class="btn btn-success btn-sm" onclick="Views.confirmPickupParcel('${esc(p.id)}', '${esc(p.tracking_no)}')">ส่งมอบแล้ว</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table></div>`
            }
          </div>
        </div>
      `;
      UI.refreshIcons();
      Charts.renderHorizontalBar(
        'chart-staff-cat',
        data.charts.byCategory.map(c => c.category),
        data.charts.byCategory.map(c => c.count),
        'จำนวนรายการ',
        '#14263D'
      );
      return;
    }

    if (data.role === 'resident') {
      const s = data.stats;
      const u = data.unit || {};
      const pendingVisits = data.pendingVisits || [];
      const pendingVisitsHtml = pendingVisits.length === 0 ? '' : `
        <div class="card" style="border:2px solid var(--gold);background:linear-gradient(135deg,#FFFDF7 0%,#FFFFFF 100%);margin-bottom:20px;box-shadow:var(--shadow-sm)">
          <div class="card-header" style="border-bottom-color:rgba(214,181,109,0.28)">
            <h4 class="card-title" style="color:var(--navy)"><i data-lucide="bell-ring" style="color:var(--gold-dark)"></i>มีผู้มาติดต่อบ้าน ${esc(u.unit_number || '')} ขณะนี้ (${pendingVisits.length} ราย) — กรุณากดยืนยัน</h4>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px">
            ${pendingVisits.map(v => `
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border-radius:12px;background:#fff;border:1px solid var(--border)">
                <div>
                  <div style="font-size:16px;font-weight:700;color:var(--navy)">${esc(v.visitor_name)} <span style="font-weight:600;color:var(--gold-dark)">• ทะเบียน ${esc(v.vehicle_plate || '-')}</span></div>
                  <div style="font-size:13.5px;color:var(--text-secondary);margin-top:2px">${esc(v.purpose)} • ผ่านป้อมเมื่อ ${UI.formatDateTime(v.check_in_at)} • รหัส ${esc(v.pass_code)}</div>
                </div>
                <div class="action-group" style="flex-wrap:wrap">
                  <button type="button" class="btn btn-success" onclick="Views.respondVisitor('${esc(v.id)}', 'confirm')">
                    <i data-lucide="check-circle-2"></i><span>ยืนยันมาติดต่อแล้ว</span>
                  </button>
                  <button type="button" class="btn btn-outline" onclick="Views.respondVisitor('${esc(v.id)}', 'not_home')">
                    <i data-lucide="home"></i><span>ไม่อยู่บ้าน</span>
                  </button>
                  <button type="button" class="btn btn-ghost-danger" onclick="Views.respondVisitor('${esc(v.id)}', 'wrong_house')">
                    <i data-lucide="alert-triangle"></i><span>มาผิดบ้าน / ไม่รู้จัก</span>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      container.innerHTML = `
        <div class="unit-hero">
          <div>
            <span class="unit-hero-tag">${esc(u.zone || 'The Grand Heritage')}</span>
            <h3>บ้านเลขที่ ${esc(u.unit_number || '-')} • ${esc(user.full_name)}</h3>
            <p>${esc(u.house_type || '')} • พื้นที่ ${u.area_sqw || '-'} ตร.ว. • ค่าส่วนกลางรายเดือน ${UI.formatCurrency(u.monthly_fee)}</p>
          </div>
          <div class="action-group">
            <button type="button" class="btn btn-gold" onclick="App.navigate('visitors', 'action=scan')">
              <i data-lucide="qr-code"></i><span>สแกน QR ประทับตราแขก</span>
            </button>
            <button type="button" class="btn btn-outline" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.25)" onclick="Views.openCreateMaintModal()">
              <i data-lucide="wrench"></i><span>แจ้งซ่อมออนไลน์</span>
            </button>
            <button type="button" class="btn btn-outline" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.25)" onclick="Views.openCreateVisitorModal()">
              <i data-lucide="user-plus"></i><span>แจ้งผู้มาติดต่อ</span>
            </button>
            <button type="button" class="btn btn-outline" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.25)" onclick="App.navigate('finance')">
              <i data-lucide="landmark"></i><span>รายรับ-รายจ่ายหมู่บ้าน</span>
            </button>
          </div>
        </div>

        ${pendingVisitsHtml}

        <div class="stats-grid">
          <div class="stat-card ${s.totalDue > 0 ? 'highlight' : ''}">
            <div class="stat-top">
              <span class="stat-label">ยอดค้างชำระปัจจุบัน</span>
              <div class="stat-icon ${s.totalDue > 0 ? '' : 'success'}"><i data-lucide="credit-card"></i></div>
            </div>
            <div class="stat-value">${UI.formatCurrency(s.totalDue)}</div>
            <div class="stat-sub">${s.unpaidCount > 0 ? `รอชำระ ${s.unpaidCount} รายการ` : 'ไม่มีรายการค้างชำระ'}</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">พัสดุรอรับที่นิติฯ</span>
              <div class="stat-icon gold"><i data-lucide="package"></i></div>
            </div>
            <div class="stat-value">${s.waitingParcels} ชิ้น</div>
            <div class="stat-sub">แสดงรหัสรับพัสดุที่สำนักงานนิติฯ</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">งานซ่อมที่กำลังติดตาม</span>
              <div class="stat-icon navy"><i data-lucide="wrench"></i></div>
            </div>
            <div class="stat-value">${s.openMaint} รายการ</div>
            <div class="stat-sub">ติดตามสถานะแบบเรียลไทม์</div>
          </div>
          <div class="stat-card" style="cursor:pointer" onclick="App.navigate('visitors')">
            <div class="stat-top">
              <span class="stat-label">ผู้มาติดต่อที่รอยืนยัน</span>
              <div class="stat-icon success"><i data-lucide="user-check"></i></div>
            </div>
            <div class="stat-value">${pendingVisits.length} ราย</div>
            <div class="stat-sub">${pendingVisits.length > 0 ? 'กดยืนยันผู้มาติดต่อบ้านของคุณ' : 'ไม่มีผู้มาติดต่อที่รอยืนยัน'}</div>
          </div>
        </div>

        <div class="dashboard-grid-2">
          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="receipt"></i>ใบแจ้งหนี้ที่รอชำระ</h4>
              <button type="button" class="btn btn-outline btn-sm" onclick="App.navigate('billing')">ประวัติทั้งหมด</button>
            </div>
            <div class="card-body no-pad">
              ${data.unpaidBills.length === 0
                ? UI.emptyStateHtml({ icon: 'check-circle-2', title: 'ชำระครบถ้วนแล้ว', message: 'ขอบคุณที่ชำระค่าส่วนกลางตรงเวลา' })
                : `<div class="table-responsive"><table class="data-table">
                    <thead><tr><th>ใบแจ้งหนี้</th><th>รายการ</th><th>ครบกำหนด</th><th>ยอดเงิน</th><th></th></tr></thead>
                    <tbody>
                      ${data.unpaidBills.map(b => `
                        <tr>
                          <td class="cell-primary">${esc(b.invoice_no)}</td>
                          <td>${esc(b.category)} (${esc(b.billing_month)})</td>
                          <td>${UI.formatDate(b.due_date)}</td>
                          <td class="num-cell">${UI.formatCurrency(b.amount)}</td>
                          <td><button type="button" class="btn btn-primary btn-sm" onclick="Views.openPayBillModal('${esc(b.id)}', '${esc(b.invoice_no)}', ${b.amount})">ชำระเงิน</button></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table></div>`
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="trending-up"></i>ประวัติค่าส่วนกลาง (6 เดือน)</h4>
            </div>
            <div class="card-body">
              <div class="chart-wrap"><canvas id="chart-res-billing"></canvas></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h4 class="card-title"><i data-lucide="megaphone"></i>ประกาศข่าวสารล่าสุดจากนิติบุคคล</h4>
            <button type="button" class="btn btn-outline btn-sm" onclick="App.navigate('announcements')">ดูประกาศทั้งหมด</button>
          </div>
          <div class="card-body">
            <div class="cards-grid-3" style="margin-bottom:0">
              ${data.announcements.map(a => `
                <div class="announcement-card ${a.is_pinned ? 'pinned' : ''}">
                  <div class="announcement-meta">
                    ${UI.badge('navy', a.category)}
                    <span>${UI.formatDate(a.created_at)}</span>
                  </div>
                  <strong style="color:var(--navy);font-size:15px">${esc(a.title)}</strong>
                  <p style="margin:0;font-size:13.5px;color:var(--text-secondary)">${esc(a.content.slice(0, 120))}${a.content.length > 120 ? '...' : ''}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      UI.refreshIcons();
      Charts.renderResidentBillingLine('chart-res-billing', data.charts.billingHistory);
      return;
    }

    if (data.role === 'security') {
      const s = data.stats;
      container.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card highlight">
            <div class="stat-top">
              <span class="stat-label">ผู้มาติดต่อภายในโครงการ</span>
              <div class="stat-icon"><i data-lucide="shield-alert"></i></div>
            </div>
            <div class="stat-value">${s.currentlyInside} ราย</div>
            <div class="stat-sub">ยังไม่ Check-Out ออกจากโครงการ</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">ลงทะเบียนล่วงหน้า (Pre-Approved)</span>
              <div class="stat-icon gold"><i data-lucide="user-check"></i></div>
            </div>
            <div class="stat-value">${s.preApproved} ราย</div>
            <div class="stat-sub">ลูกบ้านแจ้งล่วงหน้า รอเข้าโครงการ</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">ออกจากโครงการแล้ว</span>
              <div class="stat-icon success"><i data-lucide="log-out"></i></div>
            </div>
            <div class="stat-value">${s.checkedOut} ราย</div>
            <div class="stat-sub">รวมบันทึกทั้งหมด ${s.totalLogs} รายการ</div>
          </div>
          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">พัสดุรอส่งมอบ</span>
              <div class="stat-icon navy"><i data-lucide="package"></i></div>
            </div>
            <div class="stat-value">${s.parcelsWaiting} ชิ้น</div>
            <div class="stat-sub">ตรวจสอบที่ระบบรับฝากพัสดุ</div>
          </div>
        </div>

        <div class="dashboard-grid-2">
          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="scan-line"></i>ผู้มาติดต่อที่อยู่ในโครงการ & รอเข้าพบ</h4>
              <div class="action-group">
                <button type="button" class="btn btn-gold btn-sm" onclick="App.navigate('visitors', 'action=scan')">
                  <i data-lucide="qr-code"></i><span>สแกน QR บัตรผ่าน</span>
                </button>
                <button type="button" class="btn btn-primary btn-sm" onclick="Views.openCreateVisitorModal()">
                  <i data-lucide="plus"></i><span>บันทึกผู้มาติดต่อเข้า</span>
                </button>
              </div>
            </div>
            <div class="card-body no-pad">
              ${data.activeVisitors.length === 0
                ? UI.emptyStateHtml({ icon: 'shield-check', title: 'ไม่มีผู้มาติดต่อค้างในโครงการ' })
                : `<div class="table-responsive"><table class="data-table">
                    <thead><tr><th>ผู้มาติดต่อ / ทะเบียน</th><th>บ้านปลายทาง</th><th>สถานะ / ประทับตรา</th><th>การจัดการหน้าป้อม</th></tr></thead>
                    <tbody>
                      ${data.activeVisitors.map(v => `
                        <tr>
                          <td><span class="cell-primary">${esc(v.visitor_name)}</span><span class="cell-sub">${esc(v.pass_code)} • ทะเบียน ${esc(v.vehicle_plate)}</span></td>
                          <td><span class="cell-primary">บ้าน ${esc(v.unit_number)}</span></td>
                          <td>
                            ${UI.statusBadge(v.status)}
                            <div style="margin-top:4px">
                              ${v.resident_response === 'confirmed'
                                ? UI.badge('success', 'เจ้าของบ้านยืนยันแล้ว ✓')
                                : v.resident_response === 'not_home'
                                  ? UI.badge('navy', 'บ้านแจ้งไม่อยู่บ้าน')
                                  : v.resident_response === 'wrong_house'
                                    ? UI.badge('danger', '🚨 มาผิดบ้าน / ไม่รู้จัก!')
                                    : UI.badge('warning', 'รอเจ้าของบ้านยืนยัน')}
                            </div>
                          </td>
                          <td>
                            ${v.status === 'pre_approved'
                              ? `<button type="button" class="btn btn-primary btn-sm" onclick="Views.visitorCheckIn('${esc(v.id)}')">Check-In</button>`
                              : `<button type="button" class="btn btn-success btn-sm" onclick="Views.visitorCheckOut('${esc(v.id)}')">Check-Out</button>`
                            }
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table></div>`
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h4 class="card-title"><i data-lucide="bar-chart-2"></i>สถิติตามวัตถุประสงค์การเข้าโครงการ</h4>
            </div>
            <div class="card-body">
              <div class="chart-wrap"><canvas id="chart-sec-purpose"></canvas></div>
            </div>
          </div>
        </div>
      `;
      UI.refreshIcons();
      Charts.renderHorizontalBar(
        'chart-sec-purpose',
        data.charts.purposeStats.map(p => p.purpose),
        data.charts.purposeStats.map(p => p.count),
        'จำนวนรายการ',
        '#D6B56D'
      );
    }
  }

  function openCreateBillModal() { App.navigate('billing', 'action=create'); }
  function openPayBillModal() { App.navigate('billing'); }
  function openUpdateMaintModal() { App.navigate('maintenance'); }
  function openCreateMaintModal() { App.navigate('maintenance', 'action=create'); }
  function openCreateParcelModal() { App.navigate('parcels', 'action=create'); }
  function openCreateVisitorModal() { App.navigate('visitors', 'action=create'); }
  async function confirmPickupParcel(id, trackingNo) {
    try {
      const res = await API.put('/api/parcels/' + id + '/pickup', { picked_up_by: 'ลูกบ้านมารับด้วยตนเอง' });
      UI.toast(res.message + ' (' + trackingNo + ')', 'success');
      App.reloadCurrentView();
    } catch (err) { UI.toast(err.message, 'error'); }
  }
  async function visitorCheckIn(id) {
    try { const res = await API.put('/api/visitors/' + id + '/checkin'); UI.toast(res.message, 'success'); App.reloadCurrentView(); }
    catch (err) { UI.toast(err.message, 'error'); }
  }
  async function visitorCheckOut(id) {
    try { const res = await API.put('/api/visitors/' + id + '/checkout'); UI.toast(res.message, 'success'); App.reloadCurrentView(); }
    catch (err) { UI.toast(err.message, 'error'); }
  }


  async function respondVisitor(id, action) {
    try {
      const res = await API.put(`/api/visitors/${id}/stamp`, { action });
      UI.toast(res.message, action === 'wrong_house' ? 'info' : 'success');
      App.reloadCurrentView();
    } catch (err) { UI.toast(err.message, 'error'); }
  }

  Object.assign(window.Views, { renderDashboard, openCreateBillModal, openPayBillModal, openUpdateMaintModal, openCreateMaintModal, openCreateParcelModal, openCreateVisitorModal, confirmPickupParcel, visitorCheckIn, visitorCheckOut, respondVisitor });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('dashboard', renderDashboard);
    
  });
})();
