const test = require('node:test');
const assert = require('node:assert/strict');
const { Company, DEMO_COMPANY, TYPES } = require('../js/core/company.js');
const sim = require('../js/core/sim.js');

test('templates give every machine a unique id and a known type', () => {
  for (const ind of ['electronics', 'semicon', 'machining', 'plastics', 'auto', 'other']) {
    const { lines, machines } = Company.fromTemplate(ind);
    assert.ok(lines.length >= 1);
    assert.equal(new Set(machines.map((m) => m.id)).size, machines.length);
    assert.ok(machines.every((m) => TYPES.includes(m.type) && lines.some((l) => l.id === m.line)));
  }
});

test('creating a company validates and gives an invite code', () => {
  assert.equal(Company.create({ name: 'x', machines: [] }).error, 'errCoName');
  const tpl = Company.fromTemplate('machining');
  const r = Company.create({ name: 'Hsinchu Precision', industry: 'machining', city: 'Hsinchu', ...tpl });
  assert.match(r.company.invite, /^HSIN-\d{4}$/);
  assert.equal(Company.byInvite(r.company.invite.toLowerCase()).id, r.company.id);
  assert.equal(Company.byInvite('DEMO-2026').id, 'demo');
});

test('simulator runs a company and produces sane numbers', () => {
  sim.Sim.init(DEMO_COMPANY);
  assert.equal(sim.MACHINES.length, 10);
  assert.deepEqual(sim.LINES, ['A', 'B', 'C']);
  const oee = sim.Sim.plantOee();
  assert.ok(oee > 0.3 && oee < 1, `OEE ${oee}`);
  // CNC-02 is set up as badly worn: the measured trend should flag it.
  const f = sim.Sim.forecast('CNC-02');
  assert.equal(f.measured, true);
  assert.equal(sim.Sim.risk('CNC-02'), 'high');
});

test('snapshots round-trip (used by the live data server)', () => {
  sim.Sim.init(DEMO_COMPANY);
  const snap = JSON.parse(JSON.stringify(sim.Sim.snapshot()));
  for (let i = 0; i < 5; i++) sim.Sim.step();
  sim.Sim.applySnapshot(snap);
  assert.equal(sim.Sim.minute, snap.minute);
});
