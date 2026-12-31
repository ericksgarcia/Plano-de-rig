// Regras que valem para qualquer plano: não dependem de um exemplo, testam centenas sorteados.
const test = require('node:test'), assert = require('node:assert');
const Mapa = require('../mapa.js'), Exemplo = require('../exemplo.js'), Calc = require('../calc.js');
let s = 4242; const R = () => (s = s * 16807 % 2147483647) / 2147483647, e = (a, b, c = 1) => String(+(a + R() * (b - a)).toFixed(c)).replace('.', ','), de = l => l[Math.floor(R() * l.length)];
const ORD = { ok: 0, atencao: 1, pendente: 2, falha: 3 }, analisar = d => Mapa.analisar(JSON.parse(JSON.stringify(d)));
const sorteia = () => ({ ...Exemplo, qtd: de(['1', '2']), peso: e(800, 9000, 0), margem: e(0, 15, 0), limite: e(65, 85, 0), solo: e(2, 6), g1_rmax: e(6, 14), g1_lanca: de(['17,3', '21,9', '26,5']), g2_rmax: e(5, 9), g1_dqtd: e(2, 6, 0), g1_vento: e(8, 13), ventoprev: e(2, 12), g1_usaman: 'sim', g1_manilha: e(1, 12) });
const st = (r, g, nome) => r.checks.find(c => c.g === g && c.nome === nome)?.status;
// [o que piora, campo, como, verificação que não pode melhorar]
const PIORA = [['peça mais pesada', 'peso', 1.2, 'Utilização da capacidade'], ['mais margem', 'margem', 1.5, 'Utilização da capacidade'], ['raio maior', 'g1_rmax', 1.2, 'Utilização da capacidade'], ['moitão mais pesado', 'g1_moitao', 2, 'Utilização da capacidade'],
  ['solo mais fraco', 'solo', .6, 'Pressão no solo'], ['menos dormentes', 'g1_dqtd', .5, 'Pressão no solo'], ['mais vento', 'ventoprev', 1.5, 'Vento'], ['linga mais fraca', 'g1_lcap', .5, 'Capacidade da linga'], ['menos passadas', 'g1_passadas', .5, 'Cabo do guincho'], ['limite menor', 'limite', .8, 'Utilização da capacidade'], ['manilha menor', 'g1_manilha', .4, 'Manilha por perna'], ['peça mais pesada na linga', 'peso', 1.5, 'Capacidade da linga'], ['sobe mais', 'sobe', 1.6, 'Altura livre sob a lança']];
for (const [nome, k, f, ver] of PIORA) test('piorar nunca melhora: ' + nome, () => {
  for (let i = 0; i < 80; i++) { const d = sorteia(), p = { ...d, [k]: String(Math.round(Calc.num(d[k]) * f * (k.endsWith('dqtd') || k.endsWith('passadas') ? 1 : 1000)) / (k.endsWith('dqtd') || k.endsWith('passadas') ? 1 : 1000)).replace('.', ',') }, a = st(analisar(d), 1, ver), rp = analisar(p), b = rp.veredito === 'falha' ? 'falha' : st(rp, 1, ver); assert.ok(ORD[b] >= ORD[a], `${k}: ${d[k]} (${a}) -> ${p[k]} (${b})`); }
});
test('apagar qualquer dado usado na conta nunca deixa o plano melhor', () => {
  const base = analisar(Exemplo), nota = r => Math.max(...r.checks.map(c => ORD[c.status])), pode = new Set();
  for (const k of Object.keys(Exemplo)) { if (typeof Exemplo[k] !== 'string' || !Exemplo[k]) continue; const r = analisar({ ...Exemplo, [k]: '' }); if (nota(r) < nota(base)) pode.add(k); }
  assert.deepStrictEqual([...pode], []);
});
// Planos que já reprovam: apagar o dado que reprova tem de deixar pendente, nunca aprovar.
test('apagar dado de plano reprovado não aprova', () => {
  const livre = new Set(['qtd', 'g1_angulo', 'g2_angulo', 'g1_cabo', 'g2_cabo']), mal = new Set(); let n = 0;
  for (let i = 0; i < 400 && n < 60; i++) {
    const d = { ...sorteia(), qtd: '2' }; if (analisar(d).veredito !== 'falha') continue; n++;
    for (const k of Object.keys(d)) if (typeof d[k] === 'string' && d[k] && !livre.has(k) && ['ok', 'atencao'].includes(analisar({ ...d, [k]: '' }).veredito)) mal.add(k);
  }
  assert.ok(n > 30); assert.deepStrictEqual([...mal], []);
});
test('piorar um plano aprovado nunca melhora nada', () => {
  let n = 0;
  for (let i = 0; i < 60; i++) for (const [nome, k, f] of PIORA) {
    const d = { ...Exemplo, peso: e(12000, 18000, 0), ventoprev: e(2, 6), margem: '2' }, a = analisar(d); if (a.veredito !== 'ok') continue; n++;
    const x = Calc.num(d[k]) * f, r = analisar({ ...d, [k]: String(/dqtd|passadas/.test(k) ? Math.round(x) : Math.round(x * 1000) / 1000).replace('.', ',') }), g = c => c.guindastes.map(g => [g.util, g.pressao, g.tracao, -g.folgaAlt, -g.vlim]).flat(), A = g(a), B = g(r);
    if (k !== 'limite' && !/lcap|manilha/.test(k)) assert.ok(B.some((v, j) => v > A[j] + 1e-9) || k === 'solo' || k === 'ventoprev' || k === 'g1_passadas', nome);
  }
  assert.ok(n > 300, String(n));
});
test('salvar e abrir de novo dá o mesmo resultado', () => { for (let i = 0; i < 60; i++) { const d = sorteia(), a = analisar(d), b = analisar(JSON.parse(JSON.stringify(a.d))); assert.deepStrictEqual(b.checks.map(c => [c.g, c.nome, c.status, c.valor]), a.checks.map(c => [c.g, c.nome, c.status, c.valor])); } });
test('vírgula ou ponto, com ou sem espaço, dão o mesmo número', () => { for (const x of ['12,5', '12.5', ' 12,5 ']) assert.strictEqual(Calc.num(x), 12.5); });
test('trocar o guindaste 1 pelo 2 troca os resultados e nada mais', () => {
  for (let i = 0; i < 60; i++) { const d = { ...sorteia(), qtd: '2', mapa: undefined }, t = { ...d, d1: d.d2, d2: d.d1 }; for (const k of Object.keys(d)) if (/^g[12]_/.test(k)) t[(k[1] === '1' ? 'g2' : 'g1') + k.slice(2)] = d[k]; for (const k of Object.keys(t)) if (/^g[12]_/.test(k) && !((k[1] === '1' ? 'g2' : 'g1') + k.slice(2) in d)) delete t[k];
    const a = Calc.calcular(d).guindastes, b = Calc.calcular(t).guindastes; for (const c of ['total', 'util', 'pressao', 'tracao', 'vlim']) for (const j of [0, 1]) if (a[j][c] != null || b[1 - j][c] != null) assert.ok(Math.abs(a[j][c] - b[1 - j][c]) < 1e-6 * Math.abs(a[j][c]), c + ': ' + a[j][c] + ' e ' + b[1 - j][c]); }
});
test('números possíveis, mas que não combinam entre si, não passam', () => {
  const v = m => analisar({ ...Exemplo, ...m }).veredito;
  assert.strictEqual(v({}), 'ok');
  assert.strictEqual(v({ g1_patola: '301' }), 'falha'); assert.notStrictEqual(v({ d1: '12', d2: '12' }), 'ok'); assert.notStrictEqual(v({ g1_vao: '11', g1_lcomp: '9' }), 'ok');
});
test('corrente de uma perna fecha o plano', () => {
  const S = require('../sugestao.js'), d = { ...Exemplo, g1_vao: '0' }; for (const [k, v] of Object.entries(S.corrente(20, 1))) d['g1_' + k] = v;
  assert.strictEqual(st(analisar(d), 1, 'Ângulo da linga com a vertical'), 'ok'); assert.ok(!analisar(d).checks.some(c => c.status === 'pendente'));
  assert.strictEqual(st(analisar({ ...d, g1_vao: '2' }), 1, 'Ângulo da linga com a vertical'), 'falha');
});
test('vírgula fora do lugar que daria segurança falsa não passa', () => {
  for (const [k, v] of [['g1_patola', '4004'], ['g2_patola', '3425'], ['g1_lcap', '140'], ['g1_capmoitao', '550'], ['g1_moitao', '59,5'], ['g1_nominal', '800'], ['g1_contrapeso', '300'], ['g1_dlarg', '200'], ['ventoprev', '0,06'], ['g1_vao', '0,0178'], ['g1_cabo', '115']]) assert.notStrictEqual(analisar({ ...Exemplo, [k]: v }).veredito, 'ok', k);
});
test('nenhum guindaste do catálogo gera aviso falso', () => {
  const B = require('../biblioteca.js'), F = require('../faixas.js'), ruim = [];
  for (const b of B.Biblioteca || B) { const d = { g1_equip: b.dados.equip }; for (const k in b.dados) d['g1_' + k] = b.dados[k]; for (const c of F.verificacoes(d)) ruim.push(b.nome + ': ' + c.nome + ' ' + c.valor); }
  assert.deepStrictEqual(ruim, []);
});
