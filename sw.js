// 離線快取：第一次連網載入後（含 OCR 模型），沒網路也能用
// 自己的檔案（網頁本體）一律「有網路就拿最新，沒網路才用快取」，更新後重開一次就會換新版
const CACHE = 'namecard-v4';
const CORE = ['./', './index.html', './manifest.json', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const sameOrigin = new URL(e.request.url).origin === location.origin;
  const store = r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; };
  if (sameOrigin) {                                   // 網頁本體：網路優先
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(store).catch(() => caches.match(e.request)));
  } else {                                            // OCR 模型、函式庫：快取優先
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(store)));
  }
});
