// Folhas A4 paisagem (842 x 595 pt) em SVG: servem para a prévia e para o PDF.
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
  const cabe = (s, w, t) => { s = limpa(s); const m = Math.floor(w / (t * .53)); return s.length > m ? s.slice(0, Math.max(1, m - 3)) + '...' : s; };
  function quebra(s, w, t) {
    const m = Math.floor(w / (t * .5)), out = [];
    for (const par of String(s).split('\n')) {
      let l = '';
      for (const p of par.split(' ')) { if ((l + ' ' + p).length > m && l) { out.push(l); l = p; } else l = l ? l + ' ' + p : p; }
      out.push(l);
    }
    return out;
  }
  const cota = (x1, x2, y, s) => L(x1, y, x2, y) + L(x1, y - 3, x1, y + 3) + L(x2, y - 3, x2, y + 3) + T((x1 + x2) / 2, y - 3, s, { a: 'middle' });
  const falta = (x, y, w, h) => T(x + w / 2, y + h / 2, 'Desenho disponível após informar lança, raio, base de apoio e peça', { a: 'middle', c: '#666' });
  const pronto = r => r.larg && r.alt && r.comp && r.sobe != null && r.guindastes.every(g => g.angulo && g.rmax && g.lanca && g.bc && g.bl && g.ponta) && (!r.dois || r.d1 && r.d2);

  // Vista lateral em escala.
  function corte(r, X, Y, W, H) {
    if (!pronto(r)) return falta(X, Y, W, H);
    const [a, b] = r.guindastes, h = a.rmax;
    const x0 = -a.bc - 1, x1 = b ? h + b.rmax + b.bc + 1 : h + Math.max(r.larg, 3) + 1;
    const top = Math.max(...r.guindastes.map(g => g.ponta), r.sobe + r.alt) + 1.5;
    const e = Math.min(W / (x1 - x0), (H - 22) / top), ox = X + (W - e * (x1 - x0)) / 2, chao = Y + H - 20;
    const px = x => ox + (x - x0) * e, py = y => chao - y * e;
    let s = R(X, chao, W, 4, { f: CZ, c: CZ }) + L(X, chao, X + W, chao);
    s += R(px(h - r.larg / 2), py(r.sobe + r.alt), r.larg * e, r.alt * e, { f: '#fff', w: 1.2 });
    r.guindastes.forEach((g, k) => {
      const c = k ? h + b.rmax : 0, d = k ? -1 : 1, q = x => px(c + d * x);
      const caixa = (xa, xb, ya, yb, o) => { const m = q(xa), n = q(xb); return R(Math.min(m, n), py(yb), Math.abs(n - m), (yb - ya) * e, o); };
      const m = g.bc / 2;
      s += caixa(-m * 1.45, m * 1.05, 1, 1.7, { f: AM }) + caixa(-m * 1.45, -m * .95, 1.7, 2.9, { f: AM });
      for (const w of [-1.15, -.55, .15, .65]) s += C(q(w * m), py(.55), .55 * e, { f: '#333' });
      for (const w of [-m, m]) s += caixa(w - .12, w + .12, .2, 1.3, { f: '#111' }) + caixa(w - .7, w + .7, 0, .2, { f: '#8a6b45' });
      s += caixa(-2.6, 1.1, 1.7, 2.9, { f: '#333' });
      const pe = g.rmax - g.lanca * Math.cos(rad(g.angulo)), A = [q(pe), py(PE_LANCA)], B = [q(g.rmax), py(g.ponta)];
      const lp = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / lp, ny = (B[0] - A[0]) / lp;
      const la = .5 * e, lb = .28 * e;
      s += P([[A[0] + nx * la, A[1] + ny * la], [B[0] + nx * lb, B[1] + ny * lb], [B[0] - nx * lb, B[1] - ny * lb], [A[0] - nx * la, A[1] - ny * la]], { f: AM, w: .9 });
      for (const t of [.35, .55, .75]) { const l = la + (lb - la) * t, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; s += L(x + nx * l, y + ny * l, x - nx * l, y - ny * l); }
      const meio = [(A[0] + B[0]) / 2 - d * (la + 14), (A[1] + B[1]) / 2];
      s += T(meio[0], meio[1], 'L ' + f(g.lanca) + ' m', { a: k ? 'start' : 'end', b: 1 }) + T(meio[0], meio[1] + 10, f(g.angulo) + '°' + (g.anguloEst ? ' (est.)' : ''), { a: k ? 'start' : 'end' });
      if (g.gancho != null) {
        // Nos planos com dois guindastes os ganchos se projetam no mesmo ponto; o deslocamento mínimo separa as linhas.
        const gx = px(h) + (r.dois ? (k ? 3 : -3) : 0), gy = py(g.gancho), v = Math.min(g.vao || 0, r.larg) / 2 * e, py2 = py(r.sobe + r.pega);
        s += L(B[0], B[1], gx, gy, { w: .8 }) + R(gx - 2.5, gy - 8, 5, 8, { f: '#111' }) + L(gx, gy, gx - v, py2) + L(gx, gy, gx + v, py2);
      }
      s += cota(Math.min(q(0), q(g.rmax)), Math.max(q(0), q(g.rmax)), chao + 15, 'R ' + f(g.rmax) + ' m');
      s += T(q(-m * 1.45), py(3.3), r.dois ? 'Guindaste ' + g.i : 'Guindaste', { a: k ? 'end' : 'start', b: 1 });
    });
    return s;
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

  function linga(g, d, X, Y, W, H) {
    if (g.beta == null || !g.pernas) return T(X + W / 2, Y + H / 2, 'Informe a linga para desenhar a amarração', { a: 'middle', c: '#666' });
    const p = 'g' + g.i + '_', cx = X + W * .36, y0 = Y + 34, y1 = Y + H - 62, v = Math.min(W * .28, Math.max(g.pernas > 1 ? 9 : 0, (y1 - y0) * Math.tan(rad(g.beta))));
    let s = R(cx - 5, y0 - 16, 10, 16, { f: '#111' });
    s += R(cx - Math.max(v + 14, 50), y1, Math.max(v + 14, 50) * 2, 32, { f: CZ, w: 1 }) + T(cx, y1 + 20, 'Peça', { a: 'middle' });
    const xs = g.pernas === 1 ? [0] : g.pernas === 2 ? [-v, v] : g.pernas === 3 ? [-v, 0, v] : [-v, -v * .5, v * .5, v];
    for (const x of xs) s += L(cx, y0, cx + x, y1, { w: 1.6 }) + C(cx + x, y1, 2.5, { f: AM });
    [`${d[p + 'ltipo'] || 'Linga'} ${d[p + 'ldesc'] || ''}`, `${f(g.pernas)} perna(s) x ${f(g.lcomp)} m`, `Capacidade: ${d[p + 'lcap'] || '-'} t`, `Ângulo com a vertical: ${f(g.beta)}°`, `Entre pernas: ${f(2 * g.beta)}°`, `Tração por perna: ${f(g.tracao, 0)} kg`]
      .forEach((t, i) => s += T(X + W * .66, y0 + 14 + i * 13, cabe(t, W * .34, 7.5), { b: i === 0 }));
    return s + T(X + 8, Y + H - 8, 'Esquema fora de escala', { c: '#666', t: 6.5 });
  }
  function patola(g, X, Y, W, H) {
    const q = g.dorm;
    if (!g.area || q.n > 30) return T(X + W / 2, Y + H / 2, 'Informe os dormentes para desenhar o patolamento', { a: 'middle', c: '#666' });
    const tot = q.n * q.l, e = Math.min(W * .7 / q.c, (H - 70) / tot), x = X + (W - q.c * e) / 2, y = Y + 24;
    let s = '';
    for (let i = 0; i < q.n; i++) s += R(x, y + i * q.l * e, q.c * e, q.l * e, { f: '#e3d3b8' });
    const l = Math.min(50 * e, tot * e * .8);
    s += R(X + W / 2 - l / 2, y + tot * e / 2 - l / 2, l, l, { f: AM }) + C(X + W / 2, y + tot * e / 2, l * .3, { f: '#fff' });
    return s + T(X + W / 2, Y + H - 24, `${f(q.n)} dormentes de ${f(q.c)} x ${f(q.l)} cm por patola`, { a: 'middle', b: 1 }) +
      T(X + W / 2, Y + H - 12, `Pressão no solo: ${f(g.pressao, 2)} kg/cm²`, { a: 'middle' });
  }

  function tabela(x, y, w, titulo, linhas, ah = 13.4) {
    let s = R(x, y, w, 15, { f: AM }) + T(x + 5, y + 10.5, titulo, { b: 1, t: 8 }); y += 15;
    for (const [a, v, u] of linhas) {
      s += R(x, y, w, ah, { w: .35 }) + L(x + w * .5, y, x + w * .5, y + ah, { w: .35 }) + T(x + 5, y + 9.4, a, { t: 7 }) +
        T(x + w * .5 + 5, y + 9.4, cabe((v == null || v === '' ? '-' : v) + (u && v != null && v !== '' && v !== '-' ? ' ' + u : ''), w * .5 - 8, 7), { b: 1, t: 7 });
      y += ah;
    }
    return { s, y };
  }

  const VEREDITO = {
    falha: ['NÃO EXECUTAR: há critério não atendido', '#b3261e'],
    pendente: ['INCOMPLETO: faltam dados obrigatórios', '#8a5a00'],
    atencao: ['EM ANÁLISE: há pontos de atenção a resolver', '#8a5a00'],
    ok: ['Critérios calculados atendidos. Válido somente com a assinatura do responsável técnico.', '#111']
  };
  const NOME = { ok: 'Atende', falha: 'NÃO ATENDE', pendente: 'PENDENTE', atencao: 'ATENÇÃO' };
  const COR = { ok: '#111', falha: '#b3261e', pendente: '#8a5a00', atencao: '#8a5a00' };
  const data = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? s.split('-').reverse().join('/') : s || '-';

  function gerar(d, r) {
    const paginas = [], X = 24, W = 794, Y = 66, FIM = 528;
    const nova = (tit, corpo) => paginas.push([tit, corpo]);
    for (const g of r.guindastes) {
      const p = 'g' + g.i + '_', v = k => d[p + k], w = 389, x2 = X + w + 16;
      const t1 = tabela(X, Y, w, '1. Configuração do equipamento', [
        ['Equipamento', v('modelo')], ['Capacidade nominal', v('nominal'), 't'], ['Base de apoio (C x L)', `${v('bc') || '-'} x ${v('bl') || '-'}`, 'm'], ['Contrapeso', v('contrapeso'), 't'],
        ['Comprimento de lança', v('lanca'), 'm'], ['Ângulo da lança', f(g.angulo) + (g.anguloEst ? ' (estimado)' : ''), 'graus'], ['Desconto por jib/acessório', v('jib'), 'kg'],
        ['Moitão: peso', v('moitao'), 'kg'], ['Moitão: capacidade', v('capmoitao'), 't'], ['Passadas de cabo', v('passadas')], ['Capacidade por perna de cabo', v('capperna'), 'kg'], ['Fonte da tabela de carga', v('fonte')]]);
      const t2 = tabela(X, t1.y + 7, w, '2. Condições operacionais', [
        ['Raio mínimo / máximo', `${f(g.rmin)} / ${f(g.rmax)}`, 'm'], ['Capacidade no raio mínimo', f(g.cmin, 0), 'kg'], ['Capacidade no raio máximo', f(g.cmax, 0), 'kg'],
        ['Carga total no guindaste', f(g.total), 'kg'], ['Taxa de utilização (pior caso)', f(g.pior), '%'], ['Limite adotado', f(r.limite), '%'], ['Margem até a capacidade', f(g.folga), '%'],
        ['Vento admissível / previsto', `${v('vento') || '-'} / ${d.ventoprev || '-'}`, 'm/s']]);
      const t3 = tabela(X, t2.y + 7, w, '3. Acessórios de içamento', [
        ['Linga', `${v('ltipo') || ''} ${v('ldesc') || ''}`], ['Pernas x comprimento', `${v('pernas') || '-'} x ${v('lcomp') || '-'}`, 'm'], ['Capacidade / ângulo da plaqueta', `${v('lcap') || '-'} t / até ${v('lang') || '-'}°`],
        ['Manilhas (capacidade cada)', g.semManilha ? 'Não usadas' : v('manilha'), g.semManilha ? '' : 't'], ['Peso das lingas + outros', g.pesoLinga == null || g.outros == null ? null : f(g.pesoLinga + g.outros, 2), 'kg']]);
      const t4 = tabela(x2, Y, w, '4. Patolamento', [['Carga máxima por patola', f(g.patola, 0) + (g.patolaEst ? ' (est.)' : ''), 'kg'], ['Dormentes por patola', `${v('dqtd') || '-'} de ${v('dcomp') || '-'} x ${v('dlarg') || '-'}`, 'cm'],
        ['Área de apoio', f(g.area, 0), 'cm²'], ['Resistência mínima exigida', f(g.pressao, 2), 'kg/cm²'], ['Resistência informada do solo', d.solo, 'kg/cm²']]);
      const t5 = tabela(x2, t4.y + 7, w, '5. Cabo do guindaste', [['Comprimento estendido', f(g.cabo) + (g.caboEst ? ' (est.)' : ''), 'm'], ['Peso por metro', v('ckgm'), 'kg/m'], ['Peso total (todas as passadas)', f(g.pesoCabo), 'kg']]);
      const t6 = tabela(x2, t5.y + 7, w, '6. Identificação', [['Cliente', d.cliente], ['Local', d.local], ['Área', d.area], ['Descrição', d.descricao], ['Peça', d.peca], ['Peso da peça', d.peso && f(r.peso, 1), 'kg'], ['Data de emissão', data(d.data)], ['ART', d.art]]);
      let s = t1.s + t2.s + t3.s + t4.s + t5.s + t6.s, y = t6.y + 7;
      s += R(x2, y, w, 15, { f: AM }) + T(x2 + 5, y + 10.5, '7. Assinaturas', { b: 1, t: 8 }); y += 15;
      for (const [q, nome, cargo] of [['Elaboração', d.elaborador, d.cargoelab], ['Aprovação técnica', d.aprovador, [d.cargoaprov, d.crea && 'CREA ' + d.crea].filter(Boolean).join(' - ')], ['Operador', d['g' + g.i + '_operador'], '']]) {
        s += R(x2, y, w, 36, { w: .35 }) + T(x2 + 5, y + 9, q, { t: 6.5, c: '#555' }) + T(x2 + 5, y + 20, cabe(nome || '', w * .5, 7.5), { b: 1 }) + T(x2 + 5, y + 31, cabe(cargo || '', w * .5, 7), { t: 7 }) + L(x2 + w * .55, y + 26, x2 + w - 8, y + 26) + T(x2 + w * .55, y + 33, 'Assinatura e data', { t: 6, c: '#555' });
        y += 36;
      }
      nova(r.dois ? 'Guindaste ' + g.i : 'Dados do guindaste', s);
    }
    nova('Vista de corte', corte(r, X + 6, Y + 6, W - 12, FIM - Y - 24) + T(X, FIM - 2, 'Geometria em escala com os dados informados. Os equipamentos são representações simplificadas.', { c: '#666', t: 6.5 }));
    nova('Vista de topo', topo(r, X + 6, Y + 6, W - 12, FIM - Y - 24) + T(X, FIM - 2, 'Círculos tracejados: raio máximo de trabalho. Peça desenhada com a largura voltada para a lança.', { c: '#666', t: 6.5 }));
    { const n = r.guindastes.length, h = (FIM - Y) / n; let s = '';
      r.guindastes.forEach((g, k) => { const y = Y + k * h; s += R(X, y, W / 2, h) + R(X + W / 2, y, W / 2, h) + T(X + 8, y + 14, (n > 1 ? 'Guindaste ' + g.i + ': patolamento' : 'Patolamento'), { b: 1 }) + T(X + W / 2 + 8, y + 14, (n > 1 ? 'Guindaste ' + g.i + ': amarração' : 'Amarração'), { b: 1 }) + patola(g, X, y, W / 2, h) + linga(g, d, X + W / 2, y, W / 2, h); });
      nova('Patolamento e amarração', s); }
    { // Memória de cálculo
      const w = (W - 16) / 2; let s = '';
      r.guindastes.forEach((g, k) => { const k1 = v => f(v, 1);
        s += tabela(X + k * (w + 16), Y, w, 'Memória de cálculo' + (r.dois ? ' - guindaste ' + g.i : ''), [
          ['Peso da peça', k1(r.peso), 'kg'], ['Margem sobre o peso', k1(r.margem), '%'], ['Parcela da peça neste guindaste', g.fr == null ? '-' : f(g.fr * 100, 2), '%'], ['A. Carga da peça', k1(g.carga), 'kg'],
          ['B. Moitão', k1(g.moitao), 'kg'], ['C. Lingas (pernas x m x kg/m)', f(g.pesoLinga, 2), 'kg'], ['D. Manilhas, balancim e outros', k1(g.outros), 'kg'], ['E. Cabo (passadas x m x kg/m)', f(g.pesoCabo, 2), 'kg'], ['F. Desconto por jib', k1(g.jib), 'kg'],
          ['Carga total (A+B+C+D+E+F)', k1(g.total), 'kg'], ['Utilização no raio máximo', k1(g.util), '%'], ['Utilização no raio mínimo', k1(g.utilMin), '%'], ['Ângulo da linga com a vertical', k1(g.beta), 'graus'],
          ['Tração por perna: A / (n x cos)', f(g.tracao, 0), 'kg'], ['Altura estimada da ponta da lança', k1(g.ponta), 'm'], ['Altura necessária do gancho', k1(g.gancho), 'm'], ['Pressão: carga da patola / área', f(g.pressao, 2), 'kg/cm²']]).s; });
      const y = Y + 262; s += T(X, y, 'Hipóteses adotadas', { b: 1, t: 9 });
      ['A capacidade vem da tabela de carga do fabricante, para a configuração exata de lança, contrapeso, base de apoio e quadrante. Esta ferramenta não a calcula.',
        r.dois ? `Dois guindastes: carga dividida pela posição do centro de gravidade (${d.d1 || '-'} m e ${d.d2 || '-'} m), peça nivelada, cabos verticais e movimentos sincronizados.` : 'Gancho na vertical do centro de gravidade, peça nivelada e cabo vertical.',
        'Lingas de 3 ou 4 pernas: só 2 pernas contam na tração por perna, por tratar a peça como rígida.',
        'Pé da lança a 2,5 m do piso; 2,0 m reservados para moitão e limite de subida; meia seção da lança de 0,5 m. Alturas e folgas são estimativas, sem flexão da lança.',
        'Pressão uniforme sob os dormentes, que devem ter rigidez para distribuir a carga. Solo nivelado, sem galerias, valas ou taludes próximos.',
        'Não são verificados: olhais e pontos de pega, estabilidade e resistência da peça, força do vento sobre a peça, efeitos dinâmicos além da margem adotada.']
        .reduce((yy, t, i) => { for (const l of quebra((i + 1) + '. ' + t, W, 8)) { s += T(X, yy, l, { t: 8 }); yy += 11.5; } return yy + 3.5; }, y + 16);
      nova('Memória de cálculo', s); }
    { // Verificações
      const cols = [0, 90, 280, 380, 490, 570]; let s = '', y = Y, itens = r.checks.slice(), parte = 1;
      const cab = () => { s = R(X, Y, W, 15, { f: AM }); ['Escopo', 'Verificação', 'Resultado', 'Critério', 'Situação', 'Observação'].forEach((t, i) => s += T(X + cols[i] + 5, Y + 10.5, t, { b: 1, t: 8 })); y = Y + 15; };
      cab();
      for (const c of itens) {
        const obs = c.nota ? quebra(c.nota, W - cols[5] - 8, 6.5) : [''], h = Math.max(13.4, obs.length * 8 + 5);
        if (y + h > FIM) { nova('Verificações' + (parte++ > 1 ? ' (cont.)' : ''), s); cab(); }
        s += R(X, y, W, h, { w: .35 });
        [c.g ? (r.dois ? 'Guindaste ' + c.g : 'Guindaste') : 'Geral', c.nome, c.valor, c.limite, NOME[c.status]].forEach((t, i) => s += T(X + cols[i] + 5, y + 9.4, cabe(t, cols[i + 1] - cols[i] - 6, 7), { t: 7, b: i === 4, c: i === 4 ? COR[c.status] : '#111' }));
        obs.forEach((o, i) => s += T(X + cols[5] + 5, y + 9.2 + i * 8, o, { t: 6.5 })); y += h;
      }
      nova('Verificações' + (parte > 1 ? ' (cont.)' : ''), s); }
    { let y = Y + 12, s = '';
      const blocos = [['Antes de içar', ['Confirmar em campo o peso, o centro de gravidade e os pontos de pega da peça.', 'Confirmar a resistência e o nivelamento do solo. Patolar sempre sobre dormentes, pranchas ou chapas.', 'Inspecionar lingas, manilhas, ganchos e cabo. Retirar de uso o que estiver danificado ou sem identificação de capacidade.', 'Conferir lança, contrapeso, abertura das patolas e passadas com este plano e com a tabela do fabricante.', 'Isolar e sinalizar a área. Definir um único sinaleiro e testar a comunicação.']],
        ['Durante a operação', ['Fazer içamento de teste a poucos centímetros do piso e verificar estabilidade, freios e patolas.', 'Ninguém permanece nem passa sob a carga suspensa.', 'Parar se o vento passar do limite, se houver raio, chuva forte ou perda de comunicação.', 'Não soldar em peça suspensa pelo guindaste.', 'Perto de rede elétrica, seguir a análise específica e a NR-10.', ...(r.dois ? ['Com dois guindastes: um só comando, movimentos lentos, um movimento por vez, cabos na vertical.'] : [])]],
        ['Validade', ['Qualquer mudança de peça, peso, equipamento, acessório, posição ou solo exige revisão deste plano.', 'O plano só vale com a assinatura do responsável técnico habilitado e, quando exigida, com a ART.']]];
      for (const [t, l] of blocos) { s += T(X, y, t, { b: 1, t: 10 }); y += 15; for (const i of l) for (const [k, q] of quebra(i, W - 20, 8.5).entries()) { if (!k) s += C(X + 5, y - 3, 1.5, { f: '#111' }); s += T(X + 14, y, q, { t: 8.5 }); y += 13.5; } y += 9; }
      if (d.obs) { s += T(X, y, 'Observações', { b: 1, t: 10 }); y += 15; for (const q of quebra(d.obs, W, 8.5)) { if (y > FIM - 6) break; s += T(X, y, q, { t: 8.5 }); y += 12; } }
      nova('Condições gerais', s); }

    const [msg, cor] = VEREDITO[r.veredito];
    return paginas.map(([tit, corpo], i) => {
      let s = `<rect width="842" height="595" fill="#fff"/>` + corpo + R(14, 14, 814, 567, { w: 1.2 }) + L(14, 56, 828, 56);
      const logo = /^data:image\/png;base64,[\w+/=]+$/.test(d.logo || '');
      s += logo ? `<image x="22" y="19" width="104" height="32" preserveAspectRatio="xMinYMid meet" href="${d.logo}"/>` : T(24, 39, cabe(d.empresa || '', 200, 11), { t: 11, b: 1 });
      s += T(421, 40, 'PLANO DE MOVIMENTAÇÃO DE CARGA', { t: 14, b: 1, a: 'middle' }) + T(818, 39, tit, { t: 10, a: 'end' });
      s += L(14, 534, 828, 534) + T(24, 546, d.exemplo ? 'EXEMPLO FICTÍCIO: NÃO USAR EM CAMPO' : msg, { b: 1, t: 8.5, c: d.exemplo ? '#b3261e' : cor }) + L(14, 552, 828, 552);
      s += T(24, 563, cabe(`${d.empresa || ''}   ${d.contato || ''}`, 440, 7), { t: 7 }) + T(24, 574, cabe('Cliente: ' + (d.cliente || '-'), 440, 7), { t: 7 });
      s += T(818, 563, cabe(`Plano ${d.numero || '-'}   Revisão ${d.revisao || '0'}`, 330, 8), { a: 'end', b: 1, t: 8 }) + T(818, 574, `Emissão ${data(d.data)}   Folha ${i + 1} de ${paginas.length}`, { a: 'end', t: 7 });
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 842 595" width="842" height="595" role="img" aria-label="Folha ${i + 1}: ${esc(tit)}">${s}</svg>`;
    });
  }
  raiz.Folhas = { gerar, corte, VEREDITO, NOME, esc };
})(window);
