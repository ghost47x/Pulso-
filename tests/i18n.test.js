const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../js/i18n.js'), 'utf8');
const I18N = new Function(src.replace(/let LANG[\s\S]*?\n\n/, '') + ';return I18N')();

test('English and Chinese have the same keys', () => {
  const en = Object.keys(I18N.en).sort(), zh = Object.keys(I18N.zh).sort();
  assert.deepEqual(en.filter((k) => !zh.includes(k)), []);
  assert.deepEqual(zh.filter((k) => !en.includes(k)), []);
});
