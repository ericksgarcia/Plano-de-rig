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
  const r = calcular(ex); perto(r.guindastes[0].vlim, 9.9 * Math.sqrt(1.2 * 18 / (9 * 3.4 * 1.2)), .001);
  perto(calcular({ ...ex, comprimento: '3', altura: '1' }).guindastes[0].vlim, 9.9, 1e-9);
});
test('destino mais alto que a subida reprova', () => assert.equal(st(calcular({ ...ex, hdest: '1,5' }), 0, 'Altura para'), 'falha'));
test('as dicas resolvem o problema', () => {
  const dica = (r, n) => r.checks.find(c => c.g === 1 && c.nome.startsWith(n)).nota;
  let q = dica(calcular({ ...ex, solo: '2' }), 'Press').match(/\d+/)[0];
  assert.equal(st(calcular({ ...ex, solo: '2', g1_dqtd: q }), 1, 'Press'), 'ok');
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
  Mapa.aoRaio(d, 1, 8); assert.equal(st(calcular(d, Mapa.sincronizar(d)), 1, 'Carga por patola'), 'ok');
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
