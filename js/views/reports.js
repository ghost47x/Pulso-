// CSV reports: preview the first rows, then download or copy.
const REPORTS = [
  ['status', 'cpu', () => Reports.status(Sim, MACHINES, lineName)],
  ['downtime', 'timer-off', () => Reports.downtime(Sim)],
  ['oee', 'chart-line', () => Reports.oee(HISTORY, LINES, lineName, Sim)],
  ['bookings', 'calendar-check', () => Reports.bookings(Bookings.list(COMPANY.id), (id) => (Bookings.provider(id) || { name: id }).name)],
];
let reportSel = 'status';
function renderReports() {
  $('#rp-pick').innerHTML = REPORTS.map(([k, ic]) => `<button class="rpick${reportSel === k ? ' on' : ''}" data-report="${k}" aria-pressed="${reportSel === k}">${icon(ic, 20)}<b>${esc(t('rp_' + k))}</b><small>${esc(t('rpd_' + k))}</small></button>`).join('');
  const rows = REPORTS.find((r) => r[0] === reportSel)[2]();
  $('#rp-dl').innerHTML = icon('download', 16) + esc(t('dlCsv'));
  $('#rp-copy').innerHTML = icon('copy', 16) + esc(t('copyCsv'));
  $('#rp-title').textContent = t('rp_' + reportSel);
  $('#rp-count').textContent = t('rpRows', { n: rows.length - 1 });
  $('#rp-preview').innerHTML = rows.length > 1 ? `<table><thead><tr>${rows[0].map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1, 9).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<p class="empty">${esc(t('rpEmpty'))}</p>`;
}
document.addEventListener('click', async (e) => {
  const p = e.target.closest('[data-report]');
  if (p) { reportSel = p.dataset.report; renderReports(); return; }
  if (!e.target.closest('#rp-dl, #rp-copy')) return;
  const csv = toCSV(REPORTS.find((r) => r[0] === reportSel)[2]());
  if (e.target.closest('#rp-dl')) { if (!download(`pulso-${reportSel}-${new Date().toISOString().slice(0, 10)}.csv`, csv)) note(t('dlBlocked'), 'warn'); }
  else note(t((await copyText(csv)) ? 'copiedCsv' : 'copyFail'));
});
