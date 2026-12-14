// Dashboard shell: navigation, routing, the live clock and page events.
function buildNav() {
  const link = ([v, k, ic]) => `<a href="#${v}">${icon(ic)}<span>${esc(t(k))}</span>${v === 'alerts' ? '<span class="navcount" hidden></span>' : ''}</a>`;
  $('#sidenav').innerHTML = VIEWS.map(link).join('');
  $('#sidenav2').innerHTML = VIEWS2.map(link).join('');
  $('#mnav').innerHTML = ALLVIEWS.map(link).join('');
  for (const a of document.querySelectorAll('#sidenav a, #sidenav2 a, #mnav a')) a.setAttribute('aria-current', a.hash === '#' + view ? 'page' : 'false');
  $('#crumb').textContent = t(ALLVIEWS.find((x) => x[0] === view)[1]);
}

function build() {
  setLang(LANG);
  buildNav();
  $('#i-floor').innerHTML = icon('factory');
  $('#i-mach').innerHTML = icon('cpu');
  $('#d-close').innerHTML = icon('x', 20);
  document.documentElement.dataset.ts = USER.prefs.text || 'm';
  $('#tsbtn').innerHTML = icon('a-arrow-up', 17) + `<span>${esc(t('ts_' + (USER.prefs.text || 'm')))}</span>`;
  $('#tsbtn').title = t('biggerText');
  $('#helpbtn').innerHTML = icon('circle-help', 17) + `<span>${esc(t('navHelp'))}</span>`;
  for (const el of document.querySelectorAll('.uchip')) el.innerHTML = `<span class="avatar">${esc(initials(USER.name))}</span><span class="un"><b>${esc(USER.name)}</b><small>${esc(t('role_' + USER.role))}</small></span>`;
  $('#logout').innerHTML = icon('log-out', 16) + `<span>${esc(t('logout'))}</span>`;
  for (const el of document.querySelectorAll('.coname')) el.textContent = COMPANY.name;
  $('#plantname').textContent = COMPANY.demo ? t('plant') : [COMPANY.name, COMPANY.city].filter(Boolean).join(', ');
  paintTheme();
  $('#legend').innerHTML = STATUSES.map((st) => statusPill(st)).join('');
  for (const el of document.querySelectorAll('[data-info]')) el.innerHTML = info(el.dataset.info);
  buildHelp();
  buildSettings();
  buildFloor();
  buildCards();
  alertsVer = dtVer = -1;
  for (const w of document.querySelectorAll('.chart')) { w._init = false; w.innerHTML = ''; w.classList.remove('chart'); }
  $('#util7')._done = false;
  $('#pmlist')._html = null;
  enterView();
  render();
  if (openId) renderDetail();
}

// Views that change every simulated minute, and views drawn once when opened.
const LIVE = { overview: () => renderOverview(Sim.alerts.filter((a) => !a.ack).length), alerts: renderAlerts, downtime: renderDowntime, maintenance: renderMaint, analytics: renderAnalytics };
const ONCE = { service: renderService, news: renderNews, company: renderCompany, reports: renderReports, settings: buildSettings };
function enterView() { if (ONCE[view]) ONCE[view](); }

function render() {
  $('#clock').textContent = Sim.clock();
  $('#livetxt').textContent = paused ? t('paused') : t('live');
  $('#pausebtn').innerHTML = icon(paused ? 'play' : 'pause', 15) + esc(paused ? t('resume') : t('pause'));
  $('#speedbtn').innerHTML = icon('fast-forward', 15) + esc(speed + '×');
  $('#speedbtn').title = t('speed');
  document.body.classList.toggle('paused', paused);
  const open = Sim.alerts.filter((a) => !a.ack).length;
  for (const c of document.querySelectorAll('.navcount')) { c.textContent = open || ''; c.hidden = !open; }
  if (LIVE[view]) LIVE[view]();
  if (openId) renderDetail();
}

function route() {
  const h = location.hash.slice(1);
  view = ALLVIEWS.some((x) => x[0] === h) ? h : 'overview';
  $('#pop').hidden = true;
  for (const sec of document.querySelectorAll('.dcontent > section')) sec.hidden = sec.id !== 'v-' + view;
  buildNav();
  alertsVer = dtVer = -1;
  $('#pmlist')._html = null;
  enterView();
  render();
}

function tick() { Sim.step(); render(); }

// Live mode: dashboard.html?stream=http://localhost:8787/stream reads machine data from
// server/stream-server.mjs (Server-Sent Events) instead of simulating in the browser.
const STREAM = new URLSearchParams(location.search).get('stream');
let source = null;
function startTimer() {
  clearInterval(timer);
  if (STREAM) {
    if (!source) {
      source = new EventSource(STREAM);
      source.onmessage = (e) => { if (!paused) { Sim.applySnapshot(JSON.parse(e.data)); render(); } };
      source.onerror = () => { $('#conntxt').textContent = t('streamLost'); };
    }
    return;
  }
  if (!paused) timer = setInterval(tick, 1500 / speed);
}





document.addEventListener('click', (e) => {
  if (!e.target.closest('#pop, [data-term]')) $('#pop').hidden = true;
  if (serviceClick(e)) return;
  if (e.target.closest('[data-star], [data-term]')) { /* handled below */ } else {
  const o = e.target.closest('[data-open], .mach, .mcard');
  if (o) { e.preventDefault(); openDetail(o.dataset.open || o.dataset.id); return; }
  }
  const ack = e.target.closest('[data-ack]');
  if (ack) { const a = Sim.alerts.find((x) => x.id === +ack.dataset.ack); if (a) { a.ack = true; a.ackBy = USER.name; } render(); return; }
  const star = e.target.closest('[data-star]');
  if (star) { e.stopPropagation(); toggleWatch(star.dataset.star); return; }
  const inf = e.target.closest('[data-term]');
  if (inf) { e.preventDefault(); e.stopPropagation(); showInfo(inf); return; }
  const cf = e.target.closest('[data-cards]');
  if (cf) { cardFilter = cf.dataset.cards; render(); return; }
  const gm = e.target.closest('[data-fix]');
  if (gm) { scheduleBy(gm.dataset.fix); return; }
  const f = e.target.closest('[data-filter]');
  if (f) { alertFilter = f.dataset.filter; render(); return; }
  const mt = e.target.closest('[data-maint]');
  if (mt) { scheduleBy(mt.dataset.maint); }
});
$('#floor').addEventListener('keydown', (e) => { const g = e.target.closest('.mach'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetail(g.dataset.id); } });
$('#ackall').addEventListener('click', () => { Sim.alerts.forEach((a) => { if (!a.ack) { a.ack = true; a.ackBy = USER.name; } }); render(); });
$('#d-close').addEventListener('click', () => $('#detail').close());
$('#detail').addEventListener('close', () => { openId = null; render(); });
$('#detail').addEventListener('click', (e) => { if (e.target.id === 'detail') $('#detail').close(); });
$('#d-maint').addEventListener('click', () => scheduleBy(openId));
$('#d-watch').addEventListener('click', () => toggleWatch(openId));
$('#langbtn').addEventListener('click', () => { setLang(LANG === 'en' ? 'zh' : 'en'); USER.prefs.lang = LANG; saveUser(); build(); });
$('#tsbtn').addEventListener('click', () => { USER.prefs.text = TS[(TS.indexOf(USER.prefs.text || 'm') + 1) % TS.length]; saveUser(); build(); });
$('#helpbtn').addEventListener('click', () => { location.hash = 'help'; });
$('#logout').addEventListener('click', () => { Auth.logout(); location.href = 'index.html'; });
$('#tour-next').addEventListener('click', () => { if (tourStep === TOUR.length - 1) endTour(); else { tourStep++; renderTour(); } });
$('#tour-back').addEventListener('click', () => { tourStep = Math.max(0, tourStep - 1); renderTour(); });
$('#tour-skip').addEventListener('click', endTour);
$('#tour').addEventListener('cancel', () => { USER.prefs.toured = true; saveUser(); });
$('#tourbtn').addEventListener('click', openTour);
$('#s-ts').addEventListener('click', (e) => { const b = e.target.closest('[data-ts]'); if (!b) return; USER.prefs.text = b.dataset.ts; saveUser(); build(); });
$('#s-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#s-name').value.trim();
  if (name.length >= 2) USER.name = name;
  USER.role = $('#s-role').value;
  USER.line = $('#s-line').value || null;
  if ($('#s-theme').value !== Theme.get()) Theme.set($('#s-theme').value);
  USER.prefs.theme = Theme.get();
  const lang = $('#s-lang').value;
  USER.prefs.lang = lang;
  saveUser();
  setLang(lang);
  build();
  $('#s-ok').textContent = t('saved'); $('#s-ok').hidden = false;
});
$('#s-del').addEventListener('click', () => {
  const b = $('#s-del');
  if (!b._armed) { b._armed = true; b.textContent = t('deleteConfirm'); return; }
  Auth.remove(USER); location.href = 'index.html';
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('#pop').hidden = true;
  const c = e.target.closest && e.target.closest('.mcard');
  if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetail(c.dataset.id); }
});
$('#pausebtn').addEventListener('click', () => { paused = !paused; startTimer(); render(); });
$('#speedbtn').addEventListener('click', () => { speed = speed === 1 ? 5 : speed === 5 ? 20 : 1; startTimer(); render(); });
window.addEventListener('hashchange', route);
const paintTheme = Theme.bind(t);
Theme.listeners.push(() => build()); // charts read colors from CSS, so redraw them
$('#d-book').addEventListener('click', () => { const id = openId; $('#detail').close(); startBooking(id); });
if (USER && COMPANY) {
  USER.watch = USER.watch || []; USER.prefs = USER.prefs || {};
  if (USER.prefs.lang && USER.prefs.lang !== LANG) setLang(USER.prefs.lang);
  Sim.init(COMPANY);
  Sim.listeners.push((a) => toast(a));
  build();
  route();
  startTimer();
  if (!USER.prefs.toured) setTimeout(openTour, 400);
}
