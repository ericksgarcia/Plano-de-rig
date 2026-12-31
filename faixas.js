// Confere cada número digitado: se dá para ler, se é possível e se é comum. Pega erro de digitação e de unidade.
(function (raiz) {
  const num = (raiz.Calc ||= require('./calc.js')).num;
  const KG = 'O campo é em kg. 18 toneladas: digite 18000.', T = 'O campo é em toneladas. 500 kg: digite 0,5.', M = 'O campo é em metros. 250 cm: digite 2,5.', CM = 'O campo é em centímetros. 1,40 m: digite 140.', MS = 'O campo é em m/s. Para passar de km/h, divida por 3,6.';
  // chave: [nome, mínimo comum, máximo comum, máximo possível, dica, unidade]
  const GERAL = {
    peso: ['Peso da peça', 50, 600000, 2e6, KG, 'kg'], margem: ['Margem sobre o peso', 0, 50, 200, '', '%'], comprimento: ['Comprimento da peça', .1, 60, 200, M, 'm'], largura: ['Largura da peça', .05, 15, 200, M, 'm'], altura: ['Altura da peça', .05, 30, 200, M, 'm'],
    pega: ['Altura dos pontos de pega', 0, 30, 200, M, 'm'], sobe: ['Altura máxima da base da peça', 0, 80, 200, M, 'm'], hdest: ['Altura do apoio final', 0, 60, 200, M, 'm'], hsaida: ['Altura do apoio de onde a peça sai', 0, 60, 200, M, 'm'], d1: ['Centro de gravidade ao gancho 1', .05, 30, 200, M, 'm'], d2: ['Centro de gravidade ao gancho 2', .05, 30, 200, M, 'm'],
    solo: ['Resistência do solo', .2, 6, 1000, 'O campo é em kg/cm². Para passar de t/m², divida por 10. De kPa, divida por 98.', 'kg/cm²'], incl: ['Inclinação do terreno', 0, 15, 100, '', '%'], calco: ['Calço por patola', 0, 60, 1000, CM, 'cm'], ventoprev: ['Vento previsto', 0, 30, 400, 'Confira a unidade do vento.', ''], limite: ['Limite de utilização', 30, 100, 100, 'Não pode passar de 100%.', '%']
  };
  const GUIN = {
    nominal: ['Capacidade nominal', 1, 1500, 5000, T, 't'], contrapeso: ['Contrapeso', 0, 300, 2000, T, 't'], bc: ['Base de apoio: comprimento', 2, 16, 40, M, 'm'], bl: ['Base de apoio: largura', 1.5, 16, 40, M, 'm'], jib: ['Desconto por jib', 0, 10000, 1e5, KG, 'kg'], vento: ['Vento máximo do fabricante', 5, 20, 60, MS, 'm/s'],
    moitao: ['Peso do moitão', 0, 10000, 1e5, KG, 'kg'], capmoitao: ['Capacidade do moitão', .5, 1000, 5000, T, 't'], roldanas: ['Número de roldanas', 1, 30, 60, '', ''], capperna: ['Capacidade por perna de cabo', 500, 30000, 2e5, KG, 'kg'], ckgm: ['Peso do cabo', .2, 15, 100, 'O campo é em kg por metro.', 'kg/m'],
    pesog: ['Peso do guindaste', 3000, 200000, 2e6, KG, 'kg'], cauda: ['Raio de giro do contrapeso', 1, 10, 30, M, 'm'], lanca: ['Comprimento da lança', 3, 120, 250, M, 'm'], angulo: ['Ângulo da lança', 10, 86, 90, 'Medido a partir da horizontal.', 'graus'], rmax: ['Raio máximo', 1, 100, 200, M, 'm'], rmin: ['Raio mínimo', 1, 100, 200, M, 'm'],
    cmax: ['Capacidade no raio máximo', 50, 1.2e6, 5e6, KG, 'kg'], cmin: ['Capacidade no raio mínimo', 50, 1.2e6, 5e6, KG, 'kg'], hgancho: ['Altura do gancho', .5, 120, 250, M, 'm'], passadas: ['Passadas de cabo', 1, 24, 60, '', ''], cabo: ['Cabo da ponta ao moitão', .5, 150, 500, M, 'm'], patola: ['Carga por patola', 300, 300000, 3e6, KG, 'kg'],
    pernas: ['Número de pernas', 1, 4, 4, '', ''], lcomp: ['Comprimento da perna', .3, 30, 100, M, 'm'], lkgm: ['Peso de cada perna', .05, 60, 500, 'O campo é em kg por metro.', 'kg/m'], lcap: ['Capacidade do conjunto', .1, 500, 5000, T, 't'], lang: ['Ângulo máximo da linga', 15, 60, 90, 'Medido a partir da vertical.', 'graus'], manilha: ['Capacidade de cada manilha', .3, 500, 5000, T, 't'],
    outros: ['Peso de manilhas e outros', 0, 20000, 5e5, KG, 'kg'], alte: ['Altura do balancim e das manilhas', 0, 10, 50, M, 'm'], vao: ['Distância entre os pontos de pega', 0, 15, 100, M, 'm'], dqtd: ['Dormentes por patola', 1, 20, 100, '', ''], dcomp: ['Comprimento do dormente', 30, 600, 3000, CM, 'cm'], dlarg: ['Largura do dormente', 8, 300, 3000, CM, 'cm']
  };
  const INTEIRO = /(^|_)(pernas|passadas|roldanas|dqtd)$/;
  const POS = /^(p|f|g[12]|foto)_(x|y|w|giro)$/;
  const regra = k => GERAL[k] || (/^g[12]_/.test(k) ? GUIN[k.slice(3)] : null);
  const chaves = [...Object.keys(GERAL), ...[1, 2].flatMap(i => Object.keys(GUIN).map(k => `g${i}_${k}`))];
  const mil = new Set(['kg']), pt = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  // O número é possível sozinho, mas não combina com os outros dados do plano.
  function combina(k, v, d) {
    const g = /^g\d_/.test(k) ? k.slice(0, 3) : '', c = g ? k.slice(3) : k, n = x => num(d[x], false), nom = g ? n(g + 'nominal') : null, munck = g && d[g + 'equip'] === 'munck';
    const quase0 = { pega: .02, hdest: .02, ventoprev: d.ventoun === 'km/h' ? 2 : .5, contrapeso: .1, vao: .05, outros: 2, jib: 5 }[c];
    if (c === 'ventoprev' && v === 0) return 'Vento zero não existe no campo. Digite o maior previsto.';
    if (c === 'peso') { const a = n('comprimento') * n('largura') * n('altura'); if (a > 0 && (v / a > 9000 || v / a < 15)) return `Dá ${pt(v / a)} kg por m³ com as medidas da peça. ${v / a < 15 ? 'É leve demais' : 'É mais que aço maciço'}. Confira peso e medidas.`; }
    if (v > 0 && quase0 && v < quase0) return 'É quase zero. Confira a vírgula e a unidade.';
    if (nom > 0) {
      if (c === 'contrapeso' && v > nom) return `É maior que a capacidade nominal, ${pt(nom)} t.`;
      if ((c === 'lcap' || c === 'manilha') && v > (nom < 10 ? nom * 5 : nom)) return `É maior que a capacidade do guindaste, ${pt(nom)} t. ${T}`;
      if (c === 'capmoitao' && v > nom * 1.5) return `É bem maior que a capacidade do guindaste, ${pt(nom)} t.`;
      if (c === 'moitao' && !munck && v < nom * 1.5) return `É leve demais para um guindaste de ${pt(nom)} t. ${KG}`;
    }
    if (c === 'nominal' && d[g + 'tabela'] && raiz.Calc.lancas(d[g + 'tabela']).length > 1) {
      // A nominal vale perto de 3 m. Compara raio x carga, porque a tabela colada pode começar mais longe.
      const max = Math.max(0, ...raiz.Calc.lancas(d[g + 'tabela']).flatMap(l => (raiz.Calc.lerTabela(d[g + 'tabela'], d[g + 'tabun'] === 't' ? 't' : 'kg', l)?.pts || []).map(q => q[0] * q[1]))) / 1000;
      if (max && v * 3 > max * 2.5) return 'É alta demais para a tabela de carga colada.';
    }
    if (c === 'lcap') { // corrente escolhida da lista: a capacidade muda com pernas e ângulo
      const mm = /Ø(\d+) mm, grau 8/.exec(d[g + 'ldesc'] || '')?.[1], np = n(g + 'pernas'), q = mm && np && (raiz.Sugestao || require('./sugestao.js')).CORRENTES.find(x => x[0] === +mm), cap = q && q[Math.min(np, 3)] * (np > 1 && n(g + 'lang') > 45 ? (np > 2 ? 1.5 / 2.1 : 1 / 1.4) : 1);
      if (cap && v > cap * 1.01) return `A corrente de ${mm} mm com ${pt(np)} perna${np > 1 ? 's' : ''} aguenta ${pt(cap)} t até ${np > 1 ? pt(Math.max(45, Math.min(60, n(g + 'lang') || 45))) + '°' : 'a vertical'}.`;
    }
    if (c === 'cabo' && n(g + 'lanca') > 0 && v > n(g + 'lanca') + 5) return `É maior que a lança, que tem ${pt(n(g + 'lanca'))} m.`;
    if (c === 'pega') { const a = n('altura'); if (a > 0 && v > a * 1.001) return `Fica acima do topo da peça, que tem ${pt(a)} m.`; }
    const comp = n('comprimento'), larg = n('largura');
    if (c === 'vao' && comp > 0 && larg > 0 && v > Math.hypot(comp, larg) * 1.001) return `É maior que a peça, que tem ${pt(comp)} x ${pt(larg)} m.`;
    if (c === 'd2' && comp > 0) { const a = n('d1'); if (a > 0 && a + v > comp * 1.001) return `Os ganchos ficam a ${pt(a + v)} m um do outro, e a peça tem ${pt(comp)} m.`; }
    return '';
  }
  // null: nada a dizer. erro: não entra na conta. aviso: entra, mas pede confirmação.
  function ver(k, d) {
    const r = regra(k), s = String(d[k] ?? '').trim(); if (!r || !s) return null;
    const [, min, max0, teto, dica, un] = r, v = num(s, mil.has(un)), u = un ? ' ' + un : '';
    const aviso = t => d['ok_' + k] === s + '|' + t ? null : { nivel: 'aviso', t };
    if (v == null) return { nivel: 'erro', t: /^-/.test(s) ? 'Não pode ser negativo.' : 'Digite só o número, como 8,5.' };
    if (v > teto) return { nivel: 'erro', t: `${pt(v)}${u} não é possível aqui. ${dica}`.trim() };
    if (INTEIRO.test(k) && v % 1) return { nivel: 'erro', t: 'Digite um número inteiro.' };
    if (mil.has(un) && /^\d{1,3},\d{3}$/.test(s)) return aviso(`${s} vale ${pt(v)} kg. Para ${s.replace(',', '.')} kg, use ponto ou escreva sem nada.`);
    const max = k === 'ventoprev' && d.ventoun === 'km/h' ? 108 : max0;
    if (/_lang$/.test(k) && num(d[k.slice(0, 3) + 'pernas'], false) === 1) return null; // uma perna fica na vertical
    if (v < min || v > max) return aviso(`${pt(v)}${u} é um valor fora do comum. ${dica || 'Confira.'}`.trim());
    const t = combina(k, v, d); return t ? aviso(t.trim()) : null;
  }
  // Cópia do plano sem os números impossíveis: eles contam como dado que falta.
  function limpar(d) {
    const l = { ...d };
    for (const k of chaves) if (l[k] && ver(k, d)?.nivel === 'erro') l[k] = '';
    for (const k in l) if (POS.test(k) && Math.abs(parseFloat(String(l[k]).replace(',', '.'))) > 1000) delete l[k];
    return l;
  }
  // Campos que valem neste plano: sem guindaste 2 quando é um só, sem o que o munck não usa.
  const SO_GUIN = new Set(['contrapeso', 'cauda', 'capperna', 'ckgm', 'lanca', 'angulo', 'passadas', 'cabo', 'roldanas']);
  const vale = (k, d) => !(/^g2_|^d[12]$/.test(k) && d.qtd !== '2') && !(k === 'hdest' && (!d.destino || d.destino === 'piso')) && !(k === 'hsaida' && (!d.saida || d.saida === 'piso')) && !(/^g\d_/.test(k) && (d[k.slice(0, 3) + 'equip'] === 'munck' ? SO_GUIN.has(k.slice(3)) : k.endsWith('hgancho'))) && !(k.endsWith('manilha') && d[k.slice(0, 3) + 'usaman'] === 'nao');
  function verificacoes(d) {
    return chaves.filter(k => d[k] && vale(k, d)).map(k => [k, ver(k, d)]).filter(x => x[1]).map(([k, a]) => ({
      g: /^g\d_/.test(k) ? +k[1] : 0, nome: 'Conferir: ' + regra(k)[0].charAt(0).toLowerCase() + regra(k)[0].slice(1), status: a.nivel === 'erro' ? 'pendente' : 'atencao', valor: String(d[k]).trim().slice(0, 24), limite: 'valor possível e comum', nota: a.t, k,
      conf: a.nivel === 'aviso' ? { rot: 'O valor está certo', t: '', v: { ['ok_' + k]: String(d[k]).trim() + '|' + a.t } } : undefined }));
  }
  // Valores fora do comum que alguém confirmou e que ainda valem: saem listados no PDF.
  const confirmados = d => chaves.filter(k => d['ok_' + k] && d[k] && vale(k, d)).map(k => { const a = ver(k, { ...d, ['ok_' + k]: '' }); return a?.nivel === 'aviso' && !ver(k, d) ? [(/^g\d_/.test(k) && d.qtd === '2' ? `Guindaste ${k[1]}: ` : '') + regra(k)[0], String(d[k]).trim(), a.t] : null; }).filter(Boolean);
  raiz.Faixas = { ver, confirmados, limpar, vale, verificacoes, chaves };
  if (typeof module !== 'undefined') module.exports = raiz.Faixas;
})(typeof window !== 'undefined' ? window : globalThis);
