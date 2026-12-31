// Medidas dos guindastes, em metros, lidas nas cotas dos desenhos dos fabricantes (página indicada). Só números: nenhum desenho deles foi copiado.
// Eixo x ao longo do caminhão, zero no centro do giro, positivo para a traseira.
(function (raiz) {
  // [tipo, cor, largura, altura, convés, frente, traseira, eixos, Ø pneu, recuo do pino, altura do pino, lança recolhida, raio da cauda, patola dianteira, patola traseira, abertura, sapata, página, estimados]
  // tipo: at = todo terreno, tc = rodoviário, rt = terreno acidentado. estimados: medidas sem cota no manual, tiradas da proporção do desenho.
  const T = {
    'Liebherr LTM 1070-4.2': ['at', 'l', 2.55, 3.9, 1.824, -6.763, 3.28, [-3.975, -2.325, -.275, 1.375], 1.37, 2.2, 3.582, 11, 3.98, -5.2, 2.8, 6.3, .5, 12, ''],
    'Liebherr LTM 1090-4.1': ['at', 'l', 2.75, 3.905, 1.89, -7.084, 3.45, [-4.38, -2.73, -.33, 1.32], 1.37, 2.15, 3.665, 11.125, 4.08, -5.58, 2.94, 7, .5, 20, ''],
    'Liebherr LTM 1100-4.1': ['at', 'l', 2.75, 3.95, 1.89, -7.075, 3.45, [-4.38, -2.73, -.33, 1.32], 1.37, 2.85, 3.7, 11.5, 4.26, -5.58, 2.94, 7, .5, 22, 'altura do pino'],
    'Liebherr LTM 1100-5.2': ['at', 'l', 2.75, 3.95, 1.89, -7.985, 3.458, [-5.71, -3.21, -1.58, .035, 1.685], 1.37, 2, 3.655, 11.5, 3.972, -4.426, 2.948, 7, .55, 27, ''],
    'Liebherr LTM 1130-5.1': ['at', 'l', 2.75, 3.95, 2, -8.45, 3.812, [-6.12, -3.54, -1.89, .11, 1.76], 1.37, 2.3, 3.702, 12.65, 4.2, -4.809, 3.25, 7.5, .55, 22, ''],
    'Liebherr LTM 1160-5.1': ['at', 'l', 3, 3.95, 2, -8.476, 3.87, [-5.98, -3.38, -1.73, .32, 1.97], 1.37, 2.4, 3.702, 13, 4.22, -4.656, 3.316, 7.5, .6, 24, ''],
    'Liebherr LTM 1220-5.2': ['at', 'l', 3, 3.95, 2, -9.131, 4.167, [-6.635, -3.985, -2.335, .105, 1.755], 1.37, 2.2, 3.7, 13.27, 4.85, -5.285, 3.604, 8.3, .6, 60, ''],
    'Liebherr LTM 1250-5.1': ['at', 'l', 3, 3.95, 1.95, -9.554, 4.261, [-7.055, -4.305, -2.605, -.155, 1.495], 1.37, 1.62, 3.697, 13.05, 5.568, -5.703, 3.615, 8.294, .6, 3, ''],
    'Liebherr LTM 1400-7.1': ['at', 'l', 3, 4, 2.015, -11.895, 4.665, [-9.42, -7.77, -4.57, -2.92, -.72, .93, 2.58], 1.37, 2.05, 3.715, 15.4, 6.6, -5.94, 4.05, 9.5, .7, 33, ''],
    'Liebherr LTM 1500-8.1': ['at', 'l', 3, 3.95, 1.925, -13.03, 5.6, [-10.4, -8.75, -7.1, -4.3, -2.65, -1, 1.25, 2.9], 1.37, 1.2, 3.66, 16.1, 6.6, -5.7, 4.3, 9.6, .7, 68, ''],
    'Grove GMK4100L': ['at', 'g', 2.75, 3.94, 1.75, -7.29, 3.46, [-4.103, -2.453, -.003, 1.647], 1.37, 2.3, 3.58, 11.65, 4.035, -5.332, 3, 7, .5, 11, 'altura do pino'],
    'Grove GMK5130-2': ['at', 'g', 2.75, 3.945, 1.75, -8.767, 3.496, [-6.036, -3.495, -1.845, .155, 1.805], 1.37, 2.53, 3.55, 12.9, 4.36, -4.75, 3.05, 7.5, .6, 6, 'altura e recuo do pino'],
    'Grove GMK5220': ['at', 'g', 3, 3.95, 1.78, -9.38, 4.01, [-6.85, -3.8, -2.15, -.15, 1.5], 1.37, 2.6, 3.5, 13.33, 5.3, -5.05, 3.5, 8.1, .6, 10, 'altura do pino'],
    'Grove GMK5250XL-1': ['at', 'g', 3, 3.95, 1.822, -9.673, 3.996, [-6.9, -4.18, -2.53, .12, 1.77], 1.37, 2.6, 3.65, 13.4, 5.2, -5.49, 3.458, 7.8, .6, 5, 'altura do pino'],
    'Grove RT540E': ['rt', 'g', 2.606, 3.283, 1.5, -3.39, 3.727, [-1.755, 1.905], 1.49, 1.9, 3.03, 9.833, 3.8, -2.947, 3.2, 6.095, .45, 11, 'altura e recuo do pino, convés, sapata'],
    'Grove RT760E': ['rt', 'g', 3.326, 3.629, 1.75, -3.87, 4.175, [-1.981, 2.083], 1.87, 1.7, 3.43, 10.8, 4.1, -3.432, 3.635, 7.112, .5, 12, 'pino, convés, cauda, abertura das patolas, sapata'],
    'Grove RT765E': ['rt', 'g', 3.334, 3.603, 1.75, -3.635, 4.41, [-1.981, 2.083], 1.87, 1.77, 3.43, 10.975, 4.161, -3.432, 3.635, 7.112, .5, 5, 'altura e recuo do pino, convés, sapata'],
    'Grove RT890E': ['rt', 'g', 3.34, 3.758, 1.8, -4.16, 4.41, [-2.159, 2.057], 1.87, 2.19, 3.39, 11.38, 4.53, -3.688, 3.835, 7.315, .6, 11, 'pino, convés, cauda, sapata'],
    'SANY SRC350': ['rt', 's', 2.94, 3.41, 1.55, -3.422, 3.572, [-1.79, 1.93], 1.49, 2, 3.02, 10, 3.88, -3, 3.15, 6.15, .45, 3, 'pino, convés, cauda, centro das patolas, sapata'],
    'SANY SRC550': ['rt', 's', 3.3, 3.76, 1.75, -4, 4.26, [-2.05, 1.95], 1.87, 2, 3.3, 11.25, 4.212, -3.55, 3.65, 7.2, .6, 5, 'pino, convés, centro das patolas, sapata'],
    'SANY STC1000': ['tc', 's', 3, 3.907, 1.5, -9.85, 3.71, [-7, -5.55, -3.15, -1.35, .1, 1.6], 1.13, 2.4, 3.5, 13.5, 4.56, -4.66, 2.9, 7.6, .5, 2, 'centro do giro, pino, convés, cauda, sapata'],
    'SANY STC600S': ['tc', 's', 2.73, 3.75, 1.6, -8.2, 3.52, [-5.55, -4.1, .1, 1.45], 1.13, 1.85, 3.15, 11.3, 4.065, -3, 3, 7.2, .48, 5, 'pino, convés'],
    'SANY STC75': ['tc', 's', 2.75, 3.7, 1.6, -8.45, 3.6, [-5.8, -4.28, .12, 1.47], 1.13, 1.85, 3.15, 11.8, 4.05, -3.05, 3.05, 7.6, .48, 24, 'posição dos eixos, pino, convés, centro das patolas, sapata'],
    'Terex RT 555': ['rt', 't', 3.3, 3.72, 1.98, -3.98, 3.81, [-2.11, 1.71], 1.76, 1.16, 2.6, 10.67, 3.55, -3.46, 3.35, 6.71, .6, 5, 'pino, cauda, sapata'],
    'XCMG QY60K': ['tc', 'x', 2.8, 3.51, 1.45, -7.8, 3.6, [-5.475, -4.005, .1, 1.45], 1.13, 1.75, 3, 11.2, 3.55, -3.15, 2.66, 6.7, .45, 5, 'centro do giro, pino, convés, sapata'],
    'XCMG QY70K': ['tc', 'x', 2.8, 3.51, 1.45, -7.8, 3.6, [-5.385, -3.865, .1, 1.45], 1.13, 1.75, 3, 11.2, 3.55, -3.1, 2.65, 6.9, .45, 2, 'centro do giro, pino, convés, sapata'],
    'Zoomlion QY30V': ['tc', 'z', 2.5, 3.465, 1.25, -8.24, 2.71, [-5.885, -1.36, -.01], 1.08, 1.4, 2.98, 10.6, 3.4, -3.2, 2.16, 6.1, .4, 5, 'centro do giro, pino, convés, cauda, centro das patolas, sapata']
  };
  const N = ['tipo', 'cor', 'larg', 'alt', 'conves', 'frente', 'tras', 'eixos', 'pneu', 'recuo', 'pino', 'lb', 'cauda', 'pf', 'pr', 'bl', 'sapata', 'pag', 'est'];
  const Modelos = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { nome: k, ...Object.fromEntries(N.map((n, i) => [n, v[i]])) }]));
  const limpo = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), marca = /^(Liebherr|Grove|SANY|Terex|XCMG|Zoomlion) /;
  const chaves = Object.keys(Modelos).map(k => [limpo(k.replace(marca, '')), k]).sort((a, b) => b[0].length - a[0].length);
  // Acha a máquina pelo texto digitado. "LTM 1100" sozinho não serve: há duas versões diferentes.
  function achar(nome) {
    const t = limpo(nome);
    for (const [c, k] of chaves) { const i = t.indexOf(c); if (i >= 0 && !/\d/.test(t[i + c.length] || '') ) return Modelos[k]; }
    return null;
  }
  // Sem cotas próprias: máquina de porte parecido, em cor neutra, só para ilustrar.
  const generico = nominal => ({ ...Modelos[[[40, 'Zoomlion QY30V'], [72, 'XCMG QY60K'], [95, 'Liebherr LTM 1090-4.1'], [125, 'Liebherr LTM 1100-5.2'], [200, 'Liebherr LTM 1160-5.1'], [300, 'Liebherr LTM 1250-5.1'], [450, 'Liebherr LTM 1400-7.1'], [Infinity, 'Liebherr LTM 1500-8.1']].find(x => (nominal || 80) <= x[0])[1]], nome: '', cor: 'n', generico: true });
  // Quanto o centro das patolas fica atrás do centro do giro. Só com medida do fabricante; senão, zero.
  const desvio = nome => { const m = achar(nome); return m ? (m.pf + m.pr) / 2 : 0; };
  // Completa um item da biblioteca com a base de patolas cotada no manual, se a tabela não trouxe.
  function completar(b) {
    const m = achar(b.dados.modelo), v = x => String(+x.toFixed(2)).replace('.', ','); if (!m) return b;
    if (!b.dados.bc && !/centro das patolas/.test(m.est)) b.dados.bc = v(m.pr - m.pf); if (!b.dados.bl && !/abertura/.test(m.est)) b.dados.bl = v(m.bl); return b;
  }
  raiz.Modelos = { completar, lista: Modelos, achar, generico, desvio };
  if (typeof module !== 'undefined') module.exports = raiz.Modelos;
})(typeof window !== 'undefined' ? window : globalThis);
