// API Client — Dual-Mode: High-Speed Node.js Hybrid Server OR Google Apps Script Web App
const API = (() => {
  const TOKEN_KEY = 'svm_auth_token';
  const CACHE_PREFIX = 'svm_api_cache_';
  const GET_CACHE_TTL_MS = 35000;

  // 'auto': uses Node.js API automatically when opened on port 3000 (or custom Cloud Run URL), else GAS
  // Set API_MODE = 'node' and NODE_API_BASE = 'https://your-cloud-run-url' when deploying online
  const API_MODE = 'auto';
  const NODE_API_BASE = window.location.port === '3000' ? '' : 'http://localhost:3000';
  const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbzl5GPuVWHF6B8KDAdBgFbyGDGioNWmrJDtygyUSyK71D8cLEaEOyg99wW2XV5U6Hvdjw/exec';

  function isNodeMode() {
    if (API_MODE === 'node') return true;
    if (API_MODE === 'gas') return false;
    return window.location.port === '3000';
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
    clearCache();
  }

  function cacheKeyFor(endpoint) {
    const tok = (getToken() || 'anon').slice(0, 12);
    return `${CACHE_PREFIX}${tok}_${endpoint}`;
  }

  function readClientCache(endpoint) {
    try {
      const raw = sessionStorage.getItem(cacheKeyFor(endpoint));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.ts > GET_CACHE_TTL_MS) return null;
      return parsed.data;
    } catch { return null; }
  }

  function writeClientCache(endpoint, data) {
    try {
      sessionStorage.setItem(cacheKeyFor(endpoint), JSON.stringify({ ts: Date.now(), data }));
    } catch {}
  }

  function clearCache() {
    try {
      Object.keys(sessionStorage).forEach(k => {
        if (k.startsWith(CACHE_PREFIX) || k === 'svm_notif_cache' || k === 'svm_notif_ts') {
          sessionStorage.removeItem(k);
        }
      });
    } catch {}
  }

  function parseEndpoint(endpoint) {
    const [pathPart, queryPart] = String(endpoint).split('?');
    const query = {};
    if (queryPart) {
      new URLSearchParams(queryPart).forEach((v, k) => { query[k] = v; });
    }
    return { path: pathPart, query };
  }

  function inferStatusLabel(method, path) {
    if (path === '/api/auth/login') return 'กำลังตรวจสอบบัญชีและเข้าสู่ระบบ...';
    if (path === '/api/auth/me') return 'กำลังตรวจสอบสถานะการเข้าสู่ระบบ...';
    if (path === '/api/dashboard') return 'กำลังโหลดข้อมูลแดชบอร์ด...';
    if (path.includes('/verify')) return 'กำลังอัปเดตสถานะการอนุมัติ...';
    if (path.includes('/pay')) return 'กำลังอัปโหลดหลักฐานและบันทึกการชำระเงิน...';
    if (path === '/api/settings' && method === 'PUT') return 'กำลังบันทึกการตั้งค่าโครงการ...';
    if (method === 'POST') return 'กำลังบันทึกข้อมูลใหม่...';
    if (method === 'PUT') return 'กำลังอัปเดตข้อมูล...';
    if (method === 'DELETE') return 'กำลังลบรายการ...';
    return 'กำลังโหลดข้อมูล...';
  }

  async function request(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const { path, query } = parseEndpoint(endpoint);
    const body = options.body ? JSON.parse(options.body) : {};
    const silent = Boolean(options.silent);
    const useCache = method === 'GET' && !options.noCache && path !== '/api/search' && path !== '/api/auth/me';

    if (useCache) {
      const cached = readClientCache(endpoint);
      if (cached) return cached;
    }

    const unlockBtn = (!silent && window.UI && UI.lockActiveButton) ? UI.lockActiveButton(method) : () => {};
    if (!silent && window.UI && UI.setGlobalLoading) {
      UI.setGlobalLoading(true, options.statusMessage || inferStatusLabel(method, path));
    }

    let status = 200;
    let data = {};

    try {
      if (isNodeMode()) {
        // --- HIGH-SPEED NODE.JS HYBRID API MODE ---
        const headers = { 'Content-Type': 'application/json' };
        const tok = getToken();
        if (tok) headers['Authorization'] = `Bearer ${tok}`;
        const fetchOpts = { method, headers, keepalive: Boolean(options.keepalive) };
        if (method !== 'GET' && method !== 'HEAD') fetchOpts.body = JSON.stringify(body);

        const response = await fetch(`${NODE_API_BASE}${endpoint}`, fetchOpts);
        status = response.status;
        data = await response.json().catch(() => ({}));
      } else {
        // --- GOOGLE APPS SCRIPT WEB APP MODE (CORS-safe POST) ---
        const response = await fetch(GAS_WEB_APP_URL, {
          method: 'POST',
          redirect: 'follow',
          keepalive: Boolean(options.keepalive),
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ method, path, query, token: getToken() || '', body })
        });
        const envelope = await response.json();
        status = envelope.status || response.status || 200;
        data = envelope.data !== undefined ? envelope.data : envelope;
      }
    } catch (networkErr) {
      unlockBtn();
      if (!silent && window.UI && UI.setGlobalLoading) UI.setGlobalLoading(false);
      throw new Error(isNodeMode()
        ? 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ Node.js ได้ กรุณาตรวจสอบว่าได้รัน npm start ในโฟลเดอร์ server/'
        : 'ไม่สามารถเชื่อมต่อ Google Sheets API ได้ กรุณาตรวจสอบการ Deploy Web App (Anyone)');
    }

    unlockBtn();
    if (!silent && window.UI && UI.setGlobalLoading) UI.setGlobalLoading(false);

    if (status >= 400) {
      if (status === 401 && path !== '/api/auth/login') {
        setToken(null);
        window.dispatchEvent(new CustomEvent('svm:unauthorized'));
      }
      throw new Error(data.error || `เกิดข้อผิดพลาด (${status})`);
    }

    if (useCache) writeClientCache(endpoint, data);
    else if (method !== 'GET') clearCache();

    return data;
  }

  return {
    GAS_WEB_APP_URL,
    isNodeMode,
    getToken,
    setToken,
    clearCache,
    get: (url, opts = {}) => request(url, { method: 'GET', ...opts }),
    post: (url, body, opts = {}) => request(url, { method: 'POST', body: JSON.stringify(body || {}), ...opts }),
    put: (url, body = {}, opts = {}) => request(url, { method: 'PUT', body: JSON.stringify(body || {}), ...opts }),
    del: (url, opts = {}) => request(url, { method: 'DELETE', ...opts })
  };
})();
