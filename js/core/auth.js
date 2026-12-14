// Accounts (demo version): stored in this browser with salted SHA-256 password hashes.
// To use real accounts, replace these functions with a hosted auth service such as
// Supabase Auth. The rest of the app only calls Auth.register / login / logout / current / save.
if (typeof Store === 'undefined' && typeof require === 'function') ({ Store } = require('./store.js'));

const DEMO = { email: 'demo@pulso.app', password: 'demo1234', name: 'Alex Chen', role: 'supervisor' };
const ROLES = ['operator', 'supervisor', 'maintenance', 'manager'];
// What each role may do. Operators watch and acknowledge; others can act.
const CAN = {
  operator: { book: false, manage: false },
  maintenance: { book: true, manage: false },
  supervisor: { book: true, manage: true },
  manager: { book: true, manage: true },
};

async function sha256(text) {
  const c = typeof crypto !== 'undefined' ? crypto : null;
  if (c && c.subtle) {
    const buf = await c.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (const ch of text) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return 'x' + (h >>> 0).toString(16);
}
const newSalt = () => Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
const normEmail = (e) => String(e || '').trim().toLowerCase();

const Auth = {
  users() { return Store.get('pulso-users', {}); },
  async create({ name, email, password, role, lang }) {
    const users = this.users(), salt = newSalt();
    const user = { name: name.trim(), email: normEmail(email), role: ROLES.includes(role) ? role : 'operator', salt, hash: await sha256(salt + password),
      created: Date.now(), companyId: null, line: null, prefs: { lang: lang || 'en', text: 'm', theme: 'dark', toured: false }, watch: [] };
    users[user.email] = user;
    Store.set('pulso-users', users);
    return user;
  },
  async ensureDemo() { if (!this.users()[DEMO.email]) await this.create(DEMO); },
  // Returns { user } or { error: i18n key }
  async register({ name, email, password, role, lang }) {
    if (!name || name.trim().length < 2) return { error: 'errName' };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normEmail(email))) return { error: 'errEmail' };
    if (!password || password.length < 8) return { error: 'errPw' };
    if (this.users()[normEmail(email)]) return { error: 'errTaken' };
    const user = await this.create({ name, email, password, role, lang });
    Store.set('pulso-session', user.email);
    return { user };
  },
  async login(email, password) {
    const user = this.users()[normEmail(email)];
    if (!user || (await sha256(user.salt + password)) !== user.hash) return { error: 'errLogin' };
    Store.set('pulso-session', user.email);
    return { user };
  },
  logout() { Store.del('pulso-session'); },
  current() { const e = Store.get('pulso-session', null); return e ? this.users()[e] || null : null; },
  save(user) { const users = this.users(); users[user.email] = user; Store.set('pulso-users', users); },
  remove(user) { const users = this.users(); delete users[user.email]; Store.set('pulso-users', users); this.logout(); },
  can(user, action) { return !!(CAN[user && user.role] || {})[action]; },
};
const initials = (name) => String(name).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

if (typeof module === 'object') module.exports = { Auth, DEMO, ROLES, CAN, sha256, initials };
