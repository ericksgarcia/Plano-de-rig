const { test } = require('node:test'), assert = require('node:assert');
const Calc = require('../calc.js'), Mapa = require('../mapa.js'), Mo = require('../modelos.js'), M3 = require('../modelo3d.js'), ex = require('../exemplo.js'), Bib = Object.values(require('../biblioteca.js'));
const perto = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m || ''} ${a} != ${b}`), v = x => String(x).replace('.', ',');
const lados = (mod, re) => { const a = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]]; for (const p of mod.partes) if (re.test(p.camada)) for (const f of p.faces) for (const q of f) q.forEach((n, i) => { a[i][0] = Math.min(a[i][0], n); a[i][1] = Math.max(a[i][1], n); }); return a; };
// Plano com a lança apontada para a frente (x negativo é a cabine).
const plano = m => ({ ...ex, qtd: '1', g1_modelo: m.nome, g1_nominal: '100', g1_bc: v(m.pr - m.pf), g1_bl: v(m.bl), g1_contrapeso: '5', g1_lanca: v(m.lb + 6), g1_angulo: '', g1_rmax: '9', g1_x: '-9', g1_y: '0', g1_giro: '0', p_x: '0', p_y: '0', p_giro: '0' });

test('todo modelo da biblioteca tem medidas, e a lança recolhida bate com a tabela', () => {
  for (const b of Bib) { const m = Mo.achar(b.dados.modelo); if (b.dados.modelo === 'SANY STC800T5') { assert.equal(m, null); continue; } /* manual sem cotas */ assert.ok(m, b.dados.modelo); assert.equal(m.nome, b.dados.modelo); const l = Calc.lancas(b.dados.tabela)[0]; if (l) perto(m.lb, l, l * .04, m.nome); }
});
test('medidas coerentes: eixos dentro do chassi, patolas dos dois lados do giro', () => {
  for (const m of Object.values(Mo.lista)) {
    assert.ok(m.eixos.every((e, i) => e > m.frente && e < m.tras && (!i || e > m.eixos[i - 1])), m.nome); assert.ok(m.pf < 0 && m.pr > 0 && m.pr <= m.tras + .3 && m.pf >= m.frente - .3, m.nome);
    assert.ok(m.bl > m.larg && m.conves < m.pino && m.pino < m.alt && m.recuo < m.cauda, m.nome);
  }
});
test('nome digitado: acha só quando não há dúvida', () => {
  assert.equal(Mo.achar('liebherr ltm1070 4.2').nome, 'Liebherr LTM 1070-4.2'); assert.equal(Mo.achar('Grove RT-890 E').nome, 'Grove RT890E');
  for (const n of ['LTM 1100', 'SANY STC750', '', null, 'Guindaste telescópico 80 t']) assert.equal(Mo.achar(n), null, n);
});
test('modelo 3D sai com as medidas do manual', () => {
  for (const m of Object.values(Mo.lista)) {
    const d = plano(m), r = Mapa.analisar(d), mod = M3.montar(r, { d }), [x, y] = lados(mod, /CAMINHAO/), pt = lados(mod, /PATOLAS/), lz = lados(mod, /LANCA/);
    for (const p of mod.partes) for (const f of p.faces) for (const q of f) assert.ok(q.every(Number.isFinite), m.nome);
    perto(x[0], -9 + m.frente, .12, m.nome + ' frente'); perto(x[1], -9 + m.tras, .12, m.nome + ' traseira'); perto(y[1] - y[0], m.larg, m.tipo === 'rt' ? .15 : .55, m.nome + ' largura');
    perto((pt[0][0] + pt[0][1]) / 2, -9 + (m.pf + m.pr) / 2, .02, m.nome + ' centro das patolas'); perto(pt[1][1] - pt[1][0], m.bl + 1.4, .02, m.nome + ' abertura'); perto(lz[2][1], r.guindastes[0].ponta, .6, m.nome + ' ponta');
    const cp = lados(mod, /CONTRAPESO/); perto(cp[0][0], -9 - m.cauda, .03, m.nome + ' cauda');
  }
});
test('mapa: patolas da máquina real ficam deslocadas; genérica fica centrada', () => {
  const m = Mo.lista['Liebherr LTM 1070-4.2'], g = Mapa.layout(plano(m)).g[0], x = g.base.map(p => p[0]); perto(Math.min(...x), -9 + m.pf, .01); perto(Math.max(...x), -9 + m.pr, .01);
  const q = Mapa.layout(ex).g[0]; assert.equal(q.du, 0);
});
test('peça pousada em cima da cabine reprova', () => {
  const m = Mo.lista['Liebherr LTM 1160-5.1'], d = { ...plano(m), g1_giro: '90', comprimento: '3', largura: '2', f_x: '-9', f_y: '-9' }, c = x => Mapa.analisar(x).checks.find(q => q.nome === 'Folga entre peça e patolas');
  assert.equal(c(d).status, 'falha'); assert.equal(c({ ...d, f_y: '9' }).status, 'ok');
});
test('contrapeso real entra na conta quando o campo está vazio', () => {
  const m = Mo.lista['Liebherr LTM 1500-8.1'], g = Mapa.analisar(plano(m)).guindastes[0]; assert.equal(g.cauda, 6.6); assert.equal(g.caudaEst, false); assert.equal(Mapa.analisar({ ...plano(m), g1_cauda: '5' }).guindastes[0].cauda, 5);
});
test('DXF: seções fechadas, só números válidos, camadas separadas; exemplo, posição final e peça cilíndrica', () => {
  const d = { ...ex, forma: 'cilindro', f_x: '6', f_y: '4', p_x: '0', p_y: '0' }; Mapa.fixar(d); const r = Mapa.analisar(d);
  for (const final of [false, true]) { const s = M3.dxf(M3.montar(r, { d, final })), l = s.trimEnd().split('\r\n'); assert.equal(l.length % 2, 0); assert.ok(!/NaN|undefined|Infinity/.test(s)); assert.equal(l.at(-1), 'EOF'); assert.equal(l.filter(x => x === 'SECTION').length, l.filter(x => x === 'ENDSEC').length); for (const c of ['LANCA_1', 'LANCA_2', 'PECA', 'PATOLAS_1']) assert.ok(s.includes(c), c); }
});
test('faces viradas para fora: volume positivo em cada sólido', () => {
  const d = { ...ex }, mod = M3.montar(Mapa.analisar(d), { d });
  for (const p of mod.partes) { let vol = 0; const o = p.faces[0][0]; for (const f of p.faces) for (let i = 1; i + 1 < f.length; i++) { const [a, b, c] = [f[0], f[i], f[i + 1]].map(q => q.map((n, k) => n - o[k])); vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } assert.ok(vol > 0, p.camada + ' ' + vol); }
});
