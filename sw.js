/* ==========================================================================
   Café Câlin — service worker
   Coque de l'application mise en cache pour un fonctionnement hors ligne.
   Penser à incrémenter CACHE_VERSION à chaque déploiement de contenu.
   ========================================================================== */
const CACHE_VERSION = 'v11';
const CACHE_NAME = `cafe-calin-${CACHE_VERSION}`;

const INDEX_URL = new URL('./index.html', self.location.href).href;
const SCOPE_URL = new URL('./', self.location.href).href;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/styles.css',
  './assets/js/app.js',
  './assets/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/images/coffee/hot-heart-mint.svg',
  './assets/images/coffee/hot-heart-vanilla.svg',
  './assets/images/coffee/hot-heart-baileys.svg',
  './assets/images/coffee/hot-heart-erable.svg',
  './assets/images/coffee/hot-leaf-mint.svg',
  './assets/images/coffee/hot-leaf-vanilla.svg',
  './assets/images/coffee/hot-leaf-baileys.svg',
  './assets/images/coffee/hot-leaf-erable.svg',
  './assets/images/coffee/iced-heart-mint.svg',
  './assets/images/coffee/iced-heart-vanilla.svg',
  './assets/images/coffee/iced-heart-baileys.svg',
  './assets/images/coffee/iced-heart-erable.svg',
  './assets/images/coffee/iced-leaf-mint.svg',
  './assets/images/coffee/iced-leaf-vanilla.svg',
  './assets/images/coffee/iced-leaf-baileys.svg',
  './assets/images/coffee/iced-leaf-erable.svg',
];

const PRECACHE_URLS = APP_SHELL.map((path) => new URL(path, self.location.href).href);

/* ---------- Installation : mise en cache de la coque ---------- */
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(PRECACHE_URLS);
      await self.skipWaiting();
    })()
  );
});

/* ---------- Activation : nettoyage des anciens caches ---------- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('cafe-calin-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

/* ---------- Interception des requêtes ---------- */
self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return;

  // Navigation : réseau d'abord (pour recevoir les mises à jour), cache en secours.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(INDEX_URL, response.clone());
          }
          return response;
        } catch (error) {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(INDEX_URL)) ||
            (await cache.match(SCOPE_URL)) ||
            (await cache.match(request)) ||
            Response.error()
          );
        }
      })()
    );
    return;
  }

  // Ressources statiques : cache d'abord, puis réseau (et mise en cache au passage).
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response && response.ok && (response.type === 'basic' || response.type === 'default')) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return Response.error();
      }
    })()
  );
});
