/* ==========================================================================
   Café Câlin — service worker de nettoyage
   Les anciennes versions gardaient l'application en cache. Ce worker efface
   ces caches, se désinscrit et recharge les onglets ouverts pour afficher
   immédiatement la dernière version en ligne.
   ========================================================================== */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith('cafe-calin-')).map((key) => caches.delete(key))
      );
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      await Promise.all(
        clients.map(async (client) => {
          try {
            await client.navigate(client.url);
          } catch (error) {
            /* le rechargement automatique est facultatif */
          }
        })
      );
    })()
  );
});
