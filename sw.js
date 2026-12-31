// Guarda o app para abrir sem internet. Com internet, sempre busca a versão nova primeiro.
const NOME = 'rigging-6', ARQ = ['./', 'index.html', 'modelos.js', 'calc.js', 'faixas.js', 'nr18.js', 'mapa.js', 'encaixe.js', 'cad/at.js', 'cad/mega.js', 'cad/rt.js', 'cad/moitao.js', 'cad/munck.js', 'modelo3d.js', 'visor3d.js', 'exemplo.js', 'campo.js', 'desenhos.js', 'folhas.js', 'biblioteca.js', 'sugestao.js', 'cadastro.js', 'app.js', 'lib/jspdf.umd.min.js', 'lib/svg2pdf.umd.min.js', 'lib/three.min.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOME).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('rigging-') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NOME).then(k => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
