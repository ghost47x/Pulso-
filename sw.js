// Pulso service worker: keeps the app shell on the device so the dashboard opens offline.
// All paths are relative, so it works at the site root and under a subpath like /Pulso-/.
// Bump VERSION whenever a cached file changes; tests/pwa.test.js checks this list.
const VERSION = 'pulso-v5.0.0';
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;

const PRECACHE = [
  './',
  'index.html', 'login.html', 'register.html', 'setup.html', 'dashboard.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/pwa.js', 'js/app.js', 'js/authpage.js', 'js/charts.js', 'js/i18n.js', 'js/icons.js',
  'js/landing.js', 'js/photos.js', 'js/setup.js',
  'js/core/auth.js', 'js/core/bookings.js', 'js/core/company.js', 'js/core/news-data.js',
  'js/core/predict.js', 'js/core/report.js', 'js/core/sim.js', 'js/core/store.js', 'js/core/theme.js',
  'js/ui/shared.js',
  'js/views/alerts.js', 'js/views/analytics.js', 'js/views/company.js', 'js/views/detail.js',
  'js/views/downtime.js', 'js/views/help.js', 'js/views/maintenance.js', 'js/views/news.js',
  'js/views/overview.js', 'js/views/reports.js', 'js/views/service.js',
  'assets/favicon.png', 'assets/brand-ink.png', 'assets/brand-accent.png', 'assets/logo-wordmark.png',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
  'assets/photos/cnc.jpg', 'assets/photos/hero.jpg', 'assets/photos/injection.jpg',
  'assets/photos/reflow.jpg', 'assets/photos/robot.jpg', 'assets/photos/smt.jpg', 'assets/photos/weld.jpg',
];

// Fonts are the only cross-origin files worth keeping offline.
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL)
      .then((cache) => cache.addAll(PRECACHE.map((p) => new Request(p, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page loads: try the network for fresh HTML, fall back to the cached page offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.origin === location.origin) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(new Request(url.pathname), copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match(new URL('index.html', self.registration.scope).href))
        )
    );
    return;
  }

  const sameOrigin = url.origin === location.origin;
  if (!sameOrigin && !FONT_HOSTS.includes(url.hostname)) return;
  // Live data streams (Server-Sent Events) must never be cached.
  if ((req.headers.get('accept') || '').includes('text/event-stream')) return;

  // Pictures and fonts rarely change: answer from cache first.
  // Code and styles: try the network so a new release never mixes with old files, cache as fallback.
  const cacheFirst = !sameOrigin || req.destination === 'image' || req.destination === 'font';
  const save = (res) => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(sameOrigin ? SHELL : RUNTIME).then((c) => c.put(req, copy));
    }
    return res;
  };
  const cached = () => caches.match(req, { ignoreSearch: sameOrigin });
  event.respondWith(
    cacheFirst
      ? cached().then((hit) => hit || fetch(req).then(save))
      : fetch(req).then(save).catch(() => cached().then((hit) => hit || Response.error()))
  );
});
