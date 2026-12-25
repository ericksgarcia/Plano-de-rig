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
  function iso(r, X, Y, W, H) {
    if (!pronto(r)) return falta(X, Y, W, H);
    const [a, b] = r.guindastes, h = a.rmax, ya = b ? -r.d1 : 0, yb = r.d2, my = b ? (yb + ya) / 2 : 0;
    const desenha = pj => {
      const face = (ps, c, w = .5) => P(ps.map(p => pj(...p)), { f: c, w });
      const linha = (p, q, o) => { const [m, n] = pj(...p), [u, v] = pj(...q); return L(m, n, u, v, o); };
      const cx = (x, y, z, dx, dy, dz, [t, dir, esq]) => face([[x, y + dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], esq) + face([[x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x + dx, y, z + dz]], dir) + face([[x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], t);
      const N = 40, arco = fn => Array.from({ length: N }, (_, i) => fn(Math.cos(i / N * 2 * Math.PI), Math.sin(i / N * 2 * Math.PI)));
      const rodaY = (x, y, z, q) => face(arco((c, s) => [x + q * c, y, z + q * s]), PR) + face(arco((c, s) => [x + q * .45 * c, y, z + q * .45 * s]), CZ);
      const rodaX = (x, y, z, q) => face(arco((c, s) => [x, y + q * c, z + q * s]), PR) + face(arco((c, s) => [x, y + q * .45 * c, z + q * .45 * s]), CZ);
      const AMs = [AC, AE, AM], ES = ['#666', '#222', '#444'], MA = ['#d9bd90', '#a8865a', '#c2a071'], VS = ['#c9dbe2', '#7f9daa', VI], BR = ['#fff', '#cfcfca', '#e8e8e4'], CI = ['#bbb', '#777', '#999'];
      let chao = '', lancas = '', corpos = [];
      r.guindastes.forEach((g, k) => {
        const c = k ? h + b.rmax : 0, d = k ? -1 : 1, y = k ? yb : ya, m = g.bc / 2, l = g.bl / 2, X_ = u => c + d * u;
        const bx = (u0, u1, v0, v1, z0, z1, co) => cx(Math.min(X_(u0), X_(u1)), y + v0, z0, Math.abs(u1 - u0), v1 - v0, z1 - z0, co);
        const circ = arco((p, q) => pj(c + g.rmax * p, y + g.rmax * q, 0));
        circ.forEach((p, i) => { if (i % 2) { const n = circ[(i + 1) % N]; chao += L(p[0], p[1], n[0], n[1], { c: '#777' }); } });
        const patas = v => [-m, m].sort((p, q) => X_(p) - X_(q)).map(u => bx(u - .7, u + .7, v - .4, v + .4, 0, .2, MA) + bx(u - .15, u + .15, v - .15, v + .15, .2, 1.3, BR)).join('');
        const vigas = (v0, v1) => [-m, m].sort((p, q) => X_(p) - X_(q)).map(u => bx(u - .16, u + .16, v0, v1, 1.05, 1.35, AMs)).join('');
        // Partes superiores ordenadas de trás para a frente em x.
        const sobe = [[-m * 1.4, m * 1.05, bx(-m * 1.4, m * 1.05, -1.25, 1.25, 1, 1.6, AMs)]];
        const cab = bx(-m * 1.72, -m * 1.4, -1.25, 1.25, .6, 1.7, AMs) + bx(-m * 1.7, -m * 1.42, -1.2, 1.2, 1.7, 2.6, VS);
        const tor = [[-2.35, bx(-3, -1.7, -1.25, 1.25, 1.7, 3, ES)], [-.2, bx(-1.7, 1.2, -1.1, 1.1, 1.7, 2.3, AMs)], [.95, bx(.35, 1.55, .35, 1.25, 1.7, 3.3, VS)]].sort((p, q) => X_(p[0]) - X_(q[0])).map(p => p[1]).join('');
        const rodas = [-1.32, -.72, .28, .7].map(w => rodaY(X_(w * m), y + 1.25, .55, .55)).join('');
        const chassi = d > 0 ? cab + sobe[0][2] : sobe[0][2] + cab;
        corpos.push([c + y, patas(-l) + vigas(-l, -1.25) + chassi + rodas + vigas(1.25, l) + patas(l) + tor + (([p, q]) => T(p, q, r.dois ? 'Guindaste ' + g.i : g.i ? 'Guindaste' : '', { b: 1, t: 9, a: 'middle' }))(pj(c, y + l + 1.6, 0))]);
        // Lança: prisma telescópico com a face voltada para quem olha.
        const co = Math.cos(rad(g.angulo)), se = Math.sin(rad(g.angulo)), pe = g.rmax - g.lanca * co, sn = -se * d + co > 0 ? 1 : -1;
        const pt = (t, v, n) => [X_(pe + g.lanca * t * co - se * n), y + v, PE_LANCA + g.lanca * t * se + co * n];
        lancas += linha([X_(1), y, 2.3], pt(Math.min(.3, 5 / g.lanca), 0, -.3), { w: 3, c: '#777' });
        for (const [t0, t1, v] of [[.42, 1, .24], [.3, .8, .3], [.18, .6, .37], [-.03, .42, .45]]) {
          lancas += face([pt(t0, -v, sn * v), pt(t1, -v, sn * v), pt(t1, v, sn * v), pt(t0, v, sn * v)], sn > 0 ? AC : AE) + face([pt(t0, v, -v), pt(t1, v, -v), pt(t1, v, v), pt(t0, v, v)], AM);
        }
        const pc = b ? (k ? yb : ya) : 0, G = [h, pc, g.gancho ?? r.sobe + r.alt + 2], v = Math.min(g.vao || 0, r.larg) / 2, z = r.sobe + (r.pega ?? r.alt);
        lancas += linha([h, y, g.ponta], G, { w: 1 });
        for (const [i, j] of g.pernas > 2 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : g.pernas === 1 ? [[0, 0]] : [[-1, 0], [1, 0]]) lancas += linha(G, [h + v * i, pc + (g.pernas > 2 ? Math.min(v, r.comp / 2) : 0) * j, z], { w: 1 });
        { const [p, q] = pj(...G); lancas += P([[p - 3.5, q - 7], [p + 3.5, q - 7], [p + 3.5, q], [p, q + 4], [p - 3.5, q]], { f: AM, w: 1 }); }
      });
      // Peça, com sombra no piso
      const x0 = h - r.larg / 2, y0 = my - r.comp / 2, z0 = r.sobe, wl = r.larg, c = r.comp, al = r.alt;
      chao += face([[x0, y0, 0], [x0 + wl, y0, 0], [x0 + wl, y0 + c, 0], [x0, y0 + c, 0]], '#c4c4be', 0);
      let pe = '';
      if (r.forma === 'cilindro') {
        const cil = y => arco((p, s) => [h + wl / 2 * p, y, z0 + al / 2 + al / 2 * s]), t = cil(y0).map(p => pj(...p)), fr = cil(y0 + c).map(p => pj(...p));
        pe = P(casco([...t, ...fr]), { f: '#cfcfca', w: 1 }) + P(fr, { f: '#fff', w: 1 });
      } else if (r.forma === 'rodas') {
        const q = Math.min(al * .2, c * .09);
        pe = cx(x0 + wl * .2, y0, z0 + al * .3, wl * .6, c, al * .22, BR) + cx(x0 + wl * .22, y0, z0 + al * .52, wl * .56, c * .34, al * .2, BR) + cx(x0 + wl * .24, y0 + c * .34, z0 + al * .52, wl * .52, c * .2, al * .48, VS) + [.12, .3, .86].map(t => cx(x0 + wl * .8, y0 + c * t - q * .7, z0 + q * .3, wl * .18, q * 1.4, q * 1.4, ES) + rodaX(x0 + wl, y0 + c * t, z0 + q, q)).join('');
      } else pe = cx(x0, y0, z0, wl, c, al, BR);
      corpos.push([h + my, pe]);
      return chao + corpos.sort((p, q) => p[0] - q[0]).map(p => p[1]).join('') + lancas;
    };
    let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9;
    const base = (x, y, z) => [(x - y) * .866, (x + y) * .5 - z];
    desenha((x, y, z) => { const [p, q] = base(x, y, z); i0 = Math.min(i0, p); i1 = Math.max(i1, p); j0 = Math.min(j0, q); j1 = Math.max(j1, q); return [p, q]; });
    const e = Math.min((W - 10) / (i1 - i0), (H - 20) / (j1 - j0)), dx = X + (W - e * (i1 - i0)) / 2, dy = Y + 8 + (H - 20 - e * (j1 - j0)) / 2;
    return desenha((x, y, z) => { const [p, q] = base(x, y, z); return [dx + (p - i0) * e, dy + (q - j0) * e]; });
  }
  // Contorno convexo (cadeia monótona).
  function casco(ps) {
    ps = ps.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const meia = l => { const o = []; for (const p of l) { while (o.length > 1) { const [a, b] = o.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; o.pop(); } o.push(p); } o.pop(); return o; };
    return [...meia(ps), ...meia(ps.slice().reverse())];
  }

  // Vista de topo em escala.
  function topo(r, X, Y, W, H) {
    if (!pronto(r)) return falta(X, Y, W, H);
    const [a, b] = r.guindastes, h = a.rmax, ya = b ? -r.d1 : 0, yb = r.d2;
    const tras = g => Math.max(g.rmax, g.bc * .8);
    const x0 = -tras(a) - .5, x1 = b ? h + b.rmax + tras(b) + .5 : h + r.larg + 1;
    const my = b ? (yb + ya) / 2 : 0;
    const y0 = Math.min(ya - a.rmax, b ? yb - b.rmax : 0, my - r.comp / 2) - .8, y1 = Math.max(ya + a.rmax, b ? yb + b.rmax : 0, my + r.comp / 2) + .8;
    const e = Math.min(W / (x1 - x0), H / (y1 - y0)), ox = X + (W - e * (x1 - x0)) / 2, oy = Y + (H - e * (y1 - y0)) / 2;
    const px = x => ox + (x - x0) * e, py = y => oy + (y - y0) * e;
    let s = R(px(h - r.larg / 2), py(my - r.comp / 2), r.larg * e, r.comp * e, { f: '#fff', w: 1.2 });
    r.guindastes.forEach((g, k) => {
      const c = k ? h + b.rmax : 0, d = k ? -1 : 1, y = k ? yb : ya, q = x => px(c + d * x);
      const caixa = (xa, xb, a1, b1, o) => R(Math.min(q(xa), q(xb)), py(y + a1), Math.abs(q(xb) - q(xa)), (b1 - a1) * e, o);
      const m = g.bc / 2, l = g.bl / 2;
      s += C(q(0), py(y), g.rmax * e, { d: '4 3', c: '#666' });
      for (const w of [-m, m]) { s += caixa(w - .15, w + .15, -l, l, { f: '#111' }); for (const v of [-l, l]) s += caixa(w - .7, w + .7, v - .4, v + .4, { f: '#c9ab80' }); }
      s += caixa(-m * 1.45, m * 1.05, -1.3, 1.3, { f: AM }) + caixa(-m * 1.45, -m * .95, -1.3, 1.3, { f: '#fff' });
      s += C(q(0), py(y), 1.2 * e, { f: '#333' }) + caixa(-2.6, -1.4, -1.2, 1.2, { f: '#333' });
      s += caixa(-1, g.rmax, -.35, .35, { f: AM, w: .9 }) + C(q(g.rmax), py(y), 2.5, { f: '#111' });
      s += T(q(-m * 1.4), py(y - l - .8), (r.dois ? 'Guindaste ' + g.i : 'Guindaste') + ' - R ' + f(g.rmax) + ' m', { a: k ? 'end' : 'start', b: 1 });
    });
    const cx = px(h), cy = py(0);
    s += C(cx, cy, 4, { f: '#fff' }) + L(cx - 6, cy, cx + 6, cy) + L(cx, cy - 6, cx, cy + 6) + T(cx + 8, cy + 3, 'CG', { b: 1 });
    return s;
  }

  raiz.Desenhos = { T, L, R, C, P, limpa, esc, AM, CZ, cota, pronto, falta, corte, topo, iso };
})(window);
