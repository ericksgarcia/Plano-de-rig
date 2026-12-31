// Modelo 3D do içamento em escala real, em metros: sólidos simples montados com as medidas do guindaste. Serve à tela, ao PDF e ao arquivo CAD.
// Saída: x para a direita, y para cima no mapa, z do piso para o alto.
(function (raiz) {
  const Calc = raiz.Calc || require('./calc.js'), Mapa = raiz.Mapa || require('./mapa.js'), Modelos = raiz.Modelos || require('./modelos.js'), Enc = raiz.Encaixe || require('./encaixe.js');
  const { loc, ret } = Mapa, { rad, num } = Calc;
  const PALETA = { l: ['#f5c400', '#f5c400'], g: ['#f2c12e', '#f2c12e'], s: ['#f08a00', '#d3202a'], t: ['#eceae4', '#eceae4'], x: ['#f3c317', '#f3c317'], z: ['#f1f1ee', '#f1f1ee'], n: ['#f5c400', '#f5c400'] };
  const PT = '#24282b', CH = '#5a6166', VD = '#8fb3c2', MD = '#c79a5e', AC = '#c9ced1', CP = '#3a3f43';
  const sub = (a, b) => a.map((v, i) => v - b[i]), uni = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Divide um contorno plano em triângulos (corte de orelhas). Devolve índices, sentido anti-horário.
  function triangulos(ps) {
    const area = ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), id = ps.map((_, i) => i), sai = []; if (area < 0) id.reverse();
    const lado = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let volta = 0; id.length > 3 && volta < 9999; volta++) {
      let achou = false;
      for (let i = 0; i < id.length; i++) {
        const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length]; if (lado(ps[a], ps[b], ps[c]) <= 1e-12) continue;
        if (id.some(k => k !== a && k !== b && k !== c && lado(ps[a], ps[b], ps[k]) >= -1e-12 && lado(ps[b], ps[c], ps[k]) >= -1e-12 && lado(ps[c], ps[a], ps[k]) >= -1e-12)) continue;
        sai.push([a, b, c]); id.splice(i, 1); achou = true; break;
      }
      if (!achou) break;
    }
    if (id.length === 3) sai.push(id); return sai;
  }
  function montar(r, op = {}) {
    const m = r.mapa, pose = op.final && m.fim ? m.fim : m.ini, partes = [], circulos = [], rotulos = [], cotas = [], usados = new Set();
    let camada = 'PISO';
    const poe = (cor, faces) => partes.push({ cor, camada, faces });
    // Sólido entre dois contornos iguais (mesmo número de pontos), com tampas.
    const solido = (cor, a, b, plano) => {
      const n = a.length, tri = triangulos(plano), area = plano.reduce((s, p, i) => { const q = plano[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), fs = [];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; fs.push(area > 0 ? [a[i], a[j], b[j], b[i]] : [a[j], a[i], b[i], b[j]]); }
      const viz = (i, j) => Math.abs(i - j) === 1 || Math.abs(i - j) === n - 1;
      for (const [i, j, k] of tri) { const o = [viz(i, j), viz(j, k), viz(k, i)]; fs.push(Object.assign([b[i], b[j], b[k]], { borda: o }), Object.assign([a[k], a[j], a[i]], { borda: [o[1], o[0], o[2]] })); }
      // Corrige o lado de fora pela posição do centro das faces laterais.
      poe(cor, fora(fs, a, b));
    };
    const fora = (fs, a, b) => { let v = 0; const o = a[0]; for (const q of fs) for (let i = 1; i + 1 < q.length; i++) { const n = vet(sub(q[i], o), sub(q[i + 1], o)), p = sub(q[0], o); v += p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; } return v >= 0 ? fs : fs.map(q => { const w = q.slice().reverse(); if (q.borda) w.borda = [q.borda[1], q.borda[0], q.borda[2]]; return w; }); };
    const P = (o, u, v, z) => { const [x, y] = loc(o, u, v); return [x, -y, z]; };
    const perfil = (o, c, ps, v0, v1) => solido(c, ps.map(p => P(o, p[0], v0, p[1])), ps.map(p => P(o, p[0], v1, p[1])), ps);
    const planta = (o, c, ps, z0, z1) => solido(c, ps.map(p => P(o, p[0], p[1], z0)), ps.map(p => P(o, p[0], p[1], z1)), ps);
    const caixa = (o, c, u0, u1, v0, v1, z0, z1) => perfil(o, c, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], v0, v1);
    const barra = (c, p, q, secao, secao2 = secao) => { // seção em [lado, alto], no eixo p->q
      const d = uni(sub(q, p)), l = Math.abs(d[2]) > .9999 ? [0, 1, 0] : uni([-d[1], d[0], 0]), n = vet(d, l), em = (o, s) => s.map(([a, b]) => o.map((v, i) => v + l[i] * a + n[i] * b));
      solido(c, em(p, secao), em(q, secao2), secao);
    };
    const roda = (r0, n = 16) => Array.from({ length: n }, (_, i) => [r0 * Math.cos(i / n * 2 * Math.PI), r0 * Math.sin(i / n * 2 * Math.PI)]);
    const tubo = (c, p, q, r0, n) => { if (Math.hypot(...sub(q, p)) > 1e-3) barra(c, p, q, roda(r0, n)); };
    const ret4 = (w, z0, z1) => [[-w / 2, z0], [w / 2, z0], [w / 2, z1], [-w / 2, z1]];

    const dormentes = (o, g, u, v, zd) => {
      const dc = (num(op.d?.[`g${g.i}_dcomp`]) || 120) / 200, dl = (num(op.d?.[`g${g.i}_dlarg`]) || 20) / 100, dn = Math.min(12, Math.max(1, Math.round(num(op.d?.[`g${g.i}_dqtd`]) || 4)));
      for (let i = 0; i < dn; i++) caixa(o, MD, u - dl * dn / 2 + i * dl + .008, u - dl * dn / 2 + (i + 1) * dl - .008, v - dc, v + dc, 0, zd);
    };
    function chassi(o, M, g, base) {
      const W = M.larg / 2, rw = M.pneu / 2, hd = M.conves, lp = M.tipo === 'rt' ? Math.min(.75, M.pneu * .4) : .39, [cor] = PALETA[M.cor];
      // Rodas com aro
      for (const u of M.eixos) for (const s of [-1, 1]) { const v = s * (W - lp); tubo(PT, P(o, u, v, rw), P(o, u, s * W, rw), rw, 28); tubo(AC, P(o, u, s * (W - .05), rw), P(o, u, s * (W + .015), rw), rw * .56, 20); tubo(CH, P(o, u, s * W, rw), P(o, u, s * (W + .06), rw), rw * .2, 12); }
      for (const u of M.eixos) tubo(CH, P(o, u, -W + lp, rw), P(o, u, W - lp, rw), .1, 8);
      const R = rw * 1.12, zb = rw * 1.05, topoArco = Math.min(rw + R, hd - .14);
      // Lateral do chassi com arcos dos para-lamas
      const saia = (a, b, z0, z1) => {
        const ps = [[a, z1], [a, z0]]; let fim = a;
        for (const u of M.eixos.filter(u => u > a && u < b)) { const x0 = Math.max(u - R, fim + .02, a + .02), x1 = Math.min(u + R, b - .02); const zz = x => Math.min(topoArco, Math.max(z0, rw + Math.sqrt(Math.max(0, R * R - (x - u) ** 2)))); ps.push([x0, z0]); for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12; ps.push([x, zz(x) + 1e-4]); } ps.push([x1, z0]); fim = x1; }
        ps.push([b, z0], [b, z1]);
        return ps.filter((p, i) => !i || Math.hypot(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]) > 1e-3);
      };
      const cab = M.frente + 2.05;
      if (M.tipo === 'rt') {
        caixa(o, CH, M.frente + .25, M.tras - .2, -W + lp + .1, W - lp - .1, rw * .75, hd - .1);
        for (const s of [-1, 1]) for (const u of M.eixos) { // para-lamas
          const ps = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.02 - 1.04 * i / 10); ps.push([u + R * Math.cos(a), rw + R * Math.sin(a)]); } for (let i = 10; i >= 0; i--) { const a = Math.PI * (1.02 - 1.04 * i / 10); ps.push([u + (R + .07) * Math.cos(a), rw + (R + .07) * Math.sin(a)]); }
          perfil(o, cor, ps, s * (W - lp - .1), s * W);
        }
        for (const [a, b] of [[M.frente, M.frente + .75], [M.tras - .75, M.tras]]) caixa(o, cor, a, b, -W * .82, W * .82, rw * .7, hd - .1);
        const t = M.eixos[1] + .1; caixa(o, cor, t, M.tras, -W + lp + .15, W - lp - .15, hd - .1, hd + .38); // motor
        for (let i = 0; i < 5; i++) caixa(o, PT, M.tras - .02, M.tras + .015, -W * .4, W * .4, hd - .02 + i * .075, hd + .02 + i * .075);
      } else {
        const zc = M.tipo === 'at' ? 2.72 : Math.min(2.75, hd + 1.35), f0 = M.frente;
        caixa(o, CH, f0 + 1.9, M.tras - .15, -.48, .48, rw * .9, hd - .1);
        caixa(o, CH, cab, M.tras, -W, W, hd - .1, hd);
        for (const s of [-1, 1]) { perfil(o, CH, saia(cab, M.tras, zb, hd - .1), s * (W - lp - .02), s * W); caixa(o, '#d8372c', M.tras - .28, M.tras + .02, s * (W - .32), s * (W - .06), zb + .12, zb + .3); }
        // Cabine do motorista
        const pc = [[f0 + .1, .62], [f0, 1.02], [f0 + .04, 1.62], [f0 + .36, zc - .1], [f0 + .5, zc], [f0 + 1.9, zc], [f0 + 2.0, zc - .15], [f0 + 2.0, .95], [f0 + 1.62, .62]];
        const roda1 = M.eixos[0], corta = roda1 - R < f0 + 2.0; // eixo sob a cabine
        const pcab = corta ? [...pc.slice(0, 7), [f0 + 2.0, topoArco + .05], [Math.max(f0 + .7, roda1 - R), topoArco + .05], [Math.max(f0 + .7, roda1 - R), .62]] : pc;
        perfil(o, cor, pcab, -W, W);
        caixa(o, PT, f0 - .05, f0 + .2, -W, W, .58, .9); // para-choque
        for (const s of [-1, 1]) {
          caixa(o, '#fff7d6', f0 - .07, f0, s * (W - .42), s * (W - .1), .95, 1.13);
          perfil(o, VD, [[f0 + .3, 1.68], [f0 + .55, zc - .22], [f0 + 1.32, zc - .22], [f0 + 1.32, 1.68]], s * W, s * (W + .015));
          perfil(o, VD, [[f0 + 1.42, 1.9], [f0 + 1.42, zc - .22], [f0 + 1.82, zc - .22], [f0 + 1.82, 1.9]], s * W, s * (W + .015));
          caixa(o, PT, f0 + .12, f0 + .24, s * (W + .04), s * (W + .24), 1.75, 2.2); // retrovisor
        }
        { const a = [f0 + .062, 1.68], b = [f0 + .34, zc - .16], d = uni([b[0] - a[0], b[1] - a[1], 0]), k = [-d[1] * .02, d[0] * .02]; perfil(o, VD, [a, b, [b[0] + k[0], b[1] + k[1]], [a[0] + k[0], a[1] + k[1]]], -W + .14, W - .14); }
        if (!g.munck) { const ff = Math.min(cab + 1.6, -2.2); perfil(o, cor, [[cab, hd], [cab, zc - .32], [cab + .12, zc - .26], [ff - .5, Math.min(zc - .32, hd + .72)], [ff, hd + .4], [ff, hd]], -W + .12, W - .12); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) caixa(o, PT, cab + .28 + i * .22, cab + .38 + i * .22, s * (W - .12), s * (W - .1), hd + .12, hd + .5); }
      }
      // Patolas: viga em dois estágios, cilindro, sapata e dormentes do plano
      camada = 'PATOLAS_' + g.i;
      const { u0, u1, L } = base, zv = Math.max(.75, Math.min(hd - .52, 1.2));
      for (const u of [u0, u1]) for (const s of [-1, 1]) {
        const meio = W + (L - W) * .5;
        if (L > W + .1) { caixa(o, CH, u - .19, u + .19, s * (W * .3), s * meio, zv - .19, zv + .19); caixa(o, AC, u - .14, u + .14, s * (meio - .02), s * L, zv - .14, zv + .14); }
        const zd = .14; tubo(CH, P(o, u, s * L, zv - .25), P(o, u, s * L, zv + .5), .15, 16); tubo(AC, P(o, u, s * L, zd + .1), P(o, u, s * L, zv - .25), .09, 12);
        const k = M.sapata / 2; caixa(o, PT, u - k, u + k, s * L - k, s * L + k, zd, zd + .1);
        dormentes(o, g, u, s * L, zd);
      }
    }

    function superior(t, M, g, raio, ponta) {
      const hd = M.conves, W = M.larg / 2, [cor, corL] = PALETA[M.cor], n = num(op.d?.[`g${g.i}_nominal`]) || 80, hp = M.pino, re = M.recuo, ca = M.cauda;
      camada = 'SUPERIOR_' + g.i;
      tubo(PT, [t.x, -t.y, hd - .02], [t.x, -t.y, hd + .2], Math.min(W * .8, 1.05), 32);
      const zb = hd + .2, zt = hp + .28;
      planta(t, cor, [[1.35, -W + .45], [1.35, W - .5], [-ca * .55, W - .12], [-ca * .8, W - .3], [-ca * .8, -W + .3], [-.6, -W + .12]], zb, zb + .16);
      const hb = Math.min(1.75, .75 + .0045 * Math.min(n, 160) + .0008 * Math.max(0, n - 160)), bw = hb * .74;
      for (const s of [-1, 1]) perfil(t, cor, [[.9, zb + .1], [.9, zb + .5], [-re + .75, zt - .1], [-re + .3, zt], [-re - .32, zt], [-ca * .82, Math.min(zt - .35, zb + 1.25)], [-ca * .82, zb + .1]], s * (bw / 2 + .06), s * (bw / 2 + .13));
      // Casa de máquinas à direita, guinchos atrás
      const hc = Math.max(zb + .55, hp - .55); caixa(t, cor, -ca * .72, -.35, bw / 2 + .22, W - .06, zb + .16, hc);
      for (let i = 0; i < 5; i++) caixa(t, PT, -ca * .6 + i * .16, -ca * .6 + .1 + i * .16, W - .06, W - .045, zb + .32, hc - .18);
      for (const u of [-re - .72, -re - 1.45]) if (-u < ca - .75) { tubo(PT, P(t, u, -bw / 2, zt - .32), P(t, u, bw / 2, zt - .32), .27, 20); for (const s of [-1, 1]) tubo(CH, P(t, u, s * bw / 2, zt - .32), P(t, u, s * (bw / 2 + .05), zt - .32), .4, 20); }
      // Cabine do operador, à esquerda da lança
      const v0 = -W + .04, v1 = Math.min(-bw / 2 - .16, v0 + .95), zc = Math.min(M.alt - .06, zb + 1.75), z0 = zc - 1.55;
      perfil(t, cor, [[-.35, z0], [-.35, zc - .12], [-.15, zc], [.95, zc], [1.4, z0 + .75], [1.32, z0]], v0, v1);
      for (const [a, b] of [[v0 - .015, v0], [v1, v1 + .015]]) { perfil(t, VD, [[.35, z0 + .3], [.35, zc - .14], [.9, zc - .14], [1.28, z0 + .74], [1.22, z0 + .3]], a, b); perfil(t, VD, [[-.25, z0 + .62], [-.25, zc - .2], [.25, zc - .14], [.25, z0 + .62]], a, b); }
      { const a = [1.42, z0 + .78], b = [.985, zc - .03]; perfil(t, VD, [a, b, [b[0] + .02, b[1] + .012], [a[0] + .02, a[1] + .012]], v0 + .08, v1 - .08); }
      // Contrapeso: volume de aço conforme as toneladas do plano
      camada = 'CONTRAPESO_' + g.i;
      const cp = num(op.d?.[`g${g.i}_contrapeso`]), prof = Math.min(1.25, Math.max(.6, ca - re - .7)), hmax = Math.max(.6, hp - zb - .1), vol = (cp > 0 ? cp : 4) / 7.4;
      const larg = Math.min(6.2, Math.max(M.larg * .92, vol / (prof * hmax))), alt = Math.max(.18, Math.min(hmax, vol / (prof * larg))), pl = Math.max(1, Math.round(alt / .34));
      const af = Math.asin(Math.min(.9, larg / 2 / ca)), arco = Array.from({ length: 9 }, (_, i) => { const a = -af + 2 * af * i / 8; return [-ca * Math.cos(a), ca * Math.sin(a)]; }), ff = -ca * Math.cos(af) - .02 + prof * .75, cont = [...arco, [ff, larg / 2], [ff, -larg / 2]];
      if (cp !== 0) for (let i = 0; i < pl; i++) planta(t, CP, cont, zb + .02 + alt * i / pl, zb + alt * (i + 1) / pl);
      // Lança telescópica: do pino real até a ponta calculada no plano
      camada = 'LANCA_' + g.i;
      const A = P(t, -re, 0, hp), B = P(t, raio, 0, ponta), d = uni(sub(B, A)), LT = Math.hypot(...sub(B, A)), em = k => A.map((v, i) => v + d[i] * k);
      const sec = (w, h, q = 0) => { const a = h * .27, b = a - h; return [[-w / 2, a - q], [-w / 2 + .06, a], [w / 2 - .06, a], [w / 2, a - q], [w / 2, b + h * .34], [w * .3, b + h * .06], [w * .12, b], [-w * .12, b], [-w * .3, b + h * .06], [-w / 2, b + h * .34]].map(([x, y]) => [x, y]); };
      const lb = Math.min(M.lb * .94, LT - .5), resto = LT - lb, ns = resto > .6 ? Math.min(7, Math.max(1, Math.ceil(resto / (M.lb * .82)))) : 0, total = Math.max(3, ns);
      barra(corL, em(-.55), em(lb), sec(bw, hb, .06)); barra(PT, em(lb - .12), em(lb + .01), sec(bw + .05, hb + .05, .06));
      let fimSec = lb, w = bw, h = hb;
      for (let i = 1; i <= total; i++) { // mesmo recolhida, as pontas das seções aparecem
        w *= .915; h *= .915; const c = ns ? (i <= ns ? resto * .985 / ns : 0) : .13, p = fimSec; if (!c) break; fimSec = Math.min(LT - .1, fimSec + c);
        if (fimSec - p < .05) break;
        barra(corL, em(p - .05), em(fimSec), sec(w, h, .05)); barra(PT, em(fimSec - .09), em(fimSec + .01), sec(w + .04, h + .04, .05));
      }
      // Cabeça com roldanas: o cabo desce exatamente no raio
      const l = uni([-d[1], d[0], 0]), q = LT, cab1 = w * .55, L2 = (p, k) => p.map((v, i) => v + l[i] * k), nn = vet(d, l), S = p => p;
      for (const s of [-1, 1]) { const f = [[fimSec - .05, .25 * h], [q + .12, .2], [q + .16, -.12], [q - .15, -h * .8], [fimSec - .05, -h * .72]], pt = k => f.map(([a, b]) => L2(em(a), s * k).map((v, i) => v + nn[i] * b)); solido(corL, pt(cab1), pt(cab1 + .05), f); }
      tubo(CH, L2(S(B), -cab1), L2(S(B), cab1), .2, 20); { const k = em(q - .1).map((v, i) => v - nn[i] * h * .55); tubo(CH, L2(k, -cab1), L2(k, cab1), .2, 20); }
      // Cilindro de elevação
      const pc = P(t, .75, 0, zb + .3), alvo = em(Math.min(lb * .47, 5.6)).map((v, i) => v - nn[i] * hb * .73), dc = uni(sub(alvo, pc)), lc = Math.hypot(...sub(alvo, pc)), corpo = pc.map((v, i) => v + dc[i] * lc * .56), rc = .1 + Math.min(.12, n * .0007);
      tubo(corL, pc, corpo, rc + .05, 20); tubo('#e6e9eb', corpo, alvo, rc - .01, 16);
      return hb;
    }

    function munck(o, t, g, raio, ponta) {
      const h = g.bc / 2, M = { tipo: 'tc', cor: 'z', larg: 2.5, conves: 1.15, frente: -Math.max(h, 1.6) - 2.6, tras: Math.max(h + .6, 6.4), pneu: 1.04, sapata: .4 }; M.eixos = [M.frente + 1.45, M.tras - 2.55, M.tras - 1.25];
      camada = 'CAMINHAO_' + g.i; chassi(o, M, { ...g, munck: true }, { u0: -h, u1: h, L: g.bl / 2 });
      camada = 'CAMINHAO_' + g.i; caixa(o, '#8b979d', .75, M.tras + .05, -1.25, 1.25, 1.15, 1.32); for (const s of [-1, 1]) caixa(o, '#a4b0b5', .75, M.tras + .05, s * 1.25, s * 1.2, 1.32, 1.72);
      camada = 'LANCA_' + g.i; const pe = Calc.PE_LANCA, am = '#e8551c', A = [t.x, -t.y, pe], [cu, cz] = [raio * .42, Math.max(pe, ponta) + Math.min(2.2, raio * .22 + .4)], K = P(t, cu, 0, cz), B = P(t, raio, 0, ponta);
      caixa(t, CH, -.4, .4, -.55, .55, 1.15, 1.5); tubo(am, [t.x, -t.y, 1.5], A, .24, 20);
      barra(am, A, K, ret4(.3, -.2, .2), ret4(.24, -.15, .15)); tubo(PT, P(t, cu, -.2, cz), P(t, cu, .2, cz), .2, 16); tubo(PT, P(t, 0, -.22, pe), P(t, 0, .22, pe), .22, 16);
      const d = sub(B, K), em = k => K.map((v, i) => v + d[i] * k); [[0, .5, .13], [.45, .78, .1], [.72, 1, .075]].forEach(([a, b, q]) => barra(a ? AC : am, em(a), em(b), ret4(q * 1.7, -q, q)));
      const bx = P(t, .25, 0, 1.75), al = A.map((v, i) => v + (K[i] - v) * .45), md = bx.map((v, i) => v + (al[i] - v) * .55); tubo(PT, bx, md, .1, 14); tubo(AC, md, al, .06, 12);
    }

    // Guindaste com peças CAD (cad/), esticadas por trechos até as medidas do modelo. Falta de peça cai no desenho simples.
    const papeis = M => ({ P: PALETA[M.cor][0], L: PALETA[M.cor][1], E: PT, H: CH, A: AC, V: VD, C: CP }), limita = (v, a, b) => Math.min(b, Math.max(a, v)), { trechos, escala, levar, eixos, volta } = Enc;
    function patolasCad(b, o, M, g, base, cores) {
      const { u0, u1, L } = base, W = M.larg / 2, m = b.m, zd = .14, kz = M.conves / (m.conves || M.conves), zv = limita((m.zviga || .95) * kz, .7, M.conves - .3), vg = b.peca('viga'), v2 = b.peca('viga2'), sp = b.peca('sapata');
      for (const u of [u0, u1]) for (const s of [-1, 1]) {
        let q = eixos(o.a, P(o, u, 0, 0)); if (s > 0) q = volta(q); // v positivo = y negativo da peça
        if (L > W + .1) {
          const meio = W + (L - W) * .45, h = sp.caixa[3];
          if (vg) levar(vg, q, [escala(1), trechos([[vg.caixa[1], W * .35], [vg.caixa[4], v2 ? meio : L]]), escala(1, zv)], cores, camada, partes);
          if (v2) { const c = v2.caixa, d = Math.min(.45, (c[4] - c[1]) * .4), fim = L + Math.min(.2, h), k = L - meio; levar(v2, q, [escala(1), trechos([[c[1], meio - .25], [c[4] - d, fim - d], [c[4], fim]]), escala(1, zv)], cores, camada, partes); void k; }
        }
        const c = sp.caixa, base0 = Math.min(.12, c[5] * .3), topo = Math.max(zv + .35, .9); levar(sp, { ...q, o: P(o, u, s * L, 0) }, [escala(1), escala(1), trechos([[c[2], zd], [base0, zd + base0], [c[5], topo]])], cores, camada, partes);
        dormentes(o, g, u, s * L, zd);
      }
    }
    function rodasCad(b, o, M, cores) {
      const c = b.peca('roda'), W = M.larg / 2, k = M.pneu / (c.caixa[5] - c.caixa[2]), rw = M.pneu / 2, ky = Math.min(k, 1.15), q = eixos(o.a, [0, 0, 0]), cu = (c.caixa[3] + c.caixa[0]) / 2, cz = (c.caixa[5] + c.caixa[2]) / 2;
      const ex = b.peca('eixo'), ky2 = M.larg / (b.m.larg || M.larg);
      for (const u of M.eixos) { for (const s of [-1, 1]) levar(c, { ...(s > 0 ? volta(q) : q), o: P(o, u, s * (W - .01 - c.caixa[4] * ky), rw) }, [escala(k, -cu * k), escala(ky), escala(k, -cz * k)], cores, camada, partes); if (ex) levar(ex, { ...q, o: P(o, u, 0, 0) }, [escala(1), escala(ky2), escala(k)], cores, camada, partes); else tubo(CH, P(o, u, -W + .3, rw), P(o, u, W - .3, rw), .09, 8); }
    }
    function chassiCad(b, o, M, g, base) {
      const m = b.m, c = b.peca('chassi'), x = c.caixa, cores = papeis(M), ky = M.larg / (m.larg || x[4] - x[1]), ch = m.conves || M.conves, cab = m.cabine_fim ?? x[0] + 2.3, mt = m.eixos || [], rt = M.tipo === 'rt';
      const meio = rt ? mt.map((e, i) => [e, M.eixos[i]]) : [[cab, M.frente + (cab - x[0])], [m.pf, base.u0], [0, 0], [m.pr, base.u1]].filter(p => p[0] != null);
      const fz = trechos([[0, 0], [ch, M.conves], [Math.max(ch + .1, x[5]), M.conves + Math.max(.1, x[5] - ch)]]);
      levar(c, eixos(o.a, P(o, 0, 0, 0)), [trechos([[x[0], M.frente], ...meio, [x[3], M.tras]]), escala(ky), z => z < 0 ? z : fz(z)], cores, camada, partes); rodasCad(b, o, M, cores);
      const cx = b.peca('caixa'); if (cx) { let v = 0, u = 0; M.eixos.slice(1).forEach((e, i) => { if (e - M.eixos[i] > v) { v = e - M.eixos[i]; u = (e + M.eixos[i]) / 2; } }); const sobra = v - M.pneu - .12; if (sobra > .4) { const k = Math.min(1, sobra / (cx.caixa[3] - cx.caixa[0])); levar(cx, eixos(o.a, P(o, u, 0, 0)), [escala(k), escala(ky), z => fz(z)], cores, camada, partes); } }
      camada = 'PATOLAS_' + g.i; patolasCad(b, o, M, g, base, cores);
    }
    function superiorCad(b, t, M, g, raio, ponta) {
      const m = b.m, cores = papeis(M), n = num(op.d?.[`g${g.i}_nominal`]) || 80, cs = b.peca('superior'), cc = b.peca('contrapeso'), q = eixos(t.a, P(t, 0, 0, 0)), hp = M.pino, re = M.recuo;
      const x0 = Math.min(cc ? cc.caixa[0] : 0, cs.caixa[0]), xf = cs.caixa[3], z0 = cs.caixa[2], zt = cs.caixa[5], ky = M.larg / (m.larg || M.larg);
      const fx = trechos([[x0, -M.cauda], [-m.recuo, -re], [0, 0], [xf, xf * limita(ky, .85, 1.15)]]), fz = trechos([[z0, M.conves - .02], [m.pino, hp], [Math.max(zt, m.pino + .1), Math.max(M.alt, hp + .15)]]);
      camada = 'SUPERIOR_' + g.i; levar(cs, q, [fx, escala(ky), fz], cores, camada, partes); tubo(PT, P(t, 0, 0, M.conves - .15), P(t, 0, 0, fz(z0) + .06), Math.min(M.larg * .4, 1.05), 32);
      const cp = num(op.d?.[`g${g.i}_contrapeso`]);
      if (cc && cp !== 0) { // altura e largura conforme as toneladas de aço
        const c = cc.caixa, zb = fz(c[2]), H = fz(c[5]) - zb, nat = (fx(c[3]) - fx(c[0])) * (c[4] - c[1]) * ky * H * .62 * 7.4, k = cp > 0 ? cp / nat : 1, kz = limita(k, M.tipo === 'rt' ? .7 : .25, 1), kv = limita(k, 1, Math.max(1, Math.min(1.35, 6.2 / ((c[4] - c[1]) * ky))));
        camada = 'CONTRAPESO_' + g.i; levar(cc, q, [fx, escala(ky * kv), z => zb + (fz(z) - zb) * kz], cores, camada, partes);
      }
      camada = 'LANCA_' + g.i; const l0 = b.peca('lanca0'), sc = m.secoes || [], h0 = m.lanca0?.h || l0.caixa[5] - l0.caixa[2], hb = Math.min(1.75, .75 + .0045 * Math.min(n, 160) + .0008 * Math.max(0, n - 160)), kz = limita(hb / h0, .8, 1.45), kl = limita(kz, ky * .85, ky * 1.12), cb = b.peca('cabeca'), dx = (m.cabeca?.x ?? (+m.cabeca || 0)) * kz, dz = (m.cabeca?.z ?? (m.cabeca_n || 0)) * kz;
      const A = P(t, -re, 0, hp), B = P(t, raio, 0, ponta), H = raio + re, V = ponta - hp, D = Math.hypot(H, V), LT = Math.sqrt(Math.max(1, D * D - dz * dz)) - dx, an = Math.atan2(V, H) + Math.atan2(-dz, LT + dx), co = Math.cos(an), se = Math.sin(an);
      const ql = { o: A, x: [q.x[0] * co, q.x[1] * co, se], y: q.y, z: [-q.x[0] * se, -q.x[1] * se, co] }, em = (s, z = 0) => A.map((v, i) => v + ql.x[i] * s + ql.z[i] * z);
      const estica = (c, l, L, p = .7) => { const a = Math.min(p, l * .2, L * .2); return trechos([[Math.min(c[0], -.001), Math.min(c[0], -.001)], [a, a], [l - a, L - a], [Math.max(c[3], l + .001), L + Math.max(c[3] - l, .001)]]); };
      const N = sc.length || [1, 2, 3, 4, 5, 6, 7].filter(i => b.tem('lanca' + i)).length, lb = Math.min(M.lb * .94, LT - .3), resto = LT - lb, tot = limita(Math.ceil(resto / (M.lb * .82)), Math.min(3, N), N), rec = Math.min(.14, resto / tot), sobra = resto - rec * tot, ns = Math.min(tot, Math.max(1, Math.ceil(sobra / (M.lb * .82)))), f0 = estica(l0.caixa, m.lb || l0.caixa[3], lb);
      levar(l0, ql, [f0, escala(kl), escala(kz)], cores, camada, partes); let fim = lb;
      for (let i = 1; i <= tot; i++) { const c = b.peca('lanca' + i), e = rec + (i <= ns ? sobra / ns : 0), l = sc[i - 1]?.l || c.caixa[3], L = Math.min(fim + e, Math.max(e + .6, Math.min(l, 2.5))); fim += e; levar(c, { ...ql, o: em(fim - L) }, [estica(c.caixa, l, L, .4), escala(kl), escala(kz)], cores, camada, partes); }
      levar(cb, { ...ql, o: B }, [escala(kz), escala(kl), escala(kz)], cores, camada, partes);
      const cl = m.cil?.pe ? { x: m.cil.pe[0], z: m.cil.pe[2], topo: [m.cil.topo[0], m.cil.topo[2]] } : m.cil || { x: m.cil_base?.[0], z: m.cil_base?.[1], topo: m.cil_olho }, pc = P(t, fx(cl.x ?? .75), 0, fz(cl.z ?? z0 + .3)), al = cl.topo ? em(f0(cl.topo[0]), cl.topo[1] * kz) : em(lb * .45, -h0 * kz * .55), dc = uni(sub(al, pc)), lc = Math.hypot(...sub(al, pc)), qc = { x: dc, y: q.y, z: vet(dc, q.y) }, c1 = b.peca('cil_corpo'), c2 = b.peca('cil_haste');
      const poeCil = (c, a, e) => { const w = trechos([[c.caixa[0], a], [c.caixa[3], e]]); levar(c, { ...qc, o: pc }, [w, escala(kl), escala(kz)], cores, camada, partes); };
      poeCil(c2, lc * .5, lc); poeCil(c1, 0, lc * .57);
    }

    // Munck com peças CAD: caminhão com carroceria, coluna, dois braços e extensões até a ponta do plano.
    function munckCad(b, o, t, g, raio, ponta) {
      const m = b.m, h = g.bc / 2, cores = { P: '#f1f1ee', L: '#e8551c', E: PT, H: CH, A: AC, V: VD, C: CP }, c = b.peca('chassi').caixa, cab = m.cabine_fim ?? -.75, f0 = Math.min(m.frente, -h - .35 + (m.frente - cab)), fx = trechos([[c[0], f0], [cab, f0 + cab - c[0]], [m.carroceria?.[0] ?? .6, m.carroceria?.[0] ?? .6], [c[3], Math.max(c[3], h + .6)]]);
      const larg = m.larg || 2.5, M = { larg, eixos: m.eixos.map(fx), pneu: m.pneu, conves: m.conves }, q = eixos(o.a, P(o, 0, 0, 0)); camada = 'CAMINHAO_' + g.i; levar(b.peca('chassi'), q, [fx, escala(1), escala(1)], cores, camada, partes);
      m.eixos.forEach((e, i) => { const p = b.peca(!i && b.tem('roda_frente') ? 'roda_frente' : 'roda'), v = (larg / 2 - .02) - p.caixa[4]; for (const s of [-1, 1]) levar(p, { ...(s > 0 ? volta(q) : q), o: P(o, fx(e), s * v, m.pneu / 2) }, [escala(1), escala(1), escala(1)], cores, camada, partes); tubo(CH, P(o, fx(e), -.8, m.pneu / 2), P(o, fx(e), .8, m.pneu / 2), .07, 8); });
      camada = 'PATOLAS_' + g.i; patolasCad(b, o, { ...M, larg: larg * .9 }, g, { u0: -h, u1: h, L: g.bl / 2 }, cores);
      camada = 'LANCA_' + g.i; const pe = Calc.PE_LANCA, qs = eixos(t.a, P(t, 0, 0, 0)), k = limita(raio / 6, 1, 1.35), A = P(t, 0, 0, pe), cu = raio * .42, cz = Math.max(pe, ponta) + Math.min(2.2, raio * .22 + .4), K = P(t, cu, 0, cz), B = P(t, raio, 0, ponta), cc = b.peca('coluna').caixa;
      levar(b.peca('coluna'), qs, [escala(k), escala(k), trechos([[cc[2], cc[2]], [cc[5], pe + (cc[5] - (m.pino || pe))]])], cores, camada, partes);
      const braco = (p, q) => { const x = uni(sub(q, p)); return { o: p, x, y: qs.y, z: vet(x, qs.y) }; }, liga = (p, l, L) => { const x = p.caixa, a = Math.min(l, L) * .2; return trechos([[Math.min(x[0], -.001), Math.min(x[0], -.001) * k], [a, a * k], [l - a, L - a * k], [Math.max(x[3], l + .001), L + Math.max(x[3] - l, .001) * k]]); };
      const q1 = braco(A, K), L1 = Math.hypot(...sub(K, A)), f1 = liga(b.peca('braco1'), m.braco1, L1); levar(b.peca('braco1'), q1, [f1, escala(k), escala(k)], cores, camada, partes);
      const q2 = braco(K, B), L2 = Math.hypot(...sub(B, K)), n = (m.ext || []).length, b2 = Math.min(L2 * .8, Math.max(L2 * .42, Math.min(m.braco2, L2 * .6))), e = (L2 - b2) / n; levar(b.peca('braco2'), q2, [liga(b.peca('braco2'), m.braco2, b2), escala(k), escala(k)], cores, camada, partes);
      for (let i = 1; i <= n; i++) { const p = b.peca('ext' + i); levar(p, { ...q2, o: K.map((v, j) => v + q2.x[j] * (b2 + e * (i - 1) - .25)) }, [trechos([[p.caixa[0], 0], [p.caixa[3], e + .25]]), escala(k), z => (z + (m.eixoExt || 0)) * k], cores, camada, partes); }
      if (b.tem('cabeca')) levar(b.peca('cabeca'), { ...q2, o: B }, [escala(1), escala(1), escala(1)], cores, camada, partes);
      const c1 = b.peca('cil_corpo'), c2 = b.peca('cil_haste');
      if (c1 && c2 && m.cilBase) { const p = P(t, m.cilBase[0] * k, 0, pe + (m.cilBase[1] - (m.pino || pe))), a = A.map((v, i) => v + q1.x[i] * Math.min(L1 * .6, f1(m.cilTopo[0])) + q1.z[i] * m.cilTopo[1] * k), qc = braco(p, a), L = Math.hypot(...sub(a, p)); levar(c1, qc, [trechos([[c1.caixa[0], 0], [c1.caixa[3], L * .6]]), escala(k), escala(k)], cores, camada, partes); levar(c2, qc, [trechos([[c2.caixa[0], L * .5], [c2.caixa[3], L]]), escala(k), escala(k)], cores, camada, partes); }
    }

    // Peça
    camada = 'PECA'; const o = pose, w = r.larg, c = r.comp, al = r.alt, z0 = op.final && (m.fim || r.hdest > 0) ? r.hdest ?? num(op.d?.hdest) ?? r.sobe : r.sobe, y0 = m.my - c / 2, BR = '#dfe4e6';
    if (r.forma === 'cilindro') tubo(BR, P(o, 0, y0, z0 + al / 2), P(o, 0, y0 + c, z0 + al / 2), Math.min(al, w) / 2, 36);
    else if (r.forma === 'rodas') {
      const q = Math.min(al * .2, c * .09), k = (cor, u0, u1, t0, t1, a0, a1) => caixa(o, cor, w * u0, w * u1, y0 + c * t0, y0 + c * t1, z0 + al * a0, z0 + al * a1);
      k(BR, -.3, .3, 0, 1, .3, .52); k(BR, -.28, .28, 0, .34, .52, .72); k(BR, -.26, .26, .34, .54, .52, .56); k(VD, -.25, .25, .345, .535, .56, .95); k(BR, -.27, .27, .335, .545, .95, 1);
      for (const e of [.12, .3, .86]) for (const s of [-1, 1]) { tubo(PT, P(o, s * w * .3, y0 + c * e, z0 + q), P(o, s * w * .5, y0 + c * e, z0 + q), q, 24); tubo(AC, P(o, s * w * .49, y0 + c * e, z0 + q), P(o, s * w * .505, y0 + c * e, z0 + q), q * .5, 16); }
    } else caixa(o, BR, -w / 2, w / 2, y0, y0 + c, z0, z0 + al);
    if (op.final && z0 > .05) { camada = 'APOIO'; caixa(o, '#8b979d', -Math.max(w / 2, 1.25), Math.max(w / 2, 1.25), y0 - .4, y0 + c + .4, Math.max(0, z0 - .2), z0); for (const e of [.15, .4, .75, .9]) for (const s of [-1, 1]) if (z0 > .5) caixa(o, PT, s * Math.max(w / 2, 1.25), s * (Math.max(w / 2, 1.25) - .35), y0 + c * e - z0 * .3, y0 + c * e + z0 * .3, 0, Math.max(.05, z0 - .2)); }

    // Máquina genérica: o chassi cresce até alcançar a base de patolas informada.
    const comporta = (M, g) => { const h = (g.bc || 0) / 2 + .35; return { ...M, tras: Math.max(M.tras, h), frente: Math.min(M.frente, -h - 1.6) }; };
    r.guindastes.forEach((g, k) => {
      const q = m.g[k], H = m.gancho(pose, k), raio = Math.hypot(H[0] - q.x, H[1] - q.y), t = { x: q.x, y: q.y, a: Math.atan2(H[1] - q.y, H[0] - q.x) }, nom = num(op.d?.[`g${g.i}_nominal`]) || 80, M = Modelos.achar(q.modelo) || comporta(Modelos.generico(nom), g), du = q.du || 0;
      const an = Math.abs(raio - g.rmax) < .11 || raio >= g.lanca ? rad(g.angulo) : Math.acos(raio / g.lanca), ponta = g.munck ? g.ponta : Calc.PE_LANCA + g.lanca * Math.sin(an);
      if (g.munck) { const b = Enc.base('munck'); if (b) { usados.add('munck'); munckCad(b, q, t, g, raio, ponta); } else munck(q, t, g, raio, ponta); } else { const b = Enc.base(Enc.qual(M)), bs = { u0: du - g.bc / 2, u1: du + g.bc / 2, L: g.bl / 2 }; camada = 'CAMINHAO_' + g.i; if (b) { usados.add(b.id); chassiCad(b, q, M, g, bs); superiorCad(b, t, M, g, raio, ponta); } else { chassi(q, M, g, bs); superior(t, M, g, raio, ponta); } }
      // Cabo, moitão e lingas
      camada = 'CABO_' + g.i; const gz = z0 + (g.gancho != null ? g.gancho - r.sobe : r.alt + 2), G = [H[0], -H[1], gz], v = Math.min(g.vao || 0, w) / 2, zp = z0 + (r.pega ?? al), cb = g.munck ? 1 : Math.min(6, Math.max(1, Math.round(g.passadas || 2)));
      for (let i = 0; i < cb; i++) { const f = cb > 1 ? (i / (cb - 1) - .5) * .34 : 0, n = P(t, 0, f, 0), dx = n[0] - t.x, dy = n[1] + t.y; tubo(PT, [G[0] + dx, G[1] + dy, Math.min(gz + .75, ponta - .05)], [G[0] + dx, G[1] + dy, ponta], .013, 6); }
      const bm = Enc.base(g.munck ? 'munck' : 'moitao'), cm = bm && bm.peca(g.munck ? 'gancho' : 'moitao');
      if (cm && g.munck) levar(cm, eixos(t.a, G), [escala(1), escala(1), escala(1)], { P: '#f5c400', L: '#e8551c', E: PT, H: CH, A: AC, V: VD, C: CP }, camada, partes);
      else if (cm) { usados.add('moitao'); const h = Math.min(1.05 + .0045 * Math.min(180, num(op.d?.[`g${g.i}_nominal`]) || 60), Math.max(.6, (ponta - gz) * .7)), k = h / cm.caixa[5]; levar(cm, eixos(t.a, G), [escala(k), escala(k), escala(k)], { ...papeis(M), P: '#f5c400' }, camada, partes); }
      else { const tm = g.munck ? .45 : 1, mo = { x: H[0], y: H[1], a: t.a }; perfil(mo, '#f5c400', [[-.2 * tm, gz + .32], [-.26 * tm, gz + .52 * tm + .1], [-.16 * tm, gz + .8 * tm + .05], [.16 * tm, gz + .8 * tm + .05], [.26 * tm, gz + .52 * tm + .1], [.2 * tm, gz + .32]], -.22 * tm, .22 * tm);
      tubo(PT, [G[0], G[1], gz + .1], [G[0], G[1], gz + .34], .05, 10); tubo(PT, P(mo, -.09, 0, gz + .02), P(mo, .09, 0, gz + .02), .045, 10); tubo(PT, P(mo, .09, 0, gz + .02), P(mo, .12, 0, gz + .16), .035, 10); }
      camada = 'LINGAS_' + g.i; for (const [i, j] of g.pernas > 2 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : g.pernas === 1 ? [[0, 0]] : [[-1, 0], [1, 0]]) tubo('#c0392b', G, P(pose, v * i, m.hy[k] + (g.pernas > 2 ? Math.min(v, c / 2) : 0) * j, zp), .022, 6);
      if (g.rmax) circulos.push({ camada: 'RAIO_MAXIMO', x: q.x, y: -q.y, r: g.rmax, cor: '#666666' }, { camada: 'AREA_ISOLADA', x: q.x, y: -q.y, r: Math.ceil(g.rmax + Math.max(w || 0, c || 0) / 2), cor: '#d3202a' });
      // Pontos para as cotas das folhas: eixo da lança e pernas da linga.
      cotas.push({ pino: g.munck ? null : P(t, -M.recuo, 0, M.pino), ponta: P(t, raio, 0, ponta), giro: [q.x, -q.y, 0], raio, gancho: G, pega: P(pose, v, m.hy[k] + (g.pernas > 2 ? Math.min(v, c / 2) : 0), zp), pega2: P(pose, -v, m.hy[k] + (g.pernas > 2 ? Math.min(v, c / 2) : 0), zp), base: z0, cauda: g.cauda });
      rotulos.push({ x: q.x, y: -q.y, texto: `${g.munck ? 'Munck' : 'Guindaste'}${r.dois ? ' ' + g.i : ''}`, modelo: g.munck ? null : M });
    });
    // O que há em volta
    camada = 'OBSTACULOS';
    for (const b of m.obst) {
      const W = b.W || 2, C = b.C || (b.t === 'rede' ? 20 : 4), h = b.H || 1;
      if (b.t === 'caixa') caixa(b, '#aab4b8', -W / 2, W / 2, -C / 2, C / 2, 0, h);
      else if (b.t === 'vala') caixa(b, '#7b6244', -W / 2, W / 2, -C / 2, C / 2, .005, .03);
      else for (const e of [-C / 2, 0, C / 2]) { tubo('#7a6248', P(b, 0, e, 0), P(b, 0, e, h + .6), .13, 12); caixa(b, '#7a6248', -.9, .9, e - .06, e + .06, h + .05, h + .17); if (e < C / 2) for (const f of [-.75, 0, .75]) tubo('#d3202a', P(b, f, e, h + .2), P(b, f, e + C / 2, h + .2), .02, 6); }
    }
    camada = 'POSICAO_FINAL'; if (m.fim && !op.final) { const p = m.peca(m.fim); p.forEach((a, i) => { const b = p[(i + 1) % 4]; tubo('#1f6feb', [a[0], -a[1], .03], [b[0], -b[1], .03], .03, 4); }); }
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; const cabe = (v, i) => { if (v < mn[i]) mn[i] = v; if (v > mx[i]) mx[i] = v; }; for (const p of partes) { for (const f of p.faces) for (const v of f) for (let i = 0; i < 3; i++) cabe(v[i], i); if (p.tri) for (let i = 0; i < p.tri.length; i++) cabe(p.tri[i], i % 3); }
    return { partes, circulos, rotulos, cotas, pecaA: pose.a || 0, usados: [...usados], caixa: [mn, mx] };
  }

  // DXF R12 em metros: abre no AutoCAD, BricsCAD, FreeCAD, SketchUp Pro e outros. Cada conjunto numa camada.
  function dxf(modelo) {
    const l = [], n = v => (Math.abs(v) < 5e-6 ? 0 : v).toFixed(4), p = (...a) => { for (let i = 0; i < a.length; i += 2) l.push(String(a[i]), String(a[i + 1])); };
    const COR = [[1, 211, 32, 42], [2, 245, 196, 0], [5, 31, 111, 235], [7, 235, 235, 235], [8, 90, 97, 102], [9, 190, 198, 202], [30, 240, 138, 0], [34, 150, 115, 75], [250, 36, 40, 43], [141, 143, 179, 194]];
    const aci = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return COR.map(q => [Math.hypot(q[1] - c[0], q[2] - c[1], q[3] - c[2]), q[0]]).sort((a, b) => a[0] - b[0])[0][1]; };
    const cam = [...new Set([...modelo.partes, ...modelo.circulos].map(x => x.camada))], [a, b] = modelo.caixa;
    p(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$EXTMIN', 10, n(a[0]), 20, n(a[1]), 30, n(a[2]), 9, '$EXTMAX', 10, n(b[0]), 20, n(b[1]), 30, n(b[2]), 0, 'ENDSEC');
    p(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, '0.0', 0, 'ENDTAB', 0, 'TABLE', 2, 'LAYER', 70, cam.length + 1);
    for (const c of ['0', ...cam]) p(0, 'LAYER', 2, c, 70, 0, 62, 7, 6, 'CONTINUOUS'); p(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    for (const q of modelo.partes) { const cor = aci(q.cor); for (const f of q.faces) { const g = f.length === 4 ? f : [...f, f[2]], e = f.borda, oc = e ? (e[0] ? 0 : 1) + (e[1] ? 0 : 2) + (e[2] ? 0 : 8) : 0; p(0, '3DFACE', 8, q.camada, 62, cor); g.forEach((v, i) => p(10 + i, n(v[0]), 20 + i, n(v[1]), 30 + i, n(v[2]))); if (oc) p(70, oc); }
      if (q.tri) { // peça CAD: dois triângulos no mesmo plano viram uma face só, e as arestas internas ficam ocultas
        const V = q.tri, F = q.forte, m = v => String(+v.toFixed(3)), ch = '0\r\n3DFACE\r\n8\r\n' + q.camada + '\r\n62\r\n' + cor; let s;
        const pt = (k, i) => { s += `\r\n${10 + k}\r\n${m(V[i * 3])}\r\n${20 + k}\r\n${m(V[i * 3 + 1])}\r\n${30 + k}\r\n${m(V[i * 3 + 2])}`; };
        for (let t = 0; t < V.length / 9; t++) {
          const r = q.par[t]; if (r < -1) continue; s = ch; let a, e;
          if (r >= 0) { const u = r / 3 | 0, k = -2 - q.par[u], c = k % 3, w = r % 3, i = [t * 3 + (c + 1) % 3, t * 3 + (c + 2) % 3]; a = [...i, t * 3 + c, u * 3 + (w + 2) % 3]; const mesma = Math.hypot(V[a[2] * 3] - V[r * 3], V[a[2] * 3 + 1] - V[r * 3 + 1], V[a[2] * 3 + 2] - V[r * 3 + 2]) < .002; e = mesma ? [i[0], i[1], u * 3 + (w + 2) % 3, u * 3 + (w + 1) % 3] : [i[0], i[1], u * 3 + (w + 1) % 3, u * 3 + (w + 2) % 3]; }
          else { a = [t * 3, t * 3 + 1, t * 3 + 2, t * 3 + 2]; e = [t * 3, t * 3 + 1, t * 3 + 2]; }
          a.forEach((i, k) => pt(k, i)); const oc = e.reduce((x, i, k) => x + (F[i] ? 0 : r >= 0 || k < 2 ? 1 << k : 8), 0); if (oc) s += '\r\n70\r\n' + oc; l.push(s);
        }
      } }
    for (const c of modelo.circulos) p(0, 'CIRCLE', 8, c.camada, 62, aci(c.cor), 10, n(c.x), 20, n(c.y), 30, '0.0000', 40, n(c.r));
    p(0, 'ENDSEC', 0, 'EOF'); return l.join('\r\n') + '\r\n';
  }
  raiz.Modelo3d = { montar, dxf, triangulos };
  if (typeof module !== 'undefined') module.exports = raiz.Modelo3d;
})(typeof window !== 'undefined' ? window : globalThis);
