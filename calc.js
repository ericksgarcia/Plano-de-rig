// Motor de cálculo do plano de rigging. Sem interface: recebe textos do formulário, devolve números e verificações.
(function (raiz) {
  // Hipóteses fixas, impressas na memória de cálculo.
  const PE_LANCA = 2.5;      // m, altura adotada do pé da lança
  const FOLGA_MOITAO = 2.0;  // m, moitão + distância mínima até a ponta da lança
  const MEIA_LANCA = 0.5;    // m, meia seção da lança
  const FATOR_PATOLA = 0.75; // fração do peso total numa patola, só quando falta o dado do fabricante
  const rad = g => g * Math.PI / 180, graus = r => r * 180 / Math.PI;

  // "18.000" é milhar em kg/cm; nas demais unidades o ponto é decimal ("1.81").
  function num(txt, milhar) {
    let s = String(txt ?? '').trim().replace(/\s/g, '');
    if (!s) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (milhar && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
  }
  const f = (v, c = 1) => v == null || !isFinite(v) ? '-' : v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: c });

  function calcular(d) {
    const kg = k => num(d[k], true), n = k => num(d[k], false);
    const pos = v => v > 0 ? v : null;
    const dois = d.qtd === '2';
    const checks = [];
    const add = (g, nome, status, valor, limite, nota = '') => checks.push({ g, nome, status, valor, limite, nota });
    // Compara valor <= limite; dado ausente nunca passa.
    const cmp = (g, nome, v, lim, un, nota = '', c = 1) =>
      add(g, nome, v == null || lim == null ? 'pendente' : v <= lim + 1e-9 ? 'ok' : 'falha',
        v == null ? '-' : f(v, c) + ' ' + un, lim == null ? '-' : 'até ' + f(lim, c) + ' ' + un, nota);

    const peso = pos(kg('peso')), margem = n('margem');
    const pesoCalc = peso == null || margem == null ? null : peso * (1 + margem / 100);
    const larg = pos(n('largura')), alt = pos(n('altura')), comp = pos(n('comprimento'));
    const pega = n('pega'), sobe = n('sobe');
    const d1 = pos(n('d1')), d2 = pos(n('d2'));
    const limite = pos(n('limite'));

    if (d.origem === 'estimado')
      add(0, 'Origem do peso', margem >= 10 ? 'atencao' : 'falha', 'estimado', 'margem de 10% ou mais', 'Pese a peça ou obtenha o peso do fabricante.');
    else add(0, 'Origem do peso', d.origem ? 'ok' : 'pendente', d.origem || '-', 'documentada');
    if (peso == null) add(0, 'Peso da peça', 'pendente', '-', 'informar');
    if (dois && limite > 75) add(0, 'Critério para dois guindastes', 'atencao', f(limite) + ' %', 'usual até 75 %', 'A divisão da carga muda durante o movimento.');
    if (!dois && limite > 85) add(0, 'Critério de utilização', 'atencao', f(limite) + ' %', 'usual até 85 %');
    add(0, 'Rede elétrica próxima', d.rede === 'nao' ? 'ok' : d.rede === 'sim' ? 'atencao' : 'pendente',
      d.rede === 'nao' ? 'não há' : d.rede === 'sim' ? 'há rede' : '-', 'verificada em visita', d.rede === 'sim' ? 'Exige análise pela NR-10 antes de içar.' : '');

    const parte = i => !dois ? 1 : d1 == null || d2 == null ? null : (i === 1 ? d2 : d1) / (d1 + d2);
    const guindastes = (dois ? [1, 2] : [1]).map(i => {
      const p = 'g' + i + '_', K = k => kg(p + k), N = k => n(p + k);
      const fr = parte(i);
      const g = { i, fr, carga: pesoCalc == null || fr == null ? null : pesoCalc * fr };
      g.lanca = pos(N('lanca')); g.rmax = pos(N('rmax')); g.rmin = pos(N('rmin')) ?? g.rmax;
      g.cmax = pos(K('cmax')); g.cmin = pos(K('cmin')) ?? (g.rmin === g.rmax ? g.cmax : null);
      g.bc = pos(N('bc')); g.bl = pos(N('bl'));

      // Linga
      g.pernas = pos(N('pernas')); g.lcomp = pos(N('lcomp')); g.vao = N('vao');
      const s = g.lcomp && g.vao != null ? (g.vao / 2) / g.lcomp : null;
      g.beta = s == null || s >= 1 ? null : graus(Math.asin(s));
      g.pesoLinga = g.pernas && g.lcomp && N('lkgm') != null ? g.pernas * g.lcomp * N('lkgm') : null;
      g.outros = K('outros');
      g.hLinga = g.beta == null ? null : g.lcomp * Math.cos(rad(g.beta));

      // Geometria da lança
      const info = pos(N('angulo'));
      g.anguloEst = info == null;
      g.angulo = info ?? (g.lanca && g.rmax && g.rmax < g.lanca ? graus(Math.acos(g.rmax / g.lanca)) : null);
      g.ponta = g.angulo && g.lanca ? PE_LANCA + g.lanca * Math.sin(rad(g.angulo)) : null;
      g.gancho = [sobe, pega, g.hLinga].includes(null) ? null : sobe + pega + g.hLinga;

      // Cabo
      g.passadas = pos(N('passadas'));
      const cinf = N('cabo');
      g.caboEst = cinf == null;
      g.cabo = cinf ?? (g.ponta == null || g.gancho == null ? null : Math.max(0, g.ponta - g.gancho));
      g.pesoCabo = g.cabo != null && N('ckgm') != null && g.passadas ? g.cabo * N('ckgm') * g.passadas : null;

      // Carga total
      g.moitao = K('moitao'); g.jib = K('jib');
      const parc = [g.carga, g.moitao, g.pesoLinga, g.outros, g.pesoCabo, g.jib];
      g.total = parc.includes(null) ? null : parc.reduce((a, b) => a + b, 0);
      g.util = g.total && g.cmax ? g.total / g.cmax * 100 : null;
      g.utilMin = g.total && g.cmin ? g.total / g.cmin * 100 : null;
      g.pior = g.util == null || g.utilMin == null ? null : Math.max(g.util, g.utilMin);
      g.folga = g.pior == null ? null : 100 - g.pior;
      cmp(i, 'Utilização da capacidade', g.pior, limite, '%', 'Pior caso entre raio mínimo e máximo.');
      if (g.rmax && g.rmin > g.rmax) add(i, 'Raios de trabalho', 'falha', f(g.rmin) + ' m', 'mínimo até o máximo', 'Raio mínimo maior que o máximo.');
      add(i, 'Origem da tabela de carga', String(d[p + 'fonte'] || '').trim() ? 'ok' : 'pendente', String(d[p + 'fonte'] || '').trim() || '-', 'manual do equipamento');

      // Moitão e cabo de aço
      const capMoi = pos(N('capmoitao')), capPerna = pos(K('capperna'));
      const noMoitao = g.total == null ? null : g.total - g.pesoCabo - g.jib - g.moitao;
      cmp(i, 'Capacidade do moitão', noMoitao == null ? null : noMoitao / 1000, capMoi, 't', '', 2);
      cmp(i, 'Cabo do guincho', g.total, g.passadas && capPerna ? g.passadas * capPerna : null, 'kg', 'Passadas x capacidade por perna.', 0);

      // Lingas e manilhas
      const capL = pos(N('lcap')), angMax = pos(N('lang'));
      cmp(i, 'Capacidade da linga', g.carga == null ? null : g.carga / 1000, capL, 't', '', 2);
      if (s >= 1) add(i, 'Ângulo da linga', 'falha', 'impossível', '-', 'A perna é curta demais para a distância entre os pontos.');
      else cmp(i, 'Ângulo da linga com a vertical', g.beta, angMax, '°');
      const ef = g.pernas ? Math.min(g.pernas, 2) : null; // 3 ou 4 pernas: só 2 contam (carga rígida)
      g.tracao = g.carga != null && ef && g.beta != null ? g.carga / ef / Math.cos(rad(g.beta)) : null;
      const man = pos(N('manilha'));
      if (d[p + 'usaman'] === 'nao') g.semManilha = true;
      else cmp(i, 'Manilha por perna', g.tracao == null ? null : g.tracao / 1000, man, 't', '', 2);

      // Geometria
      if (g.lanca && g.rmax && g.angulo) {
        const dif = g.lanca * Math.cos(rad(g.angulo)) - g.rmax;
        add(i, 'Coerência lança, ângulo e raio', g.anguloEst || Math.abs(dif) > 2.5 ? 'atencao' : 'ok', f(g.angulo) + '°', 'conferir na tabela',
          g.anguloEst ? 'Ângulo estimado. Informe o do manual.' : Math.abs(dif) > 2.5 ? 'A projeção da lança não bate com o raio.' : '');
      } else add(i, 'Coerência lança, ângulo e raio', g.lanca && g.rmax && g.rmax >= g.lanca ? 'falha' : 'pendente', '-', 'raio menor que a lança');
      g.folgaAlt = g.ponta == null || g.gancho == null ? null : g.ponta - g.gancho - FOLGA_MOITAO;
      add(i, 'Altura livre sob a lança', g.folgaAlt == null ? 'pendente' : g.folgaAlt < 0 ? 'falha' : g.folgaAlt < 1 ? 'atencao' : 'ok',
        f(g.folgaAlt) + ' m', 'sobra de 1 m ou mais', 'Estimativa geométrica.');
      g.folgaLanca = g.ponta == null || alt == null || larg == null || sobe == null ? null
        : (g.ponta - sobe - alt) / Math.tan(rad(g.angulo)) - larg / 2 - MEIA_LANCA;
      add(i, 'Folga entre peça e lança', g.folgaLanca == null ? 'pendente' : g.folgaLanca < 0 ? 'falha' : g.folgaLanca < .5 ? 'atencao' : 'ok',
        f(g.folgaLanca) + ' m', 'sobra de 0,5 m ou mais', 'Com a largura da peça voltada para a lança.');
      g.folgaPatola = g.bc && g.bl && larg && g.rmin ? g.rmin - larg / 2 - Math.max(g.bc, g.bl) / 2 : null;
      add(i, 'Folga entre peça e patolas', g.folgaPatola == null ? 'pendente' : g.folgaPatola < 0 ? 'atencao' : 'ok', f(g.folgaPatola) + ' m', 'sem sobreposição');

      // Patolamento
      const inf = pos(K('patola')), pg = pos(K('pesog')), cp = N('contrapeso');
      g.patolaEst = inf == null;
      g.patola = inf ?? (pg && cp != null && g.total ? FATOR_PATOLA * (pg + cp * 1000 + g.total) : null);
      const nd = pos(N('dqtd')), dc = pos(N('dcomp')), dl = pos(N('dlarg'));
      g.dorm = { n: nd, c: dc, l: dl };
      g.area = nd && dc && dl ? nd * dc * dl : null;
      g.pressao = g.patola && g.area ? g.patola / g.area : null;
      add(i, 'Carga por patola', g.patola == null ? 'pendente' : g.patolaEst ? 'atencao' : 'ok', f(g.patola, 0) + ' kg', 'dado do fabricante',
        g.patolaEst && g.patola != null ? 'Estimada em 75% do peso total. Confirme com o fabricante.' : '');
      cmp(i, 'Pressão no solo', g.pressao, pos(n('solo')), 'kg/cm²', 'Supõe carga uniforme sob os dormentes.', 2);
      cmp(i, 'Vento', n('ventoprev'), pos(N('vento')), 'm/s', 'Previsão comparada ao limite do fabricante.');
      return g;
    });
    const tem = s => checks.some(c => c.status === s);
    return {
      dois, peso, pesoCalc, margem, larg, alt, comp, pega, sobe, d1, d2, limite, guindastes, checks,
      veredito: tem('falha') ? 'falha' : tem('pendente') ? 'pendente' : tem('atencao') ? 'atencao' : 'ok'
    };
  }
  raiz.Calc = { calcular, num, f, rad, PE_LANCA, FOLGA_MOITAO, MEIA_LANCA, FATOR_PATOLA };
  if (typeof module !== 'undefined') module.exports = raiz.Calc;
})(typeof window !== 'undefined' ? window : globalThis);
