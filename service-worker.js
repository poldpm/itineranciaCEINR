// ============================================================
// SERVICE WORKER — Itinerància CEINR
// ------------------------------------------------------------
// Dues memòries cau separades:
//   - CACHE_SHELL: l'app (fitxers petits: html, css, js, icones...).
//     Puja aquesta versió CADA cop que canvien els fitxers de l'app.
//   - CACHE_MAPES: els mapes (imatges grans, ~1 MB). Puja aquesta
//     versió NOMÉS si canvien les imatges dels mapes.
//
// Així, quan actualitzem l'app, NO es tornen a baixar els mapes
// (que abans es re-baixaven sencers a cada versió i feien lenta
// l'actualització). Els mapes es baixen un sol cop i es conserven.
// ============================================================

const CACHE_SHELL = 'itinerancia-v24';
const CACHE_MAPES = 'itinerancia-mapes-v1';

const SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './dades.js',
  './mapa.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './images/logo-ceinr.svg'
];

const MAPES = [
  './images/mapa-cavallera.jpg',
  './images/mapa-montgrony-nord.jpg',
  './images/mapa-montgrony-sud.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    // App (fitxers petits): ha d'entrar sencera.
    const shell = await caches.open(CACHE_SHELL);
    await shell.addAll(SHELL);
    // Mapes (grans): a la seva pròpia cau i NOMÉS els que falten,
    // així no es re-baixen a cada actualització de l'app. Si un mapa
    // falla (xarxa dolenta), no trenquem la instal·lació.
    const mapes = await caches.open(CACHE_MAPES);
    await Promise.all(MAPES.map(async (u) => {
      if (!(await mapes.match(u))) {
        try { await mapes.add(u); } catch (e) { /* es reintentarà en obrir el mapa */ }
      }
    }));
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((k) => k !== CACHE_SHELL && k !== CACHE_MAPES)
        .map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (url.includes('script.google.com')) return;

  // Cerca a TOTES les caus (shell + mapes); si no hi és, va a la xarxa
  // i ho desa a la cau de l'app.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((resp) => {
        return caches.open(CACHE_SHELL).then((cache) => {
          cache.put(event.request, resp.clone());
          return resp;
        });
      }).catch(() => cached);
    })
  );
});

// ---- Background Sync (Android/Chrome) ----
// Quan el sistema detecta que hi ha connexió i tenim una petició de sync
// pendent, avisem totes les finestres de l'app (obertes o en segon pla)
// perquè pugin els registres pendents. Si no n'hi ha cap oberta, el propi
// fet d'obrir l'app ja dispararà la sincronització.
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-registres') {
    event.waitUntil(avisarClients());
  }
});

// Periodic Background Sync (si el navegador el concedeix)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'sync-registres-periodic') {
    event.waitUntil(avisarClients());
  }
});

function avisarClients() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then((clients) => {
      clients.forEach((client) => {
        client.postMessage({ tipus: 'sync-pendents' });
      });
    });
}
