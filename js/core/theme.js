// Light / dark theme. Loaded in <head> so the page never flashes the wrong colors.
const Theme = {
  get() {
    const saved = Store.get('pulso-theme', null);
    if (saved) return saved;
    try { return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; } catch { return 'dark'; }
  },
  apply(th) { document.documentElement.dataset.theme = th; },
  set(th) { Store.set('pulso-theme', th); this.apply(th); for (const fn of this.listeners) fn(th); },
  toggle() { this.set(this.get() === 'dark' ? 'light' : 'dark'); },
  listeners: [],
  // Fills every [data-theme-btn] with a sun or moon and wires the click.
  bind(label) {
    const safe = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const paint = () => {
      for (const b of document.querySelectorAll('[data-theme-btn]')) {
        const dark = this.get() === 'dark';
        b.innerHTML = icon(dark ? 'sun' : 'moon', 17) + (b.dataset.themeBtn === 'text' ? `<span>${safe(label(dark ? 'themeLight' : 'themeDark'))}</span>` : '');
        b.title = label(dark ? 'themeLight' : 'themeDark');
        b.setAttribute('aria-label', b.title);
      }
    };
    for (const b of document.querySelectorAll('[data-theme-btn]')) b.addEventListener('click', () => { this.toggle(); paint(); });
    this.listeners.push(paint);
    paint();
    return paint;
  },
};
if (typeof document !== 'undefined') Theme.apply(Theme.get());
