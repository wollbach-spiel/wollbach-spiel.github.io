// Hält das Spiel auf dem Gerät bereit, damit es auch ohne Internet startet. Mit Internet kommt immer die neueste Fassung.
const LAGER = 'wollbach-1';
const DATEIEN = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== LAGER).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;       // Bestenliste geht immer direkt ins Netz
  const seite = e.request.mode === 'navigate', schluessel = seite ? './' : e.request;
  e.respondWith((async () => {
    const lager = await caches.open(LAGER), alt = await lager.match(schluessel, { ignoreSearch: true });
    const netz = fetch(e.request).then(r => { if (r.ok) lager.put(schluessel, r.clone()); return r; });
    if (!alt) return netz;
    if (!seite) { netz.catch(() => {}); return alt; }
    // Seite: neueste Fassung, aber höchstens vier Sekunden warten
    return Promise.race([netz, new Promise(r => setTimeout(() => r(alt), 4000))]).catch(() => alt);
  })());
});
