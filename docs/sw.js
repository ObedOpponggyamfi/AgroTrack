'use strict';
/* Keeps a copy of the whole app so it opens without internet. A new version takes over once every tab is closed. */
const CACHE = 'agrotrack-c3ca5ddaed05', FILES = ["./", "app.css", "app.js", "apple-touch-icon.png", "core.js", "files.js", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "index.html", "manifest.webmanifest", "native-web.js", "vendor/archivo-latin-ext-standard-normal.woff2", "vendor/archivo-latin-standard-normal.woff2", "vendor/autotable.js", "vendor/jspdf.js", "vendor/pdf-400.ttf", "vendor/pdf-700.ttf", "vendor/sql-wasm.js", "vendor/sql-wasm.wasm", "web.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('agrotrack-') && n !== CACHE).map(n => caches.delete(n))))));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
