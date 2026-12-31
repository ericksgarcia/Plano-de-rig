// Folhas A4 paisagem (842 x 595 pt) em SVG: servem para a prévia e para o PDF.
(function (raiz) {
  const { f, rad, PE_LANCA } = raiz.Calc, D3 = raiz.Desenhos, Campo = raiz.Campo, Nr18 = raiz.Nr18;
  const { T, L, R, C, limpa, esc, AM, CZ, cota, pronto, falta, corte, topo, iso, alcance } = D3;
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

  // Tabela com quebra de linha e de página. cols: [título, largura, negrito].
  function grade(cols, linhas, t, min, X, Y, FIM) {
    const pgs = []; let s = '', y = Y; const W = cols.reduce((a, c) => a + c[1], 0);
    const cab = () => { s = R(X, Y, W, 17, { f: AM }); let x = X; for (const [n, w] of cols) { s += T(x + 6, Y + 11.8, n, { b: 1, t: 8 }); x += w; } y = Y + 17; };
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
  function resumo(d, r, X, Y, W, FIM, foto) {
    const x = X + 494, w = W - 494, [msg, cor] = VEREDITO[r.veredito]; let y = Y;
    let s = (foto ? imagem(foto, X, Y + 6, 480, FIM - Y - 22) : iso(r, X, Y + 6, 480, FIM - Y - 22)) + T(X, FIM - 2, 'Representação simplificada, em proporção com os dados informados.', { c: '#666', t: 6.5 });
    const li = quebra(r.veredito === 'ok' ? 'Critérios calculados atendidos' : msg, w - 20, 12);
    s += R(x, y, w, 16 + li.length * 15, { f: r.veredito === 'ok' ? AM : cor, w: 0 }); li.forEach((l, i) => { s += T(x + 10, y + 19 + i * 15, l, { b: 1, t: 12, c: r.veredito === 'ok' ? '#111' : '#fff' }); }); y += 34 + li.length * 15;
    for (const g of r.guindastes) {
      const p = 'g' + g.i + '_', u = g.pior, est = u > r.limite ? '#b3261e' : '#111', bw = w - 4, px = q => x + Math.min(q, 110) / 110 * bw;
      s += T(x, y, cabe((r.dois ? `Guindaste ${g.i}: ` : '') + (d[p + 'modelo'] || 'Guindaste'), w, 9), { b: 1, t: 9 }) + T(x, y + 27, u == null ? '-' : f(u) + '%', { b: 1, t: 24, c: est }) +
        T(x + 92, y + 16, `${f(g.total, 0)} kg de ${f(g.cmax, 0)} kg`, { t: 9 }) + T(x + 92, y + 28, g.munck ? `Alcance ${f(g.rmax)} m, munck` : `Raio ${f(g.rmax)} m, lança ${f(g.lanca, 2)} m`, { t: 9 });
      s += R(x, y + 36, bw, 8, { f: '#ecece8', w: 0 }) + (u ? R(x, y + 36, px(u) - x, 8, { f: est, w: 0 }) : '');
      if (r.limite) s += L(px(r.limite), y + 32, px(r.limite), y + 48, { w: 1.5, c: '#8a5a00' }) + T(px(r.limite), y + 56, `limite ${f(r.limite)}%`, { a: 'middle', t: 7, c: '#8a5a00' });
      y += 76;
    }
    const vl = r.guindastes.map(g => g.vlim).filter(v => v), t = tabela(x, y - 6, w, 'O serviço', [['Peça', d.peca], ['Peso', d.peso ? f(r.peso, 0) : '', 'kg'], ['Destino', { piso: 'No piso', carreta: 'Sobre carreta', base: 'Sobre base ou estrutura' }[d.destino]], ['Cliente', d.cliente], ['Local', [d.local, d.area].filter(Boolean).join(', ')], ['Classificação', r.critico ? 'Içamento crítico' : 'Içamento comum'], ['Parar com vento acima de', vl.length ? f(Math.min(...vl)) : '', 'm/s'], ['Responsável técnico', d.aprovador]]);
    s += t.s; y = t.y + 16;
    const ruins = ['falha', 'pendente', 'atencao'].flatMap(q => r.checks.filter(c => c.status === q)), cabem = Math.max(0, Math.floor((FIM - y - 14) / 12));
    if (ruins.length) { s += T(x, y, 'A resolver', { b: 1, t: 9 }); ruins.slice(0, ruins.length > cabem ? cabem - 1 : cabem).forEach(c => { y += 12; s += T(x, y, cabe(`${NOME[c.status]}: ${c.nome}${c.g && r.dois ? ` (guindaste ${c.g})` : ''}`, w, 7.5), { c: COR[c.status] }); }); if (ruins.length > cabem) s += T(x, y + 12, `e mais ${ruins.length - cabem + 1} na folha de verificações`); }
    return s;
  }

  // fotos: imagens do modelo 3D feitas pelo visor; sem elas, sai o desenho simples.
  function gerar(d, r, fotos) {
    const paginas = [], X = 24, W = 794, Y = 66, FIM = 528;
    const nova = (tit, corpo) => paginas.push([tit, corpo]);
    nova('Resumo', resumo(d, r, X, Y, W, FIM, fotos?.resumo));
    if (fotos?.livre) nova('Vista 3D', imagem(fotos.livre, X, Y, W, FIM - Y - 26) + quebra('Modelo 3D em escala. ' + origem(d, r) + ' ' + creditos(r, d), W, 6.5).slice(0, 3).map((t, i, a) => T(X, FIM - 2 - (a.length - 1 - i) * 8, t, { c: '#666', t: 6.5 })).join(''));
    if (fotos?.lateral) nova('Vistas 3D lateral e superior', T(X, Y + 8, 'Lateral', { b: 1 }) + imagem(fotos.lateral, X, Y + 12, W / 2 - 8, FIM - Y - 28) + T(X + W / 2 + 8, Y + 8, 'Superior', { b: 1 }) + imagem(fotos.cima, X + W / 2 + 8, Y + 12, W / 2 - 8, FIM - Y - 28) + T(X, FIM - 2, 'Tracejado cinza: raio máximo. Tracejado vermelho: área a isolar. As cotas estão nas vistas de corte e de topo.', { c: '#666', t: 6.5 }));
    for (const g of r.guindastes) {
      const p = 'g' + g.i + '_', v = k => d[p + k], w = 389, x2 = X + w + 16;
      const t1 = tabela(X, Y, w, '1. Configuração do equipamento', [
        ['Equipamento', (g.munck ? 'Caminhão munck ' : '') + (v('modelo') || '')], ['Ano / número de série', v('ano') || v('serie') ? `${v('ano') || '-'} / ${v('serie') || '-'}` : ''], ['Capacidade nominal', v('nominal'), 't'], ['Base de apoio (C x L)', `${v('bc') || '-'} x ${v('bl') || '-'}`, 'm'], ...(g.munck ? [] : [['Contrapeso', v('contrapeso'), 't']]),
        ...(g.munck ? [['Altura máxima do gancho neste alcance', v('hgancho'), 'm']] : [['Comprimento de lança', v('lanca'), 'm'], ['Ângulo da lança', f(g.angulo) + (g.anguloEst ? ' (estimado)' : ''), 'graus']]), ['Desconto por jib/acessório', v('jib'), 'kg'],
        [g.munck ? 'Gancho: peso' : 'Moitão: peso', v('moitao'), 'kg'], [g.munck ? 'Gancho: capacidade' : 'Moitão: capacidade', v('capmoitao'), 't'], ...(g.munck ? [] : [['Passadas de cabo', v('passadas')], ['Capacidade por perna de cabo', v('capperna'), 'kg']]), ['Fonte da tabela de carga', v('fonte')]]);
      const t2 = tabela(X, t1.y + 7, w, '2. Condições operacionais', [
        ['Raio mínimo / máximo', `${f(g.rmin)} / ${f(g.rmax)}`, 'm'], ['Capacidade no raio mínimo', f(g.cmin, 0), 'kg'], ['Capacidade no raio máximo', f(g.cmax, 0) + (g.capAuto ? ' kg (da tabela)' : ' kg')],
        ['Carga total no guindaste', f(g.total), 'kg'], ['Taxa de utilização (pior caso)', f(g.pior), '%'], ['Limite adotado', f(r.limite), '%'], ['Margem até a capacidade', f(g.folga), '%'],
        ['Vento: limite adotado / previsto', `${f(g.vlim)} / ${f(g.vprev)}`, 'm/s']]);
      const t3 = tabela(X, t2.y + 7, w, '3. Acessórios de içamento', [
        ['Linga', `${v('ltipo') || ''} ${v('ldesc') || ''}`], ['Pernas x comprimento', `${v('pernas') || '-'} x ${v('lcomp') || '-'}`, 'm'], ['Capacidade / ângulo da plaqueta', `${v('lcap') || '-'} t / até ${v('lang') || '-'}°`],
        ['Manilhas (capacidade cada)', g.semManilha ? 'Não usadas' : v('manilha'), g.semManilha ? '' : 't'], ['Peso das lingas + outros', g.pesoLinga == null || g.outros == null ? null : f(g.pesoLinga + g.outros, 2), 'kg']]);
      const t4 = tabela(x2, Y, w, '4. Patolamento', [['Carga máxima por patola', f(g.patola, 0) + (g.patolaEst ? ' (est.)' : ''), 'kg'], ['Dormentes por patola', `${v('dqtd') || '-'} de ${v('dcomp') || '-'} x ${v('dlarg') || '-'}`, 'cm'],
        ['Área de apoio', f(g.area, 0), 'cm²'], ['Resistência mínima exigida', f(g.pressao, 2), 'kg/cm²'], ['Resistência do solo' + (d.solotipo ? ' (pelo tipo, sem laudo)' : ''), d.solo, 'kg/cm²']]);
      const t5 = g.munck ? { s: '', y: t4.y } : tabela(x2, t4.y + 7, w, '5. Cabo do guindaste', [['Comprimento estendido', f(g.cabo) + (g.caboEst ? ' (est.)' : ''), 'm'], ['Peso por metro', v('ckgm'), 'kg/m'], ['Peso total (todas as passadas)', f(g.pesoCabo), 'kg']]);
      const t6 = tabela(x2, t5.y + 7, w, '6. Identificação', [['Cliente', d.cliente], ['Local e área', [d.local, d.area].filter(Boolean).join(', ')], ['Endereço', d.endereco], ['Descrição', d.descricao], ['Peça', d.peca], ['Peso da peça', d.peso && f(r.peso, 1), 'kg'], ['Data de emissão', data(d.data)], ['ART', d.art], ['Classificação', r.critico ? 'Içamento crítico' : 'Içamento comum']]);
      let s = t1.s + t2.s + t3.s + t4.s + t5.s + t6.s, y = t6.y + 7;
      s += R(x2, y, w, 15, { f: AM }) + T(x2 + 5, y + 10.5, '7. Assinaturas', { b: 1, t: 8 }); y += 15;
      for (const [q, nome, cargo] of [['Elaboração', d.elaborador, d.cargoelab], ['Aprovação técnica', d.aprovador, [d.cargoaprov, d.crea && 'CREA ' + d.crea].filter(Boolean).join(' - ')], ['Operador', d['g' + g.i + '_operador'], '']]) {
        s += R(x2, y, w, 36, { w: .35 }) + T(x2 + 5, y + 9, q, { t: 6.5, c: '#555' }) + T(x2 + 5, y + 20, cabe(nome || '', w * .5, 7.5), { b: 1 }) + T(x2 + 5, y + 31, cabe(cargo || '', w * .5, 7), { t: 7 }) + L(x2 + w * .55, y + 26, x2 + w - 8, y + 26) + T(x2 + w * .55, y + 33, 'Assinatura e data', { t: 6, c: '#555' });
        y += 36;
      }
      nova(r.dois ? 'Guindaste ' + g.i : 'Dados do guindaste', s);
    }
    nova('Vista de corte', corte(r, X + 6, Y + 6, W - 12, FIM - Y - 24) + T(X, FIM - 2, 'Geometria em escala com os dados informados' + (r.mapa.ativo ? ', cada guindaste no plano da sua lança e no raio máximo' : '') + '. Os equipamentos são representações simplificadas.', { c: '#666', t: 6.5 }));
    if (r.hdest > 0) nova('Posição final', corte(r, X + 6, Y + 6, W - 12, FIM - Y - 24, true) + T(X, FIM - 2, `Peça apoiada a ${f(r.hdest)} m do piso. Afrouxar as lingas só após conferir apoio e travamento.`, { c: '#666', t: 6.5 }));
    nova('Vista de topo', topo(r, X + 6, Y + 6, W - 12, FIM - Y - 24) + T(X, FIM - 2, r.mapa.ativo ? 'Posições em escala, tiradas do mapa. Tracejado cinza: raio máximo. Tracejado vermelho: área a isolar.' + (r.mapa.foto ? ' Foto de fundo ilustrativa, com escala ajustada à mão.' : '') + (r.mapa.fim ? ' Linha pontilhada: trajeto da carga.' : '') : 'Tracejado cinza: raio máximo. Tracejado vermelho: área a isolar. Peça desenhada com a largura voltada para a lança.' + (r.mapa?.foto ? ' Foto de fundo ilustrativa, com escala ajustada à mão.' : ''), { c: '#666', t: 6.5 }));
    nova('Diagrama de alcance', alcance(r, X, Y, W, FIM - Y, d));
    { const n = r.guindastes.length, h = (FIM - Y) / n; let s = '';
      r.guindastes.forEach((g, k) => { const y = Y + k * h; s += R(X, y, W / 2, h) + R(X + W / 2, y, W / 2, h) + T(X + 8, y + 14, (n > 1 ? 'Guindaste ' + g.i + ': patolamento' : 'Patolamento'), { b: 1 }) + T(X + W / 2 + 8, y + 14, (n > 1 ? 'Guindaste ' + g.i + ': amarração' : 'Amarração'), { b: 1 }) + patola(g, X, y, W / 2, h) + linga(g, d, X + W / 2, y, W / 2, h); });
      nova('Patolamento e amarração', s); }
    { const com = r.guindastes.filter(g => g.tab?.pts?.length > 1);
      if (com.length) { const h = (FIM - Y) / com.length; nova('Curva de carga', com.map((g, k) => curva(g, r, d, X, Y + k * h, W, h - 6)).join('')); } }
    { // Memória de cálculo
      const w = (W - 16) / 2; let s = '';
      r.guindastes.forEach((g, k) => { const k1 = v => f(v, 1);
        s += tabela(X + k * (w + 16), Y, w, 'Memória de cálculo' + (r.dois ? ' - guindaste ' + g.i : ''), [
          ['Peso da peça', k1(r.peso), 'kg'], ['Margem sobre o peso', k1(r.margem), '%'], ['Parcela da peça neste guindaste', g.fr == null ? '-' : f(g.fr * 100, 2), '%'], ['A. Carga da peça', k1(g.carga), 'kg'],
          [g.munck ? 'B. Gancho' : 'B. Moitão', k1(g.moitao), 'kg'], ['C. Lingas (pernas x m x kg/m)', f(g.pesoLinga, 2), 'kg'], ['D. Manilhas, balancim e outros', k1(g.outros), 'kg'], ['E. Cabo (passadas x m x kg/m)', f(g.pesoCabo, 2), 'kg'], ['F. Desconto por jib', k1(g.jib), 'kg'],
          ['Carga total (A+B+C+D+E+F)', k1(g.total), 'kg'], ['Utilização no raio máximo', k1(g.util), '%'], ['Utilização no raio mínimo', k1(g.utilMin), '%'], ['Ângulo da linga com a vertical', k1(g.beta), 'graus'],
          ['Tração por perna: A / (n x cos)', f(g.tracao, 0), 'kg'], [g.munck ? 'Altura máxima do gancho, do manual' : 'Altura estimada da ponta da lança', k1(g.munck ? g.hgancho : g.ponta), 'm'], ['Altura necessária do gancho', k1(g.gancho), 'm'], ['Pressão: carga da patola / área', f(g.pressao, 2), 'kg/cm²'], ['Vento: fabricante x fator de área', `${d['g' + g.i + '_vento'] || '-'} x ${f(r.fvento, 2)} = ${f(g.vlim)}`, 'm/s']]).s; });
      const y = Y + 272; s += T(X, y, 'Hipóteses adotadas', { b: 1, t: 9 });
      ['A capacidade vem da tabela de carga do fabricante, para a configuração exata de lança, contrapeso, base de apoio e quadrante. Esta ferramenta não a calcula.',
        r.dois ? `Dois guindastes: carga dividida pela posição do centro de gravidade (${d.d1 || '-'} m e ${d.d2 || '-'} m), peça nivelada, cabos verticais e movimentos sincronizados.` : 'Gancho na vertical do centro de gravidade, peça nivelada e cabo vertical.',
        'Lingas de 3 ou 4 pernas: só 2 pernas contam na tração por perna, por tratar a peça como rígida.',
        'Pé da lança a 2,5 m do piso; 2,0 m reservados para moitão e limite de subida; meia seção da lança de 0,5 m. Alturas e folgas são estimativas, sem flexão da lança.',
        'Pressão uniforme sob os dormentes, que devem ter rigidez para distribuir a carga. Guindaste nivelado. Sem galerias, valas ou taludes além dos marcados no mapa. Vala: afastamento de 2 vezes a profundidade, no mínimo 2 m.',
        'Vento: o limite do fabricante supõe até 1,2 m² de área por tonelada. Acima disso, multiplica-se por raiz(1,2 x peso / (área x 1,2)), com a peça tratada como caixa. Prevalece o manual, se for mais restritivo.',
        ...(/10$/.test(d.ventotipo || '') ? [`Vento previsto a 10 m do piso levado à ponta da lança: v x [(altura/10)^0,14 + 0,4]${d.ventotipo === 'rajada10' ? ' / 1,4, por ser rajada' : ', por ser média de 10 minutos'}. Conforme a apostila de vento da Liebherr.`] : []),
        ...(r.guindastes.some(g => g.munck) ? ['Munck: braço articulado tratado como reta entre a coluna e a ponta. Altura do gancho e folga entre braço e peça vêm do diagrama do fabricante, conferidas por quem preencheu.'] : []),
        ...(r.guindastes.some(g => g.desvio) ? ['Centro das patolas, raio do contrapeso e desenhos: medidas do modelo, lidas no manual do fabricante. Conferir com a máquina que vai ao serviço.'] : []),
        ...(r.guindastes.some(g => g.patolaCorr) ? ['Carga por patola corrigida para o raio atual: soma-se o momento a mais da carga e da lança (peso suposto de 10% da capacidade nominal), na pior direção. Confirmar com o fabricante.'] : []),
        ...(r.mapa.ativo && (r.mapa.fim || r.mapa.obst.length) ? ['Mapa: distâncias medidas ao longo do trajeto desenhado, com lança reta e sem balanço da carga. Só valem para os obstáculos marcados.' + (r.guindastes.some(g => g.caudaEst) ? ' Giro do contrapeso suposto: ' + r.guindastes.filter(g => g.caudaEst).map(g => f(g.cauda) + ' m').join(' e ') + '.' : '')] : []),
        'Tabela de carga: entre dois raios, usa-se a capacidade do raio maior. Içamento crítico: dois guindastes, utilização acima de 75% ou rede elétrica próxima.',
        'Não são verificados: olhais e pontos de pega, estabilidade e resistência da peça, efeitos dinâmicos além da margem adotada.']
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
    const varias = (tit, ps) => ps.forEach((p, i) => nova(tit + (i ? ' (cont.)' : ''), p.s));
    varias('Sequência da operação', grade([['Nº', 34, 1], ['Etapa', 110, 1], ['O que fazer', 580], ['Feito', 70]], Campo.sequencia(d, r).map(([a, b], i) => [i + 1, a, b, '']), 8.5, 30, X, Y, FIM));
    { const ps = grade([['Perigo', 150, 1], ['Como acontece', 200], ['Controle', 344], ['Responsável', 100]], Campo.riscos(d, r).map(l => [...l, '']), 8, 32, X, Y, FIM - 12);
      ps[ps.length - 1].s += T(X, FIM - 2, 'Análise inicial, gerada dos dados do plano. A equipe completa no local, antes de começar.', { c: '#555', t: 7 }); varias('Análise de risco', ps); }
    { const n = r.guindastes.length, larg = n > 1 ? 80 : 110, ps = grade([['Grupo', 90, 1], ['O que verificar', W - 90 - 150 - n * larg], ...r.guindastes.map(g => [n > 1 ? 'Guindaste ' + g.i : 'Situação', larg]), ['Observação', 150]], Nr18.lista(d, r).map(l => [...l, ...r.guindastes.map(() => 'C / NC / NA'), '']), 8, 18, X, Y, FIM - 48), u = ps[ps.length - 1];
      u.s += T(X, u.y + 13, 'C: conforme. NC: não conforme, não içar. NA: não se aplica. Preencher no dia, antes da primeira carga.', { b: 1 });
      ['Operador', 'Sinaleiro ou amarrador', 'Responsável'].forEach((q, i) => { const x = X + i * 270; u.s += L(x, u.y + 36, x + 240, u.y + 36) + T(x, u.y + 45, q + ': nome, assinatura e data', { t: 7, c: '#555' }); });
      ps.forEach((p, i) => nova('Lista de verificação' + (i ? ' (cont.)' : ''), p.s)); }
    if (d.nr18 === 'sim') varias('Plano de carga NR-18', grade([['Item', 70, 1], ['O que a norma pede', 270], ['Neste plano', 364], ['Situação', 90, 1]], Nr18.itens(d, r).map(x => [x.item.length > 2 ? x.item : '18.10.1.17 ' + x.item, x.exige, x.tem || '-', x.tem ? 'Informado' : 'FALTA']), 8, 17, X, Y, FIM));
    { const ps = grade([['Item', 230, 1], ['No plano', 244], ['Medido no local', 210], ['Confere', 110]], Campo.conferencia(d, r).map(l => [...l, '', 'Sim / Não']), 8, 17, X, Y, FIM - 48), u = ps[ps.length - 1];
      u.s += T(X, u.y + 14, 'Qualquer valor diferente do plano: não içar e chamar o responsável técnico.', { b: 1, t: 8.5 });
      ['Operador', 'Sinaleiro', 'Supervisor'].forEach((n, i) => { const x = X + i * 270; u.s += L(x, u.y + 38, x + 240, u.y + 38) + T(x, u.y + 47, n + ': nome, assinatura e hora', { t: 7, c: '#555' }); }); varias('Conferência em campo', ps); }
    { let y = Y + 12, s = '';
      const blocos = [['Antes de içar', ['Confirmar em campo o peso, o centro de gravidade e os pontos de pega da peça.', 'Confirmar a resistência e o nivelamento do solo. Patolar sempre sobre dormentes, pranchas ou chapas.', 'Inspecionar lingas, manilhas, ganchos e cabo. Retirar de uso o que estiver danificado ou sem identificação de capacidade.', 'Conferir lança, contrapeso, abertura das patolas e passadas com este plano e com a tabela do fabricante.', 'Isolar e sinalizar a área. Definir um único sinaleiro e testar a comunicação.']],
        ['Durante a operação', ['Fazer içamento de teste a poucos centímetros do piso e verificar estabilidade, freios e patolas.', 'Ninguém permanece nem passa sob a carga suspensa.', 'Parar se o vento passar do limite, se houver raio, chuva forte ou perda de comunicação.', 'Não soldar em peça suspensa pelo guindaste.', 'Perto de rede elétrica, seguir a análise específica e a NR-10.', ...(r.dois ? ['Com dois guindastes: um só comando, movimentos lentos, um movimento por vez, cabos na vertical.'] : [])]],
        ['Validade', ['Qualquer mudança de peça, peso, equipamento, acessório, posição ou solo exige revisão deste plano.', 'O plano só vale com a assinatura do responsável técnico habilitado e, quando exigida, com a ART.']]];
      for (const [t, l] of blocos) { s += T(X, y, t, { b: 1, t: 10 }); y += 15; for (const i of l) for (const [k, q] of quebra(i, W - 20, 8.5).entries()) { if (!k) s += t === 'Validade' ? C(X + 5, y - 3, 1.5, { f: '#111' }) : R(X, y - 7, 8, 8); s += T(X + 14, y, q, { t: 8.5 }); y += 13.5; } y += 9; }
      if (d.obs) { s += T(X, y, 'Observações', { b: 1, t: 10 }); y += 15; for (const q of quebra(d.obs, W, 8.5)) { if (y > FIM - 6) break; s += T(X, y, q, { t: 8.5 }); y += 12; } }
      nova('Condições gerais', s); }

    for (const g of r.guindastes) { const im = d[`g${g.i}_manual`]; if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(im || '')) nova('Página do manual' + (r.dois ? `, guindaste ${g.i}` : ''), `<image x="${X}" y="${Y}" width="${W}" height="${FIM - Y}" preserveAspectRatio="xMidYMid meet" href="${im}"/>`); }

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
  raiz.Folhas = { gerar, origem, creditos, corte, topo, iso, alcance, VEREDITO, NOME, esc };
})(window);
