// Service worker do saldo: deixa o app abrir offline.
// Ao mudar qualquer arquivo do app, aumente a versão abaixo para os celulares pegarem a atualização.
const V = 'saldo-v4';
const SHELL = ['./', './index.html', './app.js', './firebase-config.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png'];
const EXTRA = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const own = u.origin === location.origin;
  if (!own && !EXTRA.includes(u.hostname)) return; // Firestore e login passam direto
  const nav = r.mode === 'navigate';
  // Só a página do app usa o cache de navegação; qualquer outro endereço vai direto pra rede.
  if (nav && !(own && /\/(index\.html)?$/.test(u.pathname))) return;
  e.respondWith(caches.open(V).then(async c => {
    const key = nav ? './index.html' : r;
    const hit = await c.match(key, { ignoreSearch: own });
    const net = fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') c.put(key, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
