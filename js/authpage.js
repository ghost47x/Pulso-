{
const $ = (s) => document.querySelector(s);
const page = document.body.dataset.page;
const next = (() => { const n = new URLSearchParams(location.search).get('next') || ''; return /^dashboard\.html(#[a-z-]+)?$/.test(n) ? n : 'dashboard.html'; })();

function build() {
  setLang(LANG);
  if ($('#role')) $('#role').innerHTML = ROLES.map((r) => `<option value="${r}"${r === 'supervisor' ? ' selected' : ''}>${t('role_' + r)}</option>`).join('');
  $('#showpw').textContent = $('#pw').type === 'password' ? t('show') : t('hide');
}
function showErr(k) { $('#err').textContent = t(k); $('#err').hidden = false; }
function busy(on) { $('#submit').disabled = on; $('#submit').textContent = on ? t(page === 'login' ? 'signingIn' : 'creating') : t(page === 'login' ? 'login' : 'createAcct'); }
function go(user) {
  if (user.prefs && user.prefs.lang !== LANG && page === 'register') user.prefs.lang = LANG;
  Company.ensureFor(user, DEMO.email);
  Auth.save(user);
  // New accounts introduce their company first, so Pulso knows which machines to show.
  location.href = Company.get(user.companyId) ? next : 'setup.html';
}

$('#showpw').addEventListener('click', () => { $('#pw').type = $('#pw').type === 'password' ? 'text' : 'password'; build(); });
$('#langbtn').addEventListener('click', () => { setLang(LANG === 'en' ? 'zh' : 'en'); build(); Theme.listeners.forEach((f) => f()); });
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#err').hidden = true;
  busy(true);
  const r = page === 'login'
    ? await Auth.login($('#email').value, $('#pw').value)
    : await Auth.register({ name: $('#name').value, email: $('#email').value, password: $('#pw').value, role: $('#role').value });
  busy(false);
  if (r.error) return showErr(r.error);
  go(r.user);
});
$('#demo').addEventListener('click', async () => {
  await Auth.ensureDemo();
  const r = await Auth.login(DEMO.email, DEMO.password);
  if (r.user) go(r.user);
});
if (Auth.current() && !new URLSearchParams(location.search).has('stay')) go(Auth.current());
Theme.bind(t);
build();
if (new URLSearchParams(location.search).has('demo')) $('#demo').click();
}
