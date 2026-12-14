// Shared helpers and state for the dashboard views. Loaded before js/views/*.js and js/app.js.
const $ = (s, el = document) => el.querySelector(s);
const STATUS_ICON = { running: '▶', idle: '‖', warning: '▲', down: '✕', maint: '◆' };
const SEV_ICON = { critical: '✕', warning: '▲', info: 'i' };
const pct = (v) => Math.round(v * 100) + '%';
const img = (m) => PHOTOS[m.type].src;
// [view id, nav label key, icon]
const VIEWS = [['overview', 'navOverview', 'layout-dashboard'], ['alerts', 'navAlerts', 'bell'], ['downtime', 'navDowntime', 'timer-off'], ['maintenance', 'navMaint', 'wrench'],
  ['service', 'navService', 'calendar-check'], ['analytics', 'navAnalytics', 'chart-line'], ['reports', 'navReports', 'file-down'], ['news', 'navNews', 'newspaper']];
const VIEWS2 = [['company', 'navCompany', 'building-2'], ['help', 'navHelp', 'circle-help'], ['settings', 'navSettings', 'user']];
const ALLVIEWS = VIEWS.concat(VIEWS2);
const TERMS = ['oee', 'health', 'rul', 'vib', 'temp', 'util', 'down', 'mtbf', 'mttr', 'alert'];
const STATUSES = ['running', 'warning', 'down', 'maint', 'idle'];
const TS = ['m', 'l', 'xl'];
let USER = Company.ensureFor(Auth.current(), DEMO.email);
let COMPANY = USER && Company.get(USER.companyId);
const can = (action) => Auth.can(USER, action);
const lineName = (l) => (COMPANY && COMPANY.demo ? t('line_' + l) : LINE_NAMES[l]) || t('lineN', { l });
const lineColor = (l) => `var(--s${(LINES.indexOf(l) % 6) + 1})`;
const locale = () => (LANG === 'zh' ? 'zh-TW' : 'en-US');
const fmtDate = (iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) => new Date(iso + 'T00:00:00').toLocaleDateString(locale(), opts);
const info = (term) => `<button type="button" class="info" data-term="${term}" aria-label="${esc(t('whatMeans'))} ${esc(t('g_' + term))}">?</button>`;
const firstName = () => USER.name.split(/\s+/)[0];
const saveUser = () => Auth.save(USER);
const watched = (id) => USER.watch.includes(id);
const byId = (id) => MACHINES.find((m) => m.id === id);
const fmtNum = (v) => Math.round(v).toLocaleString(locale());
const statusPill = (st) => `<span class="pill st-${st}"><span aria-hidden="true">${STATUS_ICON[st]}</span>${esc(t('st_' + st))}</span>`;
const alertText = (a) => {
  const p = {};
  for (const [k, v] of Object.entries(a.params)) p[k] = v && v.$r ? t('r_' + v.$r) : v;
  return t(a.key, p);
};
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

let view = 'overview', openId = null, alertFilter = 'open', speed = 1, timer = null, paused = false, cardFilter = USER && USER.role === 'operator' && USER.line ? 'line' : 'all', glanceVer = '';
let alertsVer = -1, dtVer = -1;

function setHTML(el, html) { if (el._html !== html) { el.innerHTML = html; el._html = html; } }

function toast(a) {
  if (a.sev === 'info') return;
  const el = document.createElement('div');
  el.className = `toast sev-${a.sev}`;
  el.innerHTML = `${icon(a.sev === 'critical' ? 'circle-x' : 'triangle-alert')}<span><b>${esc(a.mid)}</b> ${esc(alertText(a))}</span>`;
  $('#toasts').prepend(el);
  setTimeout(() => el.remove(), 6000);
  while ($('#toasts').children.length > 3) $('#toasts').lastChild.remove();
}

// Save text as a file. Some embedded previews block downloads, so callers also offer Copy.
function download(name, text, mime = 'text/csv') {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch { return false; }
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove(); return ok;
  }
}
function note(msg, kind = 'ok') {
  const el = document.createElement('div');
  el.className = `toast sev-${kind === 'ok' ? 'info' : 'warning'}`;
  el.innerHTML = `${icon(kind === 'ok' ? 'circle-check' : 'triangle-alert')}<span>${esc(msg)}</span>`;
  $('#toasts').prepend(el);
  setTimeout(() => el.remove(), 4000);
}
