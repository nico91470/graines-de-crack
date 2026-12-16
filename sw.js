// Service worker : rend l'appli installable et utilisable hors connexion.
// Stratégie « réseau d'abord » : en ligne, on a toujours la dernière version ;
// hors ligne, on sert la copie gardée en cache.

const CACHE = "graines-de-crack-v3";
const FICHIERS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icones/icone-192.png",
  "./icones/icone-512.png",
  "./icones/favicon.png",
  "./programmes/index.json",
  "./programmes/exercices.json",
  "./programmes/funfacts.json",
  "./programmes/gardien.json",
  "./programmes/defenseur.json",
  "./programmes/milieu.json",
  "./programmes/attaquant.json"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((reponse) => {
        const copie = reponse.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copie));
        return reponse;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
