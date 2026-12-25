// 電波がないときのための保存。つながるときは、いつも新しい内容を先に取りに行く
const C = 'mahjong-v1';
const FILES = ['./', 'index.html', 'engine.js', 'icon.svg', 'icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mahjong-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const font = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !font) return;
  const keep = r => { if (r.ok || r.type === 'opaque') { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; };
  if (font) { e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(keep))); return; }
  e.respondWith(Promise.race([fetch(e.request).then(keep), new Promise((_, no) => setTimeout(no, 4000))])
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || fetch(e.request))));
});
