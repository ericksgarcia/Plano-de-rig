// Ajuda a escolher: qual guindaste atende a este içamento e que corrente serve. Conta rápida, para partida.
(function (raiz) {
  const Calc = raiz.Calc || require('./calc.js'), v = x => String(Math.round(x * 100) / 100).replace('.', ',');
  const RESERVA = 0.015; // moitão e cabo, como fração da capacidade nominal, quando não informados

  // Corrente grau 8. Uma perna: ruptura a 800 MPa com fator 4. Duas pernas a 45°: x 1,4. Três ou quatro: x 2,1.
  // [bitola mm, 1 perna t, 2 pernas t, 3 ou 4 pernas t, kg/m]
  const CORRENTES = [[8, 2, 2.8, 4.25, 1.4], [10, 3.15, 4.25, 6.7, 2.2], [13, 5.3, 7.5, 11.2, 3.8], [16, 8, 11.2, 17, 5.7], [20, 12.5, 17, 26.5, 8.9], [22, 15, 21.2, 31.5, 10.8], [26, 21.2, 30, 45, 15], [32, 31.5, 45, 67, 22.8]];
  const corrente = (mm, pernas) => { const c = CORRENTES.find(c => c[0] === mm); return { ltipo: 'Linga de corrente', ldesc: `Ø${mm} mm, grau 8`, pernas: String(pernas), lkgm: v(c[4]), lcap: v(c[Math.min(pernas, 3)]), lang: pernas === 1 ? '0' : '45' }; };

  // itens: [{id, nome, dados, meu}]. Devolve, por modelo, a menor configuração que atende.
  function guindastes(d, i, itens, raio, geo) {
    const p = `g${i}_`, n = (k, kg) => Calc.num(d[k], kg), falta = [];
    for (const [k, t] of [['peso', 'peso'], ['margem', 'margem sobre o peso'], ['largura', 'largura'], ['altura', 'altura'], ['pega', 'altura dos pontos de pega'], ['sobe', 'quanto a base vai subir']]) if (n(k, k === 'peso') == null) falta.push(t);
    if (d.qtd === '2' && !(n('d1') > 0 && n('d2') > 0)) falta.push('distâncias do centro de gravidade aos ganchos');
    if (falta.length) return { falta, lista: [] };
    const base = { ...d, [p + 'rmax']: v(raio) };
    delete base[p + 'equip'];
    base[p + 'alte'] = d[p + 'alte'] || '0';
    for (const k of ['angulo', 'cmax', 'cmin', 'patola', 'patref', 'cabo', 'tabcfg']) delete base[p + k];
    if (!(n(p + 'rmin') > 0 && n(p + 'rmin') <= raio)) delete base[p + 'rmin'];
    Object.assign(base, { [p + 'cabo']: '0', [p + 'ckgm']: '0', [p + 'passadas']: '1', [p + 'jib']: '0', [p + 'outros']: d[p + 'outros'] || '0' });
    // Sem linga definida, supõe altura de 60% da maior medida da peça, no mínimo 2 m.
    if (n(p + 'pernas') && n(p + 'lcomp') && d[p + 'vao']) base[p + 'lkgm'] = d[p + 'lkgm'] || '9'; // sem o peso da linga, supõe corrente de 20 mm
    else Object.assign(base, { [p + 'pernas']: '1', [p + 'vao']: '0', [p + 'lkgm']: '0', [p + 'lcomp']: v(Math.max(2, .6 * Math.max(n('comprimento') || 0, n('largura')))) });
    const achar = R => {
      const melhor = new Map(); base[p + 'rmax'] = v(R); if (Calc.num(base[p + 'rmin']) > R) delete base[p + 'rmin'];
      for (const it of itens) {
        if (it.dados.equip === 'munck') continue; // a altura do munck só sai do diagrama dele
        const x = it.dados, nom = Calc.num(x.nominal); if (!nom || !x.tabela) continue;
        const cp = Calc.num(x.contrapeso) ?? Infinity, chave = (it.meu ? 'm' : '') + x.modelo, ja = melhor.get(chave);
        if (ja && ja.cp <= cp) continue;
        const e = { ...base, [p + 'modelo']: x.modelo, [p + 'nominal']: x.nominal, [p + 'tabela']: x.tabela, [p + 'tabun']: x.tabun || 'kg', [p + 'moitao']: x.moitao || String(Math.round(nom * 1000 * RESERVA)), [p + 'jib']: x.jib || '0' };
        let ok = null;
        for (const l of Calc.lancas(x.tabela)) {
          if (l <= R) continue;
          e[p + 'lanca'] = v(l); const g = Calc.calcular(e, geo).guindastes[i - 1];
          if (g.pior == null || g.pior > (n('limite') || 75) || !(g.folgaAlt >= 1) || !(g.folgaLanca >= .5)) continue;
          if (!ok || g.pior < ok.uso) ok = { id: it.id, nome: it.nome, modelo: x.modelo, meu: !!it.meu, nominal: nom, cp, lanca: v(l), raio: v(R), uso: g.pior, altura: g.folgaAlt };
        }
        if (ok) melhor.set(chave, ok);
      }
      return [...melhor.values()].sort((a, b) => b.meu - a.meu || a.nominal - b.nominal || a.uso - b.uso);
    };
    const lista = achar(raio); if (lista.length) return { falta, lista };
    for (const q of [.85, .7, .55, .4, .3]) { const R = Math.floor(raio * q * 2) / 2, l = R > 2 ? achar(R) : []; if (l.length) return { falta, lista: [], perto: R, quantos: l.length }; }
    return { falta, lista };
  }
  // Peso pela forma e pelo material. Medidas: metros, e espessura em milímetros.
  const FORMAS = { bloco: ['Bloco ou chapa', ['Comprimento, m', 'Largura, m', 'Espessura ou altura, mm']], cilindro: ['Cilindro maciço ou eixo', ['Comprimento, m', 'Diâmetro, mm']], tubo: ['Tubo', ['Comprimento, m', 'Diâmetro externo, mm', 'Espessura da parede, mm']], perfil: ['Perfil, trilho ou viga', ['Comprimento, m', 'Peso por metro, kg/m']] };
  const MATERIAIS = [['aco', 'Aço', 7850], ['ferro', 'Ferro fundido', 7300], ['concreto', 'Concreto armado', 2500], ['aluminio', 'Alumínio', 2700], ['agua', 'Água', 1000]];
  function peso(forma, m, mat, qtd = 1) {
    const [a, b, c] = m, ro = MATERIAIS.find(x => x[0] === mat)?.[2], ok = (forma === 'perfil' || ro) && qtd > 0 && FORMAS[forma][1].every((_, i) => m[i] > 0);
    if (!ok || forma === 'tubo' && 2 * c > b) return null;
    return qtd * { bloco: () => a * b * c / 1000 * ro, cilindro: () => Math.PI * (b / 2000) ** 2 * a * ro, tubo: () => Math.PI * ((b / 2000) ** 2 - (b / 2000 - c / 1000) ** 2) * a * ro, perfil: () => a * b }[forma]();
  }
  raiz.Sugestao = { FORMAS, MATERIAIS, peso, guindastes, corrente, CORRENTES, RESERVA };
  if (typeof module !== 'undefined') module.exports = raiz.Sugestao;
})(typeof window !== 'undefined' ? window : globalThis);
