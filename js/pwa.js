// Registers the service worker (offline use) and shows an "Install app" button where the browser allows it.
(() => {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Pulso offline mode unavailable:', err));
    });
  }

  let deferred = null;
  const buttons = () => document.querySelectorAll('[data-install-btn]');
  const show = (on) => { for (const b of buttons()) b.hidden = !on; };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    show(true);
  });
  window.addEventListener('appinstalled', () => { deferred = null; show(false); });

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-install-btn]');
    if (!btn || !deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    show(false);
  });
})();
