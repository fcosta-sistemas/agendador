/* FCOSTA Sites: deixa o app abrir rápido e funcionar sem internet.
   Sempre busca a versão mais nova primeiro. Não guarda nada do banco. */
const CACHE = "fcosta-v1";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(n => Promise.all(n.filter(x => x.startsWith("fcosta-") && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request; if(req.method !== "GET") return;
  const url = new URL(req.url); if(url.origin !== self.location.origin) return;
  e.respondWith(fetch(req, {cache: "no-cache"}).then(res => {
    if(res && res.ok){ const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
    return res;
  }).catch(() => caches.match(req, {ignoreSearch: true})));
});
