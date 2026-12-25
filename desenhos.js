// Desenhos em SVG: corte, topo e isométrica, em proporção com os dados do plano.
(function (raiz) {
  const { f, rad, PE_LANCA } = raiz.Calc;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const limpa = s => String(s ?? '').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x20-\xFF]/g, '');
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

  // Vista lateral em escala. final=true mostra a peça já no destino.
  function corte(r, X, Y, W, H, final) {
    if (!pronto(r)) return falta(X, Y, W, H);
    const [a, b] = r.guindastes, h = a.rmax, z = final ? r.hdest : r.sobe;
    const x0 = -a.bc - 1, x1 = b ? h + b.rmax + b.bc + 1 : h + Math.max(r.larg, 3) + 1;
    const top = Math.max(...r.guindastes.map(g => g.ponta), r.sobe + r.alt) + 1.5;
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
      const c = k ? h + b.rmax : 0, d = k ? -1 : 1, q = x => px(c + d * x), m = g.bc / 2;
      const caixa = (xa, xb, ya, yb, o) => { const u = q(xa), n = q(xb); return R(Math.min(u, n), py(yb), Math.abs(n - u), (yb - ya) * e, o); };
      const poli = (ps, o) => P(ps.map(t => [q(t[0]), py(t[1])]), o);
      // Chassi, cabine de estrada e rodas
      s += caixa(-m * 1.4, m * 1.05, 1.05, 1.65, { f: AM }) + poli([[-m * 1.4, .7], [-m * 1.72, .7], [-m * 1.72, 1.7], [-m * 1.62, 2.7], [-m * 1.32, 2.7], [-m * 1.32, 1.05], [-m * 1.4, 1.05]], { f: AM }) + poli([[-m * 1.68, 1.75], [-m * 1.6, 2.5], [-m * 1.42, 2.5], [-m * 1.42, 1.75]], { f: VI });
      for (const w of [-1.32, -.72, .28, .7]) s += C(q(w * m), py(.55), .55 * e, { f: PR }) + C(q(w * m), py(.55), .25 * e, { f: CZ });
      for (const w of [-m, m]) s += caixa(w - .1, w + .1, .35, 1.35, { f: '#ddd' }) + caixa(w - .3, w + .3, .2, .35, { f: '#555' }) + caixa(w - .7, w + .7, 0, .2, { f: '#a8865a' });
      // Superestrutura, contrapeso e cabine de operação
      s += caixa(-.9, .9, 1.65, 1.9, { f: '#555' }) + caixa(-2.6, 1.2, 1.9, 2.35, { f: AM }) + caixa(-3, -1.7, 1.9, 3.05, { f: PR });
      const co = Math.cos(rad(g.angulo)), se = Math.sin(rad(g.angulo)), pe = g.rmax - g.lanca * co;
      const ax = (t, v = 0) => [pe + g.lanca * t * co - se * v, PE_LANCA + g.lanca * t * se + co * v];
      const cil = ax(Math.min(.3, 5 / g.lanca), -.3), A = [q(pe), py(PE_LANCA)], B = [q(g.rmax), py(g.ponta)];
      s += L(q(1.05), py(2.2), q(cil[0]), py(cil[1]), { w: Math.max(1.5, .28 * e), c: '#777' });
      s += poli([[pe - .5, 1.9], [pe + .5, 1.9], [pe + .25, 2.75], [pe - .25, 2.75]], { f: AE });
      const sec = [[.42, 1, .24], [.3, .8, .3], [.18, .6, .37], [-.03, .42, .45]];
      for (const [t0, t1, v] of sec) s += poli([ax(t0, v), ax(t1, v), ax(t1, -v), ax(t0, -v)], { f: AM, w: .8 }) + poli([ax(t0, 0), ax(t1, 0), ax(t1, -v), ax(t0, -v)], { f: AE, w: .3 });
      s += C(B[0], B[1], .32 * e, { f: PR });
      s += poli([[.35, 1.9], [1.55, 1.9], [1.55, 2.7], [1.2, 3.35], [.35, 3.35]], { f: AM }) + poli([[.75, 2.35], [1.48, 2.35], [1.48, 2.7], [1.15, 3.25], [.75, 3.25]], { f: VI });
      const la = .45 * e, meio = [(A[0] + B[0]) / 2 - d * (la + 12), (A[1] + B[1]) / 2];
      s += T(meio[0], meio[1], 'L ' + f(g.lanca) + ' m', { a: k ? 'start' : 'end', b: 1 }) + T(meio[0], meio[1] + 10, f(g.angulo) + '°' + (g.anguloEst ? ' (est.)' : ''), { a: k ? 'start' : 'end' });
      if (g.gancho != null) {
        // Com dois guindastes os ganchos se projetam no mesmo ponto; o pequeno deslocamento separa as linhas.
        const gx = px(h) + (r.dois ? (k ? 3 : -3) : 0), gy = py(g.gancho - r.sobe + z), v = Math.min(g.vao || 0, r.larg) / 2 * e, py2 = py(z + r.pega);
        s += L(B[0], B[1], gx, gy - 9, { w: .9 }) + P([[gx - 3, gy - 10], [gx + 3, gy - 10], [gx + 3, gy - 4], [gx, gy], [gx - 3, gy - 4]], { f: AM, w: .9 }) + L(gx, gy, gx - v, py2, { w: .9 }) + L(gx, gy, gx + v, py2, { w: .9 }) + C(gx - v, py2, 1.6, { f: '#111' }) + C(gx + v, py2, 1.6, { f: '#111' });
      }
      s += cota(Math.min(q(0), q(g.rmax)), Math.max(q(0), q(g.rmax)), chao + 16, 'R ' + f(g.rmax) + ' m');
      s += T(q(-m * 1.72), py(3.5), r.dois ? 'Guindaste ' + g.i : 'Guindaste', { a: k ? 'end' : 'start', b: 1 });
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
        const o = m.g[k], [hx, hy] = m.gancho(m.ini, k), raio = Math.hypot(hx - o.x, hy - o.y), h = g.bc / 2, l = g.bl / 2;
        const t = { x: o.x, y: o.y, a: o.lanca }; // parte que gira com a lança
        const circ = arco((p, q) => pj(o.x + g.rmax * p, o.y + g.rmax * q, 0));
        circ.forEach((p, i) => { if (i % 2) { const n = circ[(i + 1) % N]; chao += L(p[0], p[1], n[0], n[1], { c: '#777' }); } });
        const la = -Math.sin(o.a) + Math.cos(o.a) >= 0 ? 1 : -1, meio = fundo(o), apoios = [], alto = [];
        for (const u of [-h, h]) for (const s of [-1, 1]) {
          apoios.push([prof(o, u, s * l), cx(o, u - .7, u + .7, s * l - .4, s * l + .4, 0, .2, MA) + cx(o, u - .15, u + .15, s * l - .15, s * l + .15, .2, 1.3, BR)]);
          apoios.push([prof(o, u, s * (l + 1.25) / 2) - .01, cx(o, u - .16, u + .16, Math.min(s * l, s * 1.25), Math.max(s * l, s * 1.25), 1.05, 1.35, AMs)]);
        }
        alto.push([prof(o, -h * .2, 0), cx(o, -h * 1.4, h * 1.05, -1.25, 1.25, 1, 1.6, AMs)]);
        alto.push([prof(o, -h * 1.56, 0), cx(o, -h * 1.72, -h * 1.4, -1.25, 1.25, .6, 1.7, AMs) + cx(o, -h * 1.7, -h * 1.42, -1.2, 1.2, 1.7, 2.6, VS)]);
        const rodas = [-1.32, -.72, .28, .7].map(w => rodaU(o, w * h, la * 1.25, .55, .55)).join('');
        const tor = ordem([[prof(t, -2.35, 0), cx(t, -3, -1.7, -1.25, 1.25, 1.7, 3, ES)], [prof(t, -.2, 0), cx(t, -1.7, 1.2, -1.1, 1.1, 1.7, 2.3, AMs)], [prof(t, .95, .8), cx(t, .35, 1.55, .35, 1.25, 1.7, 3.3, VS)]]);
        const [tx, ty] = pj(o.x, o.y, 0), baixo = Math.max(...o.base.map(p => pj(...p, 0)[1])) + 16;
        corpos.push([meio, ordem(apoios.filter(p => p[0] < meio)) + ordem(alto) + rodas + ordem(apoios.filter(p => p[0] >= meio)) + tor]);
        { const n = r.dois ? 'Guindaste ' + g.i : 'Guindaste', y = Math.max(baixo, ty), l = n.length * 5 + 8; nomes += R(tx - l / 2, y - 9, l, 12.5, { f: '#fff', w: .6 }) + T(tx, y, n, { b: 1, t: 9, a: 'middle' }); }
        // Lança: prisma telescópico no raio em que a peça é pega.
        const an = Math.abs(raio - g.rmax) < .11 || raio >= g.lanca ? rad(g.angulo) : Math.acos(raio / g.lanca), co = Math.cos(an), se = Math.sin(an), pe = raio - g.lanca * co, ponta = PE_LANCA + g.lanca * se;
        const cd = Math.cos(t.a), sd = Math.sin(t.a), sn = -se * (cd + sd) + co > 0 ? 1 : -1, sv = cd - sd > 0 ? 1 : -1;
        const pt = (f, v, n) => [...loc(t, pe + g.lanca * f * co - se * n, v), PE_LANCA + g.lanca * f * se + co * n];
        lancas += linha([...loc(t, 1, 0), 2.3], pt(Math.min(.3, 5 / g.lanca), 0, -.3), { w: 3, c: '#777' });
        for (const [t0, t1, v] of [[.42, 1, .24], [.3, .8, .3], [.18, .6, .37], [-.03, .42, .45]]) {
          lancas += face([pt(t0, -v, sn * v), pt(t1, -v, sn * v), pt(t1, v, sn * v), pt(t0, v, sn * v)], sn > 0 ? AC : AE) + face([pt(t0, sv * v, -v), pt(t1, sv * v, -v), pt(t1, sv * v, v), pt(t0, sv * v, v)], AM);
        }
        const G = [hx, hy, g.gancho ?? r.sobe + r.alt + 2], v = Math.min(g.vao || 0, r.larg) / 2, z = r.sobe + (r.pega ?? r.alt);
        lancas += linha([hx, hy, ponta], G, { w: 1 });
        for (const [i, j] of g.pernas > 2 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : g.pernas === 1 ? [[0, 0]] : [[-1, 0], [1, 0]]) lancas += linha(G, [...loc(m.ini, v * i, m.hy[k] + (g.pernas > 2 ? Math.min(v, r.comp / 2) : 0) * j), z], { w: 1 });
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

  // Janela do mapa: tudo o que importa, com folga em volta para arrastar.
  function janela(r, X, Y, W, H, folga, raios) {
    const m = r.mapa, ps = [...m.peca(m.ini), ...(m.fim ? m.peca(m.fim) : []), ...m.poses.map(p => [p.x, p.y]), ...m.obst.flatMap(o => o.base)];
    m.g.forEach((g, k) => { const R = Math.max(g.bc * .8, raios ? r.guindastes[k].rmax : 0); ps.push(...g.base, [g.x - R, g.y - R], [g.x + R, g.y + R]); });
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
    let s = '', tag = '';
    if (mv) {
      const passo = e > 14 ? 1 : 5, x0 = Math.ceil((X - ox) / e / passo) * passo, y0 = Math.ceil((Y - oy) / e / passo) * passo;
      for (let x = x0; px(x) <= X + W; x += passo) s += L(px(x), Y, px(x), Y + H, { c: '#c9c9c4', w: .7 });
      for (let y = y0; py(y) <= Y + H; y += passo) s += L(X, py(y), X + W, py(y), { c: '#c9c9c4', w: .7 });
      for (const o of m.obst) if (o.faixa) s += poli(o.faixa, { f: '#f1cdc9', w: 0 });
      r.guindastes.forEach((g, k) => { if (g.rPermitido) s += `<circle cx="${n2(px(m.g[k].x))}" cy="${n2(py(m.g[k].y))}" r="${n2(g.rPermitido * e)}" fill="#fff" fill-opacity=".5" stroke="#111" stroke-width="1"/>`; });
    }
    if (!mv) for (const o of m.obst) if (o.faixa) s += poli(o.faixa, { f: '#f1cdc9', w: 0 });
    for (const o of m.obst) {
      const ruim = r.checks.some(c => c.k === `o_${o.i}_c` && c.status === 'falha'), [x, y] = [px(o.x), py(o.y)], med = o.falta ? '' : o.t === 'vala' ? `, ${f(o.H)} m de fundo` : `, ${f(o.H)} m de altura`;
      if (o.t === 'rede') { s += ln(loc(o, 0, -(o.C || 20) / 2), loc(o, 0, (o.C || 20) / 2), { c: '#b3261e', w: 2.5, d: '10 4' }); }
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
      if (g.rmax) s += C(px(o.x), py(o.y), g.rmax * e, { d: '4 3', c: '#666' });
      const cb = (u0, u1, v0, v1, c) => poli(ret(o, u0, u1, v0, v1), { f: c, w: .8 });
      for (const u of [-h, h]) { s += cb(u - .15, u + .15, -l, l, '#111'); for (const v of [-l, l]) s += cb(u - .7, u + .7, v - .4, v + .4, '#c9ab80'); }
      s += cb(-h * 1.45, h * 1.05, -1.3, 1.3, AM) + cb(-h * 1.45, -h * .95, -1.3, 1.3, '#fff') + cb(-h * 1.4, -h * 1.25, -1.1, 1.1, VI);
      s += poli(ret(torre, -2.6, -1.4, -1.2, 1.2), { f: '#333' }) + C(px(o.x), py(o.y), 1.2 * e, { f: '#333' });
      if (m.fim) s += ln([o.x, o.y], m.gancho(m.fim, k), { d: '6 4', w: 1.2, c: '#555' });
      s += poli(ret(torre, -1, raio, -.35, .35), { f: mal && mv ? '#e2776f' : AM, w: .9 }) + C(px(H1[0]), py(H1[1]), mv ? 4 : 2.5, { f: '#111' });
      if (mv) {
        const [a, b] = loc(torre, raio * .55, 0);
        tag += rot(px(a), py(b), f(Math.ceil((raio - .002) * 10) / 10) + ' m', mal ? '#b3261e' : '#111');
        const [q, w] = pj([o.x, o.y]), fora = Math.max(...o.base.map(p => py(p[1])));
        tag += rot(q, Math.min(fora + t * 1.4, Y + H - t), (r.dois ? 'Guindaste ' + g.i : 'Guindaste') + (g.pior ? ': ' + f(g.pior) + '%' : ''), mal ? '#b3261e' : '#111');
      } else {
        const alto = Math.min(...o.base.map(p => py(p[1]))) - .9 * e - 4;
        tag += T(px(o.x), alto, (r.dois ? 'Guindaste ' + g.i : 'Guindaste') + ' - R ' + (m.fim ? f(g.rmin) + ' a ' : '') + f(g.rmax) + ' m', { a: 'middle', b: 1 });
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

  raiz.Desenhos = { T, L, R, C, P, limpa, esc, AM, CZ, cota, pronto, falta, corte, topo, iso, janela };
})(window);
