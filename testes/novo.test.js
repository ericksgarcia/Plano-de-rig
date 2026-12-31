const { test } = require('node:test'), assert = require('node:assert');
const Calc = require('../calc.js'), Mapa = require('../mapa.js'), Campo = require('../campo.js'), Nr18 = require('../nr18.js'), Sug = require('../sugestao.js'), ex = require('../exemplo.js');
const perto = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const ch = (r, nome, g) => r.checks.find(c => c.nome.startsWith(nome) && (g == null || c.g === g));

test('vento: fatores iguais aos da tabela da Liebherr', () => {
  for (const [z, media, raj] of [[10, 1.4, 1], [20, 1.502, 1.073], [50, 1.653, 1.181], [100, 1.78, 1.272], [200, 1.921, 1.372]]) { perto(Calc.fatorVento('media10', z), media, .001); perto(Calc.fatorVento('rajada10', z), raj, .001); }
  assert.equal(Calc.fatorVento('media10', 3), Calc.fatorVento('media10', 10)); assert.equal(Calc.fatorVento('', 80), 1);
});
test('vento em km/h e previsão a 10 m; sem altura da ponta fica pendente', () => {
  perto(Calc.calcular({ ...ex, ventoprev: '21,6', ventoun: 'km/h' }).guindastes[0].vprev, 6, 1e-9);
  const r = Calc.calcular({ ...ex, ventotipo: 'media10' }); assert.ok(r.guindastes[0].vprev > 6 * 1.4); assert.equal(ch(r, 'Vento', 1).status, 'falha');
  assert.equal(ch(Calc.calcular({ ...ex, ventotipo: 'media10', g1_lanca: '' }), 'Vento', 1).status, 'pendente');
});
test('solo pelo tipo nunca aprova o plano sozinho', () => assert.equal(Calc.calcular({ ...ex, solotipo: 'areiac' }).veredito, 'atencao'));

const munck = { exemplo: false, qtd: '1', peca: 'Transformador', forma: 'caixa', peso: '2000', origem: 'fabricante', margem: '5', comprimento: '1,8', largura: '1,2', altura: '1,6', pega: '1,5', sobe: '1,6', destino: 'carreta', hdest: '1,2', limite: '80', solo: '3', incl: '0', ventoprev: '4', rede: 'nao', nr18: 'nao',
  g1_equip: 'munck', g1_modelo: 'Munck de teste 45 tm', g1_nominal: '18', g1_bc: '5', g1_bl: '5,7', g1_jib: '0', g1_tabela: '4 9000\n6 6000\n8 4500\n10 3600', g1_tabun: 'kg', g1_fonte: 'Teste', g1_vento: '10', g1_moitao: '40', g1_capmoitao: '10', g1_rmax: '7', g1_hgancho: '9', g1_bracook: 'sim',
  g1_ltipo: 'Cinta', g1_pernas: '2', g1_lcomp: '2', g1_vao: '1', g1_lkgm: '1', g1_lcap: '4', g1_lang: '45', g1_usaman: 'nao', g1_outros: '0', g1_patola: '12000', g1_dqtd: '4', g1_dcomp: '100', g1_dlarg: '20' };
test('munck: usa a tabela por alcance, sem cabo nem moitão, e aprova quando tudo atende', () => {
  const r = Calc.calcular(munck), g = r.guindastes[0]; assert.equal(r.veredito, 'ok', JSON.stringify(r.checks.filter(c => c.status !== 'ok')));
  assert.equal(g.cmax, 4500); assert.equal(g.pesoCabo, 0); perto(g.total, 2100 + 40 + 4, .01); assert.ok(!ch(r, 'Cabo do guincho') && !ch(r, 'Coerência'));
});
test('munck: dado essencial vazio, gancho baixo ou braço encostando não passam', () => {
  for (const k of ['hgancho', 'bracook', 'tabela', 'rmax', 'moitao', 'capmoitao', 'jib', 'patola', 'fonte', 'vento', 'lcomp']) assert.equal(Calc.calcular({ ...munck, ['g1_' + k]: '' }).veredito, 'pendente', k);
  assert.equal(ch(Calc.calcular({ ...munck, g1_hgancho: '4' }), 'Altura do gancho').status, 'falha'); assert.equal(ch(Calc.calcular({ ...munck, g1_bracook: 'nao' }), 'Braço').status, 'falha');
  assert.equal(ch(Calc.calcular({ ...munck, g1_tabela: 'lança 5 8\n4 9000 8000' }), 'Leitura').status, 'falha');
});
test('munck: mudar o alcance no mapa apaga altura e conferência do braço; voltar devolve', () => {
  const d = { ...munck }; Mapa.fixar(d); Mapa.analisar(d); assert.equal(d.g1_hgancho, '9');
  Mapa.aoRaio(d, 1, 9); const r = Mapa.analisar(d); assert.equal(d.g1_hgancho, undefined); assert.equal(d.g1_bracook, undefined); assert.equal(r.veredito, 'pendente');
  Mapa.aoRaio(d, 1, 7); Mapa.analisar(d); assert.equal(d.g1_hgancho, '9'); assert.equal(d.g1_bracook, 'sim');
});
test('munck: por cima da cabine gera atenção; perto da rede conta só a distância de lado', () => {
  const d = { ...munck, g1_giro: '180' }; Mapa.fixar(d); assert.equal(ch(Mapa.analisar(d), 'Braço sobre').status, 'atencao');
  const e = { ...munck }; Mapa.fixar(e); e.obst = JSON.stringify([{ t: 'rede', x: 2.5, y: 0, a: 0, c: '40', h: '20', req: '3,1' }]); assert.equal(Mapa.analisar(e).checks.at(-1).status, 'falha');
});
test('munck: textos sem vazios e sem itens de guindaste', () => {
  const d = { ...munck }, r = Mapa.analisar(d), t = [...Campo.sequencia(d, r), ...Campo.riscos(d, r), ...Campo.conferencia(d, r)].flat().join(' | ');
  assert.ok(!/undefined|null|NaN|Contrapeso de|passadas/.test(t), t); assert.match(t, /munck/);
});
test('NR-18: aponta cada item que falta e aceita o plano completo', () => {
  const d = { ...munck, nr18: 'sim' }; let r = Mapa.analisar(d); assert.equal(r.veredito, 'pendente');
  for (const i of ['a', 'b', 'c', 'd', 'e', 'i', 'j', '18.10.1.16', '18.10.1.19']) assert.ok(ch(r, 'NR-18, item ' + i), i);
  Object.assign(d, { endereco: 'Rua A, 1', duracao: '1 dia', g1_prop: 'Loc', g1_propcnpj: '0', g1_propend: 'Rua B', g1_manut: 'Oficina', g1_ano: '2020', isola: 'Cones', plataf: 'nao', outro: 'nao', aprovador: 'Eng', crea: '1', art: '2', rotina: 'nao', pt: '9' }); Mapa.fixar(d);
  r = Mapa.analisar(d); assert.equal(r.veredito, 'ok', JSON.stringify(r.checks.filter(c => c.status !== 'ok')));
  d.outro = 'sim'; assert.equal(Mapa.analisar(d).veredito, 'pendente'); assert.equal(Mapa.analisar({ ...munck }).checks.some(c => /NR-18/.test(c.nome)), false);
  assert.equal(Nr18.itens(d, Mapa.analisar(d)).filter(x => /^[a-j]$/.test(x.item)).length, 11);
});
test('foto do mapa: só JPEG embutido e medidas válidas', () => {
  const f = { foto: 'data:image/jpeg;base64,AAAA', foto_w: '20', foto_p: '0.5' }; assert.equal(Mapa.layout({ ...ex, ...f }).foto.h, 10);
  for (const m of [{ foto: 'https://x.com/a.jpg' }, { foto: 'data:image/jpeg;base64,A"onload="x' }, { foto_w: '-3' }]) assert.equal(Mapa.layout({ ...ex, ...f, ...m }).foto, null);
});
test('peso pela forma', () => {
  perto(Sug.peso('bloco', [2, 1, 25], 'aco'), 392.5, .01); perto(Sug.peso('cilindro', [3, 200], 'aco'), 739.8, .1); perto(Sug.peso('tubo', [6, 219.1, 8.18], 'aco', 2), 2 * 255.4, .5); // tubo de 8" sch 40: 42,55 kg/m
  assert.equal(Sug.peso('perfil', [12, 46.1]), 553.2); assert.equal(Sug.peso('tubo', [6, 100, 60], 'aco'), null); assert.equal(Sug.peso('bloco', [2, null, 25], 'aco'), null);
});
module.exports = { munck };
