const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const sw = read('sw.js');
const precache = new Function(sw.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1].replace(/^/, 'return '))();
const pages = ['index.html', 'login.html', 'register.html', 'setup.html', 'dashboard.html'];

test('every file the service worker caches exists', () => {
  const missing = precache.filter((p) => p !== './' && !fs.existsSync(path.join(root, p)));
  assert.deepEqual(missing, []);
});

test('every local script, stylesheet and image a page loads is cached for offline use', () => {
  const missing = [];
  for (const page of pages) {
    if (!precache.includes(page)) missing.push(page);
    for (const [, ref] of read(page).matchAll(/(?:src|href)="([^"#?:]+\.(?:js|css|png|jpg|webmanifest))"/g)) {
      if (!precache.includes(ref)) missing.push(`${page} -> ${ref}`);
    }
  }
  for (const [, ref] of read('js/photos.js').matchAll(/(assets\/photos\/[\w-]+\.jpg)/g)) {
    if (!precache.includes(ref)) missing.push(`photos.js -> ${ref}`);
  }
  assert.deepEqual(missing, []);
});

test('all paths are relative so the app works under a subpath like /Pulso-/', () => {
  assert.ok(precache.every((p) => !p.startsWith('/')), 'precache has an absolute path');
  const manifest = JSON.parse(read('manifest.webmanifest'));
  for (const key of ['start_url', 'scope', 'id']) assert.ok(!manifest[key].startsWith('/'), `${key} is absolute`);
  for (const icon of manifest.icons) assert.ok(!icon.src.startsWith('/'), `${icon.src} is absolute`);
  assert.match(read('js/pwa.js'), /register\('sw\.js'\)/);
});

test('manifest is installable: name, standalone display and 192/512 icons that exist', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.ok(m.name && m.short_name);
  assert.equal(m.display, 'standalone');
  const sizes = m.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(root, i.src)), `${i.src} missing`);
});

test('every page links the manifest and loads the service worker script', () => {
  for (const page of pages) {
    const html = read(page);
    assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/, page);
    assert.match(html, /<script src="js\/pwa\.js" defer><\/script>/, page);
  }
});
