// Dedicated Login Page Controller (login.html)
document.addEventListener('DOMContentLoaded', () => {
  if (API.getToken() && localStorage.getItem('svm_user_cache')) {
    window.location.href = 'dashboard.html';
    return;
  }

  UI.refreshIcons();

  const applyLoginSettings = (st) => {
    if (!st) return;
    if (st.village_brand) document.querySelector('.brand-kicker').textContent = st.village_brand;
    if (st.village_name) document.title = `เข้าสู่ระบบ — ${st.village_name}`;
  };

  try {
    applyLoginSettings(JSON.parse(localStorage.getItem('svm_settings_cache') || '{}'));
  } catch {}

  API.get('/api/settings', { silent: true }).then(({ settings }) => {
    if (!settings) return;
    localStorage.setItem('svm_settings_cache', JSON.stringify(settings));
    applyLoginSettings(settings);
  }).catch(() => {});

  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const loginBtn = document.getElementById('login-submit-btn');
  const toggleDemoBtn = document.getElementById('toggle-demo-btn');
  const demoPanel = document.getElementById('demo-accounts-panel');

  if (toggleDemoBtn && demoPanel) {
    toggleDemoBtn.addEventListener('click', () => {
      demoPanel.classList.toggle('hidden');
      UI.refreshIcons();
    });
  }

  async function doLogin(username, password) {
    loginError.classList.add('hidden');
    const demoBtns = document.querySelectorAll('[data-demo-user]');
    loginBtn.disabled = true;
    if (toggleDemoBtn) toggleDemoBtn.disabled = true;
    demoBtns.forEach(b => { b.disabled = true; });
    loginBtn.innerHTML = '<span class="mini-spinner"></span><span>กำลังเข้าสู่ระบบ...</span>';
    try {
      const res = await API.post('/api/auth/login', { username, password });
      API.setToken(res.token);
      localStorage.setItem('svm_user_cache', JSON.stringify(res.user));
      loginBtn.innerHTML = '<span class="mini-spinner"></span><span>กำลังเปิดหน้าแดชบอร์ด...</span>';
      window.location.href = 'dashboard.html';
    } catch (err) {
      loginError.textContent = err.message;
      loginError.classList.remove('hidden');
      loginBtn.disabled = false;
      if (toggleDemoBtn) toggleDemoBtn.disabled = false;
      demoBtns.forEach(b => { b.disabled = false; });
      loginBtn.innerHTML = '<span>เข้าสู่ระบบ</span><i data-lucide="arrow-right"></i>';
      UI.refreshIcons();
    }
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    doLogin(
      document.getElementById('login-username').value.trim(),
      document.getElementById('login-password').value
    );
  });

  document.querySelectorAll('[data-demo-user]').forEach(btn => {
    btn.addEventListener('click', () => {
      const u = btn.dataset.demoUser;
      document.getElementById('login-username').value = u;
      document.getElementById('login-password').value = '123456';
      doLogin(u, '123456');
    });
  });
});
