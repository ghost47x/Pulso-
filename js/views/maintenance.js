// Predictive maintenance: machines sorted by predicted remaining life.
function rulText(id) {
  const s = Sim.state[id];
  if (s.status === 'maint') return t('inMaint');
  const d = Sim.rulDays(id);
  if (!Number.isFinite(d) || d > 365) return t('rulStable');
  return d < 0.5 ? t('dueNow') : `${t('rul')} ${d.toFixed(d < 10 ? 1 : 0)} ${t('days')}`;
}

// One sentence on how the prediction was made, so people can trust (or question) it.
function forecastText(id) {
  const s = Sim.state[id], f = Sim.forecast(id);
  if (s.status === 'maint') return '';
  let txt = f.measured
    ? (f.perDay > 0.01 ? t('fcTrend', { p: f.perDay.toFixed(1), h: Math.max(1, Math.round(f.hours)), fit: Math.round(f.r2 * 100) }) : t('fcFlat', { h: Math.max(1, Math.round(f.hours)) }))
    : t('fcDesign');
  if (f.anomaly > 3) txt += ' ' + t('fcAnomaly', { z: f.anomaly.toFixed(1) });
  return txt;
}

function bookingLine(mid) {
  const b = Bookings.forMachine(COMPANY.id, mid);
  if (!b) return '';
  const p = Bookings.provider(b.provider);
  return `<p class="booked">${icon('calendar-check', 15)}<span>${esc(t('bookedWith', { p: p.name, d: fmtDate(b.date), t: b.time }))}</span></p>`;
}

function renderMaint() {
  const list = [...MACHINES].sort((a, b) => Sim.rulDays(a.id) - Sim.rulDays(b.id));
  const html = list.map((m) => {
    const s = Sim.state[m.id], r = Sim.risk(m.id), inM = s.status === 'maint';
    return `<div class="card pm risk-${r}">
      <img src="${img(m)}" alt="" loading="lazy">
      <div class="pm-b">
        <div class="pm-h"><a href="#" data-open="${m.id}">${m.id}</a><span class="muted">${esc(t('type_' + m.type))} · ${esc(lineName(m.line))}</span></div>
        <div class="hbar"><span class="hb"><span class="${s.health < 40 ? 'low' : s.health < 60 ? 'mid' : ''}" style="width:${s.health}%"></span></span><span>${esc(t('health'))} ${Math.round(s.health)}</span></div>
        <div class="pm-r"><b>${esc(rulText(m.id))}</b><span class="pill rk-${r}">${esc(t('risk'))}: ${esc(t('risk_' + r))}</span></div>
        <p class="muted">${esc(inM ? t('inMaint') : t('act_' + r))}</p>
        <p class="fc">${icon('trending-down', 14)}<span>${esc(forecastText(m.id))}</span></p>
        ${bookingLine(m.id)}
      </div>
      <div class="pm-a">
        <button class="btn" data-maint="${m.id}" ${inM || !can('book') ? 'disabled' : ''}>${esc(inM ? t('inMaint') : t('schedule'))}</button>
        <button class="btn ghost" data-book="${m.id}" ${!can('book') ? 'disabled' : ''}>${icon('calendar', 15)}${esc(t('bookCo'))}</button>
      </div>
    </div>`;
  }).join('');
  const note = can('book') ? '' : `<p class="rolenote">${icon('shield-check', 16)}${esc(t('roleNoBook'))}</p>`;
  // Only touch the DOM when the content changed, so buttons stay clickable.
  setHTML($('#pmlist'), note + html);
}

function scheduleBy(id) {
  if (!can('book') || Sim.state[id].status === 'maint') return;
  Sim.scheduleMaintenance(id);
  Sim.raise(id, 'info', 'msgMaintSched', { n: USER.name });
  $('#pmlist')._html = null;
  render();
}
