/* AquaSolidaria · service worker mínimo.
   Solo sirve para mostrar notificaciones y abrir la página al tocarlas.
   No guarda copias de la página (así siempre se ve la versión más nueva). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  })());
});
