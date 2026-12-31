// Folhas A4 paisagem (842 x 595 pt) em SVG: servem para a prévia e para o PDF.
(function (raiz) {
  const { f, rad } = raiz.Calc, D3 = raiz.Desenhos, Campo = raiz.Campo, Nr18 = raiz.Nr18;
  const { T, L, R, C, limpa, esc, AM, CZ, pronto, corte, topo, iso, alcance } = D3;
  const cabe = (s, w, t) => { s = limpa(s); const m = Math.floor(w / (t * .53)); return s.length > m ? s.slice(0, Math.max(1, m - 3)) + '...' : s; };
  function quebra(s, w, t) {
    const m = Math.floor(w / (t * .5)), out = [];
    for (const par of String(s).split('\n')) {
      let l = '';
      for (const p of par.split(' ').flatMap(p => p.length > m ? p.match(new RegExp(`.{1,${Math.max(1, m)}}`, 'gu')) : [p])) { if ((l + ' ' + p).length > m && l) { out.push(l); l = p; } else l = l ? l + ' ' + p : p; }
      out.push(l);
    }
    return out;
  }
  // Texto digitado: troca os símbolos linha por linha e mantém as quebras.
  const linhas = s => String(s || '').split(/\r?\n/).map(limpa).join('\n');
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
    const tot = q.n * q.l, e = Math.min(W * .7 / q.c, (H - 70) / tot), x = X + (W - q.c * e) / 2, y = Y + 24 + (H - 70 - tot * e) / 2;
    let s = '';
    for (let i = 0; i < q.n; i++) s += R(x, y + i * q.l * e, q.c * e, q.l * e, { f: '#e3d3b8' });
    const l = Math.min(50 * e, tot * e * .8);
    s += R(X + W / 2 - l / 2, y + tot * e / 2 - l / 2, l, l, { f: AM }) + C(X + W / 2, y + tot * e / 2, l * .3, { f: '#fff' });
    return s + T(X + W / 2, Y + H - 24, `${f(q.n)} dormentes de ${f(q.c)} x ${f(q.l)} cm por patola`, { a: 'middle', b: 1 }) +
      T(X + W / 2, Y + H - 12, `Pressão no solo: ${f(g.pressao, 2)} kg/cm²`, { a: 'middle' });
  }

  // Capacidade por raio, carga total e limite adotado.
  function curva(g, r, d, X, Y, W, H) {
    const p = g.tab.pts, x0 = X + 50, y0 = Y + H - 30, w = W - 70, h = H - 66, rm = p[p.length - 1][0] * 1.05, cm = Math.max(...p.map(q => q[1]), g.total || 0) * 1.1;
    const px = v => x0 + v / rm * w, py = v => y0 - v / cm * h, lim = (r.limite || 100) / 100;
    let s = T(X, Y + 12, g.munck ? 'Munck' + (r.dois ? ' ' + g.i : '') : `${r.dois ? 'Guindaste ' + g.i + ': l' : 'L'}ança de ${f(g.lanca, 2)} m`, { b: 1, t: 10 });
    s += T(X, Y + 25, g.rPermitido ? `Com ${f(g.total, 0)} kg e limite de ${f(r.limite)}%, o maior raio da tabela que atende é ${f(g.rPermitido)} m.` : 'Nenhum raio da tabela atende à carga e ao limite informados.', { t: 8, c: g.rPermitido ? '#111' : '#b3261e' });
    const passo = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000].find(v => cm / v <= 6) || 500000;
    for (let v = 0; v <= cm; v += passo) s += L(x0, py(v), x0 + w, py(v), { c: v ? '#d5d5d0' : '#111', w: .5 }) + T(x0 - 5, py(v) + 2.5, f(v / 1000) + ' t', { a: 'end', t: 7 });
    let ult = -99; for (const [q] of p) if (px(q) - ult > 24) { s += L(px(q), y0, px(q), y0 + 3) + T(px(q), y0 + 12, f(q), { a: 'middle', t: 7 }); ult = px(q); }
    s += T(x0 + w, y0 + 23, 'Raio, m', { a: 'end', t: 7 });
    // Degraus: entre dois raios vale a capacidade do maior.
    const degrau = (k, o) => p.map((q, i) => (i ? L(px(p[i - 1][0]), py(q[1] * k), px(q[0]), py(q[1] * k), o) + L(px(p[i - 1][0]), py(p[i - 1][1] * k), px(p[i - 1][0]), py(q[1] * k), o) : '')).join('');
    s += degrau(1, { w: 1.6 }) + degrau(lim, { w: 1, d: '4 3', c: '#8a5a00' });
    s += T(px(p[1][0]) + 4, py(p[1][1]) - 5, 'Tabela do fabricante', { b: 1 }) + T(px(p[0][0]) + 4, py(p[1][1] * lim) + 11, `Limite de ${f(r.limite)}%`, { c: '#8a5a00', b: 1 });
    if (g.total && g.rmax <= rm) { const est = g.pior <= r.limite ? '#111' : '#b3261e';
      s += L(px(g.rmin), py(g.total), px(g.rmax), py(g.total), { w: 3, c: est }) + C(px(g.rmax), py(g.total), 5, { f: AM, w: 1.4, c: est }) + T(px(g.rmax) - 9, py(g.total) + 14, `Este içamento: ${f(g.total / 1000, 2)} t a ${f(g.rmax)} m`, { b: 1, a: 'end', c: est }); }
    return s;
  }

  function tabela(x, y, w, titulo, linhas, ah = 13.4) {
    let s = R(x, y, w, 15) + T(x + w / 2, y + 10.8, limpa(titulo).toLocaleUpperCase('pt-BR'), { a: 'middle', t: 8.4 }); y += 15;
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

  // Tabela com quebra de linha e de página. cols: [título, largura, negrito].
  function grade(cols, linhas, t, min, X, Y, FIM) {
    const pgs = []; let s = '', y = Y; const W = 762, k0 = W / cols.reduce((a, c) => a + c[1], 0); cols = cols.map(c => [c[0], c[1] * k0, c[2]]);
    const cab = () => { s = R(X, Y, W, 17); let x = X; for (const [n, w] of cols) { s += T(x + 6, Y + 11.8, n, { b: 1, t: 8 }); x += w; } y = Y + 17; };
    cab();
    for (const l of linhas) {
      const q = l.map((c, i) => quebra(limpa(c), cols[i][1] - 12, t)), h = Math.max(min, Math.max(...q.map(a => a.length)) * (t + 2.6) + 7);
      if (y + h > FIM) { pgs.push(s); cab(); }
      let x = X; q.forEach((a, i) => { s += R(x, y, cols[i][1], h, { w: .35 }); a.forEach((o, k) => { s += T(x + 6, y + t + 4.5 + k * (t + 2.6), o, { t, b: cols[i][2] }); }); x += cols[i][1]; }); y += h;
    }
    pgs.push(s); return pgs.map((p, i) => ({ s: p, y: i === pgs.length - 1 ? y : FIM }));
  }
  // Primeira folha: o que é, se passa e quanto sobra.
  const imagem = (u, X, Y, W, H) => `<image x="${X}" y="${Y}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet" href="${u}"/>`;
  const origem = (d, r) => r.guindastes.map(g => { const m = g.munck ? null : raiz.Modelos.achar(d[`g${g.i}_modelo`]); return (r.dois ? `Guindaste ${g.i}: ` : '') + (m ? `${r.dois ? 'm' : 'M'}edidas do manual, página ${m.pag} do PDF` + (m.est ? ` (proporção do desenho: ${m.est})` : '') : (r.dois ? 'm' : 'M') + 'áquina ilustrativa, sem medidas do fabricante'); }).join('. ') + '.';
  // Base CAD usada em cada guindaste e crédito dos autores (licença CC BY pede o nome).
  const creditos = (r, d = {}) => { const E = raiz.Encaixe, us = raiz.CAD ? [...new Set([...r.guindastes.map(g => E.qual(g.munck ? null : raiz.Modelos.achar(r.mapa.g[g.i - 1]?.modelo) || raiz.Modelos.generico(raiz.Calc.num(d[`g${g.i}_nominal`]) || 80), g.munck)), ...(r.guindastes.some(g => !g.munck) ? ['moitao'] : [])])].filter(b => raiz.CAD[b]) : []; return us.length ? 'Desenho de máquina semelhante, ajustado às medidas do modelo; não é o desenho do fabricante. Modelos 3D adaptados: ' + us.map(E.credito).join('; ') + '.' : ''; };
  // ---- Prancha no estilo de desenho técnico: moldura com grade 1 a 8 e A a F, título, carimbo e tabelas numeradas ----
  const PX = 50, PW = 778, PM = 438.9, PY = 48.5, PB = 548.6, PF = 581, MA = s => limpa(s).toLocaleUpperCase('pt-BR'), GN = (r, g) => (g.munck ? 'MUNCK' : 'GUINDASTE') + ' ' + String(g.i).padStart(2, '0');
  const Tc = (x, w, y, s, t, o = {}) => T(x + w / 2, y, cabe(s, w - 4, t), { a: 'middle', t, ...o });
  // Texto que encolhe até caber na largura.
  const enc = (x, y, s, w, t, o = {}) => { s = limpa(s); const q = Math.max(4.6, Math.min(t, w / Math.max(1, s.length * .56))); return T(x, y, cabe(s, w * 1.06, q), { ...o, t: q }); };
  const temLogo = d => /^data:image\/png;base64,[\w+/=]+$/.test(d.logo || '');
  function moldura(d, r, i, n, direita, inteira) {
    const cols = [0, 146.8, 244, 341.5, 438.9, 535.6, 633, 730.5, 842], ls = [14, 110.5, 208, 305, 402.6, 499.6, 581]; let s = R(PX, 14, PW, 567, { w: .9 });
    cols.slice(1, -1).forEach(x => s += L(x, 0, x, 14) + L(x, 581, x, 595)); ls.slice(1, -1).forEach(y => s += L(36, y, PX, y) + L(828, y, 842, y));
    for (let k = 0; k < 8; k++) { const x = k ? (cols[k] + cols[k + 1]) / 2 : 98.4, z = k === 7 ? 779 : x; s += T(z, 9.8, k + 1, { a: 'middle', t: 8 }) + T(z, 591, k + 1, { a: 'middle', t: 8 }); }
    for (let k = 0; k < 6; k++) { const y = (ls[k] + ls[k + 1]) / 2 + 3; s += T(43, y, 'ABCDEF'[k], { a: 'middle', t: 8 }) + T(835, y, 'ABCDEF'[k], { a: 'middle', t: 8 }); }
    const [msg, cor] = VEREDITO[r.veredito];
    s += L(PX, PY, inteira ? 828 : PM, PY) + L(140.5, 14, 140.5, PY) + (temLogo(d) ? `<image x="53" y="17" width="85" height="29" preserveAspectRatio="xMidYMid meet" href="${d.logo}"/>` : (() => { const q = quebra(limpa(d.empresa || ''), 84, 7.5).slice(0, 3); return q.map((t, k) => T(95, 33 - (q.length - 1) * 4.5 + k * 9, t, { a: 'middle', b: 1, t: 7.5 })).join(''); })());
    s += T(289.7, 31, 'PLANO DE MOVIMENTAÇÃO DE CARGA', { a: 'middle', t: 10.5 }) + enc(289.7, 42, d.exemplo ? 'EXEMPLO FICTÍCIO: NÃO USAR EM CAMPO' : msg, 290, 6.5, { a: 'middle', b: 1, c: d.exemplo ? '#b3261e' : cor });
    if (inteira) s += L(PM, 14, PM, PY) + enc(633.4, 34.5, MA(direita), 370, 10.5, { a: 'middle' });
    return s;
  }
  // Carimbo: rodapé direito de todas as folhas.
  function carimbo(d, r, i, n, x = PM) {
    const c = String(d.contato || ''), partes = c.split(/\n|\s[|;]\s|;\s|\s(?=(?:Tel|Fone|Cel|WhatsApp)\b)/i).flatMap(q => q.replace(/(\S+@\S+)\s+/g, '$1\n').split(/\n|\s+(?=\S+@\S+)/)).map(q => q.trim()).filter(Boolean), web = partes.filter(q => /@|www\.|https?:/.test(q)), resto = partes.filter(q => !web.includes(q));
    const x1 = x + (828 - x) * .39, x2 = 700, x3 = 762, w = 828 - x; let s = R(x, PB, w, 16.2) + R(x, 564.8, w, 16.2);
    const par = (a, b, t, v) => { const q = t.length * 4.35 + 6; return T(a + 2, 559.4, t, { t: 7 }) + enc(a + q, 559.4, v, b - a - q - 2, 6.2); };
    s += L(x1, PB, x1, 564.8) + L(x2, PB, x2, 564.8) + L(x3, PB, x3, 564.8) + par(x, x1, 'NÚMERO PLANO:', d.numero || '-') + par(x1, x2, 'PESO DA PEÇA:', d.peso ? f(r.peso / 1000, 2) + ' t' : '-') + par(x2, x3, 'REVISÃO:', String(d.revisao || '0').padStart(2, '0')) + par(x3, 828, 'FOLHA Nº:', `${String(i + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`);
    const w1 = w * .3, w3 = web.length ? 93 : 0; s += L(x + w1, 564.8, x + w1, 581) + (w3 ? L(828 - w3, 564.8, 828 - w3, 581) : '');
    const bloco = (a, b, tx, k) => { const q = (Array.isArray(tx) && tx.length === 2 ? tx : quebra(limpa([tx].flat().join(' - ')), b - a - 6, 5.8)).slice(0, 2); return q.map((t, j) => enc((a + b) / 2, q.length > 1 ? 571.3 + j * 6.8 : 575, t, b - a - 6, 5.8, { a: 'middle', b: 1 })).join(''); };
    return s + bloco(x, x + w1, d.empresa || '') + bloco(x + w1, 828 - w3, resto) + (w3 ? web.slice(0, 2).map((t, j, l) => enc(828 - w3 / 2, l.length > 1 ? 571.3 + j * 6.8 : 575, t, w3 - 4, 5.8, { a: 'middle', b: 1 })).join('') : '');
  }
  // Linhas de tabela no estilo do plano: rótulo, valor e unidade. Sem unidade, o valor ocupa as duas colunas.
  function quadro(x, y, w, titulo, linhas, cs, ah = 12) {
    let s = R(x, y, w, ah) + Tc(x, w, y + 9, MA(titulo), 8.4); y += ah;
    for (const [a, v, u, cor] of linhas) { const t = v == null || v === '' ? '-' : String(v); s += R(x, y, w, ah, { w: .5 }) + enc(x + 1.5, y + 8.7, MA(a) + (a ? ':' : ''), cs[0] - 3, 7) + L(x + cs[0], y, x + cs[0], y + ah, { w: .5 });
      if (u == null) s += enc(x + (cs[0] + w) / 2, y + 8.5, t, w - cs[0] - 6, 6.3, { a: 'middle', c: cor, b: cor ? 1 : 0 }); else s += enc(x + (cs[0] + cs[1]) / 2, y + 8.5, t, cs[1] - cs[0] - 4, 6.3, { a: 'middle', c: cor, b: cor ? 1 : 0 }) + L(x + cs[1], y, x + cs[1], y + ah, { w: .5 }) + enc(x + (cs[1] + w) / 2, y + 8.5, u, w - cs[1] - 6, 6.8, { a: 'middle' });
      y += ah; }
    return { s, y };
  }
  const vazio = (x, y, w, h) => h > 14 ? R(x, y, w, h) + L(x, y, x + w, y + h) : '';
  function folhaGuindaste(d, r, g, k) {
    const p = 'g' + g.i + '_', v = q => d[p + q], xd = 466.5, wd = 828 - xd, e = [180.5, 270], c = [180, 270], ruim = '#b3261e', est = (t, e) => t + (e && t !== '-' ? ' (estimado)' : '');
    const t1 = quadro(PX, PY, xd - PX, '1- Configuração do equipamento', [
      ['Equipamento', (g.munck ? 'CAMINHÃO MUNCK ' : '') + (v('modelo') || '')], ['Ano / número de série', v('ano') || v('serie') ? `${v('ano') || '-'} / ${v('serie') || '-'}` : ''], ['Capacidade nominal', v('nominal'), 'TONELADAS'], ['Base de apoio', v('bc') || v('bl') ? `${v('bc') || '-'} X ${v('bl') || '-'}` : '', 'METROS'],
      ...(g.munck ? [['Altura máxima do gancho', v('hgancho'), 'METROS']] : [['Contrapeso', v('contrapeso'), 'TONELADAS'], ['Comprimento de lança', v('lanca'), 'METROS']]), ['Desconto por acessório (jib)', v('jib') === '0' ? 'N/A' : v('jib'), v('jib') === '0' ? '' : 'KG'],
      [g.munck ? 'Peso do gancho' : 'Peso do moitão', v('moitao'), 'KG'], [g.munck ? 'Capacidade do gancho' : 'Capacidade do moitão', v('capmoitao'), 'TONELADAS'],
      ...(g.munck ? [] : [['Número de roldanas', v('roldanas'), ''], ['Capacidade por perna de cabo', v('capperna'), 'KG'], ['Nº de passadas de cabo', v('passadas'), ''], ['Ângulo da lança', est(f(g.angulo), g.anguloEst), 'GRAUS']]), ['Fonte da tabela de carga', v('fonte')]], e);
    const t2 = quadro(PX, t1.y, xd - PX, '2- Condições operacionais', [
      ['Raio máximo de trabalho', f(g.rmax), 'METROS'], ['Raio mínimo de trabalho', f(g.rmin), 'METROS'], ['Capacidade de içamento no raio máximo', f(g.cmax, 0), 'KG'], ['Capacidade de içamento no raio mínimo', f(g.cmin, 0), 'KG'],
      ['Peso a ser movimentado', f(Campo.noTeste(g), 1), 'KG'], ['', g.total == null ? '' : f(Campo.noTeste(g) / 1000, 1), 'TONELADAS'], ['Taxa de utilização' + (g.jib > 0 ? ' (com desconto do jib)' : ''), f(g.pior), '%', g.pior > r.limite ? ruim : null], ['Limite de utilização adotado', f(r.limite), '%'], ['Folga até a capacidade', f(g.folga), '%'],
      ['Velocidade admissível do vento', f(g.vlim), 'M/S'], ['Vento previsto', f(g.vprev), 'M/S', g.vprev > g.vlim ? ruim : null]], e);
    const t3 = quadro(PX, t2.y, xd - PX, '3- Acessórios de içamento', [
      ['Fornecimento', v('lforn') || d.empresa], [v('ltipo') || 'Linga', v('lcomp') ? `${v('ldesc') ? v('ldesc') + ' x ' : ''}${v('lcomp')} m` : v('ldesc')], ['Quantidade', v('pernas') ? `1 conjunto de ${v('pernas')} perna${v('pernas') === '1' ? '' : 's'}` : '', ''], ['Modelo de amarração', v('lang') ? `DIRETO ATÉ ${v('lang')}º` : ''],
      ['Capacidade do conjunto', v('lcap'), 'TONELADAS'], ['Manilhas (capacidade de cada)', g.semManilha ? 'N/A' : v('manilha'), g.semManilha ? '' : 'TONELADAS'], ['Peso total', g.pesoLinga == null || g.outros == null ? null : f(g.pesoLinga + g.outros, 2), 'KG']], e);
    const t4 = quadro(xd, PY, wd, '4- Patolamento', [['Equipamento', v('modelo')], ['Carga máxima exigida por patola', est(f(g.patola, 0), g.patolaEst), 'kg'], ['Material de patolamento', v('dqtd') || v('dcomp') ? `${v('dqtd') || '-'} DORMENTES: ${v('dcomp') || '-'}x${v('dlarg') || '-'}` : '', 'cm'], ['Área de patolamento', f(g.area, 0), 'cm²'],
      ['Resistência mínima exigida do terreno', f(g.pressao, 2), 'kg/cm²'], ['Resistência do terreno' + (d.solotipo ? ' (sem laudo)' : ''), d.solo, 'kg/cm²', g.pressao > raiz.Calc.num(d.solo) ? ruim : null]], c);
    const t5 = g.munck ? { s: '', y: t4.y } : quadro(xd, t4.y, wd, '5- Cabo do guindaste', [['Comprimento', est(f(g.cabo), g.caboEst), 'm'], ['Peso por metro', v('ckgm'), 'kg/m'], ['Peso total (todas as passadas)', f(g.pesoCabo), 'kg']], c);
    let s = t1.s + t2.s + t3.s + t4.s + t5.s + vazio(PX, t3.y, xd - PX, PF - t3.y), y = t5.y; const fim = k ? PB - 36 : 376.8, [msg, cor] = VEREDITO[r.veredito];
    // Situação do plano: nunca some, mesmo quando sobra pouco espaço.
    s += R(xd, y, wd, 12) + Tc(xd, wd, y + 9, (g.munck ? '5' : '6') + '- SITUAÇÃO DO PLANO', 8.4); y += 12;
    for (const l of quebra(msg, wd - 16, 8.5)) { y += 11.5; s += T(xd + 8, y, l, { b: 1, t: 8.5, c: cor }); }
    if (r.critico) for (const l of quebra('IÇAMENTO CRÍTICO: ' + r.critico + '.', wd - 16, 7.5)) { y += 10; s += T(xd + 8, y, l, { b: 1, t: 7.5 }); }
    y += 3; const ruins = ['falha', 'pendente', 'atencao'].flatMap(q => r.checks.filter(o => o.status === q && (!o.g || o.g === g.i || !k))), cabem = Math.max(1, Math.floor((fim - y - 16) / 10));
    ruins.slice(0, ruins.length > cabem ? cabem - 1 : cabem).forEach(o => { y += 10; s += T(xd + 8, y, cabe(`${NOME[o.status]}: ${o.nome}${o.g && r.dois ? ` (guindaste ${o.g})` : ''}`, wd - 16, 7), { t: 7, c: COR[o.status] }); });
    if (ruins.length > cabem) { y += 10; s += T(xd + 8, y, `e mais ${ruins.length - cabem + 1}, na folha de verificações`, { t: 7 }); }
    y += 8; s += L(xd, y, 828, y) + L(xd, PY, xd, PF) + vazio(xd, y, wd, fim - y);
    const cel = (a, b, y0, h, t, val, o = {}) => R(a, y0, b - a, h, { w: .5 }) + enc(a + 1.5, y0 + 7, t, b - a - 3, 6.8) + (val ? enc(o.m ? (a + b) / 2 : a + 2, y0 + h - 4, val, b - a - 4, o.t || 7, { a: o.m ? 'middle' : null }) : '');
    if (k) return s + cel(xd, 646.6, fim, 36, 'OPERADOR DO EQUIP:', v('operador')) + cel(646.6, 720, fim, 36, 'MATRÍCULA:') + cel(720, 828, fim, 36, 'ASSINATURA:');
    const rev = String(d.revisao || '0'), xs = [xd, 485.5, 585, 647, 828]; y = 376.8;
    [[rev, data(d.data), d.elaborador, /^0*$/.test(rev) ? 'EMISSÃO INICIAL' : 'REVISÃO ' + rev], ['REV.', 'DATA', 'RESP.', 'DESCRIÇÃO']].forEach(l => { l.forEach((t, j) => s += R(xs[j], y, xs[j + 1] - xs[j], 12.6, { w: .5 }) + enc((xs[j] + xs[j + 1]) / 2, y + 9, t || '-', xs[j + 1] - xs[j] - 4, 7, { a: 'middle' })); y += 12.6; });
    s += cel(xd, 585, y, 19, 'ELABORAÇÃO DA REVISÃO:') + cel(585, 647, y, 19, 'CARGO:') + cel(647, 737, y, 19, 'ASSINATURA:') + cel(737, 828, y, 25, 'OPERADOR DO EQUIP:', v('operador'), { t: 6.5 }); const y1 = y + 25; y += 19;
    s += cel(xd, 585, y, 24, 'ELABORAÇÃO:', d.elaborador) + cel(585, 647, y, 24, 'CARGO:', d.cargoelab, { t: 6 }) + cel(647, 737, y, 24, 'ASSINATURA:') + cel(737, 828, y1, 20, 'MATRÍCULA:'); y += 24;
    s += cel(xd, 585, y, 25, 'APROVAÇÃO:', d.aprovador) + cel(585, 647, y, 25, 'CARGO:', d.crea ? 'CREA ' + d.crea : d.cargoaprov, { t: 6 }) + (d.crea ? enc(587, y + 14, d.cargoaprov, 58, 6) : '') + cel(647, 737, y, 25, 'ASSINATURA:') + cel(737, 828, y1 + 20, y + 25 - y1 - 20, 'ASSINATURA:'); y += 25;
    const h = (PB - y) / 5, lin = (t, val, a = xd, b = 828) => { const q = t.length * 4.25 + 6; return R(a, y, b - a, h, { w: .5 }) + T(a + 1.5, y + h / 2 + 2.6, t, { t: 7 }) + enc(a + q, y + h / 2 + 2.4, val || '-', b - a - q - 3, 6.3); };
    s += lin('DESCRIÇÃO:', d.descricao); y += h; s += lin('LOCAL DA MOVIMENTAÇÃO:', [d.local, d.endereco].filter(Boolean).join(' - ')); y += h; s += lin('ÁREA DA MOVIMENTAÇÃO:', d.area); y += h;
    s += lin('IDENTIFICAÇÃO DA PEÇA:', d.peca, xd, 700) + lin('ART:', d.art, 700, 828); y += h; return s + lin('CLIENTE:', d.cliente, xd, 647) + lin('DATA:', data(d.data), 647, 828);
  }

  // ---- Cotas ----
  const ponta = (x, y, a, t = 5) => `<polygon points="${[[0, 0], [-t, t * .19], [-t, -t * .19]].map(([u, v]) => `${(x + u * Math.cos(a) - v * Math.sin(a)).toFixed(2)},${(y + u * Math.sin(a) + v * Math.cos(a)).toFixed(2)}`).join(' ')}" fill="#111"/>`;
  const gira = (x, y, s, a, t = 7.5) => { a = a * 180 / Math.PI; if (a > 90) a -= 180; if (a <= -90) a += 180; return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})">${T(0, -2.5, s, { a: 'middle', t })}</g>`; };
  // Cota paralela a A-B, afastada n pontos para o lado dado.
  function cotar(A, B, n, s) {
    const a = Math.atan2(B[1] - A[1], B[0] - A[0]), nx = -Math.sin(a) * n, ny = Math.cos(a) * n, p = [A[0] + nx, A[1] + ny], q = [B[0] + nx, B[1] + ny], k = 1 + 3 / Math.abs(n);
    return L(A[0] + nx * .15, A[1] + ny * .15, A[0] + nx * k, A[1] + ny * k, { w: .45 }) + L(B[0] + nx * .15, B[1] + ny * .15, B[0] + nx * k, B[1] + ny * k, { w: .45 }) + L(...p, ...q, { w: .5 }) + ponta(...p, a + Math.PI) + ponta(...q, a) + gira((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, s, a);
  }
  const arco = (x, y, q, a, b) => `<path d="M${(x + q * Math.cos(a)).toFixed(2)} ${(y + q * Math.sin(a)).toFixed(2)} A${q} ${q} 0 0 ${b > a ? 1 : 0} ${(x + q * Math.cos(b)).toFixed(2)} ${(y + q * Math.sin(b)).toFixed(2)}" fill="none" stroke="#111" stroke-width=".5"/>`;
  const chama = (x, y, u, v, ls, w) => L(x, y, u, v, { w: .5 }) + ponta(x, y, Math.atan2(y - v, x - u)) + L(u, v, u + w, v, { w: .7 }) + ls.map((t, i) => T(u + 1, v + (i ? 7.5 : -2.5), t, { t: 6.8 })).join('');

  // Folha de desenho: topo, corte e isométrica. im = imagens em traço; sem elas entra o desenho simples.
  function folhaVistas(d, r, im, final) {
    const YC = 314, WE = PM - PX, WD = 828 - PM; let s = ''; const div = L(PM, 14, PM, PF) + L(PX, YC, PM, YC);
    // Rótulo com fundo branco, para nenhuma linha passar por cima do texto.
    const rot = (x, y, t, o = {}) => { const q = o.t || 7, w = limpa(t).length * q * .6 + 3; return R(o.a ? x - w / 2 : x - 1, y - q + .8, w, q + 1.4, { f: '#fff', w: 0 }) + T(x, y, t, { t: 7, ...o }); };
    const m = r.mapa, base = final ? r.hdest ?? 0 : r.sobe, tit = (x, y, t) => T(x, y, t, { t: 7 }), leg = (x, y, t) => T(x, y, t, { t: 5.3, c: '#555' });
    if (im) {
      const [vt, vc, vi] = im, lug = (X, Y, W, H) => q => [X + q[0] * W, Y + q[1] * H], pt = lug(PX, PY, WE, YC - PY), pc = lug(PX, YC, WE, PF - YC), pi = lug(PM, 14, WD, PB - 14), esc1 = vt.m * WE;
      s += imagem(vt.u, PX + .5, PY + .5, WE - 1, YC - PY - 1) + imagem(vc.u, PX + .5, YC + .5, WE - 1, PF - YC - 1) + imagem(vi.u, PM + .5, 14.5, WD - 1, PB - 15);
      const dentro = (x, y, q = 8) => x > PX + q && x < PM - q && y > PY + 14 && y < YC - q, naFolha = (x, y) => { const g0 = m.g[0], [gx, gy] = pt(vt.k[0].giro); return [gx + (x - g0.x) * esc1, gy + (y - g0.y) * esc1]; };
      const Ks = r.guindastes.map((g, k) => ({ g, t: vt.k[k], c: vc.k[k] }));
      for (const { g, t } of Ks) {
        const [gx, gy] = pt(t.giro), [px, py] = pt(t.ponta), ab = Math.atan2(py - gy, px - gx), q = g.rmax * esc1;
        // Raio na diagonal, longe da lança e do eixo do caminhão.
        const peso = z => Math.cos(z - ab) + (Math.abs(Math.sin(2 * z)) < .5 ? 2 : 0);
        const a = [125, 55, 235, 305, 150, 30, 210, 330, 180, 0, 90, 270].map(rad).filter(z => dentro(gx + q * Math.cos(z), gy + q * Math.sin(z), 14)).sort((u, v) => peso(u) - peso(v))[0];
        if (a != null) { const X = gx + q * Math.cos(a), Y = gy + q * Math.sin(a); s += L(gx, gy, X, Y, { w: .5 }) + ponta(X, Y, a) + gira(gx + q * .72 * Math.cos(a), gy + q * .72 * Math.sin(a), 'R' + f(g.rmax), a); }
        const h = Math.max(g.bl, 4) / 2 * esc1 + 16, cima = r.dois && gy < Math.min(...Ks.filter(o => o.g !== g).map(o => pt(o.t.giro)[1])), y = cima ? (gy - h + 6 > PY + 18 ? gy - h + 6 : gy + h) : (gy + h < YC - 6 ? gy + h : gy - h + 6); s += rot(Math.max(PX + 34, Math.min(PM - 34, gx)), y, GN(r, g), { a: 'middle', t: 7 });
      }
      const nomes = []; for (const o of m.obst || []) { let [x, y] = naFolha(o.x, o.y); while (nomes.some(q => Math.abs(q[0] - x) < 60 && Math.abs(q[1] - y) < 8)) y += 8.2; nomes.push([x, y]); if (dentro(x, y, 20)) s += rot(x, y + 2.5, cabe(MA(o.nome || o.rot || ''), 90, 6), { a: 'middle', t: 6 }); }
      if (m.fim && !final && m.poses?.length > 1) { const q = m.poses.map(o => naFolha(...m.gancho(o, 0))); s += `<polyline points="${q.map(o => o.map(z => z.toFixed(1)).join()).join(' ')}" fill="none" stroke="#1f6feb" stroke-width=".9" stroke-dasharray="1.5 2"/>`; }
      Ks.forEach(({ g, c }, k) => {
        const B = pc(c.ponta), lado = r.dois ? (pc(c.giro)[0] < pc(vc.k[1 - k].giro)[0] ? -1 : 1) : B[0] > pc(c.giro)[0] ? -1 : 1;
        s += T(Math.max(PX + 36, Math.min(PM - 36, B[0] + lado * 62)), Math.max(YC + 30, B[1] - 2), GN(r, g), { a: 'middle', t: 7 });
        if (c.pino) { const A = pc(c.pino), ab = Math.atan2(B[1] - A[1], B[0] - A[0]), dir = Math.cos(ab) >= 0; s += cotar(A, B, dir ? -20 : 20, f(g.lanca, 2) + ' m');
          const q = 40, a0 = dir ? 0 : Math.PI, a1 = dir ? ab : ab < 0 ? ab + 2 * Math.PI : ab, md = (a0 + a1) / 2; s += L(...A, A[0] + (dir ? 1 : -1) * (q + 5), A[1], { w: .4 }) + arco(...A, q, a0, a1) + T(A[0] + (q + 13) * Math.cos(md), A[1] + (q + 13) * Math.sin(md) + 2, `${f(g.angulo)}° a ${f(g.rmax)} m`, { a: 'middle', t: 7 }); }
      });
      Ks.forEach(({ g }, k) => { const [x, y] = pi(vi.k[k].ponta); s += rot(Math.max(PM + 36, Math.min(790, x)), Math.max(40, y - 12), GN(r, g), { a: 'middle', t: 7 }); });
      s += R(PM + 1, PB - 12, WD - 2, 11, { f: '#fff', w: 0 }) + leg(PM + 5, PB - 5, 'Linha preta no piso: raio máximo. Tracejado vermelho: área a isolar. Máquinas em escala, de modelo semelhante; valem as cotas escritas.');
    } else s += topo(r, PX + 6, PY + 16, WE - 12, YC - PY - 22) + corte(r, PX + 6, YC + 16, WE - 12, PF - YC - 20, final) + iso(r, PM + 8, 40, WD - 16, PB - 60);
    return s + div + tit(PX + 4, PY + 10, 'VISTA DE TOPO') + tit(PX + 4, YC + 11, 'VISTA DE CORTE') + tit(PM + 4, 27, 'VISTA ISOMÉTRICA') + leg(PX + 4, YC + 19, `${final ? 'PEÇA NA POSIÇÃO FINAL' : 'PEÇA IÇADA'}: base a ${f(base)} m do piso`) + (final ? T(822, 27, 'POSIÇÃO FINAL', { t: 7, a: 'end' }) : '');
  }
  // Detalhe de uma patola sobre os dormentes, visto de cima e em escala.
  function detPatola(d, g, X, Y, W, H) {
    const q = g.dorm; if (!g.area || q.n > 30) return patola(g, X, Y, W, H); const AMA = '#d2cf3a', tot = q.n * q.l, e = Math.min(W * .6 / q.c, (H - 104) / tot), w = q.c * e, h = tot * e, cx = X + W / 2, x = cx - w / 2, y = Y + 34 + (H - 104 - h) / 2 + 8, cy = y + h / 2; let s = '';
    for (let i = 0; i < q.n; i++) s += R(x, y + i * q.l * e, w, q.l * e, { f: '#fff', w: .7 });
    const M = raiz.Modelos.achar(d[`g${g.i}_modelo`]), sp = Math.min((g.munck ? .4 : M?.sapata || .5) * 100 * e / 2, h * .46), ch = sp * .22, o = k => { const a = sp * k, b = a - ch; return `${cx - b},${cy - a} ${cx + b},${cy - a} ${cx + a},${cy - b} ${cx + a},${cy + b} ${cx + b},${cy + a} ${cx - b},${cy + a} ${cx - a},${cy + b} ${cx - a},${cy - b}`; };
    s += `<polygon points="${o(1)}" fill="#fff" stroke="${AMA}" stroke-width="1"/><polygon points="${o(.8)}" fill="none" stroke="${AMA}" stroke-width=".8"/>` + C(cx, cy, sp * .7, { c: AMA, w: .8 }) + C(cx, cy, sp * .56, { c: AMA, w: .8 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI; s += L(cx + sp * .56 * Math.cos(a), cy + sp * .56 * Math.sin(a), cx + sp * .7 * Math.cos(a), cy + sp * .7 * Math.sin(a), { c: AMA, w: .7 }); }
    const vb = sp * .5; s += `<path d="M${cx - vb} ${Y + 1} L${cx - vb} ${cy} A${vb} ${vb} 0 0 0 ${cx + vb} ${cy} L${cx + vb} ${Y + 1}" fill="#fff" stroke="${AMA}" stroke-width="1"/>` + C(cx, cy, vb * .62, { c: AMA, w: 1 });
    const n = String(q.n).padStart(2, '0'); return s + T(X + 55, Y + H - 26, `${n} DORMENTES DE ${f(q.c)} x ${f(q.l)} cm POR PATOLA`, { t: 7.2 }) + T(X + 55, Y + H - 15, `PRESSÃO EXERCIDA NO SOLO: ${f(g.pressao, 2)} kg/cm²`, { t: 7.2 });
  }
  function detLinga(d, r, g, im, X, Y, W, H) {
    if (!im || g.beta == null || !g.pernas) return linga(g, d, X, Y + 8, W, H - 12); const o = im.k[g.i - 1], p = q => [X + q[0] * W, Y + q[1] * H], v = k => d[`g${g.i}_${k}`], G = p(o.gancho), A = p(o.pega), B = p(o.pega2), E = A[0] < B[0] ? A : B, D = A[0] < B[0] ? B : A;
    let s = imagem(im.u, X + .5, Y + .5, W - 1, H - 1) + cotar(E, G, -Math.max(26, (G[0] - E[0]) * .5 + 22), f(g.lcomp) + ' m');
    if (g.pernas > 1) { const q = Math.max(24, Math.hypot(D[0] - G[0], D[1] - G[1]) * .45), a = Math.atan2(E[1] - G[1], E[0] - G[0]), b = Math.atan2(D[1] - G[1], D[0] - G[0]); s += arco(...G, q, a, b) + R(G[0] - 11, G[1] + q + 1, 22, 8.5, { f: '#fff', w: 0 }) + T(G[0], G[1] + q + 8, f(2 * g.beta) + '°', { a: 'middle', t: 6.8 }); }
    const c = [G[0] + (D[0] - G[0]) * .35, G[1] + (D[1] - G[1]) * .35], u = Math.max(c[0] + 16, X + W * .6); s += chama(c[0], c[1], u, c[1] - 16, [`01 ${MA(v('ltipo') || 'LINGA')} (${f(g.pernas)} PERNA${g.pernas > 1 ? 'S' : ''}) x ${f(g.lcomp)} m`, `CAPACIDADE TOTAL: ${v('lcap') || '-'} t`], X + W - 8 - u);
    return s + T(X + W - 8, c[1] + 2, `TRAÇÃO POR PERNA: ${f(g.tracao, 0)} kg`, { a: 'end', t: 6 });
  }
  function folhaDetalhes(d, r, im) {
    const n = r.guindastes.length, WE = PM - PX, WD = 828 - PM; let s = L(PM, 14, PM, PF);
    r.guindastes.forEach((g, k) => { const y = n > 1 && k ? 297.6 : PY, he = (k === n - 1 ? PF : 297.6) - y, hd = (k === n - 1 ? PB : 297.6) - y; s += (k ? L(PX, y, 828, y) : '') + detPatola(d, g, PX, y, WE, he) + detLinga(d, r, g, im?.[k], PM, y, WD, hd) + T(PX + 18, y + 24, GN(r, g), { t: 7 }) + T(PM + 18, y + 24, GN(r, g), { t: 7 }); });
    return s;
  }
  function folhaTextos(d, r) {
    const cli = MA(d.cliente || 'cliente'), emp = MA(d.empresa || 'empresa responsável').replace(/\.$/, ''); let s = L(PM, 14, PM, PF);
    const col = (x, w, y, blocos) => { let k = 0; for (const [n, tit, its] of blocos) { s += T(x + 8, y, `${n}`, { t: 8 }) + T(x + 20, y, tit, { t: 8 }); y += 13.5; its.forEach((t, i) => { const q = quebra(limpa(t), w - 56, 7.6); s += T(x + 20, y, `${n}.${i + 1}`, { t: 7.6 }); q.forEach((l, j) => { s += T(x + 44, y, l, { t: 7.6 }); y += 11.6; }); y += 2.4; }); y += 5; } return y; };
    const y = col(PX, PM - PX, 74, [
      [1, 'CONSIDERAÇÕES ESPECÍFICAS', [`Área: ${cli} deverá garantir área para a movimentação da carga livre de qualquer interferência, nivelada e preparada para o patolamento, conforme a resistência mínima exigida do terreno (item 4, Patolamento) deste documento.`, ...(r.dois ? ['Içamento com dois guindastes: um só comando, movimentos lentos, um movimento por vez e cabos na vertical.'] : [])]],
      [2, 'CONSIDERAÇÕES GERAIS', ['Plano elaborado com as informações fornecidas pelo cliente e pela equipe de campo.', 'É expressamente proibida a execução de soldas em peças suspensas ou sustentadas pelo guindaste. Isso pode danificar os sistemas eletrônicos do equipamento e provocar a sua parada imediata.', 'Em atividades próximas a redes elétricas, adotar a NR-10.',
        'É expressamente proibida a utilização de cordas, pedaços de correias transportadoras, cabos de aço presos com clipes ou com pernas danificadas, manilhas trincadas ou travadas com parafusos, cintas rasgadas e correntes trincadas ou sem identificação de capacidade como acessórios de içamento.', 'É proibido o patolamento do guindaste sem pranchas, dormentes ou chapas de patolamento.', 'Antes da operação, conferir no local a área, o solo, o peso da peça e o equipamento com este plano.',
        `Este plano foi elaborado para os equipamentos nele descritos e não pode ser usado por outras empresas sem autorização de ${emp}.`, 'Validade de 12 meses a partir da data de emissão. Passados 30 dias da emissão, o supervisor deverá fazer nova visita para validar se houve alterações no cenário, na peça, no equipamento ou no material de içamento.']]]);
    s += T(PX + 44, Math.min(y + 10, 572), 'Data: ______________        Ass.: _________________________', { t: 7.6 });
    col(PM, 828 - PM, 74, [[3, 'RESPONSABILIDADES', [`Os acessórios de içamento e a amarração da carga são de responsabilidade de ${MA([...new Set(r.guindastes.map(g => d[`g${g.i}_lforn`] || d.empresa || 'empresa responsável'))].join(' e ')).replace(/\.$/, '')}, salvo acordo por escrito.`, 'É de responsabilidade do cliente informar a disposição dos pontos de içamento e do centro de gravidade da peça a ser içada.', 'Antes do içamento, confirmar que os pontos de içamento e o centro de gravidade estão em conformidade com o projeto da peça.',
      `Qualquer alteração física da área, do peso da peça ou do material de içamento deverá ser comunicada a ${emp} para revisão deste plano. A falta de comunicação anula este documento e traz riscos à atividade.`]]]);
    s += L(PM, 280.7, 828, 280.7) + Tc(PM, 828 - PM, 291.5, 'OBSERVAÇÕES', 8.4) + L(PM, 296, 828, 296) + L(PM, 417, 828, 417); const o = d.obs ? quebra(linhas(d.obs), 372, 7.6) : [], c = 9; (o.length > c ? [...o.slice(0, c - 1), 'Continua na folha Condições gerais.'] : o).forEach((l, i) => s += T(PM + 8, 309 + i * 12, l, { t: 7.6 }));
    s += T(PM + 24, 440, 'Cientes das informações:', { t: 8 }) + T(557, 451, `${cabe(cli, 130, 8)}:`, { t: 8, a: 'end' }) + L(582, 452, 811, 452) + T(555, 471, 'MATRÍCULA:', { t: 8 }) + L(607, 472, 683, 472) + T(687, 471, 'ASS.:', { t: 8 }) + L(709, 472, 811, 472) + L(550, 503, 635, 503) + T(642, 502, 'DE', { t: 8 }) + L(660, 503, 719, 503) + T(729, 502, 'DE', { t: 8 }) + L(744, 503, 773, 503);
    return s;
  }

  // im: imagens feitas pelo visor (traço e vista colorida); sem elas, sai o desenho simples.
  function gerar(d, r, im) {
    if (r.d) d = r.d;
    const paginas = [], X = 58, W = 762, Y = 58, FIM = 540, desenho = pronto(r);
    const nova = (tit, corpo) => paginas.push({ tit, corpo, inteira: true });
    r.guindastes.forEach((g, k) => paginas.push({ tit: GN(r, g), corpo: folhaGuindaste(d, r, g, k), inteira: true, xc: 466.5 }));
    if (desenho) { paginas.push({ tit: 'Vistas', corpo: folhaVistas(d, r, im?.ini, false) }); if (r.hdest > 0 || r.mapa.fim) paginas.push({ tit: 'Vistas, posição final', corpo: folhaVistas(d, r, im?.fim, true) }); }
    paginas.push({ tit: 'Detalhe de patolamento e amarração', corpo: folhaDetalhes(d, r, im?.amarra), inteira: true }, { tit: 'Considerações', corpo: folhaTextos(d, r), inteira: true, semtit: true });
    // Daqui em diante, anexos técnicos.
    if (im?.livre) nova('Vista 3D', imagem(im.livre, X, Y, W, FIM - Y - 26) + quebra('Modelo 3D em escala. ' + origem(d, r) + ' ' + creditos(r, d), W, 6.5).slice(0, 3).map((t, i, a) => T(X, FIM - 2 - (a.length - 1 - i) * 8, t, { c: '#666', t: 6.5 })).join(''));
    if (r.mapa.ativo && (r.mapa.fim || r.mapa.obst.length || r.mapa.foto)) nova('Mapa do local', topo(r, X + 6, Y + 6, W - 12, FIM - Y - 24) + T(X, FIM - 2, 'Posições em escala, tiradas do mapa. Tracejado cinza: raio máximo. Tracejado vermelho: área a isolar.' + (r.mapa.foto ? ' Foto de fundo ilustrativa, com escala ajustada à mão.' : '') + (r.mapa.fim ? ' Linha pontilhada: trajeto da carga.' : ''), { c: '#666', t: 6.5 }));
    nova('Diagrama de alcance', alcance(r, X, Y, W, FIM - Y, d));
    { const com = r.guindastes.filter(g => g.tab?.pts?.length > 1);
      if (com.length) { const h = (FIM - Y) / com.length; nova('Curva de carga', com.map((g, k) => curva(g, r, d, X, Y + k * h, W, h - 6)).join('')); } }
    { // Memória de cálculo
      const w = (W - 16) / 2; let s = '';
      r.guindastes.forEach((g, k) => { const k1 = v => f(v, 1);
        s += tabela(X + k * (w + 16), Y, w, 'Memória de cálculo' + (r.dois ? ' - guindaste ' + g.i : ''), [
          ['Peso da peça', k1(r.peso), 'kg'], ['Margem sobre o peso', k1(r.margem), '%'], ['Parcela da peça neste guindaste', g.fr == null ? '-' : f(g.fr * 100, 2), '%'], ['A. Carga da peça', k1(g.carga), 'kg'],
          [g.munck ? 'B. Gancho' : 'B. Moitão', k1(g.moitao), 'kg'], ['C. Lingas (pernas x m x kg/m)', f(g.pesoLinga, 2), 'kg'], ['D. Manilhas, balancim e outros', k1(g.outros), 'kg'], ['E. Cabo (passadas x m x kg/m)', f(g.pesoCabo, 2), 'kg'], ['F. Desconto por jib', k1(g.jib), 'kg'],
          ['Carga total (A+B+C+D+E+F)', k1(g.total), 'kg'], ['Utilização no raio máximo', k1(g.util), '%'], ['Utilização no raio mínimo', k1(g.utilMin), '%'], ['Ângulo da linga com a vertical', k1(g.beta), 'graus'],
          ['Tração por perna: (A + D) / (n x cos)', f(g.tracao, 0), 'kg'], [g.munck ? 'Altura máxima do gancho, do manual' : 'Altura estimada da ponta da lança', k1(g.munck ? g.hgancho : g.ponta), 'm'], ['Altura necessária do gancho', k1(g.gancho), 'm'], ['Pressão: carga da patola / área', f(g.pressao, 2), 'kg/cm²'], ['Vento: fabricante x fator de área', `${d['g' + g.i + '_vento'] || '-'} x ${f(r.fvento, 2)} = ${f(g.vlim)}`, 'm/s']]).s; });
      const y = Y + 272; s += T(X, y, 'Hipóteses adotadas', { b: 1, t: 9 });
      ['A capacidade vem da tabela de carga do fabricante, para a configuração exata de lança, contrapeso, base de apoio e quadrante. Esta ferramenta não a calcula.',
        r.dois ? `Dois guindastes: carga dividida pela posição do centro de gravidade (${d.d1 || '-'} m e ${d.d2 || '-'} m), peça nivelada, cabos verticais e movimentos sincronizados.` : 'Gancho na vertical do centro de gravidade, peça nivelada e cabo vertical.',
        'Lingas de 3 ou 4 pernas: só 2 pernas contam na tração por perna, por tratar a peça como rígida. A linga e as manilhas levam também o peso do balancim e dos acessórios.',
        (gs => gs.length ? 'Pé da lança: ' + gs.map(g => `${r.dois ? `guindaste ${g.i}, ` : ''}${f(g.pino, 2)} m do piso e ${f(g.recuo, 2)} m atrás do centro de giro${raiz.Modelos.achar(d[`g${g.i}_modelo`]) ? ', medidas do modelo' : ', valores supostos'}`).join('; ') + '. ' : '')(r.guindastes.filter(g => !g.munck)) + '2,0 m reservados para moitão e limite de subida; meia seção da lança de 0,5 m. Alturas e folgas são estimativas, sem flexão da lança.',
        'Pressão uniforme sob os dormentes, que devem ter rigidez para distribuir a carga. Guindaste nivelado. Sem galerias, valas ou taludes além dos marcados no mapa. Vala: afastamento de 2 vezes a profundidade, no mínimo 2 m.',
        'Vento: o limite do fabricante supõe até 1,2 m² de área por tonelada. Acima disso, multiplica-se por raiz(1,2 x peso / (área x 1,2)), com a peça tratada como caixa e a maior face contra o vento. O limite vale para a rajada na ponta da lança, no ponto mais alto do trajeto. Prevalece o manual, se for mais restritivo.',
        ...(!d.ventotipo ? ['Vento previsto tratado como rajada na altura da ponta da lança.'] : []),
        ...(/10$/.test(d.ventotipo || '') ? [`Vento previsto a 10 m do piso levado à ponta da lança: v x [(altura/10)^0,14 + 0,4]${d.ventotipo === 'rajada10' ? ' / 1,4, por ser rajada' : ', por ser média de 10 minutos'}. Conforme a apostila de vento da Liebherr.`] : []),
        ...(r.guindastes.some(g => g.munck) ? ['Munck: braço articulado tratado como reta entre a coluna e a ponta. Altura do gancho e folga entre braço e peça vêm do diagrama do fabricante, conferidas por quem preencheu.'] : []),
        ...(r.guindastes.some(g => g.desvio) ? ['Centro das patolas, raio do contrapeso e desenhos: medidas do modelo, lidas no manual do fabricante. Conferir com a máquina que vai ao serviço.'] : []),
        ...(r.guindastes.some(g => g.patolaCorr) ? ['Carga por patola corrigida para o raio atual: soma-se o momento a mais da carga e da lança (peso suposto de 10% da capacidade nominal), na pior direção. Confirmar com o fabricante.'] : []),
        ...(r.mapa.ativo && (r.mapa.fim || r.mapa.obst.length) ? ['Mapa: distâncias medidas ao longo do trajeto desenhado, com lança reta e sem balanço da carga. Só valem para os obstáculos marcados.' + (r.guindastes.some(g => g.caudaEst) ? ' Giro do contrapeso suposto: ' + r.guindastes.filter(g => g.caudaEst).map(g => f(g.cauda) + ' m').join(' e ') + '.' : '')] : []),
        'Tabela de carga: entre dois raios, usa-se a capacidade do raio maior. Içamento crítico: dois guindastes, utilização acima de 75% ou rede elétrica próxima.' + (r.critico ? ` Este é crítico: ${r.critico}.` : ''),
        'Não são verificados: olhais e pontos de pega, estabilidade e resistência da peça, efeitos dinâmicos além da margem adotada. Gerado pelo app Plano de rigging, versão ' + raiz.Calc.VERSAO + '.']
        .reduce((yy, t, i) => { const ls = quebra((i + 1) + '. ' + t, W, 8); if (yy + (ls.length - 1) * 11.5 > FIM + 2) { nova('Memória de cálculo', s); s = T(X, Y + 10, 'Hipóteses adotadas (continuação)', { b: 1, t: 9 }); yy = Y + 26; } for (const l of ls) { s += T(X, yy, l, { t: 8 }); yy += 11.5; } return yy + 3.5; }, y + 16);
      nova('Memória de cálculo', s); }
    { // Verificações
      const cols = [0, 80, 262, 358, 464, 540]; let s = '', y = Y, itens = r.checks.slice(), parte = 1; const ob = c => c.nota ? quebra(c.nota, W - cols[5] - 8, 6.5) : [''], alt = (c, a) => Math.max(a, ob(c).length * 8 + a - 8.4), cabeNuma = a => itens.reduce((t, c) => t + alt(c, a), 15) <= FIM - Y, ah = [13.4, 12.8, 12.2, 11.6].find(cabeNuma) || 13.4;
      const cab = () => { s = R(X, Y, W, 15); ['Escopo', 'Verificação', 'Resultado', 'Critério', 'Situação', 'Observação'].forEach((t, i) => s += T(X + cols[i] + 5, Y + 10.5, t, { b: 1, t: 8 })); y = Y + 15; };
      cab();
      for (const c of itens) {
        const obs = ob(c), h = alt(c, ah);
        if (y + h > FIM) { nova('Verificações' + (parte++ > 1 ? ' (cont.)' : ''), s); cab(); }
        s += R(X, y, W, h, { w: .35 });
        [c.g ? (r.dois ? 'Guindaste ' + c.g : 'Guindaste') : 'Geral', c.nome, c.valor, c.limite, NOME[c.status]].forEach((t, i) => s += T(X + cols[i] + 5, y + ah - 4, cabe(t, cols[i + 1] - cols[i] - 6, 7), { t: 7, b: i === 4, c: i === 4 ? COR[c.status] : '#111' }));
        obs.forEach((o, i) => s += T(X + cols[5] + 5, y + ah - 4.2 + i * 8, o, { t: 6.5 })); y += h;
      }
      nova('Verificações' + (parte > 1 ? ' (cont.)' : ''), s); }
    const varias = (tit, ps) => ps.forEach((p, i) => nova(tit + (i ? ' (cont.)' : ''), p.s));
    { const c = raiz.Faixas.confirmados(d); if (c.length) varias('Valores confirmados', grade([['Dado', 220, 1], ['No plano', 100], ['Aviso do app, confirmado por quem preencheu', 442]], c, 8, 17, X, Y, FIM)); }
    varias('Sequência da operação', grade([['Nº', 34, 1], ['Etapa', 110, 1], ['O que fazer', 580], ['Feito', 70]], Campo.sequencia(d, r).map(([a, b], i) => [i + 1, a, b, '']), 8.5, 30, X, Y, FIM));
    { const ps = grade([['Perigo', 150, 1], ['Como acontece', 200], ['Controle', 344], ['Responsável', 100]], Campo.riscos(d, r).map(l => [...l, '']), 8, 32, X, Y, FIM - 12);
      ps[ps.length - 1].s += T(X, FIM - 2, 'Análise inicial, gerada dos dados do plano. A equipe completa no local, antes de começar.', { c: '#555', t: 7 }); varias('Análise de risco', ps); }
    { const n = r.guindastes.length, larg = n > 1 ? 80 : 110, ps = grade([['Grupo', 90, 1], ['O que verificar', W - 90 - 150 - n * larg], ...r.guindastes.map(g => [n > 1 ? 'Guindaste ' + g.i : 'Situação', larg]), ['Observação', 150]], Nr18.lista(d, r).map(l => [...l, ...r.guindastes.map(() => 'C / NC / NA'), '']), 8, 18, X, Y, FIM - 48), u = ps[ps.length - 1];
      u.s += T(X, u.y + 13, 'C: conforme. NC: não conforme, não içar. NA: não se aplica. Preencher no dia, antes da primeira carga.', { b: 1 });
      ['Operador', 'Sinaleiro ou amarrador', 'Responsável'].forEach((q, i) => { const x = X + i * 258; u.s += L(x, u.y + 36, x + 230, u.y + 36) + T(x, u.y + 45, q + ': nome, assinatura e data', { t: 7, c: '#555' }); });
      ps.forEach((p, i) => nova('Lista de verificação' + (i ? ' (cont.)' : ''), p.s)); }
    if (d.nr18 === 'sim') varias('Plano de carga NR-18', grade([['Item', 70, 1], ['O que a norma pede', 270], ['Neste plano', 364], ['Situação', 90, 1]], Nr18.itens(d, r).map(x => [x.item.length > 2 ? x.item : '18.10.1.17 ' + x.item, x.exige, x.tem || '-', x.tem ? 'Informado' : 'FALTA']), 8, 17, X, Y, FIM));
    { const ps = grade([['Item', 230, 1], ['No plano', 244], ['Medido no local', 210], ['Confere', 110]], Campo.conferencia(d, r).map(l => [...l, '', 'Sim / Não']), 8, 17, X, Y, FIM - 48), u = ps[ps.length - 1];
      u.s += T(X, u.y + 14, 'Qualquer valor diferente do plano: não içar e chamar o responsável técnico.', { b: 1, t: 8.5 });
      ['Operador', 'Sinaleiro', 'Supervisor'].forEach((n, i) => { const x = X + i * 258; u.s += L(x, u.y + 38, x + 230, u.y + 38) + T(x, u.y + 47, n + ': nome, assinatura e hora', { t: 7, c: '#555' }); }); varias('Conferência em campo', ps); }
    { let y = Y + 12, s = '';
      const blocos = [['Antes de içar', ['Confirmar em campo o peso, o centro de gravidade e os pontos de pega da peça.', 'Confirmar a resistência e o nivelamento do solo. Patolar sempre sobre dormentes, pranchas ou chapas.', 'Inspecionar lingas, manilhas, ganchos e cabo. Retirar de uso o que estiver danificado ou sem identificação de capacidade.', 'Conferir lança, contrapeso, abertura das patolas e passadas com este plano e com a tabela do fabricante.', 'Isolar e sinalizar a área. Definir um único sinaleiro e testar a comunicação.']],
        ['Durante a operação', ['Fazer içamento de teste a poucos centímetros do piso e verificar estabilidade, freios e patolas.', 'Ninguém permanece nem passa sob a carga suspensa.', 'Parar se o vento passar do limite, se houver raio, chuva forte ou perda de comunicação.', 'Não soldar em peça suspensa pelo guindaste.', 'Perto de rede elétrica, seguir a análise específica e a NR-10.', ...(r.dois ? ['Com dois guindastes: um só comando, movimentos lentos, um movimento por vez, cabos na vertical.'] : [])]],
        ['Validade', ['Qualquer mudança de peça, peso, equipamento, acessório, posição ou solo exige revisão deste plano.', 'O plano só vale com a assinatura do responsável técnico habilitado e, quando exigida, com a ART.']]];
      for (const [t, l] of blocos) { s += T(X, y, t.toLocaleUpperCase('pt-BR'), { t: 9 }); y += 15; for (const i of l) for (const [k, q] of quebra(i, W - 20, 8.5).entries()) { if (!k) s += t === 'Validade' ? C(X + 5, y - 3, 1.5, { f: '#111' }) : R(X, y - 7, 8, 8); s += T(X + 14, y, q, { t: 8.5 }); y += 13.5; } y += 9; }
      if (d.obs) { s += T(X, y, 'Observações', { b: 1, t: 10 }); y += 15; for (const q of quebra(linhas(d.obs), W, 8.5)) { if (y > FIM - 6) { nova('Condições gerais', s); s = T(X, Y + 12, 'Observações (continuação)', { b: 1, t: 10 }); y = Y + 28; } s += T(X, y, q, { t: 8.5 }); y += 12; } }
      nova('Condições gerais', s); }

    for (const g of r.guindastes) { const im = d[`g${g.i}_manual`]; if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(im || '')) nova('Página do manual' + (r.dois ? `, guindaste ${g.i}` : ''), `<image x="${X}" y="${Y}" width="${W}" height="${FIM - Y}" preserveAspectRatio="xMidYMid meet" href="${im}"/>`); }

    return paginas.map(({ tit, corpo, inteira, xc, semtit }, i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 842 595" width="842" height="595" role="img" aria-label="Folha ${i + 1}: ${esc(tit)}"><rect width="842" height="595" fill="#fff"/>${corpo}${moldura(d, r, i, paginas.length, semtit ? '' : tit, inteira)}${carimbo(d, r, i, paginas.length, xc)}</svg>`);
  }
  raiz.Folhas = { gerar, origem, creditos, corte, topo, iso, alcance, VEREDITO, NOME, esc };
})(window);
