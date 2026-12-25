// node --test testes/*.test.js
const { test } = require('node:test'), assert = require('node:assert');
const { calcular, num } = require('../calc.js'), ex = require('../exemplo.js');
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
    ...['cmax', 'rmax', 'lanca', 'moitao', 'jib', 'outros', 'passadas', 'capperna', 'capmoitao', 'ckgm', 'lcap', 'lang', 'pernas', 'lcomp', 'vao', 'lkgm', 'patola', 'dqtd', 'vento', 'fonte', 'bc', 'bl'].map(k => 'g1_' + k)])
    assert.equal(calcular({ ...ex, [k]: '' }).veredito, 'pendente', k);
});
test('sobrecarga reprova', () => {
  assert.equal(st(calcular({ ...ex, g1_cmax: '15000' }), 1, 'Utiliza'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_cmin: '15000' }), 1, 'Utiliza'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_lcap: '12' }), 1, 'Capacidade da linga'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_passadas: '2' }), 1, 'Cabo do guincho'), 'falha');
  assert.equal(st(calcular({ ...ex, solo: '3' }), 1, 'Press'), 'falha');
  assert.equal(st(calcular({ ...ex, ventoprev: '12' }), 1, 'Vento'), 'falha');
  assert.equal(st(calcular({ ...ex, g1_vao: '30' }), 1, 'Ângulo da linga'), 'falha');
  assert.equal(st(calcular({ ...ex, sobe: '12' }), 1, 'Altura'), 'falha');
});
test('um guindaste recebe toda a carga', () => perto(calcular({ ...ex, qtd: '1' }).guindastes[0].carga, 18000, .01));
test('raio mínimo diferente exige capacidade própria', () => assert.equal(calcular({ ...ex, g1_rmin: '5', g1_cmin: '' }).veredito, 'pendente'));
test('patola estimada gera atenção', () => {
  const r = calcular({ ...ex, g1_patola: '', g1_pesog: '40000', solo: '9' });
  assert.equal(r.veredito, 'atencao'); assert.ok(r.guindastes[0].patola > 40000);
});
test('números em português', () => {
  assert.equal(num('18.000', true), 18000); assert.equal(num('13.498,2', true), 13498.2);
  assert.equal(num('1.81'), 1.81); assert.equal(num('1.810', false), 1.81);
  for (const s of ['', 'abc', '-5', '1,2,3']) assert.equal(num(s, true), null);
});
