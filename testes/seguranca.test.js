// Situações perigosas que já passaram como aprovadas. Nenhuma pode voltar a sair "ok".
const { test } = require('node:test'), assert = require('node:assert');
const Calc = require('../calc.js'), Mapa = require('../mapa.js'), Modelos = require('../modelos.js'), Faixas = require('../faixas.js'), Sug = require('../sugestao.js'), Campo = require('../campo.js'), Bib = require('../biblioteca.js'), ex = require('../exemplo.js');
const { munck } = require('./base.js');
const an = o => { const d = { ...ex, ...o }; return Mapa.analisar(d); }, ch = (r, nome, g) => r.checks.find(c => c.nome.startsWith(nome) && (g == null || c.g === g)), perto = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const fixo = o => { const d = { ...ex, ...o }; Mapa.fixar(d); return d; };

test('o exemplo passa inteiro', () => assert.deepEqual(an({}).checks.filter(c => c.status !== 'ok').map(c => c.nome + ': ' + c.nota), []));
test('pé da lança: ponta sai do recuo e da altura do pino do modelo', () => {
  const m = Modelos.achar('Liebherr LTM 1100-5.2'), g = Calc.calcular({ ...ex, g1_modelo: m.nome, g1_angulo: '' }).guindastes[0];
  perto(g.ponta, m.pino + Math.sqrt(21.9 ** 2 - (8 + m.recuo) ** 2), 1e-9);
  const q = Calc.calcular({ ...ex, g1_angulo: '' }).guindastes[0]; perto(q.ponta, 2.5 + Math.sqrt(21.9 ** 2 - 10.9 ** 2), 1e-9);
  // Todo raio e lança da biblioteca cabe na geometria, com até 0,1 m de arredondamento.
  for (const b of Bib) { const m = Modelos.achar(b.dados.modelo); if (m && m.nome !== 'Grove GMK5250XL-1') /* o catálogo traz raio igual ao da lança */ for (const l of Calc.lancas(b.dados.tabela)) assert.ok(Calc.lerTabela(b.dados.tabela, b.dados.tabun, l).pts.at(-1)[0] + m.recuo <= l + .1, b.nome + ' ' + l); }
});
test('ângulo digitado alto demais não cria altura', () => {
  const g = Calc.calcular({ ...ex, g1_angulo: '80' }).guindastes[0], h = Calc.calcular({ ...ex, g1_angulo: '' }).guindastes[0];
  assert.ok(g.ponta < h.ponta + 1.2); assert.equal(ch(an({ g1_angulo: '80' }), 'Coerência', 1).status, 'atencao');
});
test('lanças que se cruzam reprovam; frente a frente passam', () => {
  const d = fixo({}); assert.equal(ch(Mapa.analisar(d), 'Folga entre as duas lanças').status, 'ok');
  // Cada guindaste do lado do gancho do outro.
  const m = Mapa.layout(d), [a, b] = [0, 1].map(k => m.gancho(m.ini, k)), t = (x, y) => [String(x), String(y)];
  assert.equal(ch(Mapa.analisar({ ...d, g1_x: '-8', g1_y: String(b[1] + 1), g2_x: '-8', g2_y: String(a[1] - 1) }), 'Folga entre as duas lanças').status, 'atencao');
  d.g1_lanca = '17,3'; d.g1_angulo = d.g2_angulo = ''; [d.g1_x, d.g1_y] = t(-6, b[1] + 1); [d.g2_x, d.g2_y] = t(-6, a[1] - 1); const r = Mapa.analisar(d); assert.equal(ch(r, 'Folga entre as duas lanças').status, 'falha'); assert.equal(r.veredito, 'falha');
});
test('ganchos quase no mesmo ponto não passam', () => assert.notEqual(ch(an({ d1: '0,2', d2: '0,3' }), 'Folga entre as duas lanças').status, 'ok'));
test('caminhão conta: peça ou guindaste em cima da cabine', () => {
  const d = fixo({ qtd: '1', g1_modelo: 'Liebherr LTM 1160-5.1', g1_giro: '180' }); const r = Mapa.analisar(d); assert.notEqual(r.veredito, 'ok'); assert.ok(ch(r, 'Lança sobre a cabine'));
  const e = fixo({ qtd: '1', obst: JSON.stringify([{ t: 'caixa', x: -15, y: -2, a: 0, w: '1', c: '1', h: '2' }]) }); assert.notEqual(Mapa.analisar(e).checks.at(-1).status, 'ok');
});
test('peça que atravessa a cabine no trajeto', () => {
  const d = { ...ex, qtd: '1', g1_modelo: 'Liebherr LTM 1160-5.1', g1_x: '0', g1_y: '0', g1_giro: '0', p_x: '0', p_y: '9', f_x: '0', f_y: '-9', via: '[[-9,0]]' };
  assert.equal(ch(Mapa.analisar(d), 'Peça passando sobre o caminhão').status, 'falha');
});
test('dois guindastes: só o segundo aparece no mapa depois não anda sozinho', () => {
  const d = fixo({ qtd: '1', f_x: '3', f_y: '3' }); Mapa.analisar(d); d.qtd = '2'; Mapa.analisar(d); const x = [d.g2_x, d.g2_rmax]; for (let i = 0; i < 5; i++) Mapa.analisar(d); assert.deepEqual([d.g2_x, d.g2_rmax], x);
});
test('gancho dentro da peça reprova até alguém dizer que a peça é aberta', () => {
  const r = an({ g2_lcomp: '1,5' }), c = ch(r, 'Gancho acima da peça', 2); assert.equal(c.status, 'falha'); assert.equal(ch(an({ g2_lcomp: '1,5', ...c.conf.v }), 'Gancho acima', 2).status, 'atencao'); assert.equal(ch(an({ g2_lcomp: '1,4', ...c.conf.v }), 'Gancho acima', 2).status, 'falha');
});
test('pega abaixo do meio da peça pede conferência', () => { const c = ch(an({ pega: '1,2' }), 'Pontos de pega'); assert.equal(c.status, 'atencao'); assert.equal(an({ pega: '1,2', ...c.conf.v }).veredito, 'ok'); });
test('balancim: altura obrigatória, soma no gancho e pesa na linga', () => {
  assert.equal(an({ g1_outros: '300' }).veredito, 'pendente'); const r = an({ g1_outros: '300', g1_alte: '1,5' }), b = an({}); perto(r.guindastes[0].gancho, b.guindastes[0].gancho + 1.5, 1e-9); assert.ok(r.guindastes[0].tracao > b.guindastes[0].tracao);
  assert.equal(ch(an({ g1_outros: '900', g1_alte: '1', g1_lcap: '12,7' }), 'Capacidade da linga', 1).status, 'falha');
});
test('quatro pernas com peça rígida', () => { const c = ch(an({ g1_pernas: '4', g1_lcap: '13' }), 'Peça rígida', 1); assert.equal(c.status, 'atencao'); assert.equal(ch(an({ g1_pernas: '4', g1_lcap: '30' }), 'Peça rígida', 1), undefined); });
test('três pernas: ângulo maior que o de duas', () => { const b = p => an({ g1_pernas: p, g1_vao: '2' }).guindastes[0].beta; assert.ok(b('3') > b('2')); });
test('uma perna com vão não ganha botão de apagar o vão', () => assert.equal(ch(an({ g1_pernas: '1', g1_vao: '2' }), 'Ângulo da linga', 1).conf, undefined));
test('sair e chegar: apoio de saída manda na subida', () => {
  assert.equal(an({ saida: '' }).veredito, 'pendente'); assert.equal(an({ saida: 'base' }).veredito, 'pendente'); assert.equal(ch(an({ saida: 'base', hsaida: '2' }), 'Altura para sair').status, 'falha');
  assert.equal(ch(an({ destino: 'base', hdest: '1,2' }), 'Posição final').status, 'pendente');
});
test('peça virada: cada guindaste com o peso todo', () => { assert.equal(an({ vira: '' }).veredito, 'pendente'); const r = an({ vira: 'sim' }); for (const g of r.guindastes) assert.equal(g.carga, 18000); });
test('nominal, contrapeso e NR-18 vazios deixam pendente', () => { for (const k of ['g1_nominal', 'g2_nominal', 'g1_contrapeso', 'nr18']) assert.ok(['pendente', 'falha'].includes(an({ [k]: '' }).veredito), k); });
test('tabela: lança do cabeçalho, unidade, zero a mais', () => {
  const T = (t, un = 'kg', l = 21.9) => Calc.lerTabela(t, un, l);
  assert.ok(T('Lança 17,3m\n6 20000').erro); assert.ok(T('L=17,3\n6 20000').erro); assert.equal(T('Lança 21,9 m\n6 20000').busca(6), 20000); assert.ok(T('lança 21,9 21,9\n6 1 2').erro); assert.ok(T('lança 21,9 abc 26\n6 1 2 3').erro); assert.ok(T('6 20000', 't').erro); assert.ok(!T('Raio Capacidade\n6 20000').erro);
  assert.equal(ch(an({ g1_tabela: '6 26000\n7 24000\n8 23500\n9 20000' }), 'Lança da tabela', 1).status, 'atencao');
  assert.equal(ch(an({ g1_tabela: 'lança 21,9\n6 26000\n7 2400\n8 23500\n9 20000' }), 'Valores da tabela', 1).status, 'atencao');
  assert.equal(ch(an({ g1_tabela: 'lança 21,9\n6 260000\n7 24000\n8 23500\n9 20000' }), 'Valores da tabela', 1).status, 'falha');
});
test('tabela do cadastro: trocar modelo, nominal, contrapeso ou base avisa; formato antigo ainda vale', () => {
  const d = { ...ex, g1_tabcfg: Calc.config(ex, 'g1_') }; assert.equal(ch(Mapa.analisar({ ...d }), 'Tabela e conf'), undefined);
  for (const [k, v] of [['modelo', 'Outro'], ['nominal', '90'], ['contrapeso', '1'], ['bc', '7']]) assert.equal(ch(Mapa.analisar({ ...d, ['g1_' + k]: v }), 'Tabela e conf', 1).status, 'atencao', k);
  assert.ok(Calc.mesmaCfg('3|7.7|6.3', d.g1_tabcfg)); assert.ok(!Calc.mesmaCfg('5|7.7|6.3', d.g1_tabcfg)); assert.ok(Calc.mesmaCfg('3|null|null', d.g1_tabcfg));
});
test('carga por patola fica velha quando a carga ou o contrapeso muda', () => {
  const d = { ...ex }; Mapa.analisar(d); const antes = Mapa.analisar(d).guindastes[0].patola; assert.equal(antes, 40040);
  d.peso = '20000'; let r = Mapa.analisar(d); assert.equal(ch(r, 'Carga por patola', 1).status, 'atencao'); assert.ok(r.guindastes[0].patola > antes);
  Object.assign(d, ch(r, 'Carga por patola', 1).conf.v); r = Mapa.analisar(d); assert.equal(ch(r, 'Carga por patola', 1).status, 'ok'); assert.match(ch(r, 'Carga por patola', 1).nota, /Estimada pelo app/);
  d.g1_contrapeso = '6'; assert.equal(ch(Mapa.analisar(d), 'Carga por patola', 1).status, 'atencao');
});
test('carga por patola baixa para o porte', () => { assert.equal(ch(an({ g1_patola: '15000' }), 'Carga por patola', 1).status, 'atencao'); assert.equal(ch(an({ g1_patola: '4000' }), 'Carga por patola', 1).status, 'falha'); });
test('apoio grande sem placa rígida', () => { const c = ch(an({ g1_dqtd: '17' }), 'Rigidez', 1); assert.equal(c.status, 'atencao'); assert.equal(ch(an({ g1_dqtd: '17', ...c.conf.v }), 'Rigidez', 1).status, 'ok'); });
test('munck: conferência do braço cai quando peça, linga ou trajeto muda', () => {
  const d = { ...munck }; assert.equal(ch(Mapa.analisar(d), 'Braço livre').status, 'ok'); d.altura = '2,2'; const c = ch(Mapa.analisar(d), 'Braço livre'); assert.equal(c.status, 'pendente'); assert.equal(d.g1_bracook, 'sim');
  for (const [k, v] of Object.entries(c.conf.v)) if (v) d[k] = v; else delete d[k]; assert.equal(ch(Mapa.analisar(d), 'Braço livre').status, 'ok');
});
test('munck: 360 no nome do modelo não vale como giro livre', () => { const d = { ...munck, g1_giro: '180', g1_fonte: 'PK 36002, pág. 360' }; Mapa.fixar(d); assert.ok(ch(Mapa.analisar(d), 'Braço sobre')); d.g1_fonte = 'PK 36002, 360°'; assert.equal(ch(Mapa.analisar(d), 'Braço sobre'), undefined); });
test('rede: vale a maior entre a distância digitada e a da tensão; sem nenhuma, pendente', () => {
  const o = x => fixo({ obst: JSON.stringify([{ t: 'rede', x: 60, y: 0, a: 0, c: '40', h: '9', req: '1', kv: '', ...x }]) }); assert.equal(Mapa.layout(o({ kv: '6,1' })).obst[0].R, 6.1); assert.equal(Mapa.analisar(o({ req: '' })).checks.find(c => /Rede elétrica 1/.test(c.nome)).status, 'pendente');
});
test('item ilegível do mapa não some calado', () => { for (const obst of ['{', '[{"t":"caixa","x":1}]']) assert.equal(ch(Mapa.analisar(fixo({ obst })), 'Itens do mapa').status, 'pendente'); });
test('peça apoiada na beira da vala', () => assert.equal(Mapa.analisar(fixo({ obst: JSON.stringify([{ t: 'vala', x: 0, y: 7.5, a: 90, w: '2', c: '4', h: '2' }]) })).checks.find(c => /Vala/.test(c.nome)).status, 'atencao'));
test('pousar na laje marcada no mapa não reprova', () => {
  const d = fixo({ destino: 'base', hdest: '1', sobe: '1,6', f_x: '0', f_y: '14', obst: JSON.stringify([{ t: 'caixa', x: 0, y: 14, a: 0, w: '4', c: '12', h: '1' }]) }), c = Mapa.analisar(d).checks.find(c => /Obstáculo 1/.test(c.nome)); assert.equal(c.status, 'ok', c.nota);
  d.hdest = '0,2'; assert.equal(Mapa.analisar(d).checks.find(c => /Obstáculo 1/.test(c.nome)).status, 'falha');
});
test('confirmação de valor estranho vale só para aquele valor e aquele aviso', () => {
  const d = { ...ex, g1_lcap: '90' }, c = Mapa.analisar(d).checks.find(c => c.k === 'g1_lcap' && c.conf?.rot); Object.assign(d, c.conf.v); assert.equal(Faixas.ver('g1_lcap', d), null); d.g1_nominal = '70'; assert.equal(Faixas.ver('g1_lcap', d).nivel, 'aviso');
});
test('unidade trocada e número quebrado', () => {
  for (const [k, v] of [['peso', '18,000'], ['g1_moitao', '0,595'], ['solo', '20'], ['calco', '149'], ['ventoprev', '0'], ['peso', '900000']]) assert.ok(Faixas.ver(k, { ...ex, [k]: v }), k + ' ' + v);
  for (const k of ['g1_pernas', 'g1_passadas']) assert.equal(Faixas.ver(k, { ...ex, [k]: '2,5' }).nivel, 'erro');
});
test('vento: conta na ponta mais alta do trajeto e diz onde medir', () => {
  const g = Calc.calcular({ ...ex, qtd: '1', g1_rmin: '5', ventotipo: 'media10' }).guindastes[0]; assert.ok(g.pontaMax > g.ponta); perto(g.vprev, 6 * Calc.fatorVento('media10', g.pontaMax), 1e-9);
  const d = fixo({}); assert.match(Campo.riscos(d, Mapa.analisar(d)).find(l => l[0] === 'Vento')[2], /10 m do piso/);
});
test('peso no teste não inclui o desconto por jib', () => { const d = fixo({ g1_jib: '500' }), r = Mapa.analisar(d), t = Campo.sequencia(d, r).find(l => l[0] === 'Testar')[1]; assert.ok(t.includes(Calc.f(r.guindastes[0].total - 500, 0) + ' kg')); });
test('área isolada alcança o canto da peça', () => { const g = an({ qtd: '1' }).guindastes[0]; assert.ok(g.isola >= 8 + Math.hypot(4.5, 1.3)); });
test('sugestão com linga sem kg/m usa a geometria informada', () => { const d = { ...ex, qtd: '1', peso: '5000', g1_lkgm: '', g1_lcomp: '30' }, r = Sug.guindastes(d, 1, Bib, 8); for (const g of r.lista) assert.ok(Number(g.lanca.replace(',', '.')) > 33, g.lanca); });
