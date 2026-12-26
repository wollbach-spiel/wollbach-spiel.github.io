// Hält das Spiel auf dem Gerät bereit, damit es auch ohne Internet startet. Mit Internet kommt immer die neueste Fassung.
const LAGER = 'wollbach-1';
const DATEIEN = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== LAGER).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;       // Bestenliste geht immer direkt ins Netz
  const seite = e.request.mode === 'navigate', schluessel = seite ? './' : e.request;
  let ablage;
  const netz = fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); ablage = caches.open(LAGER).then(c => c.put(schluessel, k)).catch(() => {}); } return r; });
  e.waitUntil(netz.then(() => ablage, () => {}));                               // erst zu Ende speichern, dann schlafen
  e.respondWith((async () => {
    const alt = await caches.open(LAGER).then(c => c.match(schluessel, { ignoreSearch: true })).catch(() => null);
    if (!alt) return netz;
    if (!seite) return alt;
    // Seite: neueste Fassung, aber höchstens vier Sekunden warten. Meldet der Server einen Fehler, hilft die gespeicherte
    return Promise.race([netz.then(r => r.ok ? r : alt), new Promise(r => setTimeout(() => r(alt), 4000))]).catch(() => alt);
  })());
});
