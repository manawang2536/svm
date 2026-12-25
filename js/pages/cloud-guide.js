(() => {
  const { esc } = Helpers;
  const CHECK_KEY = 'svm_cloud_guide_checks';

  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); } catch { return {}; }
  }

  function saveChecks(obj) {
    localStorage.setItem(CHECK_KEY, JSON.stringify(obj));
  }

  function copyChip(text) {
    return `<button type="button" class="copy-chip" onclick="Views.copyText('${esc(text)}')" title="คลิกเพื่อคัดลอก">${esc(text)} <i data-lucide="copy" style="width:12px;height:12px"></i></button>`;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      UI.toast(`คัดลอก "${text}" แล้ว`, 'success');
    } catch {
      UI.toast('ไม่สามารถคัดลอกอัตโนมัติได้', 'error');
    }
  }

  function extractSheetId(input) {
    const s = String(input || '').trim();
    const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return m ? m[1] : s;
  }

  function buildEnvText(sheetId) {
    const id = sheetId || 'YOUR_GOOGLE_SPREADSHEET_ID_HERE';
    return `PORT=3000
SPREADSHEET_ID=${id}
MEDIA_DRIVE_FOLDER_ID=1kwQDqcNxGs_Lm3SKDOeFH0p1jCM0v9Wl
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
JWT_SECRET=svm_prod_secret_${Math.random().toString(36).slice(2, 10)}_2026
GAS_WEBHOOK_URL=https://script.google.com/macros/s/AKfycbzl5GPuVWHF6B8KDAdBgFbyGDGioNWmrJDtygyUSyK71D8cLEaEOyg99wW2XV5U6Hvdjw/exec
RAM_CACHE_TTL_SEC=180`;
  }

  async function checkNodeServerHealth() {
    const statusBox = document.getElementById('node-health-box');
    if (!statusBox) return;
    statusBox.innerHTML = `<span class="mini-spinner"></span> <span>กำลังตรวจสอบการเชื่อมต่อ http://localhost:3000/api/health ...</span>`;
    try {
      const resp = await fetch('http://localhost:3000/api/health');
      const data = await resp.json();
      if (data.ready) {
        statusBox.innerHTML = `${UI.badge('success', 'เชื่อมต่อสำเร็จ 100%')} <span style="margin-left:8px">Node.js Server + Google Sheets API v4 พร้อมใช้งานแล้ว! <a href="http://localhost:3000" style="color:var(--navy);font-weight:700">เปิดใช้งานที่ http://localhost:3000 →</a></span>`;
      } else {
        statusBox.innerHTML = `${UI.badge('warning', 'Server รันอยู่ แต่ยังตั้งค่าไม่ครบ')} <span style="margin-left:8px;color:var(--danger)">${esc(data.error || 'กรุณาตรวจสอบ .env และ service-account.json')}</span>`;
      }
    } catch {
      statusBox.innerHTML = `${UI.badge('neutral', 'ยังไม่พบ Node.js Server บนพอร์ต 3000')} <span style="margin-left:8px">รันคำสั่ง <code>node index.js</code> ในโฟลเดอร์ <code>server/</code> แล้วกดทดสอบอีกครั้ง</span>`;
    }
  }

  async function renderCloudGuide(container, user) {
    const checks = loadChecks();
    const steps = [
      {
        id: 's1',
        title: 'สร้างโปรเจกต์บน Google Cloud Console (ฟรี ไม่ต้องผูกบัตรเครดิต)',
        items: [
          `เปิดเว็บไซต์ <a href="https://console.cloud.google.com/" target="_blank" rel="noopener" style="color:var(--navy);font-weight:700">https://console.cloud.google.com/ ↗</a> และล็อกอินด้วยบัญชี Google เดียวกับ Google Sheet ของคุณ`,
          `คลิกปุ่ม <strong>Select a project</strong> ด้านบนซ้าย → กด <strong>NEW PROJECT</strong>`,
          `ตั้งชื่อโปรเจกต์ว่า ${copyChip('smart-village')} → กด <strong>CREATE</strong> แล้วรอ ~10 วินาที จากนั้นเลือกโปรเจกต์นี้`
        ]
      },
      {
        id: 's2',
        title: 'เปิดใช้งาน API 2 ตัว (Google Sheets API + Google Drive API)',
        items: [
          `พิมพ์ค้นหาในช่อง Search ด้านบนสุดว่า ${copyChip('Google Sheets API')} → คลิกเข้าไป → กดปุ่มสีฟ้า <strong>ENABLE</strong>`,
          `พิมพ์ค้นหาอีกครั้งว่า ${copyChip('Google Drive API')} → คลิกเข้าไป → กดปุ่มสีฟ้า <strong>ENABLE</strong>`
        ]
      },
      {
        id: 's3',
        title: 'สร้าง Service Account (บัญชีบอทสำหรับ Node.js)',
        items: [
          `เปิดเมนู 3 ขีดมุมซ้ายบน → ไปที่ <strong>IAM & Admin</strong> → <strong>Service Accounts</strong>`,
          `กดปุ่ม <strong>+ CREATE SERVICE ACCOUNT</strong> ด้านบน`,
          `ช่อง Service account name พิมพ์ ${copyChip('svm-server')} → กด <strong>CREATE AND CONTINUE</strong> → กด <strong>DONE</strong>`
        ]
      },
      {
        id: 's4',
        title: 'ดาวน์โหลดไฟล์กุญแจ JSON และวางไว้ในโฟลเดอร์ server/',
        items: [
          `คลิกที่อีเมล Service Account ที่เพิ่งสร้าง (เช่น <code>svm-server@smart-village-xxxx.iam.gserviceaccount.com</code>) แล้ว <strong>คัดลอกอีเมลนี้เก็บไว้</strong>`,
          `ไปที่แท็บ <strong>KEYS</strong> → กด <strong>ADD KEY</strong> → เลือก <strong>Create new key</strong> → เลือก <strong>JSON</strong> → กด <strong>CREATE</strong>`,
          `นำไฟล์ <code>.json</code> ที่โหลดมา เปลี่ยนชื่อเป็น ${copyChip('service-account.json')} แล้ววางไว้ที่ ${copyChip('c:\\laragon\\www\\svm\\server\\service-account.json')}`
        ]
      },
      {
        id: 's5',
        title: 'กด Share (สิทธิ์ Editor) ให้บอทเข้าถึง Google Sheet และ Google Drive',
        items: [
          `เปิดไฟล์ <strong>Google Sheets</strong> ฐานข้อมูลหมู่บ้าน → กดปุ่ม <strong>Share</strong> → วางอีเมล <code>svm-server@...</code> → เลือกสิทธิ์ <strong>Editor</strong> → กด <strong>Send</strong>`,
          `เปิดโฟลเดอร์ <strong>Google Drive</strong> เก็บสลิปของคุณ (<a href="https://drive.google.com/drive/folders/1kwQDqcNxGs_Lm3SKDOeFH0p1jCM0v9Wl" target="_blank" rel="noopener" style="color:var(--navy);font-weight:700">เปิดโฟลเดอร์ Drive ↗</a>) → กด <strong>Share</strong> → วางอีเมล <code>svm-server@...</code> → เลือกสิทธิ์ <strong>Editor</strong> → กด <strong>Send</strong>`
        ]
      },
      {
        id: 's6',
        title: 'สร้างไฟล์ server/.env และเริ่มรัน Node.js Server (ความเร็วสูง)',
        items: [
          `ใช้เครื่องมือ <strong>สร้างไฟล์ .env อัตโนมัติ</strong> ด้านล่าง นำข้อความไปบันทึกเป็นไฟล์ ${copyChip('c:\\laragon\\www\\svm\\server\\.env')}`,
          `เปิด Terminal ในโฟลเดอร์ <code>c:\\laragon\\www\\svm\\server</code> แล้วรันคำสั่ง ${copyChip('node index.js')}`,
          `กดปุ่ม <strong>ทดสอบการเชื่อมต่อ</strong> ด้านล่าง หรือเปิดเว็บผ่าน <a href="http://localhost:3000" target="_blank" style="color:var(--navy);font-weight:700">http://localhost:3000 ↗</a>`
        ]
      }
    ];

    const doneCount = steps.filter(s => checks[s.id]).length;
    const pct = Math.round((doneCount / steps.length) * 100);

    container.innerHTML = `
      <div class="unit-hero">
        <div style="flex:1;min-width:260px">
          <span class="unit-hero-tag">GOOGLE CLOUD + NODE.JS HYBRID GUIDE</span>
          <h3>คู่มือตั้งค่า Google Cloud API (ฟรี 100% — เร็วขึ้น 5–15 เท่า)</h3>
          <p>ทำตาม 6 ขั้นตอนง่ายๆ ด้านล่างเพื่อเชื่อมต่อ Node.js เข้ากับ Google Sheets API v4 และ Google Drive API v3</p>
          <div class="progress-track"><div class="progress-fill" id="guide-progress-fill" style="width:${pct}%"></div></div>
          <div style="font-size:12.5px;color:var(--gold);margin-top:6px" id="guide-progress-text">ความคืบหน้า: ทำเสร็จแล้ว ${doneCount} จาก ${steps.length} ขั้นตอน (${pct}%)</div>
        </div>
        <div class="action-group">
          <a href="https://console.cloud.google.com/" target="_blank" rel="noopener" class="btn btn-gold">
            <i data-lucide="external-link"></i><span>เปิด Google Cloud Console</span>
          </a>
          <button type="button" class="btn btn-outline" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.25)" onclick="Views.checkNodeServerHealth()">
            <i data-lucide="activity"></i><span>ทดสอบการเชื่อมต่อ</span>
          </button>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px">
        <div class="card-body" id="node-health-box" style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:14px">
          ${UI.badge('navy', 'สถานะเซิร์ฟเวอร์ Node.js')}
          <span>กดปุ่ม <strong>ทดสอบการเชื่อมต่อ</strong> ด้านบนเพื่อเช็กความพร้อมของ <code>http://localhost:3000</code></span>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;margin-bottom:24px">
        ${steps.map((s, idx) => `
          <div class="guide-step-card ${checks[s.id] ? 'done' : ''}" id="card-${s.id}">
            <div class="step-num-badge">${checks[s.id] ? '✓' : idx + 1}</div>
            <div class="guide-step-body">
              <div class="guide-step-head">
                <h4>ขั้นตอนที่ ${idx + 1}: ${s.title}</h4>
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--navy);cursor:pointer">
                  <input type="checkbox" data-step-check="${s.id}" ${checks[s.id] ? 'checked' : ''} /> ทำเสร็จแล้ว
                </label>
              </div>
              <ol class="guide-list">
                ${s.items.map(it => `<li>${it}</li>`).join('')}
              </ol>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header">
          <h4 class="card-title"><i data-lucide="file-code-2"></i>เครื่องมือช่วยสร้างไฟล์ server/.env อัตโนมัติ</h4>
          <div class="action-group">
            <button type="button" id="download-env-btn" class="btn btn-gold btn-sm"><i data-lucide="download"></i><span>ดาวน์โหลดไฟล์ .env</span></button>
            <button type="button" id="copy-env-btn" class="btn btn-primary btn-sm"><i data-lucide="copy"></i><span>คัดลอกเนื้อหา .env</span></button>
          </div>
        </div>
        <div class="card-body">
          <div class="form-group">
            <label>วาง URL ของ Google Sheet ของคุณ (ระบบจะดึง SPREADSHEET_ID ให้อัตโนมัติ)</label>
            <input type="text" id="sheet-url-input" placeholder="เช่น https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit" />
          </div>
          <pre id="env-preview-code" class="code-preview">${esc(buildEnvText(''))}</pre>
        </div>
      </div>
    `;
    UI.refreshIcons();

    container.querySelectorAll('[data-step-check]').forEach(cb => {
      cb.addEventListener('change', () => {
        const cur = loadChecks();
        cur[cb.dataset.stepCheck] = cb.checked;
        saveChecks(cur);
        const card = document.getElementById('card-' + cb.dataset.stepCheck);
        const idx = steps.findIndex(s => s.id === cb.dataset.stepCheck);
        if (card) {
          card.classList.toggle('done', cb.checked);
          card.querySelector('.step-num-badge').textContent = cb.checked ? '✓' : (idx + 1);
        }
        const newDone = steps.filter(s => cur[s.id]).length;
        const newPct = Math.round((newDone / steps.length) * 100);
        document.getElementById('guide-progress-fill').style.width = newPct + '%';
        document.getElementById('guide-progress-text').textContent = `ความคืบหน้า: ทำเสร็จแล้ว ${newDone} จาก ${steps.length} ขั้นตอน (${newPct}%)`;
      });
    });

    const urlInput = document.getElementById('sheet-url-input');
    const envPre = document.getElementById('env-preview-code');
    urlInput.addEventListener('input', () => {
      const id = extractSheetId(urlInput.value);
      envPre.textContent = buildEnvText(id);
    });
    document.getElementById('copy-env-btn').addEventListener('click', () => {
      copyText(envPre.textContent);
    });
    document.getElementById('download-env-btn').addEventListener('click', () => {
      const content = envPre.textContent || '';
      if (content.includes('YOUR_GOOGLE_SPREADSHEET_ID_HERE')) {
        UI.toast('กรุณาวาง URL ของ Google Sheet ก่อนดาวน์โหลดไฟล์ .env', 'info');
        urlInput.focus();
        return;
      }
      const blob = new Blob([content + '\n'], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '.env';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      UI.toast('ดาวน์โหลดไฟล์ .env แล้ว — นำไปวางไว้ที่ c:\\laragon\\www\\svm\\server\\.env', 'success');
    });
  }

  Object.assign(window.Views, { renderCloudGuide, copyText, checkNodeServerHealth });

  document.addEventListener('DOMContentLoaded', () => {
    App.bootPage('cloud-guide', renderCloudGuide);
  });
})();
