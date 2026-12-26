const VERSION="dc8f19661230d694",ASSETS=["./","../demo/apple-touch-icon.png","../demo/icon-192.png","../demo/icon-512.png","../demo/manifest.webmanifest","../demo/maskable.png","../img/marino-chat.webp","../img/marino-celebra.webp","../marca/atarraya-horizontal-cobalto.svg","../marca/atarraya-simbolo-cobalto.svg","../marca/atarraya-icono-app.svg","../assets/index-CRouZLSq.js","../assets/modulepreload-polyfill-B5Qt9EMX.js","../assets/anuncios-in4umkNI.js","../assets/shared-DSlB3OqC.js","../assets/creative-BDXNS1rX.js","../assets/play-DGtF3ToX.js","../assets/shield-check-NSg5-z1V.js","../assets/trophy-D7bYadgV.js","../assets/bot-jdRUtZDI.js","../assets/anuncios-DbQ_06xe.css","../assets/captacion-CHLIOBpi.js","../assets/eye-Bk-8M1Y0.js","../assets/copy-BFYXe9Ug.js","../assets/captacion-BI3jt3l8.css","../assets/contable-Bpvm7EUM.js","../assets/camera-DzxE0CMB.js","../assets/link-horizontal-DehpSOA_.js","../assets/square-jY5SFCh0.js","../assets/contable-DdUSYHIA.css","../assets/crm-BV9OlNc7.js","../assets/sliders-horizontal-CQGU634k.js","../assets/mic-CEnK6Nw2.js","../assets/arrow-right-left-C5yeN_Fb.js","../assets/crm-D5bYqOr_.css","../assets/mensaje-CLQvsx4o.m4a","../assets/equipo-oWylXPtd.js","../assets/grip-vertical-CMru6bvA.js","../assets/pencil-Xtpft3Iu.js","../assets/equipo-DYPOd5tT.css","../assets/facturacion-ToLcZXt9.js","../assets/bell-ring-BMJloHM-.js","../assets/facturacion-CfqKJtB9.css","../assets/google-CumxE0F-.js","../assets/map-pin-JlXpZVv1.js","../assets/google-B7fuKni7.css","../assets/imagenes-D7GssOZm.js","../assets/smartphone-CDkjKd9X.js","../assets/imagenes-CwTcHa0w.css","../assets/inventario-C2Ap_ASp.js","../assets/package-check-BZzqd6Zm.js","../assets/inventario-CZBIgZsh.css","../assets/marketing-B4-0zFuS.js","../assets/marketing-B4-Ij-PS.css","../assets/paginas-LB3Rrr3R.js","../assets/paginas-B8MyHh9m.css","../assets/ventas-BzEQO2dM.js","../assets/ventas-Dd551NoM.css","../assets/index-yaLL_G2f.css","../assets/urbanist-latin-ext-wght-normal-Bdxck5Au.woff2","../assets/urbanist-latin-wght-normal-D69JTELx.woff2"];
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
