// Jaringan dulu, cache sebagai cadangan, supaya pembaruan langsung terpakai.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.url.includes('version.json')) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const c = r.clone(); caches.open('lapkeg').then(x => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
