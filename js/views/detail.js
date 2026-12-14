// Machine detail dialog.
function renderDetail() {
  const m = byId(openId), s = Sim.state[m.id], dlg = $('#detail');
  if (!dlg._built || dlg._built !== m.id + LANG) {
    dlg._built = m.id + LANG;
    $('#d-hero').style.backgroundImage = `url("${img(m)}")`;
    const ph = typeof PHOTOS !== 'undefined' && PHOTOS[m.type];
    $('#d-credit').textContent = ph ? `${t('photo')}: ${ph.title}, ${ph.author}, ${ph.license}, Flickr` : '';
    $('#d-title').textContent = m.id;
    $('#d-type').textContent = `${t('type_' + m.type)} · ${lineName(m.line)}`;
    for (const w of dlg.querySelectorAll('.chart')) { w._init = false; w.innerHTML = ''; }
  }
  $('#d-status').innerHTML = statusPill(s.status);
  $('#d-plain').textContent = plainLine(m);
  $('#d-watch').innerHTML = icon('star', 16) + `<span>${esc(t(watched(m.id) ? 'watching' : 'watch'))}</span>`;
  $('#d-watch').setAttribute('aria-pressed', watched(m.id));
  const run = s.status === 'running' || s.status === 'warning';
  const metricsHTML = [
    [t('temp'), s.temp.toFixed(1) + ' °C', s.temp > m.tMax, 'temp'],
    [t('vib'), s.vib.toFixed(2) + ' mm/s', s.vib > m.vMax, 'vib'],
    [t('load'), run ? Math.round(s.load) + '%' : '–'],
    [t('health'), Math.round(s.health) + ' / 100', s.health < 40, 'health'],
    [t('util'), pct(Sim.util(m.id)), false, 'util'],
    [t('output'), fmtNum(s.output) + ' ' + t('units')],
  ].map(([l, v, bad, term]) => `<div class="${bad ? 'bad' : ''}"><span>${esc(l)}${term ? info(term) : ''}</span><b>${esc(v)}</b></div>`).join('');
  setHTML($('#d-metrics'), metricsHTML);
  const xLabel = (i) => Sim.clock(Sim.minute - (s.tempHist.length - 1 - i));
  lineChart($('#d-temp'), [{ name: t('temp'), color: cssVar('--s1'), values: s.tempHist }], { limit: m.tMax, limitLabel: t('limit'), xLabel, unit: ' °C', title: t('tempTrend'), height: 180 });
  lineChart($('#d-vib'), [{ name: t('vib'), color: cssVar('--s1'), values: s.vibHist }], { min: 0, limit: m.vMax, limitLabel: t('limit'), xLabel, unit: ' mm/s', fmt: (v) => v.toFixed(1), title: t('vibTrend'), height: 180 });
  const r = Sim.risk(m.id);
  setHTML($('#d-rul'), `<b>${esc(rulText(m.id))}</b> <span class="pill rk-${r}">${esc(t('risk'))}: ${esc(t('risk_' + r))}</span>${info('rul')}<small class="fc">${esc(forecastText(m.id))}</small>${bookingLine(m.id)}`);
  $('#d-maint').disabled = s.status === 'maint' || !can('book');
  $('#d-book').disabled = !can('book');
  $('#d-book').innerHTML = icon('calendar', 15) + esc(t('bookCo'));
  $('#d-maint').textContent = s.status === 'maint' ? t('inMaint') : t('schedule');
}

function openDetail(id) {
  openId = id;
  renderDetail();
  const dlg = $('#detail');
  if (!dlg.open) dlg.showModal();
  render();
}

function toggleWatch(id) {
  USER.watch = watched(id) ? USER.watch.filter((x) => x !== id) : [...USER.watch, id];
  saveUser();
  render();
}
