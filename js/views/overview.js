// Overview: plain-language summary, KPIs, floor map and machine cards.
// Floor map, laid out from the company's lines: one band per line, four machines per row.
const FLOOR = { w: 780, perRow: 4, colW: 180, rowH: 180, pad: 10 };
function floorLayout() {
  const rows = [];
  for (const l of LINES) {
    const ms = MACHINES.filter((m) => m.line === l);
    for (let i = 0; i < ms.length; i += FLOOR.perRow) rows.push({ line: l, first: i === 0, ms: ms.slice(i, i + FLOOR.perRow) });
  }
  return rows;
}
function buildFloor() {
  const rows = floorLayout();
  let g = '', y = FLOOR.pad, free = 0;
  for (const r of rows) {
    if (!r.first) y -= 40; // continuation rows need no line title
    if (r.first) {
      const n = rows.filter((x) => x.line === r.line).length, h = FLOOR.rowH - 15 + (n - 1) * 140;
      g += `<rect class="band" x="10" y="${y}" width="760" height="${h}" rx="10"/><text class="bandl" x="24" y="${y + 22}">${esc(lineName(r.line))}</text>`;
    }
    g += `<path class="conv" d="M40 ${y + 140}H${40 + r.ms.length * FLOOR.colW - 20}"/>`;
    r.ms.forEach((m, i) => {
      const x = 40 + i * FLOOR.colW, yy = y + 40;
      g += `<g class="mach" data-id="${m.id}" tabindex="0" role="button" aria-label="${esc(m.id + ' ' + t('type_' + m.type))}" transform="translate(${x} ${yy})">
      <rect class="mbox" width="160" height="120" rx="10"/>
      <clipPath id="cp-${m.id}"><rect x="6" y="6" width="148" height="88" rx="6"/></clipPath>
      <image href="${img(m)}" x="6" y="6" width="148" height="88" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp-${m.id})"/>
      <text class="mid" x="12" y="112">${m.id}</text>
      <text class="mtemp" x="148" y="112" text-anchor="end"></text>
      <circle class="mdot" cx="142" cy="20" r="9"/><text class="mico" x="142" y="23.5" text-anchor="middle"></text>
    </g>`;
    });
    // Fill spare space with the quality lab and warehouse, like a real floor plan.
    if (r.ms.length < FLOOR.perRow && free < 2) {
      const x = 40 + r.ms.length * FLOOR.colW + 10;
      g += `<rect class="zone" x="${x}" y="${y + 40}" width="${760 - x}" height="120" rx="8"/><text class="zonel" x="${x + (760 - x) / 2}" y="${y + 105}" text-anchor="middle">${esc(t(free ? 'zoneWh' : 'zoneQC'))}</text>`;
      free++;
    }
    y += FLOOR.rowH;
  }
  $('#floor').setAttribute('viewBox', `0 0 ${FLOOR.w} ${Math.max(200, y - 5)}`);
  $('#floor').innerHTML = g;
}

function buildCards() {
  $('#cards').innerHTML = MACHINES.map((m) => `
    <div class="card mcard" data-id="${m.id}" tabindex="0" role="button" aria-label="${esc(m.id + ', ' + t('type_' + m.type))}">
      <button type="button" class="star" data-star="${m.id}" aria-pressed="false" title="${esc(t('watch'))}">${icon('star', 18)}</button>
      <img src="${img(m)}" alt="${esc(t('type_' + m.type))}" loading="lazy"${m.type === 'injection' ? ' class="contain"' : m.type === 'robot' ? ' style="object-position:50% 30%"' : ''}>
      <span class="mc">
      <span class="mc-h"><b>${m.id}</b><span class="mc-st"></span></span>
      <span class="mc-t">${esc(t('type_' + m.type))} · ${esc(lineName(m.line))}</span>
      <span class="mc-m"><span>${esc(t('tempShort'))}<b class="v-temp"></b></span><span>${esc(t('load'))}<b class="v-load"></b></span><span>${esc(t('util'))}<b class="v-util"></b></span></span>
      <span class="hbar" title="${esc(t('health'))}"><span class="hb"><span></span></span><span class="v-health"></span></span>
      </span>
    </div>`).join('');
}

function renderOverview(open) {
  const running = MACHINES.filter((m) => ['running', 'warning'].includes(Sim.state[m.id].status)).length;
  const down = Sim.downMinutes((d) => d.reason !== 'maint');
  const output = MACHINES.reduce((a, m) => a + Sim.state[m.id].output, 0);
  $('#headline').textContent = t('headRunning', { n: running, t: MACHINES.length });
  const hr = Math.floor(((DAY_START + Sim.minute) % 1440) / 60);
  $('#greet').textContent = t(hr < 12 ? 'greetMorning' : hr < 18 ? 'greetAfternoon' : 'greetEvening', { n: firstName() });
  $('#headsub').textContent = t('headSub', { oee: pct(Sim.plantOee()), a: open, d: down });
  renderGlance();
  $('#conntxt').textContent = paused ? t('sensorsPaused') : `${t('sensorsOk')} · ${MACHINES.length * 4} / ${MACHINES.length * 4}`;
  const downIds = MACHINES.filter((m) => Sim.state[m.id].status === 'down').map((m) => m.id).join(', ');
  const kpis = [
    ['gauge', t('kOee'), pct(Sim.plantOee()), LINES.map((l) => `${l} ${pct(Sim.lineOee(l))}`).join(' · '), '', 'oee'],
    ['activity', t('kRunning'), `${running}/${MACHINES.length}`, downIds ? `${t('st_down')}: ${downIds}` : t('headRunning', { n: running, t: MACHINES.length })],
    ['bell', t('kAlerts'), open, '', open ? 'crit' : '', 'alert'],
    ['timer-off', t('kDown'), `${down} ${t('min')}`, '', '', 'down'],
    ['database', t('kOutput'), fmtNum(output), t('units')],
  ];
  setHTML($('#kpis'), kpis.map(([ic, l, v, sub, c, term]) => `<div class="card stat ${c || ''}"><span>${icon(ic, 16)}${esc(l)}${term ? info(term) : ''}</span><b>${esc(v)}</b><small>${esc(sub)}</small></div>`).join(''));
  for (const b of document.querySelectorAll('[data-cards]')) b.setAttribute('aria-pressed', b.dataset.cards === cardFilter);
  $('#nowatch').hidden = !(cardFilter === 'mine' && !USER.watch.length);
  $('#linefilter').hidden = !USER.line || !LINES.includes(USER.line);
  if ($('#linefilter').textContent !== t('myLine', { l: lineName(USER.line) })) $('#linefilter').textContent = t('myLine', { l: lineName(USER.line) });

  for (const m of MACHINES) {
    const s = Sim.state[m.id];
    const g = $(`#floor .mach[data-id="${m.id}"]`);
    g.setAttribute('class', `mach st-${s.status}${openId === m.id ? ' sel' : ''}`);
    g.querySelector('.mtemp').textContent = s.temp.toFixed(0) + '°C';
    g.querySelector('.mico').textContent = STATUS_ICON[s.status];
    const c = $(`#cards .mcard[data-id="${m.id}"]`);
    c.className = `card mcard st-${s.status}`;
    c.hidden = (cardFilter === 'mine' && !watched(m.id)) || (cardFilter === 'line' && m.line !== USER.line);
    const st = c.querySelector('.star');
    st.setAttribute('aria-pressed', watched(m.id));
    st.title = t(watched(m.id) ? 'watching' : 'watch');
    c.querySelector('.mc-st').innerHTML = statusPill(s.status);
    c.querySelector('.v-temp').textContent = s.temp.toFixed(1) + ' °C';
    c.querySelector('.v-load').textContent = s.status === 'running' || s.status === 'warning' ? Math.round(s.load) + '%' : '–';
    c.querySelector('.v-util').textContent = pct(Sim.util(m.id));
    c.querySelector('.hb span').style.width = s.health + '%';
    c.querySelector('.hb span').className = s.health < 40 ? 'low' : s.health < 60 ? 'mid' : '';
    c.querySelector('.v-health').textContent = `${t('health')} ${Math.round(s.health)}`;
  }
}

function plainLine(m) {
  const s = Sim.state[m.id];
  if (s.status === 'down') { const d = Sim.downtime.find((x) => x.mid === m.id && x.end === null); return t('sumDown', { id: m.id, type: t('type_' + m.type), time: Sim.clock(d ? d.start : Sim.minute), reason: t('r_' + s.reason), m: Math.max(1, s.holdUntil - Sim.minute) }); }
  if (s.status === 'warning' && s.temp > m.tMax) return t('sumTemp', { id: m.id, type: t('type_' + m.type), v: s.temp.toFixed(1), max: m.tMax });
  if (s.status === 'warning') return t('sumVib', { id: m.id, type: t('type_' + m.type), v: s.vib.toFixed(1), max: m.vMax });
  if (s.status !== 'maint' && Sim.risk(m.id) === 'high') { const d = Sim.rulDays(m.id); return t('sumHealth', { id: m.id, type: t('type_' + m.type), when: d < 1 ? t('whenNow') : t('whenDays', { d: Math.ceil(d) }) }); }
  return `${m.id}: ${t('stx_' + s.status)}`;
}

function renderGlance() {
  const items = [];
  for (const m of MACHINES) {
    const s = Sim.state[m.id];
    if (s.status === 'down') items.push([0, m, 'down']);
    else if (s.status === 'warning') items.push([1, m, 'warning']);
    else if (s.status !== 'maint' && Sim.risk(m.id) === 'high') items.push([2, m, 'health']);
  }
  items.sort((a, b) => a[0] - b[0] || Sim.rulDays(a[1].id) - Sim.rulDays(b[1].id));
  const nDown = items.filter((x) => x[2] === 'down').length, nAtt = items.length - nDown;
  const level = nDown ? 'bad' : nAtt ? 'warn' : 'good';
  const head = nDown ? t(nDown > 1 ? 'nStoppedP' : 'nStopped', { n: nDown }) + (nAtt ? ' · ' + t(nAtt > 1 ? 'nAttentionP' : 'nAttention', { n: nAtt }) : '')
    : nAtt ? t(nAtt > 1 ? 'nAttentionP' : 'nAttention', { n: nAtt }) : t('allGood');
  const ic = level === 'good' ? 'circle-check' : level === 'warn' ? 'triangle-alert' : 'circle-x';
  const list = items.slice(0, 4).map(([, m, k]) => `<li class="gi-${k}"><img src="${img(m)}" alt=""><span>${esc(plainLine(m))}</span><span class="gbtns"><button class="btn ghost sm" data-open="${m.id}">${esc(t('view'))}</button>${k === 'health' && can('book') ? `<button class="btn sm" data-fix="${m.id}">${esc(t('fix'))}</button>` : ''}</span></li>`).join('');
  const html = `<div class="glance-h lvl-${level}"><span class="gicon">${icon(ic, 30)}</span><div><p class="eyebrow">${esc(t('glanceTitle'))}</p><h2>${esc(head)}</h2>${items.length ? '' : `<p class="muted">${esc(t('allGoodSub'))}</p>`}</div></div>${list ? `<ul class="glist">${list}</ul>` : ''}`;
  if (html !== glanceVer) { glanceVer = html; $('#glance').innerHTML = html; $('#glance').className = `card glance lvl-${level}`; }
}
