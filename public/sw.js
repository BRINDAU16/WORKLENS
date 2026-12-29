// Shows WorkLens alerts. Phones only allow notifications from a service worker.
// It deliberately caches nothing.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const path = event.notification.data?.path || '/';
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!open) return self.clients.openWindow(path);
    open.postMessage({ type: 'worklens-open', path });
    return open.focus();
  })());
});
