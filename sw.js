// 離線快取：第一次連網載入後（含 OCR 引擎與中文語言資料），沒網路也能用
const CACHE = 'namecard-v1';
const CORE = ['./', './index.html', './manifest.json', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const sameOrigin = new URL(e.request.url).origin === location.origin;
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => {
        if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
        return r;
      }).catch(() => hit);
      // 自己的檔案：先給快取、背景更新；外部（OCR 引擎）：有快取就直接用
      return hit ? (sameOrigin ? (net.catch(() => {}), hit) : hit) : net;
    })
  );
});
