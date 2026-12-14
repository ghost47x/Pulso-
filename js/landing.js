{
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const FEATURES = [['activity', 'f1'], ['bell', 'f2'], ['timer-off', 'f3'], ['wrench', 'f4'], ['calendar-check', 'f7'], ['building-2', 'f8'], ['chart-line', 'f5'], ['file-down', 'f9'], ['languages', 'f6']];
const PTYPES = ['cnc', 'robot', 'smt', 'reflow', 'injection', 'weld'];
const LINE_OF = { cnc: 'B', robot: 'A', smt: 'A', reflow: 'A', injection: 'C', weld: 'C' };
const TECH = [['cpu', 't1'], ['chart-line', 't2'], ['radio-tower', 't3'], ['layout-dashboard', 't4']];

function build() {
  if (Auth.current()) {
    $('#loginlink').hidden = true;
    $('#topcta').dataset.i18n = 'openDash'; $('#topcta').href = 'dashboard.html';
    $('#herocta').firstChild.dataset.i18n = 'heroCta'; $('#herocta').href = 'dashboard.html';
  }
  setLang(LANG);
  $('#i-pill').innerHTML = icon('radio-tower', 15);
  $('#i-arrow').innerHTML = icon('arrow-right', 18);
  for (const el of document.querySelectorAll('.i-arrow')) el.innerHTML = icon('arrow-right', 18);
  $('#i-act').innerHTML = icon('activity', 17);
  $('#wnav').innerHTML = [['layout-dashboard', 'navOverview'], ['bell', 'navAlerts'], ['timer-off', 'navDowntime'], ['wrench', 'navMaint'], ['chart-line', 'navAnalytics']]
    .map(([ic, k], i) => `<div class="${i ? '' : 'on'}">${icon(ic, 15)}${esc(t(k))}</div>`).join('');
  $('#flist').innerHTML = FEATURES.map(([ic, k]) => `<div class="card feature"><div class="fi"><span>${icon(ic, 24)}</span>${icon('arrow-up-right', 17)}</div><h3>${esc(t(k + 't'))}</h3><p>${esc(t(k + 'd'))}</p></div>`).join('');
  $('#gallery').innerHTML = PTYPES.map((ty) => `<a class="card gitem" href="dashboard.html" style="text-decoration:none"><img src="${PHOTOS[ty].src}" alt="${esc(t('type_' + ty))}" loading="lazy"${ty === 'robot' ? ' style="object-position:50% 30%"' : ty === 'injection' ? ' class="contain"' : ''}><div class="gi"><b>${esc(t('type_' + ty))}</b><span>${esc(t('line_' + LINE_OF[ty]))}</span></div></a>`).join('');
  $('#tech').innerHTML = TECH.map(([ic, k]) => `<div class="card">${icon(ic, 20)}<span>${esc(t(k))}</span></div>`).join('');
  $('#creditlist').innerHTML = Object.values(PHOTOS).map((p) => `<li><a href="${esc(p.url)}">${esc(p.title)}</a> by ${esc(p.author)}, <a href="${esc(p.licenseUrl)}">${esc(p.license)}</a>, via Flickr. Resized.</li>`).join('') + '<li>Icons: Lucide (ISC license).</li>';
  $('#homenews').innerHTML = NEWS.slice(0, 3).map((n) => { const c = n[LANG] || n.en;
    return `<article class="card news"><p class="nmeta"><span>${esc(n.source)}</span><span>${esc(new Date(n.date + 'T00:00:00').toLocaleDateString(LANG === 'zh' ? 'zh-TW' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' }))}</span></p>
      <h3><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(c.title)}</a></h3><p>${esc(c.sum)}</p><a class="nlink" href="${esc(n.url)}" target="_blank" rel="noopener">${esc(t('readAt', { s: n.source }))}${icon('external-link', 14)}</a></article>`; }).join('');
  paintTheme();
  render();
}

function render() {
  const running = MACHINES.filter((m) => ['running', 'warning'].includes(Sim.state[m.id].status)).length;
  const open = Sim.alerts.filter((a) => !a.ack).length;
  const out = MACHINES.reduce((a, m) => a + Sim.state[m.id].output, 0);
  $('#wstats').innerHTML = [[t('kOee'), Math.round(Sim.plantOee() * 100) + '%'], [t('kRunning'), `${running}/${MACHINES.length}`], [t('kAlerts'), open], [t('kOutput'), Math.round(out).toLocaleString()]]
    .map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('');
  $('#wclock').textContent = `${t('clock')} ${Sim.clock()}`;
  const vb = $('#vbars');
  if (!vb.children.length) {
    vb.innerHTML = MACHINES.map(() => '<div><span></span></div>').join('');
    $('#vlabels').innerHTML = MACHINES.map((m) => `<span>${m.id}</span>`).join('');
  }
  MACHINES.forEach((m, i) => {
    const h = Sim.state[m.id].health, bar = vb.children[i].firstChild;
    bar.style.height = Math.max(4, h) + '%';
    bar.className = h < 40 ? 'low' : h < 60 ? 'mid' : '';
    bar.parentNode.title = `${m.id}: ${t('health')} ${Math.round(h)}`;
  });
}

$('#langbtn').addEventListener('click', () => { setLang(LANG === 'en' ? 'zh' : 'en'); build(); });
const paintTheme = Theme.bind(t);
Sim.init(DEMO_COMPANY);
build();
setInterval(() => { Sim.step(); render(); }, 1500);
}
