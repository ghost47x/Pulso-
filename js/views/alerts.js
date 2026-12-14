// Alerts list with acknowledge.
function renderAlerts() {
  const ver = Sim.alerts.length * 1000 + Sim.alerts.filter((a) => a.ack).length + (alertFilter === 'open' ? 0.5 : 0);
  if (ver === alertsVer) return;
  alertsVer = ver;
  for (const b of document.querySelectorAll('[data-filter]')) b.setAttribute('aria-pressed', b.dataset.filter === alertFilter);
  const list = Sim.alerts.filter((a) => alertFilter === 'all' || !a.ack);
  $('#alertlist').innerHTML = list.length ? `<table class="stack"><thead><tr><th>${esc(t('time'))}</th><th>${esc(t('machine'))}</th><th>${esc(t('severity'))}</th><th>${esc(t('message'))}</th><th></th></tr></thead><tbody>` +
    list.slice(0, 100).map((a) => `<tr class="${a.ack ? 'done' : ''}"><td>${Sim.clock(a.t)}</td><td><a href="#" data-open="${a.mid}">${a.mid}</a></td><td><span class="pill sev-${a.sev}">${esc(t('sev_' + a.sev))}</span></td><td>${esc(alertText(a))}</td><td>${a.ack ? `<span class="muted">${esc(a.ackBy ? t('ackBy', { n: a.ackBy }) : t('acked'))}</span>` : `<button class="btn sm" data-ack="${a.id}">${esc(t('ack'))}</button>`}</td></tr>`).join('') + '</tbody></table>'
    : `<p class="empty">${esc(t('noAlerts'))}</p>`;
}
