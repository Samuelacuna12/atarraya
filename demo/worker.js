// El empaquetado agrega la versión y los recursos de esta entrada.
const prefix = 'atarraya:' + self.registration.scope
const cacheKey = prefix + VERSION
const home = self.registration.scope
const urls = ASSETS.map((file) => new URL(file, home).href)
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheKey)
      await cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      await Promise.all(
        (await caches.keys())
          .filter((k) => k.startsWith(prefix) && k !== cacheKey)
          .map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const target = request.mode === 'navigate' && url.href.startsWith(home) ? home : request.url
  if (!urls.includes(target)) return
  event.respondWith(
    caches
      .open(cacheKey)
      .then((cache) => cache.match(target))
      .then((hit) => hit || fetch(request)),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { path, id } = event.notification.data
  event.waitUntil(
    (async () => {
      const client = (await self.clients.matchAll({ type: 'window' })).find((c) => c.url.startsWith(home))
      if (client) {
        client.postMessage({ path, id })
        await client.focus().catch(() => {})
      } else await self.clients.openWindow(home + '?aviso=' + encodeURIComponent(id) + '#' + path)
    })(),
  )
})
