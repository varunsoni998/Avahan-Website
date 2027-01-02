/* Keeps a copy of the app on the phone, so it still opens without internet. With internet the newest copy is always used. */
const BOX = 'avahan-live-1';
const FILES = ['/app/', '/app/app.css', '/app/app.js', '/js/schedule.js', '/app/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
    const u = new URL(e.request.url);
    if (e.request.method !== 'GET' || u.pathname.startsWith('/api/') || u.hostname.includes('googleapis.com') && u.hostname.startsWith('firestore')) return;
    e.respondWith(fetch(e.request).then(r => {
        if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(BOX).then(c => c.put(e.request, copy)); }
        return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('/app/') : Response.error()))));
});
