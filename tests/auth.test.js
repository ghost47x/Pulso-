const test = require('node:test');
const assert = require('node:assert/strict');
const { Auth, CAN } = require('../js/core/auth.js');

test('register, log in, reject a wrong password', async () => {
  const r = await Auth.register({ name: 'Mei Lin', email: 'Mei@Example.com', password: 'longenough', role: 'operator' });
  assert.equal(r.user.email, 'mei@example.com');
  assert.notEqual(r.user.hash, 'longenough');
  assert.equal((await Auth.register({ name: 'Mei', email: 'mei@example.com', password: 'longenough' })).error, 'errTaken');
  assert.equal((await Auth.login('mei@example.com', 'wrong-password')).error, 'errLogin');
  assert.equal((await Auth.login('MEI@example.com', 'longenough')).user.name, 'Mei Lin');
});

test('roles: operators cannot book or manage', () => {
  assert.equal(Auth.can({ role: 'operator' }, 'book'), false);
  assert.equal(Auth.can({ role: 'maintenance' }, 'book'), true);
  assert.equal(Auth.can({ role: 'maintenance' }, 'manage'), false);
  assert.equal(Auth.can({ role: 'manager' }, 'manage'), true);
  assert.deepEqual(Object.keys(CAN).sort(), ['maintenance', 'manager', 'operator', 'supervisor']);
});
