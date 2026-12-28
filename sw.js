// Network-first untuk berkas aplikasi sendiri; cache hanya dipakai saat offline.
// Permintaan ke domain lain (termasuk data Supabase) tidak disentuh.
const CACHE = 'finhab-v1';
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }).then(hit => hit || Response.error()))
  );
});
