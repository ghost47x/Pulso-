// Companies: who the user works for, its production lines and its machines.
// Signing up a company "connects" its machines to Pulso. In this demo the readings
// come from the simulator; in production each machine would be linked to a data
// gateway (MQTT, OPC UA or the machine vendor's API).
if (typeof require === 'function' && typeof module === 'object') ({ Store, seeded } = require('./store.js'));

// Default sensor limits per machine type: normal temp, max temp, base vibration,
// max vibration, units per minute, wear (health points lost per running minute).
const TYPE_DEFAULTS = {
  cnc:       { tNom: 52,  tMax: 70,  vBase: 2.2, vMax: 7.1, rate: 1, wear: 0.014 },
  robot:     { tNom: 42,  tMax: 60,  vBase: 1.8, vMax: 5.5, rate: 4, wear: 0.009 },
  injection: { tNom: 208, tMax: 230, vBase: 1.5, vMax: 4.5, rate: 3, wear: 0.010 },
  smt:       { tNom: 38,  tMax: 50,  vBase: 1.2, vMax: 4.0, rate: 4, wear: 0.011 },
  reflow:    { tNom: 235, tMax: 250, vBase: 0.6, vMax: 2.5, rate: 8, wear: 0.006 },
  weld:      { tNom: 47,  tMax: 65,  vBase: 3.0, vMax: 9.0, rate: 5, wear: 0.015 },
};
const TYPES = Object.keys(TYPE_DEFAULTS);
const TYPE_PREFIX = { cnc: 'CNC', robot: 'ROB', injection: 'INJ', smt: 'SMT', reflow: 'RFL', weld: 'WLD' };
const INDUSTRIES = ['electronics', 'semicon', 'machining', 'plastics', 'auto', 'other'];

// Starting layouts per industry. Each line: [name key, [types...]]
const TEMPLATES = {
  electronics: [['tl_smt', ['smt', 'smt', 'reflow', 'robot']], ['tl_final', ['robot', 'robot', 'weld']]],
  semicon:     [['tl_parts', ['cnc', 'cnc', 'cnc', 'robot']], ['tl_frames', ['weld', 'weld', 'robot']]],
  machining:   [['tl_turn', ['cnc', 'cnc', 'cnc', 'robot']], ['tl_mill', ['cnc', 'cnc', 'robot']]],
  plastics:    [['tl_mold', ['injection', 'injection', 'injection', 'robot']], ['tl_assy', ['injection', 'robot', 'weld']]],
  auto:        [['tl_body', ['weld', 'weld', 'weld', 'robot']], ['tl_engine', ['cnc', 'cnc', 'robot']]],
  other:       [['tl_line1', ['cnc', 'robot']]],
};

// The demo plant used by the demo account (tuned so some machines need attention).
const DEMO_COMPANY = {
  id: 'demo', name: 'Pulso Demo Plant', industry: 'electronics', city: 'Taoyuan', invite: 'DEMO-2026', demo: true,
  lines: [{ id: 'A', name: 'SMT and assembly' }, { id: 'B', name: 'Machining' }, { id: 'C', name: 'Molding and assembly' }],
  machines: [
    { id: 'SMT-01', type: 'smt', line: 'A', wear: 0.010 }, { id: 'SMT-02', type: 'smt', line: 'A', wear: 0.012 },
    { id: 'RFL-01', type: 'reflow', line: 'A' }, { id: 'ROB-01', type: 'robot', line: 'A', tNom: 41, rate: 6 },
    { id: 'CNC-01', type: 'cnc', line: 'B' }, { id: 'CNC-02', type: 'cnc', line: 'B', tNom: 54, vBase: 2.4, wear: 0.045, start: 56 },
    { id: 'ROB-02', type: 'robot', line: 'B', tNom: 43, rate: 2, wear: 0.010 },
    { id: 'INJ-01', type: 'injection', line: 'C', tNom: 210, wear: 0.011, heat: 0.035 }, { id: 'INJ-02', type: 'injection', line: 'C', tNom: 205, wear: 0.008 },
    { id: 'WLD-01', type: 'weld', line: 'C', wear: 0.016, start: 71 },
  ],
};

const LINE_IDS = 'ABCDEF'.split('');
const MAX_LINES = 6, MAX_MACHINES = 24;

const Company = {
  all() { const c = Store.get('pulso-companies', {}); c.demo = DEMO_COMPANY; return c; },
  get(id) { return id ? this.all()[id] || null : null; },
  save(c) { if (c.demo) return; const all = Store.get('pulso-companies', {}); all[c.id] = c; Store.set('pulso-companies', all); },
  byInvite(code) {
    const k = String(code || '').trim().toUpperCase();
    return Object.values(this.all()).find((c) => c.invite === k) || null;
  },
  newInvite(name) {
    const base = String(name).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4).padEnd(4, 'X');
    return base + '-' + Math.floor(1000 + Math.random() * 9000);
  },
  // Gives every machine an id like CNC-03, unique within the company.
  nextId(machines, type) {
    const p = TYPE_PREFIX[type];
    let n = 1;
    while (machines.some((m) => m.id === `${p}-${String(n).padStart(2, '0')}`)) n++;
    return `${p}-${String(n).padStart(2, '0')}`;
  },
  // Lines and machines for a new company, from an industry template.
  fromTemplate(industry, tr = (k) => k) {
    const tpl = TEMPLATES[industry] || TEMPLATES.other;
    const lines = [], machines = [];
    tpl.forEach(([nameKey, types], i) => {
      lines.push({ id: LINE_IDS[i], name: tr(nameKey) });
      for (const type of types) machines.push({ id: this.nextId(machines, type), type, line: LINE_IDS[i] });
    });
    return { lines, machines };
  },
  // Returns { company } or { error: i18n key }
  create({ name, industry, city, lines, machines }) {
    if (!name || name.trim().length < 2) return { error: 'errCoName' };
    if (!machines || !machines.length) return { error: 'errNoMachines' };
    if (machines.length > MAX_MACHINES) return { error: 'errTooMany' };
    const c = { id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: name.trim(), industry: INDUSTRIES.includes(industry) ? industry : 'other',
      city: String(city || '').trim(), invite: this.newInvite(name), created: Date.now(), lines, machines };
    this.save(c);
    return { company: c };
  },
  // Full machine records (type defaults + overrides) ready for the simulator.
  machines(c) {
    return c.machines.map((m) => ({ ...TYPE_DEFAULTS[m.type], ...m }));
  },
  // Everyone in this browser who joined the company.
  members(c, users) { return Object.values(users).filter((u) => u.companyId === c.id); },
  // Older accounts (and the demo account) are linked to the demo plant.
  ensureFor(user, demoEmail) { if (user && !user.companyId && user.email === demoEmail) user.companyId = 'demo'; return user; },
};

if (typeof module === 'object') module.exports = { Company, TYPE_DEFAULTS, TYPES, TEMPLATES, INDUSTRIES, DEMO_COMPANY, LINE_IDS, MAX_LINES, MAX_MACHINES };
