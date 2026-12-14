const test = require('node:test');
const assert = require('node:assert/strict');
const { linreg, zscore, predictRul, riskOf } = require('../js/core/predict.js');

test('linreg finds an exact straight line', () => {
  const f = linreg([0, 1, 2, 3], [10, 8, 6, 4]);
  assert.equal(f.slope, -2);
  assert.equal(f.intercept, 10);
  assert.equal(f.r2, 1);
});

test('predictRul: health 70 falling 1 point per 100 min reaches 40 in 3000 min', () => {
  const samples = Array.from({ length: 10 }, (_, i) => ({ t: i * 100, h: 79 - i }));
  const p = predictRul(samples, 40, 1000); // 1000 running minutes per day
  assert.ok(Math.abs(p.perDay - 10) < 1e-9);
  assert.ok(Math.abs(p.days - 3) < 1e-9); // 30 points / 10 per day
});

test('predictRul needs enough readings and handles a flat trend', () => {
  assert.equal(predictRul([{ t: 0, h: 90 }], 40, 960), null);
  const flat = Array.from({ length: 8 }, (_, i) => ({ t: i * 10, h: 90 }));
  assert.equal(predictRul(flat, 40, 960).days, Infinity);
});

test('zscore flags a spike against recent history', () => {
  assert.ok(zscore([1, 1.1, 0.9, 1, 1.05, 0.95, 3]) > 3);
  assert.ok(Math.abs(zscore([1, 1.1, 0.9, 1, 1.05, 0.95, 1])) < 1);
});

test('risk levels', () => {
  assert.equal(riskOf(1), 'high');
  assert.equal(riskOf(5), 'med');
  assert.equal(riskOf(30), 'low');
  assert.equal(riskOf(Infinity), 'low');
});
