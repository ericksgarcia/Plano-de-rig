// Guarda o app para abrir sem internet. Cada versão usa só os próprios arquivos: contas e tela são sempre da mesma versão.
// Mudou qualquer arquivo da lista: mude NOME e rode testes/versao.test.js, que diz o código novo.
const NOME = 'rigging-8', ARQ = ['./', 'index.html', 'modelos.js', 'calc.js', 'faixas.js', 'nr18.js', 'mapa.js', 'encaixe.js', 'cad/at.js', 'cad/mega.js', 'cad/rt.js', 'cad/moitao.js', 'cad/munck.js', 'modelo3d.js', 'visor3d.js', 'exemplo.js', 'campo.js', 'desenhos.js', 'folhas.js', 'biblioteca.js', 'sugestao.js', 'cadastro.js', 'apresentar.js', 'app.js', 'lib/jspdf.umd.min.js', 'lib/svg2pdf.umd.min.js', 'lib/three.min.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOME).then(c => c.addAll(ARQ.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('rigging-') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NOME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
