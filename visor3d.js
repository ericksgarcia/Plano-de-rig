// Visor 3D: gira, aproxima e fotografa o modelo de modelo3d.js com three.js, carregado só quando preciso.
(function (raiz) {
  let T, rend, cena, luz, grupo, tela, pedido, quadro = 0;
  const cam = { az: 0, el: .38, dist: 30, fov: 32, alvo: [0, 0, 5], tipo: 'livre' };
  const carregar = () => pedido ||= new Promise((ok, ruim) => {
    if (raiz.THREE) return ok(raiz.THREE);
    const s = document.createElement('script'); s.src = 'lib/three.min.js'; s.onload = () => ok(raiz.THREE); s.onerror = () => { pedido = null; ruim(new Error('Não consegui carregar o visor 3D.')); }; document.head.append(s);
  });
  // O navegador pode desligar o 3D quando falta memória. Melhor recriar, ou avisar, do que imprimir um desenho vazio.
  const caiu = () => rend?.getContext().isContextLost(), firme = () => { if (caiu()) throw new Error('O navegador desligou o 3D.'); };
  async function preparar() {
    if (caiu()) { if (cena) { limpar(cena); cena = null; } tela.remove(); rend.dispose(); rend = null; ultimo = null; }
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
  function limpar(o) { o.traverse(m => { if (m.isLight) m.dispose?.(); m.geometry?.dispose(); for (const x of [m.material].flat()) { x?.map?.dispose(); x?.dispose(); } }); }
  // Cor da página em volta: o piso some nela, sem borda.
  const FUNDO = '#d8d8d4';
  // Monta a cena a partir dos sólidos. Junta as peças de mesma cor para desenhar rápido.
  function montarCena(mod, r) {
    if (cena) limpar(cena); cena = new T.Scene(); cena.background = new T.Color(FUNDO); cena.fog = new T.Fog(FUNDO, 100, 400); grupo = new T.Group(); cena.add(grupo);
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
    const lado = Math.ceil(R / 10) * 60 + 40, px = Math.round(cx), py = Math.round(cy), chao = new T.Mesh(new T.PlaneGeometry(lado, lado), new T.MeshStandardMaterial({ color: '#bcbfbb', roughness: 1, envMapIntensity: .35 })); chao.position.set(px, py, -.01); chao.receiveShadow = true; cena.add(chao);
    for (const [q, cor, op] of [[lado, '#9aa09d', .35], [lado / 5, '#6e7572', .6]]) { const g = new T.GridHelper(lado, q, cor, cor); g.rotation.x = Math.PI / 2; g.position.set(px, py, .002); g.material.transparent = true; g.material.opacity = op; cena.add(g); }
    const ft = r.mapa.foto; if (ft) { const im = new Image(), tx = new T.Texture(im); im.onload = () => { tx.needsUpdate = true; desenhar(); }; im.src = ft.href; tx.colorSpace = T.SRGBColorSpace; const p = new T.Mesh(new T.PlaneGeometry(ft.w, ft.h), new T.MeshStandardMaterial({ map: tx, roughness: 1 })); p.position.set(ft.x, -ft.y, .005); p.receiveShadow = true; cena.add(p); }
    for (const c of mod.circulos) { const ps = Array.from({ length: 181 }, (_, i) => new T.Vector3(c.x + c.r * Math.cos(i / 90 * Math.PI), c.y + c.r * Math.sin(i / 90 * Math.PI), .03)), l = new T.Line(new T.BufferGeometry().setFromPoints(ps), new T.LineDashedMaterial({ color: c.cor, dashSize: .6, gapSize: .35 })); l.computeLineDistances(); cena.add(l); }
    mod.rotulos.forEach((q, i) => { const g = r.guindastes[i]; cena.add(rotulo(q.texto + (g.pior ? `: ${raiz.Calc.f(g.pior)}%` : ''), q.x, q.y, (q.modelo?.alt || 3.5) + 1.6, Math.max(.6, R / 36))); });
    cena.add(new T.HemisphereLight('#ffffff', '#c9c9c2', .3)); const sol = new T.DirectionalLight('#fffaf0', 1.9); sol.position.set(cx - R * .5, cy - R * .75, R * 1.3); sol.target.position.set(cx, cy, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
    Object.assign(sol.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 4 }); cena.add(sol, sol.target); luz = new T.DirectionalLight('#ffffff', .6); cena.add(luz, luz.target);
  }
  const olho = () => { const c = Math.cos(cam.el); return [cam.alvo[0] + cam.dist * c * Math.cos(cam.az), cam.alvo[1] + cam.dist * c * Math.sin(cam.az), cam.alvo[2] + cam.dist * Math.sin(cam.el)]; };
  function camera(w, h) { const c = new T.PerspectiveCamera(cam.fov, w / h, Math.max(.1, cam.dist / 200), cam.dist * 6 + 400); c.up.set(0, 0, 1); if (cam.el > 1.5) c.up.set(0, 1, 0); c.position.set(...olho()); c.lookAt(...cam.alvo); c.updateMatrixWorld(); if (cena?.fog) { const s = cam.fov > 20 ? 1 : 1e3; cena.fog.near = cam.dist * 1.15 * s; cena.fog.far = (cam.dist * 2.6 + 30) * s; } if (luz) { luz.position.copy(c.position); luz.target.position.set(...cam.alvo); luz.target.updateMatrixWorld(); } return c; }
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
    c.addEventListener('wheel', e => { if (document.activeElement !== c && !e.ctrlKey) return; e.preventDefault(); zoom(Math.exp(Math.sign(e.deltaY) * .12)); }, { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault());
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
  // Palco da apresentação: voa de um assunto a outro e gira devagar. Mexer com o dedo ou o mouse assume o comando.
  async function palco(el, r, d, op = {}) {
    await preparar(); let mod, fin = null, vivo = true, de = null, para = null, t0 = 0, ant = 0, solto = false; const antes = { ...cam, alvo: cam.alvo.slice() };
    const por = q => { if (fin === q) return; fin = q; mod = raiz.Modelo3d.montar(r, { d, final: q }); montarCena(mod, r); };
    const rumo = i => { const m = r.mapa.g[i], h = r.mapa.gancho(r.mapa.ini, i); return -Math.atan2(h[1] - m.y, h[0] - m.x); }, copia = () => ({ ...cam, alvo: cam.alvo.slice() });
    por(false); el.replaceChildren(tela); const mexe = () => { solto = true; op.mexeu?.(); }; tela.addEventListener('pointerdown', mexe);
    function ir(p) {
      por(!!p.final); const atual = copia(), c = p.c, re = c.re && new RegExp(c.re), sub = re ? mod.partes.filter(q => re.test(q.camada)) : mod.partes.slice(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], poe = (v, i) => { a[i] = Math.min(a[i], v); b[i] = Math.max(b[i], v); };
      if (c.chao) { sub.length = 0; for (const q of mod.circulos) if (q.camada === 'AREA_ISOLADA') sub.push({ camada: '', faces: Array.from({ length: 24 }, (_, i) => [[q.x + q.r * Math.cos(i / 12 * Math.PI), q.y + q.r * Math.sin(i / 12 * Math.PI), 0]]) }); }
      for (const q of sub) { for (const fc of q.faces) for (const v of fc) v.forEach(poe); if (q.tri) for (let i = 0; i < q.tri.length; i++) poe(q.tri[i], i % 3); }
      Object.assign(cam, { az: rumo((c.g || 1) - 1) + c.az, el: c.el, fov: 30, tipo: 'palco' }); if (a[0] < 1e9) enquadrar({ caixa: [a, b], partes: sub }, el.clientWidth || 800, el.clientHeight || 500); cam.dist *= 1.06; para = copia();
      if (de && !op.calmo) { de = atual; de.az = para.az + Math.atan2(Math.sin(de.az - para.az), Math.cos(de.az - para.az)); Object.assign(cam, de); t0 = performance.now(); } else { de = para; t0 = -1e9; } solto = false;
    }
    (function quadroP(t) {
      if (!vivo) return; requestAnimationFrame(quadroP); const dt = Math.min(60, t - ant || 0); ant = t; if (!para || !tela.isConnected) return;
      if (!solto) { const k = Math.max(0, Math.min(1, (t - t0) / 1900)), s = k * k * k * (k * (6 * k - 15) + 10), m = (x, y) => x + (y - x) * s; if (k < 1) { cam.az = m(de.az, para.az); cam.el = m(de.el, para.el); cam.fov = m(de.fov, para.fov); cam.dist = m(de.dist, para.dist) * (1 + .12 * Math.sin(Math.PI * s)); cam.alvo = de.alvo.map((v, i) => m(v, para.alvo[i])); } else if (!op.calmo) { if (!para.chegou) { para.chegou = 1; Object.assign(cam, { ...para, alvo: para.alvo.slice() }); } cam.az += dt * .00005; } }
      desenhar();
    })(performance.now());
    return { ir, parar() { vivo = false; tela.removeEventListener('pointerdown', mexe); tela.remove(); Object.assign(cam, antes); ultimo = null; cam.tipo = 'livre'; } };
  }
  // Imagem JPEG para o PDF, sem mexer na vista da tela.
  async function foto(r, d, w, h, tipo = 'livre', final) {
    await preparar(); const antes = { ...cam, alvo: cam.alvo.slice() }, mod = raiz.Modelo3d.montar(r, { d, final }); montarCena(mod, r); cena.background = new T.Color('#ffffff'); cena.fog.color.set('#ffffff');
    const ft = r.mapa.foto; if (ft) await new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => setTimeout(ok, 30); i.src = ft.href; });
    apontar(tipo, r, mod, w, h); rend.setPixelRatio(1); rend.setSize(w, h, false); rend.render(cena, camera(w, h)); const u = tela.toDataURL('image/jpeg', .88); Object.assign(cam, antes); firme(); return u;
  }
  // Desenho em traço, como no CAD: só linhas visíveis, caminhão em amarelo e o resto em preto. Vista paralela, sem perspectiva.
  // vistas: [{ w, h, tipo, so, margem }]. Devolve a imagem de cada uma e a posição das cotas nela, de 0 a 1.
  async function traco(r, d, final, vistas) {
    await preparar(); const mod = raiz.Modelo3d.montar(r, { d, final }), AMA = '#dcd940', K = mod.cotas, sai = [], q3 = new T.Vector3();
    const plano = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), linha = K.length > 1 && Math.hypot(K[1].giro[0] - K[0].giro[0], K[1].giro[1] - K[0].giro[1]) > 1 ? plano(K[0].giro, K[1].giro) : plano(K[0].giro, K[0].ponta);
    const grupos = new Map(), junta = ls => { const a = new Float32Array(ls.reduce((s, l) => s + l.length, 0)); let i = 0; for (const l of ls) { a.set(l, i); i += l.length; } return a; };
    for (const p of mod.partes) {
      const car = /^(CAMINHAO|PATOLAS)/.test(p.camada) && p.cor !== '#c79a5e' && p.cor !== '#24282b', pneu = p.cor === '#24282b' && /^(CAMINHAO|PECA)/.test(p.camada), k = p.camada + (car ? '|a' : pneu ? '|n' : '|p'); if (!grupos.has(k)) grupos.set(k, { v: [], e: [], car, camada: p.camada, pneu }); const g = grupos.get(k); let v = p.tri;
      if (!v) { v = []; for (const f of p.faces) for (let i = 1; i + 1 < f.length; i++) v.push(...f[0], ...f[i], ...f[i + 1]); }
      g.v.push(v); if (p.tri) g.e.push(p.fio); else { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const e = new T.EdgesGeometry(b, 32); g.e.push(e.attributes.position.array); e.dispose(); b.dispose(); }
    }
    for (const g of grupos.values()) { g.tri = junta(g.v); g.fio = junta(g.e); }
    const ant = { tm: rend.toneMapping, pr: rend.getPixelRatio() }; rend.toneMapping = T.NoToneMapping; rend.setPixelRatio(1);
    try { for (const V of vistas) {
      const usa = [...grupos.values()].filter(g => !V.so || V.so.test(g.camada)), az = { cima: -Math.PI / 2, corte: linha - Math.PI / 2, iso: linha - Math.PI / 2 - .62, frente: mod.pecaA * -1 - Math.PI / 2, lado: mod.pecaA * -1 }[V.tipo], el = { cima: Math.PI / 2 - 1e-6, corte: 0, iso: .56, frente: 0, lado: 0 }[V.tipo];
      const c = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1000), dir = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)], ct = mod.caixa[0].map((v, i) => (v + mod.caixa[1][i]) / 2); c.up.set(0, V.tipo === 'cima' ? 1 : 0, V.tipo === 'cima' ? 0 : 1); c.position.set(...ct.map((v, i) => v + dir[i] * 400)); c.lookAt(...ct); c.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; const iv = c.matrixWorldInverse, mede = (x, y, z) => { q3.set(x, y, z).applyMatrix4(iv); x0 = Math.min(x0, q3.x); x1 = Math.max(x1, q3.x); y0 = Math.min(y0, q3.y); y1 = Math.max(y1, q3.y); z0 = Math.min(z0, -q3.z); z1 = Math.max(z1, -q3.z); };
      for (const g of usa) if (!V.foco || V.foco.test(g.camada)) for (let i = 0; i < g.tri.length; i += 3) mede(g.tri[i], g.tri[i + 1], g.tri[i + 2]);
      const [mt, md, mb, me] = V.margem || [.05, .05, .05, .05], W = V.w, H = V.h, e = Math.max((x1 - x0) / (W * (1 - me - md)), (y1 - y0) / (H * (1 - mt - mb)));
      const lx = (x0 + x1) / 2 - e * W * (1 + me - md) / 2, by = (y0 + y1) / 2 - e * H * (1 + mb - mt) / 2; Object.assign(c, { left: lx, right: lx + e * W, bottom: by, top: by + e * H, near: Math.max(.1, z0 - 60), far: z1 + 60 }); c.updateProjectionMatrix(); rend.setPixelRatio(1); rend.setSize(W, H, false);
      const cen = new T.Scene(), geos = usa.map(g => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(g.tri, 3)); const l = new T.BufferGeometry(); l.setAttribute('position', new T.BufferAttribute(g.fio, 3)); return { g, b, l }; }), fundo = new T.Color('#ffffff'), alvo = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), id = new Uint8Array(W * H * 4);
      const passe = mat => { cen.clear(); for (const o of geos) { const m = new T.Mesh(o.b, mat(o.g)); m.frustumCulled = false; cen.add(m); } };
      // Profundidade e dono de cada ponto: daí saem os contornos das partes curvas.
      const dep = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); dep.blending = T.NoBlending; passe(() => dep); cen.background = null; rend.setClearColor('#ffffff', 1); rend.setRenderTarget(alvo); rend.clear(); rend.render(cen, c); rend.readRenderTargetPixels(alvo, 0, 0, W, H, px);
      const ma = new T.MeshBasicMaterial({ color: '#ff0000', side: T.DoubleSide }), mp = new T.MeshBasicMaterial({ color: '#000000', side: T.DoubleSide }); passe(g => g.car ? ma : mp); rend.render(cen, c); rend.readRenderTargetPixels(alvo, 0, 0, W, H, id); rend.setRenderTarget(null);
      const cheio = cor => new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }), branco = cheio('#ffffff'), preto = cheio('#2a2a2a'), la = new T.LineBasicMaterial({ color: AMA }), lp = new T.LineBasicMaterial({ color: '#111111' }); passe(g => g.pneu ? preto : branco); for (const o of geos) { if (e < .012 && /^(CABO|LINGAS)/.test(o.g.camada)) continue; const l = new T.LineSegments(o.l, o.g.car ? la : lp); l.frustumCulled = false; cen.add(l); }
      if (V.tipo === 'cima' || V.tipo === 'iso') for (const k of mod.circulos) { const iso = k.camada === 'AREA_ISOLADA', l = new T.Line(new T.BufferGeometry().setFromPoints(Array.from({ length: 241 }, (_, i) => new T.Vector3(k.x + k.r * Math.cos(i / 120 * Math.PI), k.y + k.r * Math.sin(i / 120 * Math.PI), .005))), iso ? new T.LineDashedMaterial({ color: '#c8323a', dashSize: .5, gapSize: .35 }) : lp); l.computeLineDistances(); cen.add(l); }
      cen.background = fundo; rend.render(cen, c); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.drawImage(tela, 0, 0); const im = cx.getImageData(0, 0, W, H), D = new Float32Array(W * H), F = c.far - c.near, U = 255 / 256;
      for (let i = 0; i < D.length; i++) { const j = i * 4; D[i] = (px[j] / 255 * U / 16777216 + px[j + 1] / 255 * U / 65536 + px[j + 2] / 255 * U / 256 + px[j + 3] / 255 * U) * F; if (px[j] === 255 && px[j + 1] === 255 && px[j + 2] === 255 && px[j + 3] === 255) D[i] = F + 5; }
      const lim = Math.max(.05, e * 3); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, a = D[i]; if (a > F) continue; const h = D[i - 1] + D[i + 1] - 2 * a, v = D[i - W] + D[i + W] - 2 * a; if (h > lim || v > lim) { const j = ((H - 1 - y) * W + x) * 4, am = id[i * 4] > 128; im.data[j] = am ? 220 : 17; im.data[j + 1] = am ? 217 : 17; im.data[j + 2] = am ? 64 : 17; } }
      cx.putImageData(im, 0, 0); const pr = p => { if (!p) return null; q3.set(...p).project(c); return [(q3.x + 1) / 2, (1 - q3.y) / 2]; };
      sai.push({ u: cv.toDataURL('image/png'), m: 1 / e / W, asp: W / H, k: K.map(o => ({ pino: pr(o.pino), ponta: pr(o.ponta), giro: pr(o.giro), gancho: pr(o.gancho), pega: pr(o.pega), pega2: pr(o.pega2), raio: o.raio })) });
      geos.forEach(o => { o.b.dispose(); o.l.dispose(); }); alvo.dispose(); [dep, ma, mp, branco, preto, la, lp].forEach(x => x.dispose());
      firme(); await new Promise(ok => setTimeout(ok));
    } } finally { rend.setRenderTarget(null); rend.toneMapping = ant.tm; rend.setPixelRatio(ant.pr); }
    return sai;
  }
  raiz.Visor3d = { mostrar, palco, foto, traco, zoom };
})(window);
