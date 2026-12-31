const CACHE = 'atlas-club-shell-v2';
const SHELL = [
 "./",
 "./admin.js",
 "./admin.json",
 "./app.js",
 "./appearance.js",
 "./countries.json",
 "./country-outlines.json",
 "./extensions.js",
 "./flashcards.js",
 "./flash-motion.css",
 "./geography.js",
 "./geography.json",
 "./manifest.webmanifest",
 "./makeover.css",
 "./map-controls.js",
 "./naming.js",
 "./outlines.js",
 "./progress-data.js",
 "./pronunciation.js",
 "./race.css",
 "./race.js",
 "./recall.js",
 "./regions.js",
 "./statistics.json",
 "./stack-game.js",
 "./stack-game.css",
 "./study.js",
 "./style.css",
 "./theme.css",
 "./vendor/d3.min.js",
 "./vendor/matter.min.js",
 "./vendor/decomp.min.js",
 "./vendor/topojson.min.js",
 "./world.json",
 "./icons/atlas-180.png",
 "./icons/atlas-192.png",
 "./icons/atlas-512.png",
 "./icons/atlas-maskable-512.png"
];

self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
 event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('atlas-club-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
 const request = event.request;
 if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
 event.respondWith((async () => {
  const cache = await caches.open(CACHE);
  try {
   const result = await fetch(request);
   if (result.ok) await cache.put(request, result.clone()).catch(() => {});
   return result;
  } catch {
   return await cache.match(request) || (request.mode === 'navigate' && await cache.match('./')) || Response.error();
  }
 })());
});
