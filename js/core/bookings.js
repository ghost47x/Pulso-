// Maintenance company bookings. Providers are fictional examples for the demo
// (".example" addresses never receive mail). In production this would call each
// provider's booking API or send a request email, and store bookings in a database.
if (typeof require === 'function' && typeof module === 'object') ({ Store, seeded } = require('./store.js'));

const PROVIDERS = [
  { id: 'lotus', name: 'Lotus Machine Care', city: 'Taoyuan', types: ['cnc', 'weld', 'robot'], rating: 4.8, response: 4, phone: '+886 3 000 1101', email: 'service@lotus-care.example', since: 2006 },
  { id: 'harbor', name: 'Harbor Robotics Service', city: 'Taichung', types: ['robot', 'weld'], rating: 4.7, response: 6, phone: '+886 4 000 2202', email: 'booking@harbor-robotics.example', since: 2012 },
  { id: 'jade', name: 'Jade Mountain CNC Repair', city: 'Taichung', types: ['cnc'], rating: 4.9, response: 8, phone: '+886 4 000 3303', email: 'repair@jademountain.example', since: 1998 },
  { id: 'bluewave', name: 'Bluewave SMT Support', city: 'Hsinchu', types: ['smt', 'reflow'], rating: 4.6, response: 3, phone: '+886 3 000 4404', email: 'help@bluewave-smt.example', since: 2010 },
  { id: 'eastline', name: 'Eastline Industrial Maintenance', city: 'New Taipei', types: ['injection', 'reflow', 'cnc', 'smt', 'robot', 'weld'], rating: 4.5, response: 12, phone: '+886 2 000 5505', email: 'desk@eastline.example', since: 2001 },
  { id: 'formosa', name: 'Formosa Mold & Press Service', city: 'Tainan', types: ['injection'], rating: 4.7, response: 6, phone: '+886 6 000 6606', email: 'team@formosa-mold.example', since: 2004 },
];
const SLOT_TIMES = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];

const pad2 = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const Bookings = {
  providersFor(type) { return PROVIDERS.filter((p) => p.types.includes(type)).sort((a, b) => b.rating - a.rating); },
  provider(id) { return PROVIDERS.find((p) => p.id === id) || null; },
  // The next `n` calendar days starting tomorrow. Sundays are closed.
  days(from = new Date(), n = 14) {
    const out = [];
    for (let i = 1; i <= n; i++) {
      const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
      out.push({ date: isoDate(d), dow: d.getDay(), closed: d.getDay() === 0 });
    }
    return out;
  },
  // Which times are free. Other customers' bookings are simulated (same answer every time);
  // your own bookings take their slot too.
  slots(providerId, date, exceptId = null) {
    const r = seeded(providerId + date);
    const sat = new Date(date + 'T00:00:00').getDay() === 6;
    const mine = this.all().filter((b) => b.provider === providerId && b.date === date && b.status === 'confirmed' && b.id !== exceptId).map((b) => b.time);
    return SLOT_TIMES.map((time) => ({
      time,
      free: !(sat && time >= '13:00') && r() > 0.35 && !mine.includes(time),
    }));
  },
  all() { return Store.get('pulso-bookings', []); },
  list(companyId) { return this.all().filter((b) => b.companyId === companyId).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); },
  forMachine(companyId, mid) { return this.list(companyId).find((b) => b.machine === mid && b.status === 'confirmed') || null; },
  newRef() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return 'PLS-' + Array.from({ length: 6 }, () => c[Math.floor(Math.random() * c.length)]).join(''); },
  // Returns { booking } or { error: i18n key }
  book(req) {
    const p = this.provider(req.provider);
    if (!p) return { error: 'errPickProvider' };
    if (!req.machine) return { error: 'errPickMachine' };
    if (!req.date || !req.time) return { error: 'errPickTime' };
    if (!req.contact || req.contact.trim().length < 2) return { error: 'errContact' };
    if (!/^[+\d][\d\s-]{6,}$/.test(String(req.phone || '').trim())) return { error: 'errPhone' };
    const slot = this.slots(p.id, req.date, req.id).find((s) => s.time === req.time);
    if (!slot || !slot.free) return { error: 'errTaken2' };
    const all = this.all();
    let b = req.id && all.find((x) => x.id === req.id);
    if (b) Object.assign(b, { provider: p.id, date: req.date, time: req.time, contact: req.contact.trim(), phone: req.phone.trim(), note: req.note || '', urgency: req.urgency, updated: Date.now() });
    else {
      b = { id: this.newRef(), companyId: req.companyId, machine: req.machine, provider: p.id, date: req.date, time: req.time, contact: req.contact.trim(), phone: req.phone.trim(),
        note: req.note || '', urgency: req.urgency || 'normal', by: req.by, status: 'confirmed', created: Date.now() };
      all.push(b);
    }
    Store.set('pulso-bookings', all);
    return { booking: b };
  },
  cancel(id) { const all = this.all(), b = all.find((x) => x.id === id); if (b) { b.status = 'cancelled'; Store.set('pulso-bookings', all); } return b; },
  // Calendar file so the appointment can be added to Outlook / Google Calendar.
  ics(b, p, summary) {
    const [h, m] = b.time.split(':');
    const d = b.date.replace(/-/g, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pulso//Bookings//EN', 'BEGIN:VEVENT', `UID:${b.id}@pulso.app`, `DTSTART:${d}T${h}${m}00`, `DTEND:${d}T${pad2(+h + 2)}${m}00`,
      `SUMMARY:${summary}`, `LOCATION:${p.name}`, `DESCRIPTION:${b.id} · ${p.phone} · ${p.email}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  },
};

if (typeof module === 'object') module.exports = { Bookings, PROVIDERS, SLOT_TIMES, isoDate };
