// 코마 기마 오프라인 캐시 + 공부 알림 (같은 출처의 GET 요청만 다룬다)
const CACHE = 'komagima-v5';
const SHELL = ['./', './index.html', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
// 하루 한 번 (지원하는 안드로이드 기기에서) 공부 알림
const LINES = ['코기가 기다려! 오늘 문제 풀러 가자.', '연속 학습일 지키러 가자! 5분이면 충분해.', '오늘의 복습이 준비됐어. 틀린 문제부터 다시 보자!'];
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'komagima-daily') return;
  e.waitUntil((async () => {
    let r = { on: true, days: 'all' };
    try { const c = await caches.open('komagima-settings'); const res = await c.match('./__settings'); if (res) r = (await res.json()).remind || r; } catch (x) {}
    if (!r.on) return;
    const w = new Date().getDay();
    if (r.days === 'week' && (w === 0 || w === 6)) return;
    if (r.days === 'end' && w > 0 && w < 6) return;
    await self.registration.showNotification('코마 기마', {
      body: LINES[Math.floor(Math.random() * LINES.length)], icon: 'icon-192.png', badge: 'icon-192.png', tag: 'komagima'
    });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
