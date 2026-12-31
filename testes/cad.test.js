const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const E = require('../encaixe.js'), Mapa = require('../mapa.js'), Mo = require('../modelos.js'), M3 = require('../modelo3d.js'), ex = require('../exemplo.js');
for (const b of E.ARQS) require(`../cad/${b}.js`);
const perto = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m || ''} ${a} != ${b}`), v = x => String(x).replace('.', ',');
const lados = (mod, re) => { const a = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]], poe = (n, i) => { a[i][0] = Math.min(a[i][0], n); a[i][1] = Math.max(a[i][1], n); }; for (const p of mod.partes) if (re.test(p.camada)) { for (const f of p.faces) for (const q of f) q.forEach(poe); if (p.tri) for (let i = 0; i < p.tri.length; i++) poe(p.tri[i], i % 3); } return a; };
const plano = m => ({ ...ex, qtd: '1', g1_modelo: m.nome, g1_nominal: '100', g1_bc: v(m.pr - m.pf), g1_bl: v(m.bl), g1_contrapeso: '5', g1_lanca: v(m.lb + 6), g1_angulo: '', g1_rmax: '9', g1_x: '-9', g1_y: '0', g1_giro: '0', p_x: '0', p_y: '0', p_giro: '0' });

test('peças CAD: crédito, licença livre e tamanho', () => {
  for (const b of E.ARQS) { const d = globalThis.CAD[b]; assert.ok(d.titulo && d.autor && /^https:/.test(d.url) && /^CC BY/.test(d.licenca) && d.mudancas, b); assert.ok(fs.statSync(path.join(__dirname, '../cad', b + '.js')).size < 1.7e6, b); for (const n in d.pecas) for (const p of E.base(b).peca(n).partes) { assert.equal(p.v.length % 9, 0); assert.ok(p.v.every(Number.isFinite) && p.n.every(Number.isFinite), b + ' ' + n); } }
});
test('guindaste CAD sai com as medidas do manual em todos os modelos', () => {
  for (const m of Object.values(Mo.lista)) {
    const d = plano(m), r = Mapa.analisar(d), mod = M3.montar(r, { d }), [x, y] = lados(mod, /CAMINHAO/), pt = lados(mod, /PATOLAS/), lz = lados(mod, /LANCA/), g = r.guindastes[0], b = mod.usados[0];
    assert.equal(b, m.tipo === 'rt' ? 'rt' : m.eixos.length > 6 ? 'mega' : 'at', m.nome); for (const p of mod.partes) if (p.tri) assert.ok(p.tri.every(Number.isFinite) && p.nor.every(Number.isFinite), m.nome);
    perto(x[0], -9 + m.frente, .12, m.nome + ' frente'); perto(x[1], -9 + m.tras, .12, m.nome + ' traseira'); perto(y[1] - y[0], m.larg, .55, m.nome + ' largura');
    perto((pt[0][0] + pt[0][1]) / 2, -9 + (m.pf + m.pr) / 2, .06, m.nome + ' centro das patolas'); perto(pt[1][1] - pt[1][0], m.bl + 1.4, .05, m.nome + ' abertura'); perto(pt[2][0], 0, .01);
    assert.ok(lz[2][1] > g.ponta - .3 && lz[2][1] < g.ponta + 2.3, `${m.nome} ponta ${lz[2][1]} ${g.ponta}`); perto(lados(mod, /CONTRAPESO/)[0][0], -9 - m.cauda, .2, m.nome + ' cauda'); assert.ok(lados(mod, /SUPERIOR/)[2][1] < m.alt + .1, m.nome + ' altura');
  }
});
test('duas máquinas, munck e DXF com peças CAD', () => {
  const s = fs.readFileSync(path.join(__dirname, 'novo.test.js'), 'utf8'), munck = eval('(' + s.match(/const munck = (\{[\s\S]*?\});\n/)[1] + ')');
  for (const d of [{ ...ex }, munck]) { const r = Mapa.analisar(d), mod = M3.montar(r, { d }), t = M3.dxf(mod), l = t.trimEnd().split('\r\n'); assert.ok(mod.usados.length); assert.equal(l.length % 2, 0); assert.ok(!/NaN|undefined|Infinity/.test(t)); assert.equal(l.at(-1), 'EOF'); for (let i = 0; i < l.length; i += 2) assert.match(l[i], /^\d+$/); }
});
test('genérica: chassi alcança as patolas informadas', () => {
  const d = { ...plano(Mo.lista['Liebherr LTM 1160-5.1']), g1_modelo: 'Outra', g1_bc: '9' }, mod = M3.montar(Mapa.analisar(d), { d }), [x] = lados(mod, /CAMINHAO/);
  assert.ok(x[1] >= -9 + 4.5 + .3 && x[0] <= -9 - 4.5 - 1.5, String(x));
});
