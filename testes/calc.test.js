// node --test testes/*.test.js
const { test } = require('node:test'), assert = require('node:assert');
const { calcular, lerTabela, num } = require('../calc.js'), ex = require('../exemplo.js');
const perto = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const st = (r, g, nome) => r.checks.find(c => c.g === g && c.nome.startsWith(nome)).status;

test('reproduz o plano de referência', () => {
  const [a, b] = calcular(ex).guindastes;
  perto(a.carga + b.carga, 18000, .01);
  perto(a.pesoLinga, 190.08, .01); perto(b.pesoLinga, 63.36, .01);
  perto(b.pesoCabo, 58, .01); perto(b.total, 6116.4, 10);
  perto(a.pressao, 3.575, .001); perto(b.pressao, 3.058, .001);
  perto(a.beta * 2, 8.5, .05); perto(b.beta * 2, 6.8, .05);
  // A referência multiplicou o cabo por 5, embora declare 4 passadas (104,1 em vez de 83,3 kg).
  perto(a.pesoCabo, 83.26, .01); perto(a.total + 20.8, 13498.2, 10); perto(a.util, 57.4, .2);
});
test('exemplo atende', () => assert.equal(calcular(ex).veredito, 'ok', JSON.stringify(calcular(ex).checks.filter(c => c.status !== 'ok'))));
test('formulário vazio nunca passa', () => { for (const qtd of ['1', '2']) assert.equal(calcular({ qtd }).veredito, 'pendente'); });
test('apagar qualquer dado essencial impede a aprovação', () => {
  for (const k of ['peso', 'margem', 'd1', 'limite', 'solo', 'ventoprev', 'rede', 'altura', 'largura', 'pega', 'sobe', 'origem',
    'destino', 'hdest', ...['tabela', 'rmax', 'lanca', 'moitao', 'jib', 'outros', 'passadas', 'capperna', 'capmoitao', 'ckgm', 'lcap', 'lang', 'pernas', 'lcomp', 'vao', 'lkgm', 'patola', 'dqtd', 'vento', 'fonte', 'bc', 'bl'].map(k => 'g1_' + k)])
    assert.equal(calcular({ ...ex, [k]: '' }).veredito, 'pendente', k);
});
test('sobrecarga reprova', () => {
  assert.equal(st(calcular({ ...ex, g1_cmax: '15000' }), 1, 'Utiliza'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_rmin: '6', g1_cmin: '15000' }), 1, 'Utiliza'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_lcap: '12' }), 1, 'Capacidade da linga'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_passadas: '2' }), 1, 'Cabo do guincho'), 'falha');
  assert.equal(st(calcular({ ...ex, solo: '3' }), 1, 'Press'), 'falha');
  assert.equal(st(calcular({ ...ex, ventoprev: '12' }), 1, 'Vento'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_vao: '30' }), 1, 'Ângulo da linga'), 'falha');
  assert.equal(st(calcular({ ...ex, sobe: '12' }), 1, 'Altura'), 'falha');
});
test('um guindaste recebe toda a carga', () => perto(calcular({ ...ex, qtd: '1' }).guindastes[0].carga, 18000, .01));
test('raio mínimo diferente exige capacidade própria', () => assert.equal(calcular({ ...ex, g1_tabela: '', g1_cmax: '23500', g1_rmin: '5' }).veredito, 'pendente'));
test('patola estimada gera atenção', () => {
  const r = calcular({ ...ex, g1_patola: '', g1_pesog: '40000', solo: '9' });
  assert.equal(r.veredito, 'atencao'); assert.ok(r.guindastes[0].patola > 40000);
});
test('números em português', () => {
  assert.equal(num('18.000', true), 18000); assert.equal(num('13.498,2', true), 13498.2);
  assert.equal(num('1.81'), 1.81); assert.equal(num('1.810', false), 1.81);
  for (const s of ['', 'abc', '-5', '1,2,3']) assert.equal(num(s, true), null);
});

test('tabela: usa o raio maior, sem interpolar', () => {
  const t = lerTabela('6 20.000\n8 10.000', 'kg', null);
  assert.equal(t.busca(6), 20000); assert.equal(t.busca(6.1), 10000); assert.equal(t.busca(5), null); assert.equal(t.busca(8.1), null);
});
test('tabela com várias lanças escolhe a coluna exata', () => {
  const s = 'lança 10 20\n6 30 25,5\n8 - 12';
  assert.equal(lerTabela(s, 't', 20).busca(6), 25500); assert.equal(lerTabela(s, 't', 10).busca(8), null);
  assert.ok(lerTabela(s, 't', 15).erro); assert.ok(lerTabela(s, 't', null).erro);
});
test('tabela ilegível reprova', () => {
  for (const s of ['6 20000\nabc', '6', '6 1 2', '6 0', '6 100\n6 90', 'Raio Capacidade', '6 -5']) assert.ok(lerTabela(s, 'kg', 20).erro, s);
  assert.equal(calcular({ ...ex, g1_tabela: 'lixo 1\nx' }).veredito, 'falha');
  assert.equal(st(calcular({ ...ex, g1_cmax: '30000' }), 1, 'Leitura'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_rmax: '20' }), 1, 'Leitura'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_tabela: '', g1_cmax: '235000' }), 1, 'Capacidade nominal'), 'falha');
});
test('vento: peça com muita área reduz o limite', () => {
  const r = calcular(ex); perto(r.guindastes[0].vlim, 9.9 * Math.sqrt(1.2 * 18 / (Math.hypot(9, 2.6) * 3.4 * 1.2)), .001);
  perto(calcular({ ...ex, comprimento: '3', altura: '1' }).guindastes[0].vlim, 9.9, 1e-9);
  // Chapa deitada: conta a face grande.
  const t = calcular({ ...ex, peso: '1500', comprimento: '6', largura: '3', altura: '0,05' }); perto(t.vela, 21.6, 1e-9); assert.equal(calcular({ ...ex, largura: '' }).vela, null);
});
test('destino mais alto que a subida reprova', () => assert.equal(st(calcular({ ...ex, hdest: '1,5' }), 0, 'Altura para'), 'falha'));
test('as dicas resolvem o problema', () => {
  const dica = (r, n) => r.checks.find(c => c.g === 1 && c.nome.startsWith(n)).nota;
  let q = dica(calcular({ ...ex, solo: '3' }), 'Press').match(/\d+/)[0];
  assert.equal(st(calcular({ ...ex, solo: '3', g1_dqtd: q }), 1, 'Press'), 'ok');
  // Área que nenhum dormente comum distribui: não oferece correção de um toque.
  const c = calcular({ ...ex, solo: '1' }).checks.find(c => c.g === 1 && c.nome.startsWith('Press')); assert.equal(c.conf, undefined); assert.match(c.nota, /placa rígida/);
  q = dica(calcular({ ...ex, g1_rmax: '14' }), 'Utiliza').match(/raio até ([\d,]+)/)[1];
  assert.equal(st(calcular({ ...ex, g1_rmax: q }), 1, 'Utiliza'), 'ok');
});
test('mudar contrapeso com a tabela do cadastro gera atenção', () => {
  const { config } = require('../calc.js'), g1_tabcfg = config(ex, 'g1_');
  assert.equal(calcular({ ...ex, g1_tabcfg }).veredito, 'ok');
  assert.equal(st(calcular({ ...ex, g1_tabcfg, g1_contrapeso: '1' }), 1, 'Tabela e'), 'atencao');
});

test('biblioteca: toda tabela é legível e os valores são os do manual', () => {
  const B = require('../biblioteca.js');
  assert.equal(new Set(B.map(b => b.id)).size, B.length);
  for (const b of B) {
    assert.match(b.id, /^[\w-]{1,60}$/); assert.ok(b.nome.length <= 120 && b.url.startsWith('https://') && b.dados.fonte, b.id);
    const nominal = Calc.num(b.dados.nominal, false) * 1000;
    for (const l of b.dados.tabela.split('\n')[0].split(' ').slice(1)) {
      const t = Calc.lerTabela(b.dados.tabela, b.dados.tabun, Calc.num(l, false));
      assert.ok(!t.erro && t.pts.length, `${b.nome} ${l} ${t.erro}`);
      for (const linha of b.dados.tabela.split('\n').slice(1)) { const c = t.busca(Calc.num(linha.split(' ')[0], false)); assert.ok(c === null || c === undefined || (c > 0 && c <= nominal), `${b.nome} ${l} ${linha} ${c}`); }
    }
  }
  const cap = (id, lanca, raio) => { const { tabela, tabun } = B.find(b => b.id === id).dados; return Calc.lerTabela(tabela, tabun, lanca).busca(raio); };
  for (const [id, l, r, c] of [
    ['sany-stc600s-cp4-6', 17.34, 7, 18000], ['sany-stc600s-cp7-6', 43.5, 34, 750], ['sany-stc800t5-cp3', 21.9, 8, 25500],
    ['sany-stc800t5-cp15', 44.9, 38, 2000], ['sany-stc800t5-cp3', 21.9, 20, null], ['sany-stc1000-cp8-52', 28, 12, 17300],
    ['xcmg-qy70k', 26.6, 10, 15200], ['liebherr-ltm-1500-8-1-cp135', 47.3, 20, 45000], ['liebherr-ltm-1250-5-1-cp88', 13.1, 3, 134000],
    ['liebherr-ltm-1400-7-1-cp120', 36, 7, 105000], ['grove-gmk5220-cp77', 68, 24, 13200], ['grove-gmk5130-2-cp18-5', 45.99, 40, 2400],
    ['grove-gmk4100l-cp6-3', 28.25, 22, 4600], ['grove-rt890e-cp9-9', 43.2, 34, 775], ['terex-rt-555-cp6-4', 33.53, 32, 900]
  ]) assert.equal(cap(id, l, r), c, id);
});

const Mapa = require('../mapa.js');
const noMapa = o => { const d = { ...ex, ...o }; Mapa.fixar(d); return d; };
test('mapa: sem mover nada, os raios e as contas são os digitados', () => {
  const d = noMapa({}), G = Mapa.sincronizar(d);
  assert.equal(d.g1_rmax, '8'); assert.equal(d.g2_rmax, '7'); assert.equal(d.g1_angulo, ex.g1_angulo);
  const a = calcular(ex), b = calcular(d, G);
  assert.equal(b.veredito, 'ok');
  a.guindastes.forEach((g, k) => { assert.equal(b.guindastes[k].pior, g.pior); assert.ok(Math.abs(b.guindastes[k].folgaLanca - g.folgaLanca) < 1e-9); });
});
test('mapa: afastar o guindaste muda raio e capacidade e apaga o que era do raio antigo', () => {
  const d = noMapa({ g1_cmax: '23500' }); Mapa.aoRaio(d, 1, 9.53);
  const G = Mapa.sincronizar(d), r = calcular(d, G);
  assert.equal(d.g1_rmax, '9,6'); assert.equal(d.g1_cmax, undefined); assert.equal(d.g1_angulo, undefined);
  assert.equal(r.guindastes[0].cmax, 17000); assert.equal(d.g2_rmax, '7'); assert.equal(d.g2_angulo, ex.g2_angulo);
  assert.equal(st(r, 1, 'Carga por patola'), 'atencao'); assert.equal(st(r, 2, 'Carga por patola'), 'ok');
  const p = r.guindastes[0]; perto(p.patola, 40040 + (p.total + 4000) * 1.6 * Math.hypot(1 / 7.7, 1 / 6.3) / 2, 1);
  Mapa.aoRaio(d, 1, 8); const q = calcular(d, Mapa.sincronizar(d));
  assert.equal(st(q, 1, 'Carga por patola'), 'ok'); assert.equal(q.guindastes[0].patola, 40040); assert.equal(d.g1_angulo, ex.g1_angulo); assert.equal(d.g1_cmax, '23500');
});
test('mapa: destino dá raio mínimo e máximo; um guindaste gira, dois andam em linha reta', () => {
  const um = noMapa({ qtd: '1' }); Object.assign(um, { g1_x: '0', g1_y: '0', p_x: '10', p_y: '0', f_x: '0', f_y: '12' });
  Mapa.sincronizar(um); assert.equal(um.g1_rmax, '12'); assert.equal(um.g1_rmin, '10');
  const dois = noMapa({}); Object.assign(dois, { d1: '1', d2: '1', g1_x: '0', g1_y: '0', p_x: '-6', p_y: '6', f_x: '6', f_y: '6' });
  Mapa.sincronizar(dois); assert.equal(dois.g1_rmin, '5'); assert.equal(dois.g1_rmax, '7,9');
});
test('mapa: distâncias, sobreposição e lado da lança', () => {
  const q = (x, y, l) => [[x, y], [x + l, y], [x + l, y + l], [x, y + l]];
  assert.equal(Mapa.distancia(q(0, 0, 2), q(5, 0, 2)), 3); assert.equal(Mapa.distancia(q(0, 0, 2), q(5, 6, 2)), 5); assert.equal(Mapa.distancia(q(0, 0, 4), q(3, 0, 4)), -1);
  const d = noMapa({}); Mapa.aoRaio(d, 1, 3); assert.equal(st(calcular(d, Mapa.sincronizar(d)), 1, 'Folga entre peça e pat'), 'falha');
  const e = noMapa({ g1_fonte: 'Manual, içamento na traseira' }); assert.equal(st(calcular(e, Mapa.sincronizar(e)), 1, 'Lado'), 'ok');
  e.g1_giro = '180'; assert.equal(st(calcular(e, Mapa.sincronizar(e)), 1, 'Lado'), 'atencao');
  const j = noMapa({}); j.g2_x = j.g1_x; j.g2_y = j.g1_y; assert.equal(st(calcular(j, Mapa.sincronizar(j)), 0, 'Distância entre'), 'falha');
});

const ob = (t, x, y, o) => JSON.stringify([{ t, x, y, a: 0, w: '2', c: '2', h: '3', req: '', ...o }]);
const risco = o => { const d = noMapa(o), r = Mapa.analisar(d); return r.checks[r.checks.length - 1]; };
test('obstáculos: lança, contrapeso, patola e peça', () => {
  // Guindaste 1 em (-8, -2), patolas até x = -4,15; peça de x -1,3 a 1,3.
  assert.equal(risco({ obst: ob('caixa', 40, 40) }).status, 'ok');
  assert.match(risco({ obst: ob('caixa', -8, -2) }).nota, /Bate/);
  const alto = risco({ obst: ob('caixa', -3, -2, { w: '1', c: '1', h: '15' }) }); assert.equal(alto.status, 'falha'); assert.match(alto.nota, /lança do guindaste 1/);
  assert.match(risco({ obst: ob('caixa', -8, -8) }).nota, /contrapeso do guindaste 1/);
  assert.equal(risco({ obst: ob('caixa', 30, 30, { h: '' }) }).status, 'pendente');
  const meio = { f_x: '0', f_y: '20', obst: ob('caixa', 0, 10.8, { h: '1' }) };
  assert.equal(risco({ ...meio, sobe: '0,5' }).status, 'falha'); assert.match(risco({ ...meio, sobe: '1,6' }).nota, /peça/);
});
test('rede elétrica: distância, giro livre e tensão não informada', () => {
  const linha = (x, o) => ob('rede', x, 0, { c: '60', h: '9', req: '3,1', ...o });
  assert.equal(risco({ obst: linha(3) }).status, 'falha');
  const perto1 = risco({ obst: linha(-13) }); assert.equal(perto1.status, 'atencao'); assert.match(perto1.nota, /trave o giro/);
  assert.equal(risco({ obst: linha(60) }).status, 'ok'); assert.equal(risco({ obst: linha(60, { req: '' }) }).status, 'pendente');
  const d = noMapa({ obst: linha(60), rede: 'nao' }); Mapa.analisar(d); assert.equal(d.rede, 'sim');
});
test('vala, terreno inclinado e dados estranhos no arquivo', () => {
  assert.equal(risco({ obst: ob('vala', -8, 7, { h: '1' }) }).status, 'ok');
  assert.equal(risco({ obst: ob('vala', -8, 7, { h: '3' }) }).status, 'atencao');
  assert.equal(risco({ obst: ob('vala', -8, 1, { h: '1' }) }).status, 'falha');
  assert.equal(st(calcular({ ...ex, incl: '' }), 1, 'Nivel'), 'pendente'); assert.equal(st(calcular({ ...ex, incl: '2', calco: '30' }), 1, 'Nivel'), 'ok'); assert.equal(st(calcular({ ...ex, incl: '5', calco: '30' }), 1, 'Nivel'), 'falha');
  for (const x of ['{', '[null,{"t":"toString","x":1,"y":1},{"t":"caixa","x":"1"}]', '{"a":1}']) assert.equal(Mapa.obstaculos({ obst: x }).length, 0);
  Mapa.analisar(noMapa({ via: '[[1],"a"]', g1_mem: '[1]', f_x: '1', f_y: '9' }));
});
test('pontos do trajeto mudam os raios', () => {
  const d = noMapa({ qtd: '1' }); Object.assign(d, { g1_x: '0', g1_y: '0', p_x: '10', p_y: '0', f_x: '0', f_y: '10', via: '[[-12,0]]' });
  const r = Mapa.analisar(d); assert.equal(d.g1_rmax, '12'); assert.equal(d.g1_rmin, '10'); 
  const p = r.mapa.poses; for (let i = 1; i < p.length; i++) assert.ok(Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y) <= 0.51);
  // Poste de 20 cm no meio de um giro largo não pode passar entre duas posições.
  for (let g = 20; g < 160; g += 7) { d.obst = ob('caixa', +(8 * Math.cos(g * Math.PI / 180)).toFixed(2), +(8 * Math.sin(g * Math.PI / 180)).toFixed(2), { w: '0,2', c: '0,2', h: '30' }); const c = Mapa.analisar(d).checks.at(-1); assert.equal(c.status, 'falha', g + '°'); }
});
test('confirmar um valor calculado resolve a atenção', () => {
  const d = noMapa({}); Mapa.aoRaio(d, 1, 9); let r = Mapa.analisar(d);
  for (const c of r.checks) if (c.conf) Object.assign(d, c.conf.v);
  r = Mapa.analisar(d); assert.equal(st(r, 1, 'Carga por patola'), 'ok'); assert.equal(st(r, 1, 'Coerência'), 'ok');
});

const Sug = require('../sugestao.js'), Bib = require('../biblioteca.js');
test('corrente grau 8 bate com a definição do grau', () => {
  for (const [mm, um, dois, quatro, kg] of Sug.CORRENTES) {
    const w = Math.PI * mm * mm / 2 * 800 / 4 / 9.81 / 1000;
    for (const [v, q] of [[um, 1], [dois, 1.4], [quatro, 2.1]]) assert.ok(v / (w * q) > .93 && v / (w * q) < 1.04, mm + ' mm ' + v);
    perto(kg / (0.0222 * mm * mm), 1, .04);
  }
});
test('buscador só indica guindaste que passa na conta completa', () => {
  const d = { qtd: '1', peso: '10000', margem: '5', comprimento: '4', largura: '2', altura: '2,5', pega: '2,5', sobe: '2', limite: '80' };
  const r = Sug.guindastes(d, 1, Bib, 8); assert.ok(r.lista.length > 5);
  for (let i = 1; i < r.lista.length; i++) assert.ok(r.lista[i].nominal >= r.lista[i - 1].nominal);
  assert.equal(new Set(r.lista.map(g => g.modelo)).size, r.lista.length);
  for (const g of r.lista) { const x = Bib.find(b => b.id === g.id).dados, c = lerTabela(x.tabela, x.tabun, Number(g.lanca.replace(',', '.'))).busca(8); assert.ok(c * .8 >= 10500 + (Number(x.moitao) || g.nominal * 15) - 1, g.id); }
  assert.deepEqual(Sug.guindastes({ ...d, peso: '' }, 1, Bib, 8).falta, ['peso']);
  const longe = Sug.guindastes({ ...d, peso: '90000' }, 1, Bib, 20); assert.equal(longe.lista.length, 0); assert.ok(longe.perto < 20);
  assert.ok(Sug.guindastes(d, 1, Bib.slice(0, 1).map(b => ({ ...b, meu: true })).concat(Bib), 8).lista[0].meu);
});
test('correções de um toque resolvem a verificação', () => {
  for (const [muda, g, nome] of [[{ g1_passadas: '1' }, 1, 'Cabo do guincho'], [{ g1_passadas: '' }, 1, 'Cabo do guincho'], [{ g1_dqtd: '1' }, 1, 'Pressão'], [{ sobe: '0,4' }, 0, 'Altura para']]) {
    const d = { ...ex, ...muda }, c = calcular(d).checks.find(c => c.g === g && c.nome.startsWith(nome)); assert.notEqual(c.status, 'ok'); assert.ok(c.conf?.fix, nome);
    assert.equal(st(calcular({ ...d, ...c.conf.v }), g, nome), 'ok');
  }
});

const Campo = require('../campo.js');
test('textos de campo saem dos dados do plano', () => {
  const d = noMapa({ rede: 'sim', obst: ob('vala', 40, 40) }), r = Mapa.analisar(d);
  const seq = Campo.sequencia(d, r).map(x => x.join(' ')).join(' '), ris = Campo.riscos(d, r), conf = Campo.conferencia(d, r);
  assert.match(seq, /13\.479 kg no guindaste 1 e 6\.121 kg/); assert.match(seq, /até 1,6 m/); assert.match(seq, /carreta, a 1,2 m/); assert.match(seq, /Rede elétrica/);
  assert.match(ris.find(x => x[0] === 'Vento')[2], /7,4 m\/s \(27 km\/h\)/); assert.ok(ris.some(x => /vala/.test(x[0]))); assert.ok(ris.some(x => /Choque/.test(x[0]))); assert.ok(!Campo.riscos(ex, calcular(ex)).some(x => /Choque|vala/.test(x[0])));
  assert.ok(conf.length > 18); assert.ok(![seq, ...ris.flat(), ...conf.flat()].some(t => /undefined|null|NaN/.test(t)));
  const vazio = { qtd: '1' }, rv = Mapa.analisar(vazio); for (const t of [...Campo.sequencia(vazio, rv), ...Campo.riscos(vazio, rv), ...Campo.conferencia(vazio, rv)].flat()) assert.ok(!/undefined|null|NaN/.test(t), t);
});
test('sentido do giro visto de cima', () => {
  const d = { ...ex, qtd: '1' }; Object.assign(d, { g1_x: '0', g1_y: '0', p_x: '10', p_y: '0', f_x: '0', f_y: '10' }); // leste para sul (y para baixo) = horário
  assert.equal(Campo.giro(Mapa.analisar(d).mapa, 0), 90); d.f_y = '-10'; assert.equal(Campo.giro(Mapa.analisar(d).mapa, 0), -90);
});
test('peça inclinada aumenta o uso conforme a altura do ponto de pega', () => {
  const v = o => Number(calcular({ ...ex, ...o }).checks.find(c => c.g === 1 && c.nome.startsWith('Uso com')).valor.replace(' %', '').replace(',', '.'));
  assert.ok(v({}) > 57.4 && v({}) < 58.5); assert.ok(v({ pega: '3,4' }) > v({}));
});
