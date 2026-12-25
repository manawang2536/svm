// Interactive Charts Renderer (Chart.js) using Brand Color Palette
const Charts = (() => {
  const instances = {};

  function destroyAll() {
    Object.keys(instances).forEach(k => {
      if (instances[k]) {
        instances[k].destroy();
        delete instances[k];
      }
    });
  }

  function baseFont() {
    return { family: 'Sarabun, sans-serif', size: 12 };
  }

  function renderRevenueChart(canvasId, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !window.Chart) return;
    if (instances[canvasId]) instances[canvasId].destroy();

    const labels = data.map(d => {
      const [y, m] = d.month.split('-');
      const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      return `${months[Number(m) - 1] || m} ${String(Number(y) + 543).slice(-2)}`;
    });

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'จัดเก็บแล้ว (บาท)',
            data: data.map(d => d.paid),
            backgroundColor: '#14263D',
            borderRadius: 6,
            maxBarThickness: 32
          },
          {
            label: 'รอชำระ/ค้างชำระ (บาท)',
            data: data.map(d => d.unpaid),
            backgroundColor: '#D6B56D',
            borderRadius: 6,
            maxBarThickness: 32
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', align: 'end', labels: { font: baseFont(), usePointStyle: true, boxWidth: 8 } },
          tooltip: {
            callbacks: {
              label: (item) => `${item.dataset.label}: ฿${Number(item.raw).toLocaleString('th-TH')}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: baseFont() } },
          y: {
            beginAtZero: true,
            grid: { color: '#EDF2F7' },
            ticks: {
              font: baseFont(),
              callback: (v) => '฿' + Number(v).toLocaleString('th-TH')
            }
          }
        }
      }
    });
  }

  function renderMaintenanceDoughnut(canvasId, breakdown) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !window.Chart) return;
    if (instances[canvasId]) instances[canvasId].destroy();

    instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['รอดำเนินการ', 'กำลังดำเนินการ', 'เสร็จสิ้นแล้ว'],
        datasets: [{
          data: [breakdown.pending, breakdown.in_progress, breakdown.completed],
          backgroundColor: ['#D6B56D', '#14263D', '#269B73'],
          borderWidth: 3,
          borderColor: '#FFFFFF'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: { position: 'bottom', labels: { font: baseFont(), usePointStyle: true, padding: 16 } }
        }
      }
    });
  }

  function renderHorizontalBar(canvasId, labels, values, labelText, color = '#14263D') {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !window.Chart) return;
    if (instances[canvasId]) instances[canvasId].destroy();

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: labelText,
          data: values,
          backgroundColor: color,
          borderRadius: 6,
          maxBarThickness: 26
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 1, font: baseFont() }, grid: { color: '#EDF2F7' } },
          y: { grid: { display: false }, ticks: { font: baseFont() } }
        }
      }
    });
  }

  function renderResidentBillingLine(canvasId, history) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !window.Chart) return;
    if (instances[canvasId]) instances[canvasId].destroy();

    const labels = history.map(d => {
      const [y, m] = d.month.split('-');
      const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      return `${months[Number(m) - 1] || m} ${String(Number(y) + 543).slice(-2)}`;
    });

    instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'ค่าใช้จ่ายรายเดือน (บาท)',
          data: history.map(d => d.amount),
          borderColor: '#14263D',
          backgroundColor: 'rgba(214, 181, 109, 0.22)',
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#D6B56D',
          pointBorderColor: '#14263D',
          pointRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: baseFont() } },
          y: {
            beginAtZero: true,
            grid: { color: '#EDF2F7' },
            ticks: { font: baseFont(), callback: (v) => '฿' + Number(v).toLocaleString('th-TH') }
          }
        }
      }
    });
  }

  function renderFinanceTrendChart(canvasId, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !window.Chart) return;
    if (instances[canvasId]) instances[canvasId].destroy();

    const labels = data.map(d => {
      const [y, m] = String(d.month).split('-');
      const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      return `${months[Number(m) - 1] || m} ${String(Number(y) + 543).slice(-2)}`;
    });

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'รายรับ (บาท)', data: data.map(d => d.income), backgroundColor: '#269B73', borderRadius: 6, maxBarThickness: 32 },
          { label: 'รายจ่าย (บาท)', data: data.map(d => d.expense), backgroundColor: '#D9534F', borderRadius: 6, maxBarThickness: 32 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', align: 'end', labels: { font: baseFont(), usePointStyle: true, boxWidth: 8 } },
          tooltip: { callbacks: { label: (item) => `${item.dataset.label}: ฿${Number(item.raw).toLocaleString('th-TH')}` } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: baseFont() } },
          y: { beginAtZero: true, grid: { color: '#EDF2F7' }, ticks: { font: baseFont(), callback: (v) => '฿' + Number(v).toLocaleString('th-TH') } }
        }
      }
    });
  }

  function renderExpenseCategoryDoughnut(canvasId, items) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !window.Chart) return;
    if (instances[canvasId]) instances[canvasId].destroy();

    const palette = ['#14263D', '#D6B56D', '#269B73', '#2B6CB0', '#D9534F', '#64748B'];
    instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: items.map(i => i.category),
        datasets: [{
          data: items.map(i => i.amount),
          backgroundColor: items.map((_, idx) => palette[idx % palette.length]),
          borderWidth: 3,
          borderColor: '#FFFFFF'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'bottom', labels: { font: baseFont(), usePointStyle: true, padding: 12 } },
          tooltip: { callbacks: { label: (item) => `${item.label}: ฿${Number(item.raw).toLocaleString('th-TH')}` } }
        }
      }
    });
  }

  return {
    destroyAll,
    renderRevenueChart,
    renderMaintenanceDoughnut,
    renderHorizontalBar,
    renderResidentBillingLine,
    renderFinanceTrendChart,
    renderExpenseCategoryDoughnut
  };
})();
