// Loaded by the generated service worker (workbox.importScripts in
// vite.config.js). A notification shown through the service worker
// (webNotify.js, which a phone's browser requires) does nothing when tapped
// unless a handler says so: this one brings the game's tab back to the front,
// or opens the game when no tab is left.
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) if ('focus' in client) return client.focus()
      return self.clients.openWindow ? self.clients.openWindow('/') : undefined
    }),
  )
})
