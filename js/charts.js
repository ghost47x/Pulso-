// Small SVG line chart with a hover crosshair. No dependencies.
// series: [{ name, color, values[] }], opts: { min, max, limit, limitLabel, xLabel(i), fmt(v) }
const NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function lineChart(wrap, series, opts) {
  wrap._cfg = { series, opts };
  if (!wrap._init) {
    wrap._init = true;
    wrap.classList.add('chart');
    wrap.innerHTML = '<svg role="img"></svg><div class="tip" hidden></div>';
    const svg = wrap.firstChild;
    svg.addEventListener('pointermove', (e) => { wrap._hx = e.clientX - svg.getBoundingClientRect().left; drawChart(wrap); });
    svg.addEventListener('pointerleave', () => { wrap._hx = null; drawChart(wrap); });
    const ro = new ResizeObserver(() => drawChart(wrap));
    ro.observe(wrap);
  }
  drawChart(wrap);
}

function drawChart(wrap) {
  const { series, opts } = wrap._cfg;
  const svg = wrap.firstChild, tip = wrap.lastChild;
  const W = wrap.clientWidth, H = opts.height || 220;
  if (!W) return;
  const endLabels = series.length > 1;
  const pad = { l: 44, r: endLabels ? 70 : 14, t: 12, b: 26 };
  const n = Math.max(...series.map((s) => s.values.length));
  const all = series.flatMap((s) => s.values).concat(opts.limit ?? []);
  let min = opts.min ?? Math.min(...all), max = opts.max ?? Math.max(...all);
  if (opts.min == null || opts.max == null) { const p = (max - min) * 0.15 || 1; if (opts.min == null) min -= p; if (opts.max == null) max += p; }
  const x = (i) => pad.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const fmt = opts.fmt || ((v) => v.toFixed(1));
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const v = min + ((max - min) * k) / 4, yy = y(v);
    g += `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/><text class="ax" x="${pad.l - 6}" y="${yy + 4}" text-anchor="end">${esc(fmt(v))}</text>`;
  }
  const ticks = opts.xTicks || [0, Math.floor((n - 1) / 2), n - 1];
  for (const i of ticks) g += `<text class="ax" x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(opts.xLabel(i))}</text>`;
  if (opts.limit != null) {
    const yy = y(opts.limit);
    g += `<line class="limit" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/><text class="ax lim" x="${W - pad.r}" y="${yy - 5}" text-anchor="end">${esc(opts.limitLabel)} ${esc(fmt(opts.limit))}</text>`;
  }
  // End labels, nudged apart so they never overlap.
  const ends = series.map((s) => ({ s, y: y(s.values[s.values.length - 1]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 17) ends[i].y = ends[i - 1].y + 17;
  for (const s of series) {
    const d = s.values.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    const li = s.values.length - 1;
    g += `<circle cx="${x(li)}" cy="${y(s.values[li])}" r="4" fill="${s.color}" stroke="var(--card)" stroke-width="2"/>`;
  }
  if (endLabels) for (const e of ends) g += `<text class="end" x="${W - pad.r + 8}" y="${e.y + 4}">${esc(e.s.name)}</text>`;

  // Hover crosshair + tooltip
  if (wrap._hx != null) {
    const i = clamp(Math.round(((wrap._hx - pad.l) / (W - pad.l - pad.r)) * (n - 1)), 0, n - 1);
    g += `<line class="cross" x1="${x(i)}" x2="${x(i)}" y1="${pad.t}" y2="${H - pad.b}"/>`;
    for (const s of series) if (s.values[i] != null) g += `<circle cx="${x(i)}" cy="${y(s.values[i])}" r="4.5" fill="${s.color}" stroke="var(--card)" stroke-width="2"/>`;
    tip.innerHTML = `<b>${esc(opts.xLabel(i))}</b>` + series.map((s) => `<div><i style="background:${s.color}"></i>${esc(s.name)} <b>${esc(fmt(s.values[i]))}${esc(opts.unit || '')}</b></div>`).join('');
    tip.hidden = false;
    const left = x(i) + 12, tw = tip.offsetWidth;
    tip.style.left = (left + tw > W ? x(i) - tw - 12 : left) + 'px';
    tip.style.top = pad.t + 'px';
  } else tip.hidden = true;

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.setAttribute('aria-label', opts.title || '');
  svg.innerHTML = g;
}

// Horizontal HTML bars: rows [{ label, value, text, color }]
function bars(rows, max) {
  max = max || Math.max(1, ...rows.map((r) => r.value));
  return '<div class="bars">' + rows.map((r) => `<div class="bar"><span class="bl">${esc(r.label)}</span><span class="bt"><span style="width:${(r.value / max) * 100}%;background:${r.color || 'var(--brand)'}"></span></span><span class="bv">${esc(r.text)}</span></div>`).join('') + '</div>';
}
