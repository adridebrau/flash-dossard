// Service worker minimal : rend le site installable (PWA, R16) et consultable hors ligne.
// Les données (data.js) passent par le réseau en priorité pour rester à jour.
// La réception des notifications push s'ajoutera ici quand le service d'alertes existera.
var CACHE = 'flash-dossard-v3';
var FILES = ['./', './index.html', './compte.html', './style.css', './config.js', './core.js', './account.js', './app.js', './compte.js', './data.js', './icon.svg', './manifest.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match(e.request); })
  );
});
