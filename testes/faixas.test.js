// Números errados não podem travar a tela nem passar em silêncio.
const { test } = require('node:test'), assert = require('node:assert');
const Faixas = require('../faixas.js'), Mapa = require('../mapa.js'), ex = require('../exemplo.js');
const achar = (d, k) => Mapa.analisar(d).checks.find(c => c.k === k && c.nome.startsWith('Conferir'));

test('o exemplo não gera aviso', () => assert.deepEqual(Faixas.verificacoes(ex), []));
test('peso em toneladas no campo de kg pede conferência', () => {
  const d = { ...ex, peso: '18' }, c = achar(d, 'peso'); assert.equal(c.status, 'atencao'); assert.match(c.nota, /digite 18000/); assert.notEqual(Mapa.analisar(d).veredito, 'ok');
  Object.assign(d, c.conf.v); assert.equal(achar(d, 'peso'), undefined);
  d.peso = '19'; assert.equal(achar(d, 'peso').status, 'atencao'); // outro valor, outra conferência
});
test('valor impossível conta como dado que falta', () => {
  for (const [k, v] of [['peso', '99999999999'], ['g1_rmax', '99999999999'], ['limite', '150'], ['altura', 'abc'], ['g1_lanca', '-5']]) {
    const d = { ...ex, [k]: v }, r = Mapa.analisar(d); assert.equal(achar(d, k).status, 'pendente', k); assert.ok(['pendente', 'falha'].includes(r.veredito), k); assert.equal(d[k], v); assert.equal(r.d[k], '');
  }
});
test('campo que não vale neste plano não gera aviso', () => assert.equal(achar({ ...ex, qtd: '1', g2_lanca: '9999' }, 'g2_lanca'), undefined));
test('o mapa continua gravando raio e posição no plano', () => { const d = { ...ex, qtd: '1', p_x: '0', p_y: '0', g1_x: '-9', g1_y: '0' }; Mapa.analisar(d); assert.equal(d.g1_rmax, '9'); });
