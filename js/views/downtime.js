// Downtime: stops by reason and machine, plus the log.
function renderDowntime() {
  const reasons = {}, machines = {};
  for (const d of Sim.downtime) {
    const len = (d.end ?? Sim.minute) - d.start;
    reasons[d.reason] = (reasons[d.reason] || 0) + len;
    machines[d.mid] = (machines[d.mid] || 0) + len;
  }
  const unplanned = Sim.downtime.filter((d) => d.reason !== 'maint');
  const lens = unplanned.map((d) => (d.end ?? Sim.minute) - d.start);
  const total = lens.reduce((a, b) => a + b, 0);
  setHTML($('#dt-stats'), [
    ['timer-off', t('kDown'), `${total} ${t('min')}`],
    ['circle-x', t('stops'), unplanned.length],
    ['activity', t('mttr'), `${lens.length ? Math.round(total / lens.length) : 0} ${t('min')}`, 'mttr'],
    ['triangle-alert', t('longest'), `${lens.length ? Math.max(...lens) : 0} ${t('min')}`],
  ].map(([ic, l, v, term]) => `<div class="card stat"><span>${icon(ic, 16)}${esc(l)}${term ? info(term) : ''}</span><b>${esc(v)}</b></div>`).join(''));
  const rr = Object.entries(reasons).sort((a, b) => b[1] - a[1]);
  $('#dt-reason').innerHTML = rr.length ? bars(rr.map(([r, v]) => ({ label: t('r_' + r), value: v, text: `${v} ${t('min')}`, color: r === 'maint' ? 'var(--dim)' : 'var(--brand)' }))) : `<p class="empty">${esc(t('noDowntime'))}</p>`;
  const mm = Object.entries(machines).sort((a, b) => b[1] - a[1]);
  $('#dt-machine').innerHTML = mm.length ? bars(mm.map(([id, v]) => ({ label: id, value: v, text: `${v} ${t('min')}` }))) : '';
  const ver = Sim.downtime.length * 10 + Sim.downtime.filter((d) => d.end === null).length + Sim.minute / 1e6;
  if (ver === dtVer) return;
  dtVer = ver;
  $('#dt-log').innerHTML = Sim.downtime.length ? `<table class="stack"><thead><tr><th>${esc(t('machine'))}</th><th>${esc(t('reason'))}</th><th>${esc(t('start'))}</th><th>${esc(t('end'))}</th><th>${esc(t('duration'))}</th></tr></thead><tbody>` +
    Sim.downtime.map((d) => `<tr><td><a href="#" data-open="${d.mid}">${d.mid}</a></td><td>${esc(t('r_' + d.reason))}</td><td>${Sim.clock(d.start)}</td><td>${d.end === null ? `<span class="pill st-down">${esc(t('ongoing'))}</span>` : Sim.clock(d.end)}</td><td>${(d.end ?? Sim.minute) - d.start} ${esc(t('min'))}</td></tr>`).join('') + '</tbody></table>'
    : `<p class="empty">${esc(t('noDowntime'))}</p>`;
}
