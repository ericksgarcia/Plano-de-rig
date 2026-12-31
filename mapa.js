// Mapa do içamento: posições em metros (x para a direita, y para baixo) e o que sai delas: raios, folgas e setor da lança.
(function (raiz) {
  const Calc = raiz.Calc || require('./calc.js'), Faixas = raiz.Faixas || require('./faixas.js'), Nr18 = raiz.Nr18 || require('./nr18.js'), Modelos = raiz.Modelos || require('./modelos.js'), num = t => Calc.num(t, false), f = Calc.f, rad = g => g * Math.PI / 180;
  const CHAVES = ['via', 'p_x', 'p_y', 'p_giro', 'f_x', 'f_y', 'f_giro', ...[1, 2].flatMap(i => ['x', 'y', 'giro'].map(k => `g${i}_${k}`))];
  // Foto do local (drone, satélite ou planta) atrás do mapa: imagem, largura real em metros, altura/largura e centro.
  const FOTO = ['foto', 'foto_w', 'foto_p', 'foto_x', 'foto_y'];
  const PASSO = 0.5; // m entre duas posições conferidas no trajeto; fino para não pular um poste
  // Posição pode ser negativa, então não usa o leitor de números do formulário.
  const pos = t => { const v = typeof t === 'string' && t.trim() ? Number(t) : NaN; return Math.abs(v) <= 500 ? v : null; };
  const volta = a => Math.atan2(Math.sin(a), Math.cos(a)); // menor giro, entre -180° e 180°
  const loc = (o, u, v) => [o.x + u * Math.cos(o.a) - v * Math.sin(o.a), o.y + u * Math.sin(o.a) + v * Math.cos(o.a)];
  const ret = (o, u0, u1, v0, v1) => [loc(o, u0, v0), loc(o, u1, v0), loc(o, u1, v1), loc(o, u0, v1)];
  const ativo = d => pos(d.g1_x) != null && pos(d.g1_y) != null;

  // Pontos do trajeto e obstáculos ficam no plano como texto JSON. Só entra o que tem a forma esperada.
  const OBST = { caixa: 'Obstáculo', rede: 'Rede elétrica', vala: 'Vala ou talude' };
  const lista = t => { try { const l = JSON.parse(t); return Array.isArray(l) ? l : []; } catch { return []; } };
  const okN = v => typeof v === 'number' && Math.abs(v) <= 500;
  const via = d => lista(d.via).filter(p => Array.isArray(p) && p.length === 2 && p.every(okN)).slice(0, 6);
  const obstaculos = d => lista(d.obst).filter(o => o && Object.hasOwn(OBST, o.t) && okN(o.x) && okN(o.y)).slice(0, 12)
    .map(o => ({ t: o.t, x: o.x, y: o.y, a: okN(o.a) ? o.a : 0, ...Object.fromEntries(['nome', 'w', 'c', 'h', 'req', 'kv'].map(k => [k, typeof o[k] === 'string' ? o[k].slice(0, 40) : ''])) }));

  function layout(d) {
    const dois = d.qtd === '2', p = k => pos(d[k]), n = (k, padrao) => num(d[k]) || padrao;
    const w = n('largura', 2.5), c = n('comprimento', 5), hy = dois ? [-n('d1', c * .3), n('d2', c * .3)] : [0];
    const ini = { x: p('p_x') ?? 0, y: p('p_y') ?? 0, a: rad(p('p_giro') ?? 0) };
    const fim = p('f_x') != null && p('f_y') != null ? { x: p('f_x'), y: p('f_y'), a: rad(p('f_giro') ?? p('p_giro') ?? 0) } : null;
    const m = { dois, w, c, hy, my: dois ? (hy[0] + hy[1]) / 2 : 0, ini, fim, via: fim ? via(d) : [], ativo: ativo(d) };
    const fw = p('foto_w'), fp = p('foto_p');
    m.foto = fw > 0 && fp > 0 && /^data:image\/jpeg;base64,[\w+/=]+$/.test(d.foto || '') ? { href: d.foto, w: fw, h: fw * fp, x: p('foto_x') ?? 0, y: p('foto_y') ?? 0 } : null;
    m.gancho = (pose, k) => loc(pose, 0, hy[k]);
    m.peca = pose => ret(pose, -w / 2, w / 2, m.my - c / 2, m.my + c / 2);
    m.g = hy.map((_, k) => {
      const q = `g${k + 1}_`, [hx, hY] = m.gancho(ini, k), R = n(q + 'rmax', 8), lado = k ? 1 : -1;
      const g = { i: k + 1, x: p(q + 'x') ?? hx + lado * R * Math.cos(ini.a), y: p(q + 'y') ?? hY + lado * R * Math.sin(ini.a), bc: n(q + 'bc', 6), bl: n(q + 'bl', 6) };
      g.lanca = Math.atan2(hY - g.y, hx - g.x);          // direção da lança ao pegar a peça
      g.auto = p(q + 'giro') == null; g.a = g.auto ? g.lanca : rad(p(q + 'giro')); // direção da traseira do caminhão
      // Na máquina real as patolas da frente ficam mais longe do giro que as de trás.
      // No munck a base vai da patola, junto da coluna, até o eixo traseiro.
      const munck = d[q + 'equip'] === 'munck'; g.munck = munck;
      g.du = munck ? g.bc / 2 : Modelos.desvio(d[q + 'modelo']); g.modelo = d[q + 'modelo'];
      g.base = ret(g, g.du - g.bc / 2, g.du + g.bc / 2, -g.bl / 2, g.bl / 2);
      // Caminhão inteiro, com a cabine. Sem medida do modelo, um de porte parecido: serve para avisar, não para reprovar.
      const real = munck ? null : Modelos.achar(g.modelo), c = real || (munck ? { frente: -3.1, tras: Math.max(6.3, g.bc + .6), larg: 2.5, alt: 3.5 } : Modelos.generico(num(d[q + 'nominal'])));
      g.corpoReal = !!real; g.corpoAlt = c.alt; g.corpo = ret(g, real || munck ? c.frente : Math.min(c.frente, -g.bc / 2 - 2), real || munck ? c.tras : Math.max(c.tras, g.bc / 2 + .35), -c.larg / 2, c.larg / 2);
      return g;
    });
    // Trajeto: da posição inicial à final, passando pelos pontos que a pessoa marcou.
    // Canto da peça mais longe do gancho: é o que varre mais longe quando ela gira.
    m.longe = hy.map(h => Math.hypot(w / 2, Math.max(Math.abs(m.my - c / 2 - h), Math.abs(m.my + c / 2 - h))));
    const pts = fim ? [ini, ...m.via.map(([x, y]) => ({ x, y })), fim] : [ini], g0 = m.g[0];
    m.poses = [ini];
    pts.slice(1).forEach((q, j) => {
      const o = pts[j], r0 = Math.hypot(o.x - g0.x, o.y - g0.y), r1 = Math.hypot(q.x - g0.x, q.y - g0.y), b0 = Math.atan2(o.y - g0.y, o.x - g0.x), db = volta(Math.atan2(q.y - g0.y, q.x - g0.x) - b0);
      const L = dois ? Math.hypot(q.x - o.x, q.y - o.y) : Math.max(r0, r1) * Math.abs(db) + Math.abs(r1 - r0);
      // A peça também gira em torno do gancho: a ponta dela não pode pular um poste.
      const n = Math.max(16, Math.min(400, Math.ceil((L + Math.max(...m.longe) * Math.abs(volta(fim.a - ini.a)) / (pts.length - 1)) / PASSO)));
      if (j === pts.length - 2) m.ultimo = m.poses.length + (n >> 1);
      for (let i = 1; i <= n; i++) {
        const t = i / n, a = ini.a + volta(fim.a - ini.a) * (j + t) / (pts.length - 1);
        // Dois guindastes: linha reta. Um: gira a lança pelo lado mais curto de cada trecho, variando o raio aos poucos.
        const r = r0 + (r1 - r0) * t, b = b0 + db * t;
        m.poses.push(dois ? { x: o.x + (q.x - o.x) * t, y: o.y + (q.y - o.y) * t, a } : { x: g0.x + r * Math.cos(b), y: g0.y + r * Math.sin(b), a });
      }
    });
    m.obst = obstaculos(d).map((o, i) => {
      const W = num(o.w), C = num(o.c), H = num(o.h), R = num(o.req) > 0 || num(o.kv) > 0 ? Math.max(num(o.req) || 0, num(o.kv) || 0) : null, e = { x: o.x, y: o.y, a: rad(o.a) }, w = o.t === 'rede' ? .2 : W || 2, c = C || (o.t === 'rede' ? 20 : 4);
      return { ...o, ...e, i, W, C, H, R, rot: o.nome.trim() || `${OBST[o.t]} ${i + 1}`, falta: !(C > 0 && H > 0 && (o.t === 'rede' ? R > 0 : W > 0)), base: ret(e, -w / 2, w / 2, -c / 2, c / 2), faixa: o.t === 'rede' && R ? ret(e, -R, R, -c / 2 - R, c / 2 + R) : null };
    });
    return m;
  }

  // Distância entre dois polígonos convexos; negativa quando um invade o outro.
  function distancia(A, B) {
    let sep = -Infinity, perto = Infinity;
    for (const [P, Q] of [[A, B], [B, A]]) P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey), nx = ey / l, ny = -ex / l;
      sep = Math.max(sep, Math.min(...Q.map(v => (v[0] - p[0]) * nx + (v[1] - p[1]) * ny)));
      for (const v of Q) { const t = Math.max(0, Math.min(1, ((v[0] - p[0]) * ex + (v[1] - p[1]) * ey) / l / l)); perto = Math.min(perto, Math.hypot(v[0] - p[0] - ex * t, v[1] - p[1] - ey * t)); }
    });
    return sep > 0 ? perto : sep;
  }
  // Quanto a peça avança do gancho para o lado do guindaste, na faixa de 1 m debaixo da lança.
  function avanco(m, pose, k, g) {
    const [hx, hy] = m.gancho(pose, k), b = Math.atan2(g.y - hy, g.x - hx) - pose.a, du = Math.cos(b), dv = Math.sin(b);
    let maior = 0;
    for (const s of [-.5, 0, .5]) {
      const u = -dv * s, v = m.hy[k] + du * s; let t0 = -Infinity, t1 = Infinity;
      for (const [o, dir, a, z] of [[u, du, -m.w / 2, m.w / 2], [v, dv, m.my - m.c / 2, m.my + m.c / 2]]) {
        if (Math.abs(dir) < 1e-9) { if (o < a || o > z) t1 = -Infinity; continue; }
        const p = (a - o) / dir, q = (z - o) / dir; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
      }
      if (t1 >= t0) maior = Math.max(maior, t1);
    }
    return maior;
  }
  function geoDe(m) {
    const pontas = m.fim ? [m.ini, m.fim] : [m.ini];
    // Entre os dois guindastes: patolas e caminhões. O caminhão sem medida do modelo entra separado.
    const formas = m.dois ? m.g.map(g => [[g.base, true], [g.corpo, g.corpoReal]]) : [], pares = m.dois ? formas[0].flatMap(([a, x]) => formas[1].map(([b, y]) => [distancia(a, b), x && y])) : [];
    return {
      entre: m.dois ? Math.min(...pares.filter(p => p[1]).map(p => p[0])) : null, entreCorpo: m.dois ? Math.min(...pares.map(p => p[0])) : null,
      g: m.g.map((g, k) => {
        const dist = m.poses.map(p => { const [x, y] = m.gancho(p, k); return Math.hypot(x - g.x, y - g.y); });
        const tras = Math.atan2(g.bl / 2, g.bc / 2 + g.du), fren = Math.atan2(g.bl / 2, g.bc / 2 - g.du), setores = new Set(m.poses.map(p => {
          const [x, y] = m.gancho(p, k), a = Math.abs(volta(Math.atan2(y - g.y, x - g.x) - g.a));
          return a <= tras + 1e-6 ? 'traseira' : a >= Math.PI - fren ? 'frente' : 'lateral';
        }));
        return { rmax: Math.max(...dist), rmin: Math.min(...dist), setores: [...setores], apoiada: Math.min(...pontas.flatMap(p => [g.base, g.corpoReal && g.corpo].filter(Boolean).map(b => distancia(b, m.peca(p))))), apoiadaCorpo: Math.min(...pontas.map(p => distancia(g.corpo, m.peca(p)))),
          passaCorpo: Math.min(...m.poses.map(p => distancia(g.corpo, m.peca(p)))), corpoReal: g.corpoReal, corpoAlt: g.corpoAlt,
          passando: Math.min(...m.poses.map(p => distancia(g.base, m.peca(p)))), avanco: Math.max(...m.poses.map(p => avanco(m, p, k, g))) };
      })
    };
  }

  const txt = v => String(+v.toFixed(3)), dec = v => String(+v.toFixed(1)).replace('.', ',');
  // Grava no plano todas as posições que o mapa mostra. A partir daí o raio vem do mapa.
  function fixar(d) {
    const m = layout(d);
    d.p_x = txt(m.ini.x); d.p_y = txt(m.ini.y);
    for (const g of m.g) { d[`g${g.i}_x`] = txt(g.x); d[`g${g.i}_y`] = txt(g.y); }
  }
  function soltar(d) { for (const k of CHAVES) delete d[k]; }
  // Raio digitado à mão: o guindaste anda na mesma direção até ficar nessa distância.
  function aoRaio(d, i, R) {
    const m = layout(d), g = m.g[i - 1]; if (!g || !(R > 0)) return;
    const [x, y] = m.gancho(m.ini, i - 1);
    d[`g${i}_x`] = txt(x - R * Math.cos(g.lanca)); d[`g${i}_y`] = txt(y - R * Math.sin(g.lanca));
  }
  // Valores digitados que só valem para uma lança num raio. Ao mudar, saem do plano mas ficam guardados; ao voltar, reaparecem.
  const GUARDA = ['angulo', 'cabo', 'cmax', 'hgancho', 'bracook'];
  function mudar(d, i, fn) {
    const p = `g${i}_`, chave = () => ['lanca', 'rmax', 'contrapeso', 'bc', 'bl'].map(k => num(d[p + k]) ?? '').join('|');
    const k0 = chave(), r0 = num(d[p + 'rmax']), v = {};
    for (const c of GUARDA) if (d[p + c]) v[c] = d[p + c];
    if (d[p + 'patola'] && !d[p + 'patref']) v.patola = d[p + 'patola'];
    fn(); const k1 = chave(); if (k0 === k1) return;
    let mem = {}; try { const o = JSON.parse(d[p + 'mem']); if (o && typeof o === 'object' && !Array.isArray(o)) mem = o; } catch { }
    if (r0 != null && Object.keys(v).length) { delete mem[k0]; mem[k0] = v; }
    for (const c of [...GUARDA, 'cmin']) delete d[p + c];
    const volta = Object.hasOwn(mem, k1) && mem[k1] || {}, txt = c => typeof volta[c] === 'string' && volta[c];
    for (const c of GUARDA) if (txt(c)) d[p + c] = volta[c];
    if (txt('patola')) { d[p + 'patola'] = volta.patola; delete d[p + 'patref']; }
    else if (d[p + 'patola'] && r0 != null) d[p + 'patref'] ||= dec(r0);
    if (d[p + 'patref'] && num(d[p + 'patref']) === num(d[p + 'rmax'])) delete d[p + 'patref'];
    const l = Object.entries(mem).slice(-40); if (l.length) d[p + 'mem'] = JSON.stringify(Object.fromEntries(l));
  }
  // Leva os raios do mapa para o plano, arredondando para o lado seguro.
  function sincronizar(d) {
    if (!ativo(d)) return null;
    // Passou de um para dois guindastes: o segundo precisa de lugar próprio, senão anda sozinho com o raio.
    if (d.qtd === '2' && (pos(d.g2_x) == null || pos(d.g2_y) == null)) fixar(d);
    const m = layout(d), G = geoDe(m);
    G.g.forEach((q, k) => {
      const p = `g${k + 1}_`, antes = num(d[p + 'rmax']);
      if (antes == null || Math.abs(antes - q.rmax) > .002) {
        const novo = dec(Math.ceil((q.rmax - .002) * 10) / 10);
        if (num(novo) !== antes) mudar(d, k + 1, () => { d[p + 'rmax'] = novo; });
      }
      if (m.fim) {
        const novo = dec(Math.max(.1, Math.floor((q.rmin + .002) * 10) / 10));
        if (d[p + 'rmin'] !== novo) { d[p + 'rmin'] = novo; delete d[p + 'cmin']; }
      }
      else if (num(d[p + 'rmin']) >= num(d[p + 'rmax'])) delete d[p + 'rmin'];
    });
    return G;
  }

  // Posição de um item arrastável: p, f, g1, g2, v0 (ponto do trajeto), o0 (obstáculo).
  const onde = (d, k) => { const m = layout(d), i = +k.slice(1); return k[0] === 'p' ? m.ini : k[0] === 'f' ? m.fim : k[0] === 'g' ? m.g[i - 1] : k[0] === 'v' ? { x: m.via[i][0], y: m.via[i][1] } : m.obst[i]; };
  function por(d, k, x, y) {
    const i = +k.slice(1), X = +x.toFixed(3), Y = +y.toFixed(3);
    if (k[0] === 'v') { const l = via(d); l[i] = [X, Y]; d.via = JSON.stringify(l); }
    else if (k[0] === 'o') { const l = obstaculos(d); Object.assign(l[i], { x: X, y: Y }); d.obst = JSON.stringify(l); }
    else { d[k + '_x'] = txt(X); d[k + '_y'] = txt(Y); }
  }

  // Distância de um ponto à borda de um polígono; negativa dentro dele.
  function doPonto([x, y], P) {
    let perto = Infinity, sep = -Infinity;
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey), t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (y - p[1]) * ey) / l / l));
      perto = Math.min(perto, Math.hypot(x - p[0] - ex * t, y - p[1] - ey * t)); sep = Math.max(sep, ((x - p[0]) * ey - (y - p[1]) * ex) / l);
    });
    return sep > 0 ? perto : -perto;
  }
  // Distância entre dois trechos retos no espaço (pontos [x, y, z]).
  function entreRetas(p1, q1, p2, q2) {
    const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lim = v => Math.max(0, Math.min(1, v));
    const u = sub(q1, p1), v = sub(q2, p2), w = sub(p1, p2), a = dot(u, u), e = dot(v, v), b = dot(u, v), c = dot(u, w), g = dot(v, w), den = a * e - b * b;
    let s = den > 1e-9 ? lim((b * g - c * e) / den) : 0, t = e > 1e-9 ? (b * s + g) / e : 0;
    if (t < 0) { t = 0; s = a > 1e-9 ? lim(-c / a) : 0; } else if (t > 1) { t = 1; s = a > 1e-9 ? lim((b - c) / a) : 0; }
    return Math.hypot(...w.map((x, i) => x + u[i] * s - v[i] * t));
  }
  // Dois guindastes: folga entre lanças, cabos e moitões em cada posição do trajeto, e entre os contrapesos.
  function cruzados(m, r) {
    const [A, B] = r.guindastes, l = [], add = (nome, status, valor, limite, nota) => l.push({ g: 0, nome, status, valor, limite, nota: status === 'ok' ? '' : nota, k: 'mapa' });
    if ([A, B].some(g => !g.lanca || !g.rmax || !g.ponta || g.gancho == null) || r.sobe == null) return [{ g: 0, nome: 'Folga entre as duas lanças', status: 'pendente', valor: '-', limite: '1 m ou mais', nota: 'Informe raio, lança, linga e subida dos dois guindastes.', k: '' }];
    let v = Infinity, oque = '', tras = Infinity, cruza = false;
    for (const p of m.poses) {
      const q = m.g.map((g, k) => {
        const c = r.guindastes[k], [x, y] = m.gancho(p, k), R = Math.hypot(x - g.x, y - g.y), b = Math.atan2(y - g.y, x - g.x), a = Calc.anguloEm(c, R), pe = R - c.lanca * Math.cos(a), z = c.pino + c.lanca * Math.sin(a);
        return { lanca: [[g.x + pe * Math.cos(b), g.y + pe * Math.sin(b), c.pino], [x, y, z]], cabo: [[x, y, z], [x, y, Math.min(z, c.gancho)]], traseira: ret({ x: g.x, y: g.y, a: b }, -c.cauda, 0, -1.4, 1.4) };
      });
      for (const [n, a, b, f] of [['uma lança da outra', q[0].lanca, q[1].lanca, 1], ['a lança 1 do cabo do guindaste 2', q[0].lanca, q[1].cabo, .8], ['a lança 2 do cabo do guindaste 1', q[1].lanca, q[0].cabo, .8], ['um moitão do outro', q[0].cabo, q[1].cabo, .8]]) { const x = entreRetas(...a, ...b) - f; if (x < v) { v = x; oque = n; } }
      const chao = l => l.map(p => [p[0], p[1], 0]); cruza ||= entreRetas(...chao(q[0].lanca), ...chao(q[1].lanca)) < .01;
      if (!A.munck && !B.munck) tras = Math.min(tras, distancia(q[0].traseira, q[1].traseira));
    }
    add('Folga entre as duas lanças', v < 0 ? 'falha' : v < 1 || cruza ? 'atencao' : 'ok', f(Math.floor(v * 10) / 10) + ' m', '1 m ou mais, sem cruzar', `Mais perto: ${oque}. ${v < 0 ? 'Elas se encostam.' : cruza ? 'Vistas de cima, as lanças se cruzam.' : ''} Mude a posição dos guindastes ou dos pontos de içamento.`.replace(/  +/g, ' '));
    if (isFinite(tras)) { const [a, b] = m.g, livre = Math.hypot(a.x - b.x, a.y - b.y) - A.cauda - B.cauda; add('Folga entre os contrapesos', tras < 0 ? 'falha' : livre < 0 ? 'atencao' : 'ok', f(Math.floor(Math.min(tras, Math.max(livre, tras < 0 ? tras : -Infinity)) * 10) / 10) + ' m', 'sem se encontrar ao girar', tras < 0 ? 'Os contrapesos se encontram neste içamento. Afaste os guindastes.' : 'Neste içamento passam livres, mas se encontram se um deles girar mais. Combine o sentido do giro.'); }
    return l;
  }
  const VALA_MIN = 2, VALA_FATOR = 2;
  // Menor distância de guindastes, lança e carga a cada obstáculo, em todo o trajeto.
  function riscos(m, r) {
    return m.obst.map(o => {
      const c = (status, valor, limite, nota = '') => ({ g: 0, nome: o.rot, status, valor, limite, nota, k: `o_${o.i}_c` });
      if (o.falta) return c('pendente', '-', 'medidas do item', o.t === 'rede' && !o.R ? 'Informe a tensão ou a distância exigida.' : 'Preencha as medidas no mapa.');
      // Caminhão sem medida do modelo entra só como aviso: a folga dele não fica negativa.
      const corpo = m.g.map(g => { const v = distancia(g.corpo, o.base); return g.corpoReal ? v : Math.max(0, v); }), base = m.g.map((g, k) => Math.min(distancia(g.base, o.base) - (r.guindastes[k].dorm.c || 140) / 200, corpo[k])), quem = k => m.dois ? `guindaste ${k + 1}` : 'guindaste';
      if (o.t === 'vala') {
        const d = Math.min(...base), min = Math.max(VALA_MIN, VALA_FATOR * o.H), peca = Math.min(...[m.ini, m.fim].filter(Boolean).map(p => distancia(m.peca(p), o.base))), cai = peca < 0, perto = Math.min(d, peca);
        return c(perto < 0 ? 'falha' : perto < min ? 'atencao' : 'ok', f(perto) + ' m', `${f(min)} m ou mais até dormentes e peça apoiada`, cai ? 'A peça está apoiada em cima da vala.' : perto < min ? `Afaste ${peca < d ? 'a peça apoiada' : 'o ' + quem(base.indexOf(d))} ou tenha laudo do solo que permita menos.` : 'Critério: 2 vezes a profundidade e no mínimo 2 m.');
      }
      if (r.sobe == null || !r.alt || r.guindastes.some(g => !g.lanca || !g.rmax)) return c('pendente', '-', 'distância da lança e da carga', r.guindastes.some(g => g.munck) ? 'Informe raio, linga, altura da peça e subida.' : 'Informe lança, raio, altura da peça e subida.');
      // O braço do munck dobra para cima e pode ficar mais alto que a reta até a ponta: na rede, só conta a distância de lado.
      const rede = o.t === 'rede', H = o.H, l = [];
      // Na rede, passar por cima não conta como folga: só vale a distância de lado ou por baixo do cabo.
      const vao = (dxy, z) => rede ? Math.hypot(Math.max(0, dxy), Math.max(0, H - z)) : dxy > 0 || z > H ? Math.hypot(Math.max(0, dxy), Math.max(0, z - H)) : dxy;
      m.g.forEach((g, k) => {
        const q = r.guindastes[k], centro = doPonto([g.x, g.y], o.base);
        if (!rede) { l.push([base[k], `${corpo[k] <= base[k] ? 'caminhão' : 'patolas'} do ${quem(k)}`]); if (H > 1 && !q.munck) l.push([centro - q.cauda, `contrapeso do ${quem(k)} ao girar`]); }
        for (const p of m.poses) {
          const [x, y] = m.gancho(p, k), R = Math.hypot(x - g.x, y - g.y), b = Math.atan2(y - g.y, x - g.x), a = Calc.anguloEm(q, R);
          const n = Math.ceil(q.lanca / PASSO);
          for (let i = 0; i <= n; i++) { const s = q.lanca * i / n, u = R - q.lanca * Math.cos(a) + s * Math.cos(a); l.push([vao(doPonto([g.x + u * Math.cos(b), g.y + u * Math.sin(b)], o.base), rede && q.munck ? H : q.pino + s * Math.sin(a) + (rede ? .5 : -.5)) - Calc.MEIA_LANCA * (rede ? 1 : 0), `${q.munck ? 'braço' : 'lança'} do ${quem(k)}`]); }
        }
      });
      // Obstáculo que serve de apoio à peça (laje, base, carreta): a peça pousa nele, e a folga por cima já é a da subida.
      const fimI = m.poses.length - 1, z = i => i === fimI && m.fim ? r.hdest || 0 : i ? r.sobe : r.hsaida || 0, apoio = !rede && [0, fimI].some(i => z(i) > 0 && Math.abs(z(i) - H) < .1 && distancia(m.peca(m.poses[i]), o.base) < 0);
      m.poses.forEach((p, i) => { const ponta = !i || i === fimI, dxy = distancia(m.peca(p), o.base); if (apoio && dxy < 1 && (ponta || r.sobe >= H + .3 - 1e-9)) return; l.push([vao(dxy, rede ? r.sobe + r.alt : ponta ? z(i) : r.sobe), ponta && !rede ? 'peça apoiada' : 'peça no trajeto']); });
      const [v, oque] = l.reduce((a, b) => b[0] < a[0] ? b : a), onde = `Ponto mais próximo: ${oque}.`;
      if (rede) {
        const giro = Math.min(...m.g.map((g, k) => doPonto([g.x, g.y], o.base) - r.guindastes[k].rmax - Math.max(Calc.MEIA_LANCA, r.sobe + r.alt > H - o.R ? m.longe[k] : 0)));
        return c(v < o.R ? 'falha' : giro < o.R ? 'atencao' : 'ok', f(Math.floor(v * 10) / 10) + ' m', `pelo menos ${f(o.R)} m`, onde + (v < o.R ? ' Afaste ou peça o desligamento.' : giro < o.R ? ' Se a lança girar para o lado da rede, passa do limite: trave o giro.' : ''));
      }
      return c(v < 0 ? 'falha' : v < 1 ? 'atencao' : 'ok', f(Math.floor(v * 10) / 10) + ' m', '1 m ou mais', onde + (v < 0 ? ' Bate no obstáculo.' : ''));
    });
  }
  // Ponto único de cálculo da tela: mapa, contas e obstáculos.
  function analisar(plano) {
    // As contas usam uma cópia sem números impossíveis; o que o mapa muda volta para o plano.
    const d = Faixas.limpar(plano), antes = { ...d }, obs = obstaculos(d);
    if (obs.length && !ativo(d)) fixar(d);
    if (obs.some(o => o.t === 'rede')) d.rede = 'sim';
    const geo = sincronizar(d);
    // Conferência do braço do munck: vale para esta peça, linga e trajeto.
    for (const i of [1, 2]) { const p = `g${i}_`; if (d[p + 'bracook'] === 'sim') { const agora = [p + 'modelo', p + 'rmin', p + 'rmax', p + 'lcomp', p + 'hgancho', 'largura', 'altura', 'comprimento', 'pega', 'sobe'].map(k => String(d[k] || '').replace(/\|/g, '')).join('|'); d[p + 'bracfg'] ||= agora; if (d[p + 'bracfg'] !== agora) d[p + 'bracook'] = 'rever'; } }
    // Dois guindastes sem mapa: confere na posição que o desenho mostra, um de frente para o outro.
    const m0 = layout(d), supor = !geo && m0.dois && [1, 2].every(i => ['rmax', 'bc', 'bl'].every(k => num(d[`g${i}_${k}`]) > 0)) && num(d.d1) > 0 && num(d.d2) > 0 ? geoDe(m0) : null;
    const r = Calc.calcular(d, geo || (supor && { entre: supor.entre, entreCorpo: supor.entreCorpo, g: [], suposto: true })); r.mapa = m0; r.geo = geo;
    for (const i of [1, 2]) if (d[`g${i}_bracook`] === 'rever') d[`g${i}_bracook`] = 'sim';
    if (r.dois && (geo || supor)) r.checks.push(...cruzados(m0, r));
    else if (r.dois) r.checks.push({ g: 0, nome: 'Distância entre os guindastes', status: 'pendente', valor: '-', limite: '1 m ou mais', nota: 'Informe raios, bases e distâncias do centro de gravidade.', k: '' });
    // Carga por patola do fabricante: guarda para que carga, contrapeso e base ela foi digitada.
    for (const g of r.guindastes) { const p = `g${g.i}_`, v = String(d[p + 'patola'] || '').trim(); if (v && g.total && String(d[p + 'patcfg'] || '').split('|')[0] !== v) d[p + 'patcfg'] = [v, Math.round(g.total), ...['contrapeso', 'bc', 'bl'].map(k => num(d[p + k]) ?? '')].join('|'); else if (!v) delete d[p + 'patcfg']; }
    // Destino alto fora de carreta: sem a posição final, ninguém conferiu o caminho até lá.
    if (r.destino === 'base' && r.hdest > 0 && !m0.fim) r.checks.push({ g: 0, nome: 'Posição final no mapa', status: 'pendente', valor: '-', limite: 'marcar', nota: 'A peça vai para uma base alta. Marque no mapa onde ela fica, para conferir raio e folgas até lá.', k: 'mapa' });
    { const bruto = lista(d.obst).length, lidos = obs.length; if (bruto > lidos || !bruto && String(d.obst || '').trim() && d.obst.trim() !== '[]') r.checks.push({ g: 0, nome: 'Itens do mapa', status: 'pendente', valor: '-', limite: 'todos legíveis', nota: 'Há prédio, rede ou vala que não consegui ler neste arquivo. Marque de novo no mapa.', k: 'mapa' }); }
    if (obs.some(o => o.t === 'rede')) for (const c of r.checks) if (c.nome === 'Rede elétrica próxima') c.nota = 'Exige análise pela NR-10 antes de içar.';
    if (geo) r.checks.push(...riscos(r.mapa, r));
    r.checks.push(...Nr18.verificacoes(d, r), ...Faixas.verificacoes(plano)); r.d = d;
    for (const k of new Set([...Object.keys(d), ...Object.keys(antes)])) if (d[k] !== antes[k]) { if (k in d) plano[k] = d[k]; else delete plano[k]; }
    r.veredito = Calc.veredito(r.checks);
    return r;
  }
  raiz.Mapa = { CHAVES, FOTO, OBST, via, obstaculos, mudar, onde, por, riscos, analisar, ativo, layout, geo: geoDe, fixar, soltar, cruzados, aoRaio, sincronizar, distancia, loc, ret, txt };
  if (typeof module !== 'undefined') module.exports = raiz.Mapa;
})(typeof window !== 'undefined' ? window : globalThis);
