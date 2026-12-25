// Mapa do içamento: posições em metros (x para a direita, y para baixo) e o que sai delas: raios, folgas e setor da lança.
(function (raiz) {
  const num = t => (raiz.Calc || require('./calc.js')).num(t, false), rad = g => g * Math.PI / 180;
  const CHAVES = ['p_x', 'p_y', 'p_giro', 'f_x', 'f_y', 'f_giro', ...[1, 2].flatMap(i => ['x', 'y', 'giro'].map(k => `g${i}_${k}`))];
  const PASSOS = 24;
  // Posição pode ser negativa, então não usa o leitor de números do formulário.
  const pos = t => { const v = typeof t === 'string' && t.trim() ? Number(t) : NaN; return Math.abs(v) <= 500 ? v : null; };
  const volta = a => Math.atan2(Math.sin(a), Math.cos(a)); // menor giro, entre -180° e 180°
  const loc = (o, u, v) => [o.x + u * Math.cos(o.a) - v * Math.sin(o.a), o.y + u * Math.sin(o.a) + v * Math.cos(o.a)];
  const ret = (o, u0, u1, v0, v1) => [loc(o, u0, v0), loc(o, u1, v0), loc(o, u1, v1), loc(o, u0, v1)];
  const ativo = d => pos(d.g1_x) != null && pos(d.g1_y) != null;

  function layout(d) {
    const dois = d.qtd === '2', p = k => pos(d[k]), n = (k, padrao) => num(d[k]) || padrao;
    const w = n('largura', 2.5), c = n('comprimento', 5), hy = dois ? [-n('d1', c * .3), n('d2', c * .3)] : [0];
    const ini = { x: p('p_x') ?? 0, y: p('p_y') ?? 0, a: rad(p('p_giro') ?? 0) };
    const fim = p('f_x') != null && p('f_y') != null ? { x: p('f_x'), y: p('f_y'), a: rad(p('f_giro') ?? p('p_giro') ?? 0) } : null;
    const m = { dois, w, c, hy, my: dois ? (hy[0] + hy[1]) / 2 : 0, ini, fim, ativo: ativo(d) };
    m.gancho = (pose, k) => loc(pose, 0, hy[k]);
    m.peca = pose => ret(pose, -w / 2, w / 2, m.my - c / 2, m.my + c / 2);
    m.g = hy.map((_, k) => {
      const q = `g${k + 1}_`, [hx, hY] = m.gancho(ini, k), R = n(q + 'rmax', 8), lado = k ? 1 : -1;
      const g = { i: k + 1, x: p(q + 'x') ?? hx + lado * R * Math.cos(ini.a), y: p(q + 'y') ?? hY + lado * R * Math.sin(ini.a), bc: n(q + 'bc', 6), bl: n(q + 'bl', 6) };
      g.lanca = Math.atan2(hY - g.y, hx - g.x);          // direção da lança ao pegar a peça
      g.auto = p(q + 'giro') == null; g.a = g.auto ? g.lanca : rad(p(q + 'giro')); // direção da traseira do caminhão
      g.base = ret(g, -g.bc / 2, g.bc / 2, -g.bl / 2, g.bl / 2);
      return g;
    });
    m.poses = !fim ? [ini] : Array.from({ length: PASSOS + 1 }, (_, i) => {
      const t = i / PASSOS, a = ini.a + volta(fim.a - ini.a) * t;
      if (dois) return { x: ini.x + (fim.x - ini.x) * t, y: ini.y + (fim.y - ini.y) * t, a };
      // Um guindaste: gira a lança pelo lado mais curto, variando o raio aos poucos.
      const g = m.g[0], r0 = Math.hypot(ini.x - g.x, ini.y - g.y), r1 = Math.hypot(fim.x - g.x, fim.y - g.y);
      const b = g.lanca + volta(Math.atan2(fim.y - g.y, fim.x - g.x) - g.lanca) * t, r = r0 + (r1 - r0) * t;
      return { x: g.x + r * Math.cos(b), y: g.y + r * Math.sin(b), a };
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
  function geo(m) {
    const pontas = m.fim ? [m.ini, m.fim] : [m.ini];
    return {
      entre: m.dois ? distancia(m.g[0].base, m.g[1].base) : null,
      g: m.g.map((g, k) => {
        const dist = m.poses.map(p => { const [x, y] = m.gancho(p, k); return Math.hypot(x - g.x, y - g.y); });
        const lim = Math.atan2(g.bl, g.bc), setores = new Set(m.poses.map(p => {
          const [x, y] = m.gancho(p, k), a = Math.abs(volta(Math.atan2(y - g.y, x - g.x) - g.a));
          return a <= lim + 1e-6 ? 'traseira' : a >= Math.PI - lim ? 'frente' : 'lateral';
        }));
        return { rmax: Math.max(...dist), rmin: Math.min(...dist), setores: [...setores], apoiada: Math.min(...pontas.map(p => distancia(g.base, m.peca(p)))),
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
  // Leva os raios do mapa para o plano. Arredonda para o lado seguro e apaga o que só valia no raio antigo.
  function sincronizar(d) {
    if (!ativo(d)) return null;
    const m = layout(d), G = geo(m);
    G.g.forEach((q, k) => {
      const p = `g${k + 1}_`, antes = num(d[p + 'rmax']);
      if (antes == null || Math.abs(antes - q.rmax) > .002) {
        const novo = dec(Math.ceil((q.rmax - .002) * 10) / 10);
        if (num(novo) !== antes) {
          d[p + 'rmax'] = novo;
          for (const c of ['angulo', 'cabo', 'cmax', 'cmin']) delete d[p + c];
          if (d[p + 'patola'] && antes != null) d[p + 'patref'] ||= dec(antes);
        }
      }
      if (m.fim) {
        const novo = dec(Math.max(.1, Math.floor((q.rmin + .002) * 10) / 10));
        if (d[p + 'rmin'] !== novo) { d[p + 'rmin'] = novo; delete d[p + 'cmin']; }
      }
      else if (num(d[p + 'rmin']) >= num(d[p + 'rmax'])) delete d[p + 'rmin'];
      if (d[p + 'patref'] && num(d[p + 'patref']) === num(d[p + 'rmax'])) delete d[p + 'patref'];
    });
    return G;
  }
  raiz.Mapa = { CHAVES, ativo, layout, geo, fixar, soltar, aoRaio, sincronizar, distancia, loc, ret, txt };
  if (typeof module !== 'undefined') module.exports = raiz.Mapa;
})(typeof window !== 'undefined' ? window : globalThis);
