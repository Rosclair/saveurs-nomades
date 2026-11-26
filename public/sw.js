/* Service worker de Saveurs Nomades : rend le site installable et affiche
   la dernière page connue si le téléphone n'a plus de réseau.
   Les données (menu, commandes) passent toujours par le réseau. */
const CACHE = 'sn-v1'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/')).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return
  e.respondWith(
    fetch(e.request)
      .then((rep) => {
        const copie = rep.clone()
        caches.open(CACHE).then((c) => c.put('/', copie))
        return rep
      })
      .catch(() => caches.match('/')),
  )
})
