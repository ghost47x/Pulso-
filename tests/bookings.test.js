const test = require('node:test');
const assert = require('node:assert/strict');
const { Bookings } = require('../js/core/bookings.js');

const req = (over = {}) => ({ companyId: 'c1', machine: 'CNC-01', provider: 'jade', date: null, time: null, contact: 'Alex Chen', phone: '0912 345 678', ...over });
const firstFree = (provider) => {
  for (const d of Bookings.days(new Date(2026, 11, 14))) {
    if (d.closed) continue;
    const s = Bookings.slots(provider, d.date).find((x) => x.free);
    if (s) return { date: d.date, time: s.time };
  }
};

test('providers are filtered by machine type', () => {
  assert.ok(Bookings.providersFor('cnc').every((p) => p.types.includes('cnc')));
  assert.ok(Bookings.providersFor('smt').some((p) => p.id === 'bluewave'));
});

test('Sundays are closed and there are 14 days to choose from', () => {
  const days = Bookings.days(new Date(2026, 11, 14)); // Monday
  assert.equal(days.length, 14);
  assert.ok(days.filter((d) => d.closed).every((d) => d.dow === 0));
  assert.equal(days[0].date, '2026-12-15');
});

test('slots are the same every time (simulated other customers)', () => {
  assert.deepEqual(Bookings.slots('lotus', '2026-12-16'), Bookings.slots('lotus', '2026-12-16'));
});

test('booking validates and confirms with a reference number', () => {
  assert.equal(Bookings.book(req({ phone: 'abc', ...firstFree('jade') })).error, 'errPhone');
  assert.equal(Bookings.book(req({ provider: 'nope' })).error, 'errPickProvider');
  const r = Bookings.book(req(firstFree('jade')));
  assert.match(r.booking.id, /^PLS-[A-Z0-9]{6}$/);
  assert.equal(r.booking.status, 'confirmed');
  // The same slot is now taken.
  assert.equal(Bookings.book(req({ date: r.booking.date, time: r.booking.time })).error, 'errTaken2');
  assert.equal(Bookings.forMachine('c1', 'CNC-01').id, r.booking.id);
  Bookings.cancel(r.booking.id);
  assert.equal(Bookings.forMachine('c1', 'CNC-01'), null);
});

test('calendar file contains the appointment', () => {
  const b = { id: 'PLS-ABC123', date: '2026-12-16', time: '09:00' };
  const ics = Bookings.ics(b, Bookings.provider('lotus'), 'Service');
  assert.match(ics, /DTSTART:20261216T090000/);
  assert.match(ics, /DTEND:20261216T110000/);
});
