// Visor 3D: gira, aproxima e fotografa o modelo de modelo3d.js com three.js, carregado só quando preciso.
(function (raiz) {
  let T, rend, cena, luz, grupo, tela, pedido, quadro = 0;
  const cam = { az: 0, el: .38, dist: 30, fov: 32, alvo: [0, 0, 5], tipo: 'livre' };
  const carregar = () => pedido ||= new Promise((ok, ruim) => {
    if (raiz.THREE) return ok(raiz.THREE);
    const s = document.createElement('script'); s.src = 'lib/three.min.js'; s.onload = () => ok(raiz.THREE); s.onerror = () => { pedido = null; ruim(new Error('Não consegui carregar o visor 3D.')); }; document.head.append(s);
  });
  async function preparar() {
    if (rend) { await raiz.Encaixe.carregar(); return; } [T] = await Promise.all([carregar(), raiz.Encaixe.carregar()]); if (rend) return;
    const c = document.createElement('canvas'); c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Modelo 3D do içamento. Arraste para girar; setas do teclado também giram, mais e menos aproximam.');
    rend = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFSoftShadowMap; rend.toneMapping = T.LinearToneMapping; tela = c; comandos(c); reflexo();
  }
  // Céu e galpão simples, só para o brilho da pintura e dos vidros.
  let ceu = null;
  function reflexo() {
    const s = new T.Scene(), luzes = [['#ffffff', 3, 0, 0, 9, 14, 14, .2], ['#eef4fa', 2.2, 0, -10, 3, 18, .2, 5], ['#fff4e0', 2.6, -10, 0, 4, .2, 16, 5], ['#e4ecf2', 1.4, 10, 0, 3, .2, 16, 6], ['#dfe6ea', 1.2, 0, 10, 3, 18, .2, 6]];
    s.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: '#8f979b', side: T.BackSide }))); const chao = new T.Mesh(new T.BoxGeometry(24, 24, .2), new T.MeshBasicMaterial({ color: '#8b887f' })); chao.position.z = -3; s.add(chao);
    for (const [cor, k, x, y, z, a, b, c] of luzes) { const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); }
    const p = new T.PMREMGenerator(rend); ceu = p.fromScene(s, .03).texture; p.dispose(); limpar(s);
  }
  const TIPOS = { '#dfe4e6': { color: '#c3cacd', roughness: .6, envMapIntensity: .6 }, '#24282b': { roughness: .85, metalness: 0, envMapIntensity: .5 }, '#8fb3c2': { color: '#1f2f38', roughness: .12, metalness: .1, envMapIntensity: .8 }, '#c9ced1': { roughness: .32, metalness: .65 }, '#5a6166': { roughness: .6, metalness: .25 }, '#3a3f43': { roughness: .75, metalness: .1 }, '#c79a5e': { roughness: .9, metalness: 0 } };
  function rotulo(texto, x, y, z, k = 1) {
    const c = document.createElement('canvas'), q = c.getContext('2d'), F = '600 44px Arial, sans-serif'; q.font = F; const l = q.measureText(texto).width + 40; c.width = l; c.height = 72; q.font = F;
    q.fillStyle = '#fff'; q.fillRect(0, 0, l, 72); q.strokeStyle = '#111'; q.lineWidth = 4; q.strokeRect(2, 2, l - 4, 68); q.fillStyle = '#111'; q.textBaseline = 'middle'; q.fillText(texto, 20, 38);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false })); s.scale.set(l / 72 * k, k, 1); s.position.set(x, y, z); s.renderOrder = 9; return s;
  }
  function limpar(o) { o.traverse(m => { m.geometry?.dispose(); for (const x of [m.material].flat()) { x?.map?.dispose(); x?.dispose(); } }); }
  // Monta a cena a partir dos sólidos. Junta as peças de mesma cor para desenhar rápido.
  function montarCena(mod, r) {
    if (cena) limpar(cena); cena = new T.Scene(); cena.background = new T.Color('#eef0ef'); grupo = new T.Group(); cena.add(grupo);
    cena.environment = ceu; const cores = new Map(), fios = [], junta = ls => { const a = new Float32Array(ls.reduce((s, l) => s + l.length, 0)); let i = 0; for (const l of ls) { a.set(l, i); i += l.length; } return a; };
    for (const p of mod.partes) {
      const k = p.cor + (p.tri ? '|cad' : ''); if (!cores.has(k)) cores.set(k, { v: [], n: [] }); const q = cores.get(k); if (p.tri) { q.v.push(p.tri); q.n.push(p.nor); fios.push(p.fio); continue; }
      const v = []; for (const f of p.faces) for (let i = 1; i + 1 < f.length; i++) v.push(...f[0], ...f[i], ...f[i + 1]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); if (!/^(CABO|LINGAS)/.test(p.camada)) { const e = new T.EdgesGeometry(g, 32); fios.push(e.attributes.position.array); e.dispose(); } g.dispose();
      q.v.push(v);
    }
    for (const [k, q] of cores) {
      const cad = k.endsWith('|cad'), cor = k.split('|')[0], a = junta(q.v);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); if (cad) g.setAttribute('normal', new T.BufferAttribute(junta(q.n), 3)); else g.computeVertexNormals();
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: cor, roughness: .42, metalness: .05, envMapIntensity: .75, ...TIPOS[cor], side: cad ? T.DoubleSide : T.FrontSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); m.castShadow = m.receiveShadow = true; grupo.add(m);
    }
    { const a = junta(fios), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); grupo.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#1b1d1f', transparent: true, opacity: .42 }))); }
    const [a, b] = mod.caixa, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, R = Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const lado = Math.ceil(R / 10) * 10 + 40, px = Math.round(cx), py = Math.round(cy), chao = new T.Mesh(new T.PlaneGeometry(lado, lado), new T.MeshStandardMaterial({ color: '#bcbfbb', roughness: 1, envMapIntensity: .35 })); chao.position.set(px, py, -.01); chao.receiveShadow = true; cena.add(chao);
    for (const [q, cor, op] of [[lado, '#9aa09d', .35], [lado / 5, '#6e7572', .6]]) { const g = new T.GridHelper(lado, q, cor, cor); g.rotation.x = Math.PI / 2; g.position.set(px, py, .002); g.material.transparent = true; g.material.opacity = op; cena.add(g); }
    const ft = r.mapa.foto; if (ft) { const im = new Image(), tx = new T.Texture(im); im.onload = () => { tx.needsUpdate = true; desenhar(); }; im.src = ft.href; tx.colorSpace = T.SRGBColorSpace; const p = new T.Mesh(new T.PlaneGeometry(ft.w, ft.h), new T.MeshStandardMaterial({ map: tx, roughness: 1 })); p.position.set(ft.x, -ft.y, .005); p.receiveShadow = true; cena.add(p); }
    for (const c of mod.circulos) { const ps = Array.from({ length: 181 }, (_, i) => new T.Vector3(c.x + c.r * Math.cos(i / 90 * Math.PI), c.y + c.r * Math.sin(i / 90 * Math.PI), .03)), l = new T.Line(new T.BufferGeometry().setFromPoints(ps), new T.LineDashedMaterial({ color: c.cor, dashSize: .6, gapSize: .35 })); l.computeLineDistances(); cena.add(l); }
    mod.rotulos.forEach((q, i) => { const g = r.guindastes[i]; cena.add(rotulo(q.texto + (g.pior ? `: ${raiz.Calc.f(g.pior)}%` : ''), q.x, q.y, (q.modelo?.alt || 3.5) + 1.6, Math.max(.6, R / 48))); });
    cena.add(new T.HemisphereLight('#ffffff', '#c9c9c2', .3)); const sol = new T.DirectionalLight('#fffaf0', 1.9); sol.position.set(cx - R * .5, cy - R * .75, R * 1.3); sol.target.position.set(cx, cy, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
    Object.assign(sol.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 4 }); cena.add(sol, sol.target); luz = new T.DirectionalLight('#ffffff', .6); cena.add(luz, luz.target);
  }
  const olho = () => { const c = Math.cos(cam.el); return [cam.alvo[0] + cam.dist * c * Math.cos(cam.az), cam.alvo[1] + cam.dist * c * Math.sin(cam.az), cam.alvo[2] + cam.dist * Math.sin(cam.el)]; };
  function camera(w, h) { const c = new T.PerspectiveCamera(cam.fov, w / h, Math.max(.1, cam.dist / 200), cam.dist * 6 + 400); c.up.set(0, 0, 1); if (cam.el > 1.5) c.up.set(0, 1, 0); c.position.set(...olho()); c.lookAt(...cam.alvo); c.updateMatrixWorld(); if (luz) { luz.position.copy(c.position); luz.target.position.set(...cam.alvo); luz.target.updateMatrixWorld(); } return c; }
  // Enquadra tudo: aproxima até a caixa do modelo encostar na borda.
  function enquadrar(mod, w, h) {
    const [a, b] = mod.caixa; cam.alvo = a.map((v, i) => (v + b[i]) / 2); cam.dist = 1000;
    const pts = []; for (const p of mod.partes) { for (const f of p.faces) pts.push(f[0]); if (p.tri) for (let i = 0, d = 9 * Math.max(1, Math.round(p.tri.length / 9 / 400)); i < p.tri.length; i += d) pts.push([p.tri[i], p.tri[i + 1], p.tri[i + 2]]); }
    for (let volta = 0; volta < 3; volta++) {
      const c = camera(w, h), iv = c.matrixWorldInverse, tv = Math.tan(cam.fov / 2 * Math.PI / 180), th = tv * w / h, q = new T.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, D = 1;
      const ps = pts.map(p => { q.set(...p).applyMatrix4(iv); return [q.x, q.y, q.z + cam.dist]; });
      for (const [x, y, z] of ps) { const k = cam.dist / (cam.dist - z); x0 = Math.min(x0, x * k); x1 = Math.max(x1, x * k); y0 = Math.min(y0, y * k); y1 = Math.max(y1, y * k); }
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, e = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 0), s = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 1); cam.alvo = cam.alvo.map((v, i) => v + e.getComponent(i) * mx + s.getComponent(i) * my);
      for (const [x, y, z] of ps) D = Math.max(D, z + Math.abs(x - mx) / th, z + Math.abs(y - my) / tv); cam.dist = D * 1.07;
    }
  }
  function apontar(tipo, r, mod, w, h) {
    const q = mod.rotulos[0], m = r.mapa.g[0], az = -Math.atan2(r.mapa.gancho(r.mapa.ini, 0)[1] - m.y, r.mapa.gancho(r.mapa.ini, 0)[0] - m.x);
    Object.assign(cam, { livre: { az: az + 1.0, el: .3, fov: 30 }, lateral: { az: az + Math.PI / 2, el: .0001, fov: 5 }, cima: { az: -Math.PI / 2, el: Math.PI / 2 - 1e-5, fov: 5 }, frente: { az, el: .0001, fov: 5 } }[tipo], { tipo }); enquadrar(mod, w, h); return q;
  }
  function desenhar() { if (quadro) return; quadro = requestAnimationFrame(() => { quadro = 0; if (!tela?.isConnected || !cena) return; const w = tela.clientWidth, h = tela.clientHeight; if (!w) return; rend.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rend.setSize(w, h, false); rend.render(cena, camera(w, h)); }); }
  const girar = (dx, dy) => { cam.az -= dx; cam.el = Math.max(.0001, Math.min(1.5, cam.el + dy)); if (cam.fov < 20) { cam.dist *= Math.tan(cam.fov / 2 * Math.PI / 180) / Math.tan(15 * Math.PI / 180); cam.fov = 30; } desenhar(); };
  const andar = (dx, dy, h) => { const k = 2 * cam.dist * Math.tan(cam.fov / 2 * Math.PI / 180) / h, c = camera(1, 1), e = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 0), s = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 1); cam.alvo = cam.alvo.map((v, i) => v - e.getComponent(i) * dx * k + s.getComponent(i) * dy * k); desenhar(); };
  const zoom = k => { cam.dist = Math.max(cam.fov < 20 ? 20 : 3, Math.min(5000, cam.dist * k)); desenhar(); };
  function comandos(c) {
    const ds = new Map(); let ant = 0;
    c.addEventListener('pointerdown', e => { ds.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); ant = 0; e.stopPropagation(); });
    c.addEventListener('pointermove', e => {
      const p = ds.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ds.set(e.pointerId, [e.clientX, e.clientY]);
      if (ds.size === 1) return e.shiftKey || e.buttons & 6 ? andar(dx, dy, c.clientHeight) : girar(dx * .008, dy * .006);
      const [a, b] = [...ds.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ant) zoom(ant / d); ant = d; andar(dx / 2, dy / 2, c.clientHeight);
    });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { ds.delete(e.pointerId); ant = 0; });
    c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.sign(e.deltaY) * .12)); }, { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k) { e.preventDefault(); girar(...k); } else if ('+='.includes(e.key)) zoom(.88); else if (e.key === '-') zoom(1.14); });
    addEventListener('resize', desenhar);
  }
  let ultimo = null;
  // Mostra no elemento. Só reenquadra na primeira vez, quando a pessoa troca a vista ou muda o tamanho da cena.
  async function mostrar(el, r, d, op = {}) {
    await preparar(); if (op.vale && !op.vale()) return;
    const mod = raiz.Modelo3d.montar(r, { d, final: op.final }); montarCena(mod, r); if (tela.parentNode !== el) el.prepend(tela);
    const w = el.clientWidth || 800, h = tela.clientHeight || 420, t = mod.caixa[1].map((v, i) => Math.round((v - mod.caixa[0][i]) / 4)).join();
    if (op.vista || !ultimo || ultimo !== t) apontar(op.vista || (cam.tipo in { livre: 1, lateral: 1, cima: 1, frente: 1 } ? cam.tipo : 'livre'), r, mod, w, h); ultimo = t; desenhar(); return mod.usados;
  }
  // Imagem JPEG para o PDF, sem mexer na vista da tela.
  async function foto(r, d, w, h, tipo = 'livre', final) {
    await preparar(); const antes = { ...cam, alvo: cam.alvo.slice() }, mod = raiz.Modelo3d.montar(r, { d, final }); montarCena(mod, r); cena.background = new T.Color('#ffffff');
    const ft = r.mapa.foto; if (ft) await new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => setTimeout(ok, 30); i.src = ft.href; });
    apontar(tipo, r, mod, w, h); rend.setPixelRatio(1); rend.setSize(w, h, false); rend.render(cena, camera(w, h)); const u = tela.toDataURL('image/jpeg', .88); Object.assign(cam, antes); return u;
  }
  raiz.Visor3d = { mostrar, foto, zoom };
})(window);
