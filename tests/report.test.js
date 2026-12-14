const test = require('node:test');
const assert = require('node:assert/strict');
const { toCSV, csvCell } = require('../js/core/report.js');

test('CSV quotes commas, quotes and line breaks', () => {
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell(null), '');
});

test('CSV starts with a BOM so Excel reads Chinese', () => {
  const csv = toCSV([['機台', 'status'], ['CNC-01', 'running']]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv.slice(1), '機台,status\r\nCNC-01,running');
});
