// Historical analytics: OEE trend, utilization, MTBF.
function renderAnalytics() {
  const n = 30;
  const xLabel = (i) => (i === n - 1 ? t('today') : t('daysAgo', { n: n - 1 - i }));
  lineChart($('#oeechart'), LINES.map((l) => ({ name: lineName(l), color: cssVar(`--s${(LINES.indexOf(l) % 6) + 1}`), values: [...HISTORY.oee[l], Sim.lineOee(l)].map((v) => v * 100) })),
    { min: 40, max: 100, xLabel, fmt: (v) => v.toFixed(0), unit: '%', title: t('oee30'), xTicks: [0, 14, 29], height: 260 });
  $('#oeetable').innerHTML = `<table><thead><tr><th>${esc(t('day'))}</th>${LINES.map((l) => `<th>${esc(lineName(l))}</th>`).join('')}</tr></thead><tbody>` +
    Array.from({ length: n }, (_, i) => n - 1 - i).map((i) => `<tr><td>${esc(xLabel(i))}</td>${LINES.map((l) => `<td>${pct(i === n - 1 ? Sim.lineOee(l) : HISTORY.oee[l][i])}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
  for (const el of document.querySelectorAll('.legend')) el.innerHTML = LINES.map((l, i) => `<span><i style="background:${lineColor(l)}"></i>${esc(lineName(l))}</span>`).join('');
  if (!$('#util7')._done) {
    $('#util7')._done = true;
    $('#util7').innerHTML = bars([...MACHINES].sort((a, b) => HISTORY.util7[b.id] - HISTORY.util7[a.id]).map((m) => ({ label: m.id, value: HISTORY.util7[m.id], text: pct(HISTORY.util7[m.id]), color: lineColor(m.line) })), 1);
    $('#mtbf').innerHTML = bars([...MACHINES].sort((a, b) => HISTORY.mtbf[a.id] - HISTORY.mtbf[b.id]).map((m) => ({ label: m.id, value: HISTORY.mtbf[m.id], text: `${HISTORY.mtbf[m.id]} ${t('hours')}` })));
  }
}
