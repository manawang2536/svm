// Shared tiny helpers used across page modules
window.Views = window.Views || {};

const Helpers = (() => {
  function esc(str) {
    return UI.escapeHtml(str);
  }

  function compressImageFile(file, maxWidth = 1000, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        return reject(new Error('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WEBP)'));
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้'));
        img.src = ev.target.result;
      };
      reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
      reader.readAsDataURL(file);
    });
  }

  async function fetchUnitsOptions() {
    const res = await API.get('/api/units');
    return res.units || [];
  }

  function unitSelectHtml(units, selectedId = '') {
    return units.map(u => {
      const label = u.owner_name ? `บ้าน ${esc(u.unit_number)} — ${esc(u.owner_name)}` : `บ้าน ${esc(u.unit_number)}`;
      return `<option value="${esc(u.id)}" ${String(u.id) === String(selectedId) ? 'selected' : ''}>${label}</option>`;
    }).join('');
  }

  function extractDriveFileId(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    const patterns = [
      /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/,
      /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
      /drive\.google\.com\/(?:thumbnail|uc|open)\?[^#]*[?&]?id=([a-zA-Z0-9_-]+)/
    ];
    for (const re of patterns) {
      const m = s.match(re);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  function driveImgUrl(url, size = 1200) {
    const id = extractDriveFileId(url);
    return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${size}` : String(url || '');
  }

  function driveViewUrl(url) {
    const id = extractDriveFileId(url);
    return id ? `https://drive.google.com/file/d/${id}/view` : String(url || '');
  }

  // UTF-8 BOM CSV Exporter (opens Thai text cleanly in Microsoft Excel)
  function exportCsv(filename, headers, rows) {
    const cell = (v) => {
      const s = String(v === null || v === undefined ? '' : v).replace(/"/g, '""');
      return `"${s}"`;
    };
    const lines = [headers.map(cell).join(',')];
    rows.forEach(r => lines.push(r.map(cell).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { esc, compressImageFile, fetchUnitsOptions, unitSelectHtml, driveImgUrl, driveViewUrl, exportCsv };
})();
