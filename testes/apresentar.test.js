const { test } = require('node:test'), assert = require('node:assert'), Mapa = require('../mapa.js'), { passos } = require('../apresentar.js'), { munck } = require('./base.js'), ex = require('../exemplo.js');
test('apresentação: números do plano, sem esconder reprovação', () => {
  for (const d of [{ ...ex }, { ...munck }, { ...ex, peso: '40000' }, { ...ex, solo: '', g1_tabela: '' }]) { const r = Mapa.analisar(d), P = passos(d, r), t = JSON.stringify(P); assert.ok(!/NaN|undefined/.test(t), t); const z = P.at(-1); assert.equal(z.ruim, r.veredito === 'falha'); if (r.veredito !== 'ok') assert.ok(!/atendidos$/.test(z.p)); }
  assert.equal(passos(ex, Mapa.analisar({ ...ex }))[1].x, '57,4%');
});
