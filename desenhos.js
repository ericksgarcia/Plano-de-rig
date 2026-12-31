// Desenhos em SVG: corte, topo e isométrica, em proporção com os dados do plano.
(function (raiz) {
  const Calc = raiz.Calc, { f, rad, PE_LANCA } = Calc;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const limpa = s => String(s ?? '').normalize('NFC').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’′]/g, "'").replace(/″/g, '"').replace(/−/g, '-').replace(/≤\s*/g, 'até ').replace(/≥\s*/g, 'mínimo ').replace(/[•▪●]/g, '-').replace(/…/g, '...').replace(/→/g, '>').replace(/[\s\u200b-\u200f\ufeff\ufe0f]+/g, ' ').replace(/[^\x20-\x7E\xA1-\xFF]/gu, '?');
  const n2 = v => +v.toFixed(2);
  const T = (x, y, s, o = {}) => `<text x="${n2(x)}" y="${n2(y)}" font-family="Helvetica, Arial, sans-serif" font-size="${o.t || 7.5}" fill="${o.c || '#111'}"${o.b ? ' font-weight="bold"' : ''}${o.a ? ` text-anchor="${o.a}"` : ''}>${esc(limpa(s))}</text>`;
  const L = (a, b, c, d, o = {}) => `<line x1="${n2(a)}" y1="${n2(b)}" x2="${n2(c)}" y2="${n2(d)}" stroke="${o.c || '#111'}" stroke-width="${o.w || .6}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
  const R = (x, y, w, h, o = {}) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${o.f || 'none'}" stroke="${o.c || '#111'}" stroke-width="${o.w ?? .6}"/>`;
  const C = (x, y, r, o = {}) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${o.f || 'none'}" stroke="${o.c || '#111'}" stroke-width="${o.w ?? .6}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
  const P = (pts, o = {}) => `<polygon points="${pts.map(p => n2(p[0]) + ',' + n2(p[1])).join(' ')}" fill="${o.f || 'none'}" stroke="${o.c || '#111'}" stroke-width="${o.w ?? .6}"/>`;
  const AM = '#f5c400', CZ = '#d8d8d4';
  const cota = (x1, x2, y, s) => L(x1, y, x2, y) + L(x1, y - 3, x1, y + 3) + L(x2, y - 3, x2, y + 3) + T((x1 + x2) / 2, y - 3, s, { a: 'middle' });
  const falta = (x, y, w, h) => T(x + w / 2, y + h / 2, 'Desenho disponível após informar lança, raio, base de apoio e peça', { a: 'middle', c: '#666' });
  const pronto = r => r.larg && r.alt && r.comp && r.sobe != null && r.guindastes.every(g => g.angulo && g.rmax && g.lanca && g.bc && g.bl && g.ponta) && (!r.dois || r.d1 && r.d2);


  const VI = '#9fb9c4', PR = '#2b2b2b', AE = '#d9ab00', AC = '#ffe14d';
  // Peça vista de frente (largura x altura), conforme o tipo.
  function peca(r, x, base, e) {
    const w = r.larg * e, h = r.alt * e, y = base - h, o = { f: '#fff', w: 1.2 };
    if (r.forma === 'cilindro') return `<ellipse cx="${n2(x)}" cy="${n2(y + h / 2)}" rx="${n2(w / 2)}" ry="${n2(h / 2)}" fill="#fff" stroke="#111" stroke-width="1.2"/>`;
    if (r.forma !== 'rodas') return R(x - w / 2, y, w, h, o) + L(x - w / 2, y, x + w / 2, base, { c: '#bbb' }) + L(x + w / 2, y, x - w / 2, base, { c: '#bbb' });
    const ro = Math.min(h * .4, 1.4 * e), lr = w * .2;
    return R(x - w * .3, base - h * .62, w * .6, h * .45, o) + R(x - w * .24, y, w * .48, h * .4, { f: VI, w: 1.2 }) + L(x, y, x, y + h * .4) +
      R(x - w / 2, base - ro, lr, ro, { f: PR }) + R(x + w / 2 - lr, base - ro, lr, ro, { f: PR }) + R(x - w / 2 + lr, base - ro * .6, w - 2 * lr, h * .06, { f: '#777' });
  }

  const nomeG = (r, g) => (g.munck ? 'Munck' : 'Guindaste') + (r.dois ? ' ' + g.i : '');
  // Braço do munck: coluna, cotovelo e ponta. A dobra é ilustrativa; alcance e altura da ponta são os do plano.
  const cotovelo = (raio, zp) => [raio * .42, Math.max(PE_LANCA, zp) + Math.min(2.2, raio * .22 + .4)];

  // Vista lateral em escala. final=true mostra a peça já no destino.
  function corte(r, X, Y, W, H, final) {
    if (!pronto(r)) return falta(X, Y, W, H);
    // Peça girada em relação à lança: no corte aparece a largura vista daquele lado.
    { const m = r.mapa, o = m?.ini, H = o && m.gancho(o, 0); if (H && r.larg && r.comp) { const t = o.a - Math.atan2(H[1] - m.g[0].y, H[0] - m.g[0].x); if (Math.abs(Math.sin(t)) > .02) r = { ...r, larg: Math.abs(Math.cos(t)) * r.larg + Math.abs(Math.sin(t)) * r.comp, larg0: r.larg }; } }
    const [a, b] = r.guindastes, h = a.rmax, z = final ? r.hdest || 0 : r.sobe;
    const fr = g => g.munck ? 4 : g.bc + 1, x0 = -fr(a), x1 = b ? h + b.rmax + fr(b) : h + Math.max(r.larg, 3) + 1;
    const top = Math.max(...r.guindastes.map(g => g.munck ? cotovelo(g.rmax, g.ponta)[1] : g.ponta), r.sobe + r.alt) + 1.5;
    const e = Math.min(W / (x1 - x0), (H - 24) / top), ox = X + (W - e * (x1 - x0)) / 2, chao = Y + H - 22;
    const px = x => ox + (x - x0) * e, py = y => chao - y * e;
    let s = R(X, chao, W, 4, { f: CZ, c: CZ }) + L(X, chao, X + W, chao, { w: 1 });
    if (final) { // apoio visto de frente: carreta ou base
      const la = Math.max(2.6, r.larg);
      if (r.destino === 'carreta') { const t = Math.min(.35, r.hdest * .3), rd = (r.hdest - t) * e; for (const q of [-1.25, .75]) s += R(px(h + q), chao - rd, .5 * e, rd, { f: PR }); s += R(px(h - .75), chao - rd * .6, 1.5 * e, .12 * e, { f: '#777' }) + R(px(h - la / 2), py(r.hdest), la * e, t * e, { f: '#8b9aa3' }); }
      else s += R(px(h - la / 2), py(r.hdest), la * e, r.hdest * e, { f: CZ });
    }
    s += peca(r, px(h), py(z), e);
    r.guindastes.forEach((g, k) => {
      const c = k ? h + b.rmax : 0, d = k ? -1 : 1, q = x => px(c + d * x), tr = Math.max(6.3, g.bc + .6), m = g.munck ? 1 : g.bc / 2, X = g.munck ? v => -3.1 + (v + 1.72) / 2.77 * (tr + 3.1) : v => v * m;
      const caixa = (xa, xb, ya, yb, o) => { const u = q(xa), n = q(xb); return R(Math.min(u, n), py(yb), Math.abs(n - u), (yb - ya) * e, o); }, du = r.mapa?.g[k]?.du || 0;
      const poli = (ps, o) => P(ps.map(t => [q(t[0]), py(t[1])]), o);
      // Chassi, cabine de estrada e rodas
      s += caixa(X(-1.4), X(1.05), 1.05, 1.65, { f: AM }) + poli([[X(-1.4), .7], [X(-1.72), .7], [X(-1.72), 1.7], [X(-1.62), 2.7], [X(-1.32), 2.7], [X(-1.32), 1.05], [X(-1.4), 1.05]], { f: AM }) + poli([[X(-1.68), 1.75], [X(-1.6), 2.5], [X(-1.42), 2.5], [X(-1.42), 1.75]], { f: VI });
      for (const w of [-1.32, -.72, .28, .7]) s += C(q(X(w)), py(.55), .55 * e, { f: PR }) + C(q(X(w)), py(.55), .25 * e, { f: CZ });
      for (const w of [du - g.bc / 2, du + g.bc / 2]) s += caixa(w - .1, w + .1, .35, 1.35, { f: '#ddd' }) + caixa(w - .3, w + .3, .2, .35, { f: '#555' }) + caixa(w - .7, w + .7, 0, .2, { f: '#a8865a' });
      // Superestrutura, contrapeso e cabine de operação
      if (g.munck) s += caixa(-.35, .35, 1.65, PE_LANCA, { f: '#555' }) + caixa(.6, tr, 1.65, 1.95, { f: '#8b9aa3' });
      else s += caixa(-.9, .9, 1.65, 1.9, { f: '#555' }) + caixa(-2.6, 1.2, 1.9, 2.35, { f: AM }) + caixa(-3, -1.7, 1.9, 3.05, { f: PR });
      const co = Math.cos(rad(g.angulo)), se = Math.sin(rad(g.angulo)), pe = g.rmax - g.lanca * co;
      const ax = (t, v = 0) => [pe + g.lanca * t * co - se * v, g.pino + g.lanca * t * se + co * v];
      const cil = ax(Math.min(.3, 5 / g.lanca), -.3), A = [q(pe), py(g.pino)], B = [q(g.rmax), py(g.ponta)];
      if (g.munck) {
        const k0 = [0, PE_LANCA], k1 = cotovelo(g.rmax, g.ponta), k2 = [g.rmax, g.ponta], vara = (u, v, t, o) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]), a = -(v[1] - u[1]) / l * t, b = (v[0] - u[0]) / l * t; return poli([[u[0] + a, u[1] + b], [v[0] + a, v[1] + b], [v[0] - a, v[1] - b], [u[0] - a, u[1] - b]], o); };
        s += vara(k0, k1, .26, { f: AM, w: .8 }) + vara(k1, k2, .17, { f: AE, w: .8 }) + C(q(k1[0]), py(k1[1]), .3 * e, { f: PR }) + C(q(0), py(PE_LANCA), .3 * e, { f: PR }) + C(B[0], B[1], .16 * e, { f: PR });
      } else {
      s += L(q(1.05), py(2.2), q(cil[0]), py(cil[1]), { w: Math.max(1.5, .28 * e), c: '#777' });
      s += poli([[pe - .5, 1.9], [pe + .5, 1.9], [pe + .25, 2.75], [pe - .25, 2.75]], { f: AE });
      const sec = [[.42, 1, .24], [.3, .8, .3], [.18, .6, .37], [-.03, .42, .45]];
      for (const [t0, t1, v] of sec) s += poli([ax(t0, v), ax(t1, v), ax(t1, -v), ax(t0, -v)], { f: AM, w: .8 }) + poli([ax(t0, 0), ax(t1, 0), ax(t1, -v), ax(t0, -v)], { f: AE, w: .3 });
      s += C(B[0], B[1], .32 * e, { f: PR });
      s += poli([[.35, 1.9], [1.55, 1.9], [1.55, 2.7], [1.2, 3.35], [.35, 3.35]], { f: AM }) + poli([[.75, 2.35], [1.48, 2.35], [1.48, 2.7], [1.15, 3.25], [.75, 3.25]], { f: VI });
      }
      const la = .45 * e, meio = [(A[0] + B[0]) / 2 - d * (la + 12), (A[1] + B[1]) / 2];
      if (!g.munck) s += T(meio[0], meio[1], 'L ' + f(g.lanca) + ' m', { a: k ? 'start' : 'end', b: 1 }) + T(meio[0], meio[1] + 10, f(g.angulo) + '°' + (g.anguloEst ? ' (est.)' : ''), { a: k ? 'start' : 'end' });
      if (g.gancho != null) {
        // Com dois guindastes os ganchos se projetam no mesmo ponto; o pequeno deslocamento separa as linhas.
        const gx = px(h) + (r.dois ? (k ? 3 : -3) : 0), gy = py(g.gancho - r.sobe + z), v = Math.max(...Calc.pegas(g, r.larg0 || r.larg, r.comp).map(p => p[0] || p[1])) * e, py2 = py(z + r.pega);
        s += L(B[0], B[1], gx, gy - 9, { w: .9 }) + P([[gx - 3, gy - 10], [gx + 3, gy - 10], [gx + 3, gy - 4], [gx, gy], [gx - 3, gy - 4]], { f: AM, w: .9 }) + L(gx, gy, gx - v, py2, { w: .9 }) + L(gx, gy, gx + v, py2, { w: .9 }) + C(gx - v, py2, 1.6, { f: '#111' }) + C(gx + v, py2, 1.6, { f: '#111' });
      }
      s += cota(Math.min(q(0), q(g.rmax)), Math.max(q(0), q(g.rmax)), chao + 16, 'R ' + f(g.rmax) + ' m');
      s += T(q(X(-1.72)), py(3.5), nomeG(r, g), { a: k ? 'end' : 'start', b: 1 });
    });
    if (z > 0) { const x = px(h + r.larg / 2) + 7; s += L(x, chao, x, py(z)) + L(x - 3, chao, x + 3, chao) + L(x - 3, py(z), x + 3, py(z)) + T(x + 4, (chao + py(z)) / 2 + 3, f(z) + ' m'); }
    return s;
  }

  // Vista isométrica: x para a direita, y para a frente, z para cima. Pintura de trás para a frente.
  // Quem olha está na direção (1, 1, 1): só entram as faces viradas para lá.
  function iso(r, X, Y, W, H) {
    if (!pronto(r)) return falta(X, Y, W, H);
    const m = r.mapa, { loc, ret } = Mapa, fundo = o => o.x + o.y;
    const desenha = pj => {
      const face = (ps, c, w = .5) => P(ps.map(p => pj(...p)), { f: c, w });
      const linha = (p, q, o) => { const [m, n] = pj(...p), [u, v] = pj(...q); return L(m, n, u, v, o); };
      // Caixa apoiada em qualquer direção: o = { x, y, a }, medidas u (ao longo de a) e v (de lado).
      const cx = (o, u0, u1, v0, v1, z0, z1, [t, dir, esq]) => {
        const q = ret(o, u0, u1, v0, v1), c = Math.cos(o.a), s = Math.sin(o.a);
        const lados = [[0, 1, s, -c], [1, 2, c, s], [2, 3, -s, c], [3, 0, -c, -s]].filter(l => l[2] + l[3] > 1e-6).sort((p, k) => fundo({ x: p[2], y: p[3] }) - fundo({ x: k[2], y: k[3] }));
        return lados.map(([i, j, nx, ny]) => face([[...q[i], z0], [...q[j], z0], [...q[j], z1], [...q[i], z1]], nx > ny ? dir : esq)).join('') + face(q.map(p => [...p, z1]), t);
      };
      const prof = (o, u, v) => { const [x, y] = loc(o, u, v); return x + y; };
      const ordem = l => l.sort((p, q) => p[0] - q[0]).map(p => p[1]).join('');
      const N = 40, arco = fn => Array.from({ length: N }, (_, i) => fn(Math.cos(i / N * 2 * Math.PI), Math.sin(i / N * 2 * Math.PI)));
      // Rodas em pé: rodaU gira ao longo de u; rodaV, ao longo de v.
      const rodaU = (o, u, v, z, q) => [[q, PR], [q * .45, CZ]].map(([k, c]) => face(arco((a, s) => [...loc(o, u + k * a, v), z + k * s]), c)).join('');
      const rodaV = (o, u, v, z, q) => [[q, PR], [q * .45, CZ]].map(([k, c]) => face(arco((a, s) => [...loc(o, u, v + k * a), z + k * s]), c)).join('');
      const AMs = [AC, AE, AM], ES = ['#666', '#222', '#444'], MA = ['#d9bd90', '#a8865a', '#c2a071'], VS = ['#c9dbe2', '#7f9daa', VI], BR = ['#fff', '#cfcfca', '#e8e8e4'];
      let chao = '', lancas = '', nomes = '', corpos = [];
      const piso = (ps, o) => ps.map((p, i) => { const q = ps[(i + 1) % ps.length]; return linha([...p, 0], [...q, 0], o); }).join('');
      if (m.fim) chao += face(m.peca(m.fim).map(p => [...p, 0]), '#e4e4df', 0) + piso(m.peca(m.fim), { c: '#111', w: 1, d: '5 3' });
      for (const o of m.obst) {
        const w = o.W || 2, c = o.C || (o.t === 'rede' ? 20 : 4), h = o.H || 1;
        if (o.t === 'vala') chao += face(o.base.map(p => [...p, 0]), '#8a7355') + face(ret(o, -w * .3, w * .3, -c * .4, c * .4).map(p => [...p, 0]), '#5d4c37', 0);
        else if (o.t === 'caixa') corpos.push([fundo(o), cx(o, -w / 2, w / 2, -c / 2, c / 2, 0, h, ['#b9c1c4', '#8b969b', '#a2acb0'])]);
        else for (const v of [-c / 2, 0, c / 2]) corpos.push([prof(o, 0, v), linha([...loc(o, 0, v), 0], [...loc(o, 0, v), h + .5], { w: 2.5, c: '#5d4c37' }) + (v < c / 2 ? [-.6, 0, .6].map(u => linha([...loc(o, u, v), h], [...loc(o, u, v + c / 2), h], { w: 1, c: '#b3261e' })).join('') : '')]);
      }
      r.guindastes.forEach((g, k) => {
        const o = m.g[k], [hx, hy] = m.gancho(m.ini, k), raio = Math.hypot(hx - o.x, hy - o.y), h = g.bc / 2, l = g.bl / 2, du = o.du || 0, tr = Math.max(6.3, g.bc + .6), X = g.munck ? v => -3.1 + (v + 1.72) / 2.77 * (tr + 3.1) : v => v * h;
        const t = { x: o.x, y: o.y, a: o.lanca }; // parte que gira com a lança
        const circ = arco((p, q) => pj(o.x + g.rmax * p, o.y + g.rmax * q, 0));
        circ.forEach((p, i) => { if (i % 2) { const n = circ[(i + 1) % N]; chao += L(p[0], p[1], n[0], n[1], { c: '#777' }); } });
        const la = -Math.sin(o.a) + Math.cos(o.a) >= 0 ? 1 : -1, meio = fundo(o), apoios = [], alto = [];
        for (const u of [du - h, du + h]) for (const s of [-1, 1]) {
          apoios.push([prof(o, u, s * l), cx(o, u - .7, u + .7, s * l - .4, s * l + .4, 0, .2, MA) + cx(o, u - .15, u + .15, s * l - .15, s * l + .15, .2, 1.3, BR)]);
          apoios.push([prof(o, u, s * (l + 1.25) / 2) - .01, cx(o, u - .16, u + .16, Math.min(s * l, s * 1.25), Math.max(s * l, s * 1.25), 1.05, 1.35, AMs)]);
        }
        alto.push([prof(o, -h * .2, 0), cx(o, X(-1.4), X(1.05), -1.25, 1.25, 1, 1.6, AMs)]);
        alto.push([prof(o, X(-1.56), 0), cx(o, X(-1.72), X(-1.4), -1.25, 1.25, .6, 1.7, AMs) + cx(o, X(-1.7), X(-1.42), -1.2, 1.2, 1.7, 2.6, VS)]);
        const rodas = [-1.32, -.72, .28, .7].map(w => rodaU(o, X(w), la * 1.25, .55, .55)).join('');
        const tor = g.munck ? ordem([[prof(t, 0, 0), cx(o, -.35, .35, -.35, .35, 1.6, PE_LANCA, ES)], [prof(o, h * .8, 0) - 99, cx(o, .6, tr, -1.25, 1.25, 1.6, 1.95, ['#b9c1c4', '#8b969b', '#a2acb0'])]]) : ordem([[prof(t, -2.35, 0), cx(t, -3, -1.7, -1.25, 1.25, 1.7, 3, ES)], [prof(t, -.2, 0), cx(t, -1.7, 1.2, -1.1, 1.1, 1.7, 2.3, AMs)], [prof(t, .95, .8), cx(t, .35, 1.55, .35, 1.25, 1.7, 3.3, VS)]]);
        const [tx, ty] = pj(o.x, o.y, 0), baixo = Math.max(...o.base.map(p => pj(...p, 0)[1])) + 16;
        corpos.push([meio, ordem(apoios.filter(p => p[0] < meio)) + ordem(alto) + rodas + ordem(apoios.filter(p => p[0] >= meio)) + tor]);
        { const n = nomeG(r, g), y = Math.max(baixo, ty), l = n.length * 5 + 8; nomes += R(tx - l / 2, y - 9, l, 12.5, { f: '#fff', w: .6 }) + T(tx, y, n, { b: 1, t: 9, a: 'middle' }); }
        // Lança: prisma telescópico no raio em que a peça é pega.
        const an = Calc.anguloEm(g, raio), co = Math.cos(an), se = Math.sin(an), pe = raio - g.lanca * co, ponta = g.pino + g.lanca * se;
        const cd = Math.cos(t.a), sd = Math.sin(t.a), sn = -se * (cd + sd) + co > 0 ? 1 : -1, sv = cd - sd > 0 ? 1 : -1;
        const pt = (f, v, n) => [...loc(t, pe + g.lanca * f * co - se * n, v), g.pino + g.lanca * f * se + co * n];
        if (g.munck) {
          const [cu, cz] = cotovelo(raio, g.ponta), p0 = [o.x, o.y, PE_LANCA], p1 = [...loc(t, cu, 0), cz], p2 = [hx, hy, g.ponta];
          for (const [p, q, w] of [[p0, p1, 9], [p1, p2, 7]]) lancas += linha(p, q, { w }) + linha(p, q, { w: w - 2, c: AM });
        } else lancas += linha([...loc(t, 1, 0), 2.3], pt(Math.min(.3, 5 / g.lanca), 0, -.3), { w: 3, c: '#777' });
        if (!g.munck) for (const [t0, t1, v] of [[.42, 1, .24], [.3, .8, .3], [.18, .6, .37], [-.03, .42, .45]]) {
          lancas += face([pt(t0, -v, sn * v), pt(t1, -v, sn * v), pt(t1, v, sn * v), pt(t0, v, sn * v)], sn > 0 ? AC : AE) + face([pt(t0, sv * v, -v), pt(t1, sv * v, -v), pt(t1, sv * v, v), pt(t0, sv * v, v)], AM);
        }
        const G = [hx, hy, g.gancho ?? r.sobe + r.alt + 2], z = r.sobe + (r.pega ?? r.alt);
        lancas += linha([hx, hy, g.munck ? g.ponta : ponta], G, { w: 1 });
        for (const [i, j] of Calc.pegas(g, r.larg, r.comp)) lancas += linha(G, [...loc(m.ini, i, m.hy[k] + j), z], { w: 1 });
        { const [p, q] = pj(...G); lancas += P([[p - 3.5, q - 7], [p + 3.5, q - 7], [p + 3.5, q], [p, q + 4], [p - 3.5, q]], { f: AM, w: 1 }); }
      });
      // Peça, com sombra no piso
      const o = m.ini, w = r.larg, c = r.comp, al = r.alt, z0 = r.sobe, v0 = m.my - c / 2, lu = Math.cos(o.a) + Math.sin(o.a) >= 0 ? 1 : -1, lv = Math.cos(o.a) - Math.sin(o.a) >= 0 ? 1 : -1;
      chao += face(m.peca(o).map(p => [...p, 0]), '#c4c4be', 0);
      let pe = '';
      if (r.forma === 'cilindro') {
        const cil = v => arco((p, s) => [...loc(o, w / 2 * p, v), z0 + al / 2 + al / 2 * s]).map(p => pj(...p)), fr = cil(m.my + lv * c / 2);
        pe = P(casco([...cil(m.my - lv * c / 2), ...fr]), { f: '#cfcfca', w: 1 }) + P(fr, { f: '#fff', w: 1 });
      } else if (r.forma === 'rodas') {
        const q = Math.min(al * .2, c * .09), b = (u0, u1, t0, t1, a0, a1, co) => cx(o, w * u0, w * u1, v0 + c * t0, v0 + c * t1, z0 + al * a0, z0 + al * a1, co);
        pe = b(-.3, .3, 0, 1, .3, .52, BR) + ordem([[prof(o, 0, v0 + c * .17), b(-.28, .28, 0, .34, .52, .72, BR)], [prof(o, 0, v0 + c * .44), b(-.26, .26, .34, .54, .52, 1, VS)]]) +
          ordem([.12, .3, .86].map(t => [prof(o, 0, v0 + c * t), cx(o, Math.min(lu * w * .3, lu * w * .48), Math.max(lu * w * .3, lu * w * .48), v0 + c * t - q * .7, v0 + c * t + q * .7, z0 + q * .3, z0 + q * 1.7, ES) + rodaV(o, lu * w / 2, v0 + c * t, z0 + q, q)]));
      } else pe = cx(o, -w / 2, w / 2, v0, v0 + c, z0, z0 + al, BR);
      corpos.push([prof(o, 0, m.my), pe]);
      return chao + ordem(corpos) + lancas + nomes;
    };
    let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9;
    const base = (x, y, z) => [(x - y) * .866, (x + y) * .5 - z];
    desenha((x, y, z) => { const [p, q] = base(x, y, z); i0 = Math.min(i0, p); i1 = Math.max(i1, p); j0 = Math.min(j0, q); j1 = Math.max(j1, q); return [p, q]; });
    const e = Math.min((W - 10) / (i1 - i0), (H - 28) / (j1 - j0)), dx = X + (W - e * (i1 - i0)) / 2, dy = Y + 8 + (H - 28 - e * (j1 - j0)) / 2;
    return desenha((x, y, z) => { const [p, q] = base(x, y, z); return [dx + (p - i0) * e, dy + (q - j0) * e]; });
  }
  // Contorno convexo (cadeia monótona).
  function casco(ps) {
    ps = ps.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const meia = l => { const o = []; for (const p of l) { while (o.length > 1) { const [a, b] = o.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; o.pop(); } o.push(p); } o.pop(); return o; };
    return [...meia(ps), ...meia(ps.slice().reverse())];
  }

  // Raio a isolar: até o canto mais distante da peça no raio máximo.
  const isola = (r, g) => g.isola;
  const imagem = (ft, w) => `<image href="${ft.href}" x="${n2(w.ox + (ft.x - ft.w / 2) * w.e)}" y="${n2(w.oy + (ft.y - ft.h / 2) * w.e)}" width="${n2(ft.w * w.e)}" height="${n2(ft.h * w.e)}" preserveAspectRatio="none"/>`;
  // Janela do mapa: tudo o que importa, com folga em volta para arrastar.
  function janela(r, X, Y, W, H, folga, raios) {
    const m = r.mapa, ps = [...m.peca(m.ini), ...(m.fim ? m.peca(m.fim) : []), ...m.poses.map(p => [p.x, p.y]), ...m.obst.flatMap(o => o.base)];
    m.g.forEach((g, k) => { const R = Math.max(g.bc * .8 + Math.abs(g.du || 0), raios ? isola(r, r.guindastes[k]) || 0 : 0); ps.push(...g.base, [g.x - R, g.y - R], [g.x + R, g.y + R]); });
    let x0 = Math.min(...ps.map(p => p[0])) - folga, x1 = Math.max(...ps.map(p => p[0])) + folga, y0 = Math.min(...ps.map(p => p[1])) - folga, y1 = Math.max(...ps.map(p => p[1])) + folga;
    const e = Math.min(W / (x1 - x0), H / (y1 - y0));
    return { e, ox: X + W / 2 - e * (x0 + x1) / 2, oy: Y + H / 2 - e * (y0 + y1) / 2 };
  }
  // Vista de topo em escala. op.mapa = janela da versão que se arrasta, com grade, zona permitida e rótulos maiores.
  function topo(r, X, Y, W, H, op = {}) {
    const mv = op.mapa; if (!mv && !pronto(r)) return falta(X, Y, W, H);
    const m = r.mapa, { loc, ret } = Mapa, t = op.t || 7.5, { e, ox, oy } = mv || janela(r, X, Y, W, H, .8, true);
    const px = x => ox + x * e, py = y => oy + y * e, pj = p => [px(p[0]), py(p[1])], poli = (ps, o) => P(ps.map(pj), o);
    const ln = (p, q, o) => L(px(p[0]), py(p[1]), px(q[0]), py(q[1]), o);
    const rot = (x, y, s, c = '#111') => { const l = s.length * t * .54 + 10; return R(x - l / 2, y - t * .95, l, t * 1.5, { f: '#fff', c, w: 1 }) + T(x, y + t * .15, s, { a: 'middle', b: 1, t, c }); };
    // Corta a figura na borda do quadro: a faixa da rede não pode cobrir o carimbo.
    const x0q = (X - ox) / e, x1q = (X + W - ox) / e, y0q = (Y - oy) / e, y1q = (Y + H - oy) / e;
    const apara = ps => mv ? ps : [[0, x0q, 1], [0, x1q, -1], [1, y0q, 1], [1, y1q, -1]].reduce((l, [i, v, d]) => { const n = []; l.forEach((p, k) => { const q = l[(k + 1) % l.length], a = (p[i] - v) * d >= 0, b = (q[i] - v) * d >= 0; if (a) n.push(p); if (a !== b && (l.length > 2 || k === 0)) { const t = (v - p[i]) / (q[i] - p[i]); n.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }); return n; }, ps);
    let s = '', tag = '';
    if (mv) {
      const passo = e > 14 ? 1 : 5, x0 = Math.ceil((X - ox) / e / passo) * passo, y0 = Math.ceil((Y - oy) / e / passo) * passo;
      for (let x = x0; px(x) <= X + W; x += passo) s += L(px(x), Y, px(x), Y + H, { c: '#c9c9c4', w: .7 });
      for (let y = y0; py(y) <= Y + H; y += passo) s += L(X, py(y), X + W, py(y), { c: '#c9c9c4', w: .7 });
      for (const o of m.obst) if (o.faixa) s += poli(o.faixa, { f: '#f1cdc9', w: 0 });
      r.guindastes.forEach((g, k) => { if (g.rPermitido) s += `<circle cx="${n2(px(m.g[k].x))}" cy="${n2(py(m.g[k].y))}" r="${n2(g.rPermitido * e)}" fill="#fff" fill-opacity=".5" stroke="#111" stroke-width="1"/>`; });
    }
    if (!mv && m.foto) { const id = `fc${Math.round(X)}-${Math.round(W)}`; s += `<defs><clipPath id="${id}"><rect x="${n2(X)}" y="${n2(Y)}" width="${n2(W)}" height="${n2(H)}"/></clipPath></defs><g clip-path="url(#${id})">${imagem(m.foto, { e, ox, oy })}</g>`; }
    if (!mv) for (const o of m.obst) if (o.faixa) s += poli(apara(o.faixa), { f: '#f1cdc9', w: 0 });
    for (const o of m.obst) {
      const ruim = r.checks.some(c => c.k === `o_${o.i}_c` && c.status === 'falha'), [x, y] = [px(o.x), py(o.y)], med = o.falta ? '' : o.t === 'vala' ? `, ${f(o.H)} m de fundo` : `, ${f(o.H)} m de altura`;
      if (o.t === 'rede') { const a = apara([loc(o, 0, -(o.C || 20) / 2), loc(o, 0, (o.C || 20) / 2)]); if (a.length > 1) s += ln(a[0], a[1], { c: '#b3261e', w: 2.5, d: '10 4' }); }
      else s += poli(o.base, { f: o.t === 'vala' ? '#b59b78' : '#a2acb0', c: ruim ? '#b3261e' : '#111', w: ruim ? 2 : 1 });
      tag += rot(x, y, o.rot + (mv ? '' : med), ruim ? '#b3261e' : '#111');
    }
    if (m.fim) {
      s += poli(m.peca(m.fim), { f: '#ecece8', w: 0 });
      m.peca(m.fim).forEach((p, i, l) => { s += ln(p, l[(i + 1) % 4], { d: '5 3', w: 1.2 }); });
      m.poses.slice(1).forEach((p, i) => { s += ln([m.poses[i].x, m.poses[i].y], [p.x, p.y], { d: '2 3', w: 1.4 }); });
      if (mv) m.via.forEach(([x, y], i) => { tag += C(px(x), py(y), t * .75, { f: '#111' }) + T(px(x), py(y) + t * .3, i + 1, { a: 'middle', c: '#fff', b: 1, t: t * .85 }); });
      const [x, y] = loc(m.fim, 0, m.my); tag += mv ? rot(px(x), py(y) + t * 2.2, 'Final') : T(px(x), Math.max(...m.peca(m.fim).map(p => py(p[1]))) + 10, 'Posição final', { a: 'middle', b: 1 });
    }
    s += poli(m.peca(m.ini), { f: '#fff', w: 1.4 });
    r.guindastes.forEach((g, k) => {
      const o = m.g[k], h = o.bc / 2, l = o.bl / 2, H1 = m.gancho(m.ini, k), raio = Math.hypot(H1[0] - o.x, H1[1] - o.y), torre = { x: o.x, y: o.y, a: o.lanca }, mal = g.pior > r.limite || g.tab && g.rmax && !g.cmax;
      if (g.rmax) s += C(px(o.x), py(o.y), g.rmax * e, { d: '4 3', c: '#666' }) + (mv ? '' : C(px(o.x), py(o.y), isola(r, g) * e, { d: '7 4', c: '#b3261e', w: 1 }));
      const cb = (u0, u1, v0, v1, c) => poli(ret(o, u0, u1, v0, v1), { f: c, w: .8 });
      for (const u of [o.du - h, o.du + h]) { s += cb(u - .15, u + .15, -l, l, '#111'); for (const v of [-l, l]) s += cb(u - .7, u + .7, v - .4, v + .4, '#c9ab80'); }
      const real = g.munck ? null : raiz.Modelos.achar(o.modelo);
      if (real) { const w = real.larg / 2, a = real.frente, b = real.tras; for (const x of real.eixos) for (const v of [-1, 1]) s += cb(x - real.pneu / 2, x + real.pneu / 2, v * (w - .4), v * (w + .03), '#333'); s += cb(a, b, -w + .12, w - .12, AM); if (real.tipo !== 'rt') s += cb(a, a + 2, -w, w, '#fff') + cb(a + .1, a + .45, -w + .2, w - .2, VI); }
      else if (g.munck) { const tr = Math.max(6.3, g.bc + .6); s += cb(-3.1, tr, -1.25, 1.25, AM) + cb(-3.1, -1.7, -1.25, 1.25, '#fff') + cb(-3, -2.7, -1.05, 1.05, VI) + cb(.6, tr, -1.25, 1.25, '#a2acb0'); }
      else s += cb(-h * 1.45, h * 1.05, -1.3, 1.3, AM) + cb(-h * 1.45, -h * .95, -1.3, 1.3, '#fff') + cb(-h * 1.4, -h * 1.25, -1.1, 1.1, VI);
      s += (g.munck ? '' : poli(ret(torre, -2.6, -1.4, -1.2, 1.2), { f: '#333' })) + C(px(o.x), py(o.y), 1.2 * e, { f: '#333' });
      if (m.fim) s += ln([o.x, o.y], m.gancho(m.fim, k), { d: '6 4', w: 1.2, c: '#555' });
      s += poli(ret(torre, -1, raio, -.35, .35), { f: mal && mv ? '#e2776f' : AM, w: .9 }) + C(px(H1[0]), py(H1[1]), mv ? 4 : 2.5, { f: '#111' });
      if (mv) {
        const [a, b] = loc(torre, raio * .55, 0);
        tag += rot(px(a), py(b), f(Math.ceil((raio - .002) * 10) / 10) + ' m', mal ? '#b3261e' : '#111');
        const [q, w] = pj([o.x, o.y]), fora = Math.max(...o.base.map(p => py(p[1])));
        tag += rot(q, Math.min(fora + t * 1.4, Y + H - t), nomeG(r, g) + (g.pior ? ': ' + f(g.pior) + '%' : ''), mal ? '#b3261e' : '#111');
      } else {
        const alto = Math.min(...o.base.map(p => py(p[1]))) - .9 * e - 4;
        tag += T(px(o.x), alto, nomeG(r, g) + ' - R ' + (m.fim ? f(g.rmin) + ' a ' : '') + f(g.rmax) + ' m', { a: 'middle', b: 1 });
      }
    });
    // Peça num ponto escolhido do trajeto.
    if (mv && op.sim) {
      m.g.forEach((g, k) => { const p = m.gancho(op.sim, k); s += ln([g.x, g.y], p, { w: 5, c: '#1f6feb' }); });
      s += `<polygon points="${m.peca(op.sim).map(p => pj(p).map(n2).join()).join(' ')}" fill="#1f6feb" fill-opacity=".35" stroke="#1f6feb" stroke-width="2"/>`;
    }
    const cx = px(m.ini.x), cy = py(m.ini.y);
    s += C(cx, cy, 4, { f: '#fff' }) + L(cx - 6, cy, cx + 6, cy) + L(cx, cy - 6, cx, cy + 6) + T(cx + 8, cy + 3, 'CG', { b: 1, t });
    if (mv) { const u = e > 14 ? 1 : 5; tag += L(X + 12, Y + 12, X + 12 + u * e, Y + 12, { w: 3 }) + T(X + 12, Y + 16 + t, u + ' m', { t }); }
    return s + tag;
  }

  // Diagrama de alcance: raio x altura, um arco por lança da tabela. Traço grosso onde a carga cabe no limite.
  function alcance(r, X, Y, W, H, d) {
    const n = r.guindastes.length;
    return r.guindastes.map((g, k) => umAlcance(g, r, d, X + k * (W / n) + (k ? 10 : 0), Y, W / n - (n > 1 ? 10 : 0), H)).join('');
  }
  function umAlcance(g, r, d, X, Y, W, H) {
    const p = `g${g.i}_`, nome = nomeG(r, g), t = W > 600 ? 9 : 8;
    if (!g.lanca || !g.rmax || !g.ponta || !r.alt || r.sobe == null) return T(X + W / 2, Y + H / 2, `${nome}: informe ${g.munck ? 'raio, linga' : 'lança, raio'} e peça para ver o alcance`, { a: 'middle', c: '#666', t: 9 });
    const ls = g.munck ? [] : [...new Set([...Calc.lancas(d[p + 'tabela']), g.lanca])].sort((a, b) => a - b), pe = g.pino, rec = g.recuo;
    const arcos = ls.map(l => {
      const tb = Calc.lerTabela(d[p + 'tabela'], d[p + 'tabun'] === 't' ? 't' : 'kg', l), pts = tb?.pts || [];
      const serve = g.total && r.limite ? pts.filter(q => g.total / q[1] * 100 <= r.limite) : [];
      return { l, r0: pts[0]?.[0], r1: pts.at(-1)?.[0], serve: serve.length ? serve.at(-1)[0] : null };
    });
    const rm = Math.max(g.rmax + (r.larg || 0), ...arcos.map(a => a.r1 || 0)) * 1.06, atras = Math.max(1.5, rec + .3), zm = Math.max(g.ponta, r.sobe + r.alt, g.munck ? Math.max(g.hgancho || 0, cotovelo(g.rmax, g.ponta)[1]) : 0, ...arcos.map(a => pe + a.l)) * 1.05;
    const e = Math.min((W - 40) / (rm + atras), (H - 62) / zm), xl = X + 30 + Math.max(0, (W - 40 - (rm + atras) * e) / 2), x0 = xl + atras * e, y0 = Y + H - 26, px = v => x0 + v * e, py = z => y0 - z * e, passo = [1, 2, 5, 10, 20].find(q => q * e >= 22) || 50;
    let s = T(X, Y + 10, nome + (g.munck ? '' : `: ${f(g.total, 0)} kg, limite de ${f(r.limite)}%`), { b: 1, t: t + 1 }) + T(X, Y + 22, g.munck ? 'Dobra dos braços ilustrativa. Confira no diagrama do fabricante.' : 'Traço grosso: raio em que a carga cabe no limite. Número: lança, em metros.', { t, c: '#555' });
    for (let v = 0; v <= rm; v += passo) s += L(px(v), y0, px(v), py(zm), { c: '#c2c2bc', w: .5 }) + T(px(v), y0 + 11, v, { a: 'middle', t: t - 1 });
    for (let z = 0; z <= zm; z += passo) s += L(xl, py(z), px(rm), py(z), { c: z ? '#c2c2bc' : '#111', w: z ? .5 : 1 }) + T(xl - 4, py(z) + 3, z, { a: 'end', t: t - 1 });
    s += T(px(rm), y0 + 21, 'Raio, m', { a: 'end', t: t - 1 }) + T(xl - 26, py(zm) - 5, 'Altura, m', { t: t - 1 });
    const arco = (l, a, b, o) => { b = Math.min(b, l * .999 - rec); if (!(b > a)) return ''; const q = [], N = 40; for (let i = 0; i <= N; i++) { const x = a + (b - a) * i / N; q.push([px(x), py(pe + Math.sqrt(l * l - (x + rec) ** 2))]); } return `<polyline points="${q.map(v => n2(v[0]) + ',' + n2(v[1])).join(' ')}" fill="none" stroke="${o.c}" stroke-width="${o.w}"/>`; };
    let baixo = Infinity;
    for (const a of arcos.slice().reverse()) {
      const at = Math.abs(a.l - g.lanca) < .051;
      if (a.r0) s += arco(a.l, a.r0, a.r1, { c: at ? '#777' : '#b5b5ae', w: at ? 1.4 : .8 }) + (a.serve ? arco(a.l, a.r0, a.serve, { c: at ? '#111' : '#8a8a83', w: at ? 4 : 2.4 }) : '');
      const u = a.r0 || 0, y = py(pe + Math.sqrt(Math.max(0, a.l * a.l - (u + rec) ** 2)));
      if (a.r0 && (at || baixo === Infinity || y - baixo > t)) { s += T(px(u) - 4, y + 3, f(a.l), { a: 'end', b: at, t: t - .5 }); baixo = y; }
    }
    // Este içamento
    const zp = r.sobe, topoY = py(r.sobe + r.alt);
    s += R(px(g.rmax - r.larg / 2), topoY, r.larg * e, r.alt * e, { f: '#fff', w: 1.2 }) + L(px(g.rmax), topoY + 1, px(g.rmax), topoY + 1);
    if (g.gancho != null) { const h = Math.max(...Calc.pegas(g, r.larg, r.comp).map(p => p[0])) * e; for (const q of [-h, h]) s += L(px(g.rmax), py(g.gancho), px(g.rmax) + q, py(zp + (r.pega ?? r.alt)), { w: .9 }); s += L(px(g.rmax), py(g.ponta), px(g.rmax), py(g.gancho), { w: .9 }) + C(px(g.rmax), py(g.gancho), 2.6, { f: AM, w: 1 }); }
    if (g.munck) {
      const [u, z] = cotovelo(g.rmax, g.ponta);
      for (const [a, b, c, h, w] of [[0, pe, u, z, 7], [u, z, g.rmax, g.ponta, 5]]) s += L(px(a), py(b), px(c), py(h), { w }) + L(px(a), py(b), px(c), py(h), { w: w - 2, c: AM });
      if (g.hgancho) s += L(px(0), py(g.hgancho), px(rm), py(g.hgancho), { d: '6 4', c: '#8a5a00', w: 1 }) + T(px(rm), py(g.hgancho) - 4, `Altura máxima do gancho a ${f(g.rmax)} m: ${f(g.hgancho)} m`, { a: 'end', c: '#8a5a00', b: 1, t });
    } else { const u = g.rmax - g.lanca * Math.cos(rad(g.angulo)); s += L(px(u), py(pe), px(g.rmax), py(g.ponta), { w: 6 }) + L(px(u), py(pe), px(g.rmax), py(g.ponta), { w: 4, c: AM }); }
    s += R(px(0) - 1.2 * e, py(pe), 2.4 * e, pe * e, { f: '#555' }) + L(px(g.rmax), y0, px(g.rmax), y0 - 6, { w: 2 });
    return s;
  }
  raiz.Desenhos = { alcance, imagem, isola, T, L, R, C, P, limpa, esc, AM, CZ, cota, pronto, falta, corte, topo, iso, janela };
})(window);
