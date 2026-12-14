// Factory simulator: sensor readings, faults, alerts and downtime for a company's machines.
// One tick = one minute of factory time. To monitor real equipment, feed real readings
// into Sim.applySnapshot() instead of calling Sim.step() (see server/stream-server.mjs).
if (typeof require === 'function' && typeof module === 'object') {
  ({ seeded } = require('./store.js'));
  ({ Company } = require('./company.js'));
  Predict = require('./predict.js');
}

const DAY_START = 8 * 60;          // shift starts 08:00
const SHIFT_MIN_PER_DAY = 16 * 60; // two 8-hour shifts
const HEALTH_FLOOR = 40;           // service threshold for remaining-life estimate
const SAMPLE_EVERY = 10;           // health is logged every 10 minutes for the trend
const FAULT_REASONS = { cnc: ['tool', 'jam', 'sensor'], robot: ['sensor', 'jam', 'power'], injection: ['jam', 'sensor', 'power'],
  smt: ['jam', 'sensor', 'power'], reflow: ['sensor', 'power'], weld: ['tool', 'sensor', 'power'] };

let MACHINES = [];  // filled by Sim.load(company)
let LINES = [];     // line ids, e.g. ['A', 'B']
let LINE_NAMES = {};
let HISTORY = { oee: {}, util7: {}, mtbf: {} };

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isRunning = (s) => s.status === 'running' || s.status === 'warning';

const Sim = {
  minute: 0, state: {}, alerts: [], downtime: [], listeners: [], alertSeq: 0, company: null,

  load(company) {
    this.company = company;
    MACHINES = Company.machines(company);
    LINES = company.lines.map((l) => l.id).filter((id) => MACHINES.some((m) => m.line === id));
    LINE_NAMES = Object.fromEntries(company.lines.map((l) => [l.id, l.name]));
    HISTORY = makeHistory(company.id, MACHINES, LINES);
    this.minute = 0; this.state = {}; this.alerts = []; this.downtime = []; this.alertSeq = 0;
  },

  init(company) {
    if (company) this.load(company);
    const r = seeded(this.company ? this.company.id : 'x');
    for (const m of MACHINES) {
      this.state[m.id] = {
        status: 'running', temp: m.tNom, vib: m.vBase, load: 70 + r() * 20, health: m.start ?? 82 + r() * 16,
        extraHeat: 0, holdUntil: 0, runMin: 0, plannedMin: 0, output: 0, loadSum: 0,
        tempHist: [], vibHist: [], healthHist: [], flags: {}, quality: 0.975 + r() * 0.02,
      };
    }
    // Pre-run the morning silently so the page opens mid-shift with history.
    const warm = 5 * 60 + 20;
    for (let i = 0; i < warm; i++) this.step();
    for (const a of this.alerts) if (this.minute - a.t > 45) a.ack = true;
  },

  clock(min = this.minute) {
    const m = (((DAY_START + min) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  },

  raise(mid, sev, key, params = {}) {
    const a = { id: ++this.alertSeq, t: this.minute, mid, sev, key, params, ack: sev === 'info' };
    this.alerts.unshift(a);
    if (this.alerts.length > 200) this.alerts.length = 200;
    this.listeners.forEach((fn) => fn(a));
  },

  stop(m, s, status, reason, dur) {
    s.status = status;
    s.holdUntil = this.minute + dur;
    s.reason = reason;
    this.downtime.unshift({ mid: m.id, start: this.minute, end: null, reason });
    if (status === 'down') this.raise(m.id, 'critical', 'msgFault', { reason: { $r: reason } });
  },

  resume(m, s) {
    const d = this.downtime.find((x) => x.mid === m.id && x.end === null);
    if (d) d.end = this.minute;
    if (s.status === 'maint') {
      s.health = 100; s.flags = {}; s.healthHist = [];
      this.raise(m.id, 'info', 'msgMaintDone');
    } else if (s.status === 'down') {
      this.raise(m.id, 'info', 'msgRecovered', { d: d ? d.end - d.start : 0 });
    }
    s.status = 'running'; s.extraHeat = 0; s.reason = null;
  },

  scheduleMaintenance(id) {
    const m = MACHINES.find((x) => x.id === id), s = this.state[id];
    if (s.status === 'maint') return;
    if (s.status === 'down' || s.status === 'idle') this.resume(m, s);
    this.stop(m, s, 'maint', 'maint', 25);
  },

  step() {
    this.minute++;
    for (const m of MACHINES) {
      const s = this.state[m.id];
      if (!isRunning(s) && this.minute >= s.holdUntil) this.resume(m, s);

      if (isRunning(s)) {
        s.load = clamp(s.load + rnd(-3, 3), 55, 98);
        s.health = Math.max(0, s.health - m.wear * rnd(0.6, 1.4) - (s.temp > m.tMax ? 0.05 : 0));
        if (m.heat) s.extraHeat += m.heat * rnd(0.5, 1.5);
        s.runMin++; s.loadSum += s.load;
        s.output += m.rate * (s.load / 85) * rnd(0.85, 1.1);
        if (this.minute % SAMPLE_EVERY === 0) { s.healthHist.push({ t: s.runMin, h: +s.health.toFixed(2) }); if (s.healthHist.length > 48) s.healthHist.shift(); }
      }
      if (s.status === 'maint') s.plannedMin++;

      const running = isRunning(s);
      const span = m.tMax - m.tNom;
      const target = running
        ? m.tNom + (s.load - 75) * span * 0.012 + (100 - s.health) * span * 0.006 + s.extraHeat
        : m.tNom - span * 1.2;
      s.temp += (target - s.temp) * 0.18 + rnd(-0.4, 0.4) * span * 0.04;
      s.vib = running ? m.vBase * (1 + (100 - s.health) / 35) * rnd(0.9, 1.1) : m.vBase * 0.08 * rnd(0.5, 1.5);

      s.tempHist.push(+s.temp.toFixed(1)); if (s.tempHist.length > 60) s.tempHist.shift();
      s.vibHist.push(+s.vib.toFixed(2)); if (s.vibHist.length > 60) s.vibHist.shift();

      if (!running) continue;

      // Rule checks: alert once per excursion, re-arm when back to normal.
      const overT = s.temp > m.tMax, overV = s.vib > m.vMax;
      if (overT && !s.flags.t) { s.flags.t = 1; this.raise(m.id, 'warning', 'msgTempHigh', { v: s.temp.toFixed(1), max: m.tMax }); }
      if (!overT && s.temp < m.tMax - span * 0.1) s.flags.t = 0;
      if (overV && !s.flags.v) { s.flags.v = 1; this.raise(m.id, 'warning', 'msgVibHigh', { v: s.vib.toFixed(1), max: m.vMax }); }
      if (!overV) s.flags.v = 0;
      if (s.health < HEALTH_FLOOR && !s.flags.h) { s.flags.h = 1; this.raise(m.id, 'warning', 'msgHealth', { v: Math.round(s.health) }); }
      s.status = overT || overV ? 'warning' : 'running';

      // Faults: overheating, worn-out machines, and rare random stops.
      if (s.temp > m.tMax + span * 0.35) this.stop(m, s, 'down', 'overheat', Math.round(rnd(15, 30)));
      else if (Math.random() < 0.0008 + (s.health < 25 ? 0.01 : 0)) this.stop(m, s, 'down', pick(FAULT_REASONS[m.type]), Math.round(rnd(8, 35)));
      else if (Math.random() < 0.0009) this.stop(m, s, 'idle', 'changeover', Math.round(rnd(6, 15)));
    }
  },

  // Live mode: replace local simulation with readings from a server.
  applySnapshot(snap) {
    this.minute = snap.minute;
    for (const [id, st] of Object.entries(snap.state)) if (this.state[id]) Object.assign(this.state[id], st);
    const known = new Set(this.alerts.map((a) => a.id));
    for (const a of [...snap.alerts].reverse()) if (!known.has(a.id)) { this.alerts.unshift(a); this.listeners.forEach((fn) => fn(a)); }
    this.alertSeq = Math.max(this.alertSeq, ...snap.alerts.map((a) => a.id), 0);
    this.downtime = snap.downtime;
  },
  snapshot() {
    return { minute: this.minute, state: this.state, alerts: this.alerts.slice(0, 50), downtime: this.downtime.slice(0, 100) };
  },

  // ---- derived metrics ----
  util(id) { const s = this.state[id]; return this.minute ? s.runMin / this.minute : 0; },
  oee(id) {
    const s = this.state[id];
    const avail = s.runMin / Math.max(1, this.minute - s.plannedMin);
    const perf = s.runMin ? s.loadSum / s.runMin / 100 : 0;
    return avail * perf * s.quality;
  },
  lineOee(line) { const ms = MACHINES.filter((m) => m.line === line); return ms.length ? ms.reduce((a, m) => a + this.oee(m.id), 0) / ms.length : 0; },
  plantOee() { return MACHINES.length ? MACHINES.reduce((a, m) => a + this.oee(m.id), 0) / MACHINES.length : 0; },
  downMinutes(filter = () => true) {
    return this.downtime.filter(filter).reduce((a, d) => a + ((d.end ?? this.minute) - d.start), 0);
  },
  // Prediction from the measured health trend (falls back to the design wear rate
  // until there are enough readings, for example right after a service).
  forecast(id) {
    const m = MACHINES.find((x) => x.id === id), s = this.state[id];
    const p = Predict.predictRul(s.healthHist, HEALTH_FLOOR, SHIFT_MIN_PER_DAY);
    if (p) return { ...p, days: s.health <= HEALTH_FLOOR ? 0 : p.days, measured: true, anomaly: Predict.zscore(s.vibHist) };
    return { days: Math.max(0, (s.health - HEALTH_FLOOR) / (m.wear * SHIFT_MIN_PER_DAY)), perDay: m.wear * SHIFT_MIN_PER_DAY, measured: false, r2: 0, n: s.healthHist.length, anomaly: Predict.zscore(s.vibHist) };
  },
  rulDays(id) { return this.forecast(id).days; },
  risk(id) { return Predict.riskOf(this.rulDays(id)); },
};

// ---- seeded history for the analytics page (same company, same history) ----
function makeHistory(seed, machines, lines) {
  const r = seeded(String(seed) + '-history');
  const oee = {}, util7 = {}, mtbf = {};
  lines.forEach((l, li) => {
    const base = 0.7 + r() * 0.15;
    oee[l] = [];
    let v = base;
    const dip = Math.floor(r() * 25) + 2;
    for (let d = 0; d < 29; d++) {
      v += (base - v) * 0.3 + (r() - 0.5) * 0.05;
      oee[l].push(clamp(v - (d >= dip && d <= dip + 1 + (li % 2) ? 0.12 : 0), 0.4, 0.95));
    }
  });
  for (const m of machines) {
    const worn = m.start != null && m.start < 75;
    util7[m.id] = clamp(0.62 + r() * 0.3 - (worn ? 0.1 : 0), 0, 1);
    mtbf[m.id] = Math.round(40 + r() * 140 - (worn ? 30 : 0));
  }
  return { oee, util7, mtbf };
}

if (typeof module === 'object') module.exports = { Sim, makeHistory, get MACHINES() { return MACHINES; }, get LINES() { return LINES; }, HEALTH_FLOOR, SHIFT_MIN_PER_DAY };
