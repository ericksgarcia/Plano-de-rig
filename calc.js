// Motor de cálculo do plano de rigging. Sem interface: recebe textos do formulário, devolve números e verificações.
(function (raiz) {
  const Modelos = raiz.Modelos || require('./modelos.js');
  // Hipóteses fixas, impressas na memória de cálculo.
  const PE_LANCA = 2.5;      // m, altura adotada do pé da lança
  const FOLGA_MOITAO = 2.0;  // m, moitão + distância mínima até a ponta da lança
  const MEIA_LANCA = 0.5;    // m, meia seção da lança
  const PESO_LANCA = 0.1;    // peso da lança como fração da capacidade nominal, para corrigir a patola
  const CAUDA = 4.5;         // m, giro do contrapeso quando não informado
  const INCLINA = 5;         // graus, desnível suposto da peça com dois guindastes
  const FATOR_PATOLA = 0.75; // fração do peso total numa patola, só quando falta o dado do fabricante
  const GANCHO_MUNCK = 0.5;  // m, do gancho à ponta do braço do munck
  const CW = 1.2;            // coeficiente de forma da peça ao vento
  const VELA_REF = 1.2;      // m²/t já previstos no limite do fabricante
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

  // Tabela colada do manual. Uma coluna: "raio capacidade". Várias lanças: 1ª linha "lança 11,5 17,3 21,9".
  // Qualquer linha que não dê para entender invalida a tabela inteira: nada é ignorado em silêncio.
  function lerTabela(txt, un, lanca) {
    const linhas = String(txt || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!linhas.length) return null;
    const cap = t => { const v = num(t, un === 'kg'); return v == null ? null : un === 't' ? v * 1000 : v; };
    let col = 1, ncol = 2;
    if (/^[a-zç]/i.test(linhas[0])) {
      const h = linhas.shift().split(/[\s;|]+/).slice(1).map(t => num(t, false)).filter(v => v != null);
      if (h.length) {
        ncol = h.length + 1; col = h.findIndex(v => lanca != null && Math.abs(v - lanca) < .051) + 1;
        if (!col) return { falta: lanca == null, erro: lanca == null ? 'Informe o comprimento da lança.' : 'Esta lança não está na tabela. Lanças: ' + h.map(v => f(v, 2)).join(', ') + ' m.' };
      }
    }
    const pts = [];
    for (const l of linhas) {
      const t = l.split(/[\s;|]+/), raio = num(t[0], false), vazio = /^[-x*]+$/i.test(t[col] || ''), c = cap(t[col]);
      if (t.length !== ncol || !(raio > 0) || (!vazio && !(c > 0)) || raio > 200 || c > 5e6) return { erro: 'Não entendi a linha "' + l.slice(0, 40) + '".' };
      pts.push([raio, vazio ? null : c]);
    }
    if (!pts.length) return { erro: 'A tabela não tem linhas de raio.' };
    pts.sort((a, b) => a[0] - b[0]);
    if (pts.some((p, i) => i && p[0] === pts[i - 1][0])) return { erro: 'Há raio repetido na tabela.' };
    // Entre dois raios vale a capacidade do raio maior, sem interpolar.
    const busca = x => x == null || x < pts[0][0] - 1e-9 ? null : (pts.find(p => p[0] >= x - 1e-9) || [])[1] ?? null;
    return { pts: pts.filter(p => p[1] != null), busca };
  }

  const config = (d, p) => ['contrapeso', 'bc', 'bl'].map(k => num(d[p + k], false)).join('|');

  // Vento: a tabela do guindaste vale para a rajada de 3 s no ponto mais alto. A previsão é dada a 10 m do piso.
  // Fatores da apostila de vento da Liebherr (EN 13000): média de 10 min e rajada, ambas a 10 m.
  const fatorVento = (tipo, z) => { const k = Math.pow(Math.max(10, z) / 10, .14) + .4; return tipo === 'media10' ? k : tipo === 'rajada10' ? k / 1.4 : 1; };
  // Pressões básicas por tipo de solo, em kg/cm² (tabela 4 da NBR 6122:1996). Só para estudo: a carga do guindaste pede laudo.
  const SOLOS = [['pedregulho', 'Pedregulho compacto', 6], ['pedregulhof', 'Pedregulho fofo', 3], ['areiamc', 'Areia muito compacta', 5], ['areiac', 'Areia compacta', 4], ['areiam', 'Areia medianamente compacta', 2], ['argilad', 'Argila dura', 3], ['argilar', 'Argila rija', 2], ['argilam', 'Argila média', 1], ['silted', 'Silte duro ou muito compacto', 3], ['silter', 'Silte rijo ou compacto', 2], ['siltem', 'Silte médio', 1]];

  // Lanças da primeira linha da tabela colada.
  const lancas = txt => { const l = String(txt || '').trim().split(/\r?\n/)[0]; return /^[a-zç]/i.test(l) ? l.split(/[\s;|]+/).slice(1).map(t => num(t, false)).filter(v => v > 0) : []; };

  const veredito = l => ['falha', 'pendente', 'atencao'].find(s => l.some(c => c.status === s)) || 'ok';

  // geo: medidas tiradas do mapa (Mapa.geo). Sem mapa, supõe peça de frente para a lança.
  function calcular(d, geo) {
    const kg = k => num(d[k], true), n = k => num(d[k], false);
    const pos = v => v > 0 ? v : null;
    const dois = d.qtd === '2';
    const checks = [];
    // conf: valor pronto para um toque. Com fix, corrige o plano; sem fix, confirma algo conferido no manual.
    const add = (g, nome, status, valor, limite, nota = '', k = '', conf) => checks.push({ g, nome, status, valor, limite, nota, k, conf });
    // Compara valor <= limite; dado ausente nunca passa.
    const cmp = (g, nome, v, lim, un, nota = '', c = 1, k = '', dica = '', conf) =>
      add(g, nome, v == null || lim == null ? 'pendente' : v <= lim + 1e-9 ? 'ok' : 'falha',
        v == null ? '-' : f(v, c) + ' ' + un, lim == null ? '-' : 'até ' + f(lim, c) + ' ' + un, v != null && lim != null && v > lim + 1e-9 && dica ? dica : nota, k, v == null || lim == null || v > lim + 1e-9 ? conf : undefined);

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
    const solo = SOLOS.find(s => s[0] === d.solotipo);
    if (solo) add(0, 'Origem da resistência do solo', 'atencao', 'pelo tipo de solo', 'laudo ou ensaio', 'Valor de tabela para ' + solo[1].toLowerCase() + '. Serve para estudo. Peça laudo ou ensaio antes de içar.', 'solo');
    const vlido = n('ventoprev'), vento = vlido == null ? null : d.ventoun === 'km/h' ? vlido / 3.6 : vlido;
    add(0, 'Rede elétrica próxima', d.rede === 'nao' ? 'ok' : d.rede === 'sim' ? 'atencao' : 'pendente',
      d.rede === 'nao' ? 'não há' : d.rede === 'sim' ? 'há rede' : '-', 'verificada em visita', d.rede === 'sim' ? 'Exige análise pela NR-10 antes de içar. Marque a rede no mapa para medir a distância.' : '', 'rede');

    const destino = d.destino || null, hdest = destino === 'piso' ? 0 : destino ? n('hdest') : null;
    if (sobe == null || hdest == null) add(0, 'Altura para chegar ao destino', 'pendente', '-', 'base da peça 0,3 m acima do apoio', '', destino ? (sobe == null ? 'sobe' : 'hdest') : 'destino');
    else if (hdest > 0) add(0, 'Altura para chegar ao destino', sobe >= hdest + .3 - 1e-9 ? 'ok' : 'falha', f(sobe) + ' m', 'pelo menos ' + f(hdest + .3) + ' m',
      sobe >= hdest + .3 - 1e-9 ? '' : 'Aumente a subida da base para ' + f(hdest + .3) + ' m.', 'sobe', sobe >= hdest + .3 - 1e-9 ? undefined : { fix: 1, t: 'subir ' + f(Math.ceil((hdest + .3) * 10 - 1e-9) / 10) + ' m', v: { sobe: f(Math.ceil((hdest + .3) * 10 - 1e-9) / 10) } });
    // Área de vela: o limite do fabricante supõe até 1,2 m² por tonelada (EN 13000); acima disso, reduz pela raiz.
    const vela = comp && alt ? Math.max(comp, larg || 0) * alt * CW : null;
    const fvento = vela && peso ? Math.min(1, Math.sqrt(VELA_REF * peso / 1000 / vela)) : null;

    if (geo?.entre != null) add(0, 'Distância entre os guindastes', geo.entre < 0 ? 'falha' : geo.entre < 1 ? 'atencao' : 'ok', f(geo.entre) + ' m', '1 m ou mais entre as patolas', geo.entre < 0 ? 'As bases estão uma sobre a outra no mapa.' : '');

    const parte = i => !dois ? 1 : d1 == null || d2 == null ? null : (i === 1 ? d2 : d1) / (d1 + d2);
    const guindastes = (dois ? [1, 2] : [1]).map(i => {
      const p = 'g' + i + '_', K = k => kg(p + k), N = k => n(p + k);
      const fr = parte(i);
      const munck = d[p + 'equip'] === 'munck';
      const g = { i, fr, munck, carga: pesoCalc == null || fr == null ? null : pesoCalc * fr };
      g.lanca = pos(N('lanca')); g.rmax = pos(N('rmax')); g.rmin = pos(N('rmin')) ?? g.rmax;
      if (munck) g.lanca = null;
      const tab = g.tab = lerTabela(d[p + 'tabela'], d[p + 'tabun'] === 't' ? 't' : 'kg', g.lanca);
      const tmax = tab?.busca?.(g.rmax) ?? null, tmin = tab?.busca?.(g.rmin) ?? null;
      const imax = pos(K('cmax')), imin = pos(K('cmin'));
      g.cmax = imax ?? tmax; g.cmin = imin ?? tmin ?? (g.rmin === g.rmax ? g.cmax : null);
      g.capAuto = imax == null && tmax != null;
      if (tab) {
        const fora = !tab.erro && (g.rmax != null && tmax == null || g.rmin != null && tmin == null);
        const acima = imax > tmax && tmax != null || imin > tmin && tmin != null;
        add(i, 'Leitura da tabela colada', tab.falta && !munck ? 'pendente' : tab.erro || fora || acima ? 'falha' : g.rmax == null ? 'pendente' : 'ok', tab.erro ? 'erro' : f(tmax, 0) + ' kg', 'raio dentro da tabela',
          munck && tab.falta ? 'No munck, cole só duas colunas: alcance e capacidade.' : tab.erro || (fora ? 'O raio está fora do que a tabela permite.' : acima ? 'A capacidade digitada é maior que a da tabela.' : 'Entre dois raios, vale o maior.'), p + 'tabela');
      }
      // tabcfg: contrapeso e base para os quais a tabela do cadastro foi salva.
      const cfg = d[p + 'tabcfg'];
      if (tab && cfg && cfg !== config(d, p)) add(i, 'Tabela e configuração', 'atencao', 'mudou', 'mesmo contrapeso e base do cadastro', 'O contrapeso ou a base mudou. Cole a tabela desta configuração.', p + 'tabela');
      const nom = pos(N('nominal'));
      if (nom && Math.max(g.cmax || 0, g.cmin || 0) > nom * 1000 * 1.001) add(i, 'Capacidade nominal', 'falha', f(Math.max(g.cmax || 0, g.cmin || 0), 0) + ' kg', 'até ' + f(nom) + ' t', 'Capacidade acima da nominal. Confira a unidade.', p + 'cmax');
      g.bc = pos(N('bc')); g.bl = pos(N('bl'));

      const real = munck ? null : Modelos.achar(d[p + 'modelo']); g.desvio = real ? Math.abs(real.pf + real.pr) / 2 : 0;
      g.caudaEst = !munck && pos(N('cauda')) == null && !(real && !/cauda/.test(real.est)); g.cauda = munck ? 0 : pos(N('cauda')) ?? real?.cauda ?? CAUDA;
      const incl = n('incl'), calcar = incl == null || !g.bc || !g.bl ? null : incl * Math.hypot(g.bc, g.bl);
      if (incl === 0) add(i, 'Nivelamento', 'ok', 'terreno plano', 'guindaste nivelado');
      else cmp(i, 'Nivelamento', calcar, n('calco'), 'cm', calcar == null ? '' : 'Calce o lado baixo e confira o nível antes de içar. O manual diz a inclinação máxima.', 0, incl == null ? 'incl' : 'calco', 'Não há calço suficiente. Aterre, nivele o piso ou mude o guindaste de lugar.');

      // Linga
      g.pernas = pos(N('pernas')); g.lcomp = pos(N('lcomp')); g.vao = N('vao');
      const s = g.lcomp && g.vao != null ? (g.vao / 2) / g.lcomp : null;
      g.beta = s == null || s >= 1 ? null : graus(Math.asin(s));
      g.pesoLinga = g.pernas && g.lcomp && N('lkgm') != null ? g.pernas * g.lcomp * N('lkgm') : null;
      g.outros = K('outros');
      g.hLinga = g.beta == null ? null : g.lcomp * Math.cos(rad(g.beta));

      g.gancho = [sobe, pega, g.hLinga].includes(null) ? null : sobe + pega + g.hLinga;
      // Munck: o braço é articulado. Para desenhar e medir, usa a reta entre a coluna e a ponta.
      g.hgancho = munck ? pos(N('hgancho')) : null;
      if (munck && g.rmax && g.gancho != null) g.lanca = Math.hypot(g.rmax, Math.max(.2, g.gancho + GANCHO_MUNCK - PE_LANCA));

      // Geometria da lança
      const info = munck ? null : pos(N('angulo'));
      g.anguloEst = !munck && info == null;
      g.angulo = info ?? (g.lanca && g.rmax && g.rmax < g.lanca ? graus(Math.acos(g.rmax / g.lanca)) : null);
      g.ponta = g.angulo && g.lanca ? PE_LANCA + g.lanca * Math.sin(rad(g.angulo)) : null;

      // Cabo
      g.passadas = munck ? 1 : pos(N('passadas'));
      const cinf = munck ? 0 : N('cabo');
      g.caboEst = cinf == null;
      g.cabo = cinf ?? (g.ponta == null || g.gancho == null ? null : Math.max(0, g.ponta - g.gancho));
      g.pesoCabo = munck ? 0 : g.cabo != null && N('ckgm') != null && g.passadas ? g.cabo * N('ckgm') * g.passadas : null;

      // Carga total
      g.moitao = K('moitao'); g.jib = K('jib');
      const parc = [g.carga, g.moitao, g.pesoLinga, g.outros, g.pesoCabo, g.jib];
      g.total = parc.includes(null) ? null : parc.reduce((a, b) => a + b, 0);
      g.util = g.total && g.cmax ? g.total / g.cmax * 100 : null;
      g.utilMin = g.total && g.cmin ? g.total / g.cmin * 100 : null;
      g.pior = g.util == null || g.utilMin == null ? null : Math.max(g.util, g.utilMin);
      g.folga = g.pior == null ? null : 100 - g.pior;
      const serve = g.total && limite && tab?.pts ? tab.pts.filter(q => g.total / q[1] * 100 <= limite) : [];
      g.rPermitido = serve.length ? serve[serve.length - 1][0] : null;
      // Dois guindastes: com a peça inclinada, o centro de gravidade se desloca e a divisão muda.
      if (dois && d1 && d2 && pega != null && alt && g.total && g.cmax && g.cmin) {
        const desv = Math.abs(pega - alt / 2) * Math.sin(rad(INCLINA)), frac = Math.min(1, ((i === 1 ? d2 : d1) + desv) / (d1 + d2)), u = (g.total + pesoCalc * (frac - fr)) / Math.min(g.cmax, g.cmin) * 100;
        add(i, 'Uso com a peça inclinada ' + INCLINA + '°', u > 100 ? 'falha' : u > limite ? 'atencao' : 'ok', f(u) + ' %', 'até ' + f(limite) + ' %', 'Supõe o centro de gravidade à meia altura da peça.');
      }
      cmp(i, 'Utilização da capacidade', g.pior, limite, '%', 'Pior caso entre raio mínimo e máximo.', 1, p + 'cmax',
        g.total && limite ? 'Precisa de ' + f(Math.ceil(g.total / limite * 100), 0) + ' kg de capacidade.' + (g.rPermitido ? ' Nesta tabela: raio até ' + f(g.rPermitido) + ' m.' : '') : '');
      if (g.rmax && g.rmin > g.rmax) add(i, 'Raios de trabalho', 'falha', f(g.rmin) + ' m', 'mínimo até o máximo', 'Raio mínimo maior que o máximo.');
      add(i, 'Origem da tabela de carga', String(d[p + 'fonte'] || '').trim() ? 'ok' : 'pendente', String(d[p + 'fonte'] || '').trim() || '-', 'manual do equipamento');

      // Moitão e cabo de aço
      const capMoi = pos(N('capmoitao')), capPerna = pos(K('capperna'));
      // Passadas que aguentam a carga contando o peso das próprias passadas.
      const semCabo = [g.carga, g.moitao, g.pesoLinga, g.outros, g.jib], porPerna = capPerna && g.cabo != null && N('ckgm') != null ? capPerna - g.cabo * N('ckgm') : 0;
      const np = porPerna > 0 && !semCabo.includes(null) ? Math.ceil(semCabo.reduce((a, b) => a + b, 0) / porPerna) : null;
      const noMoitao = g.total == null ? null : g.total - g.pesoCabo - g.jib - g.moitao;
      cmp(i, munck ? 'Capacidade do gancho' : 'Capacidade do moitão', noMoitao == null ? null : noMoitao / 1000, capMoi, 't', '', 2, p + 'capmoitao');
      if (!munck) cmp(i, 'Cabo do guincho', g.total, g.passadas && capPerna ? g.passadas * capPerna : null, 'kg', 'Passadas x capacidade por perna.', 0, p + 'passadas', g.total && capPerna ? 'Use pelo menos ' + (np || Math.ceil(g.total / capPerna)) + ' passadas, se o moitão permitir.' : '', np > 0 && np <= 24 ? { fix: 1, t: np + (np > 1 ? ' passadas' : ' passada'), v: { [p + 'passadas']: String(np) } } : undefined);

      // Lingas e manilhas
      const capL = pos(N('lcap')), angMax = pos(N('lang'));
      cmp(i, 'Capacidade da linga', g.carga == null ? null : g.carga / 1000, capL, 't', '', 2, p + 'lcap', 'Use linga com capacidade de ' + f(Math.ceil((g.carga || 0) / 100) / 10) + ' t ou mais.');
      if (g.pernas === 1 && g.vao != null) add(i, 'Ângulo da linga com a vertical', g.vao > 0 ? 'falha' : 'ok', f(g.beta) + ' °', 'uma perna: na vertical', g.vao > 0 ? 'Com uma perna só, a distância entre os pontos de pega é 0.' : '', p + 'vao', g.vao > 0 ? { fix: 1, t: 'distância 0', v: { [p + 'vao']: '0' } } : undefined);
      else if (s >= 1) add(i, 'Ângulo da linga', 'falha', 'impossível', '-', 'A perna é curta demais para a distância entre os pontos.');
      else cmp(i, 'Ângulo da linga com a vertical', g.beta, angMax, '°', '', 1, p + 'lcomp', angMax ? 'Use pernas de ' + f(Math.ceil((g.vao || 0) / 2 / Math.sin(rad(angMax)) * 10) / 10) + ' m ou mais.' : '');
      const ef = g.pernas ? Math.min(g.pernas, 2) : null; // 3 ou 4 pernas: só 2 contam (carga rígida)
      g.tracao = g.carga != null && ef && g.beta != null ? g.carga / ef / Math.cos(rad(g.beta)) : null;
      const man = pos(N('manilha'));
      if (d[p + 'usaman'] === 'nao') g.semManilha = true;
      else cmp(i, 'Manilha por perna', g.tracao == null ? null : g.tracao / 1000, man, 't', '', 2, p + 'manilha', 'Use manilha de ' + f(Math.ceil((g.tracao || 0) / 100) / 10) + ' t ou mais.');

      // Geometria
      if (munck) {
        const v = d[p + 'bracook'];
        add(i, 'Braço livre da peça', v === 'sim' ? 'ok' : v === 'nao' ? 'falha' : 'pendente', v === 'sim' ? 'conferido' : v === 'nao' ? 'encosta' : '-', 'conferido no diagrama', v === 'nao' ? 'Alongue a linga, afaste o caminhão ou mude a posição dos braços.' : 'Olhe no diagrama do manual a posição dos braços neste alcance.', p + 'bracook');
      } else if (g.lanca && g.rmax && g.angulo) {
        const dif = g.lanca * Math.cos(rad(g.angulo)) - g.rmax;
        add(i, 'Coerência lança, ângulo e raio', g.anguloEst || Math.abs(dif) > 2.5 ? 'atencao' : 'ok', f(g.angulo) + '°', 'conferir na tabela',
          g.anguloEst ? 'Ângulo estimado. Informe o do manual.' : Math.abs(dif) > 2.5 ? 'A projeção da lança não bate com o raio.' : '', p + 'angulo', g.anguloEst ? { t: f(g.angulo) + '°', v: { [p + 'angulo']: f(g.angulo) } } : undefined);
      } else add(i, 'Coerência lança, ângulo e raio', g.lanca && g.rmax && g.rmax >= g.lanca ? 'falha' : 'pendente', '-', 'raio menor que a lança');
      g.folgaAlt = munck ? (g.hgancho == null || g.gancho == null ? null : g.hgancho - g.gancho) : g.ponta == null || g.gancho == null ? null : g.ponta - g.gancho - FOLGA_MOITAO;
      add(i, munck ? 'Altura do gancho' : 'Altura livre sob a lança', g.folgaAlt == null ? 'pendente' : g.folgaAlt < 0 ? 'falha' : g.folgaAlt < 1 ? 'atencao' : 'ok',
        f(g.folgaAlt) + ' m', 'sobra de 1 m ou mais', g.folgaAlt < 1 && g.folgaAlt != null ? 'Faltam ' + f(1 - g.folgaAlt) + ' m: encurte a linga, suba menos ou use mais lança.' : munck ? 'Altura máxima do manual menos a altura necessária.' : 'Estimativa geométrica.', p + (munck ? 'hgancho' : 'lanca'));
      const mg = geo?.g[i - 1], frente = mg ? mg.avanco : larg == null ? null : larg / 2;
      // No raio mínimo a lança fica mais em pé e passa mais perto da peça.
      const passa = a => (PE_LANCA + g.lanca * Math.sin(a) - sobe - alt) / Math.tan(a) - frente - MEIA_LANCA;
      g.folgaLanca = g.ponta == null || alt == null || larg == null || sobe == null ? null
        : Math.min(passa(rad(g.angulo)), g.rmin < g.rmax ? passa(Math.acos(g.rmin / g.lanca)) : Infinity);
      if (!munck) add(i, 'Folga entre peça e lança', g.folgaLanca == null ? 'pendente' : g.folgaLanca < 0 ? 'falha' : g.folgaLanca < .5 ? 'atencao' : 'ok',
        f(g.folgaLanca) + ' m', 'sobra de 0,5 m ou mais', mg ? 'Medida no mapa, no pior ponto do trajeto.' : 'Com a largura da peça voltada para a lança.');
      g.folgaPatola = !(g.bc && g.bl && larg && comp && g.rmin) && mg ? null : mg ? (mg.apoiada < 0 ? mg.apoiada : mg.passando) : g.bc && g.bl && larg && g.rmin ? g.rmin - larg / 2 - Math.max(g.bc / 2 + g.desvio, g.bl / 2) : null;
      add(i, 'Folga entre peça e patolas', g.folgaPatola == null ? 'pendente' : mg?.apoiada < 0 ? 'falha' : g.folgaPatola < 0 ? 'atencao' : 'ok', f(g.folgaPatola) + ' m', 'sem sobreposição',
        g.folgaPatola == null ? '' : mg?.apoiada < 0 ? 'A peça apoiada fica em cima da base do guindaste. Afaste um do outro.' : g.folgaPatola < 0 ? 'A peça passa por cima da base do guindaste.' : '');
      const fonte = String(d[p + 'fonte'] || '');
      if (munck && mg?.setores.includes('frente') && !/360/.test(fonte)) add(i, 'Braço sobre a cabine', 'atencao', 'passa pela frente', 'lateral e traseira', 'Em geral a capacidade cai ou o giro é proibido por cima da cabine. Vire o caminhão ou confira no manual e escreva 360 na fonte.', p + 'fonte');
      if (mg && /traseira/i.test(fonte) && !/360/.test(fonte)) {
        const vale = /lateral/i.test(fonte) ? ['lateral', 'traseira'] : ['traseira'], fora = mg.setores.filter(x => !vale.includes(x));
        add(i, 'Lado em que a lança trabalha', fora.length ? 'atencao' : 'ok', mg.setores.join(' e '), 'tabela vale para ' + vale.join(' e '), fora.length ? 'Gire a base do guindaste ou use a tabela de 360°.' : '');
      }

      // Patolamento
      const inf = pos(K('patola')), pg = pos(K('pesog')), cp = munck ? 0 : N('contrapeso');
      g.patolaEst = inf == null;
      // Valor do fabricante para outro raio: soma o momento a mais da carga e da lança, na pior direção.
      const pref = !g.patolaEst && N('patref'), mais = pref ? Math.max(0, g.rmax - pref) : 0;
      const extra = !mais ? 0 : g.total && nom && g.bc && g.bl ? (g.total + PESO_LANCA * nom * 1000 / 2) * mais * Math.hypot(1 / g.bc, 1 / g.bl) / 2 : null;
      g.patolaCorr = extra > 0;
      g.patola = inf != null ? extra == null ? null : inf + extra : (pg && cp != null && g.total ? FATOR_PATOLA * (pg + cp * 1000 + g.total) : null);
      const nd = pos(N('dqtd')), dc = pos(N('dcomp')), dl = pos(N('dlarg'));
      g.dorm = { n: nd, c: dc, l: dl };
      g.area = nd && dc && dl ? nd * dc * dl : null;
      g.pressao = g.patola && g.area ? g.patola / g.area : null;
      // A patola mais carregada nunca leva menos que a média das quatro.
      const media = g.total && inf != null ? ((pg || 80 * (nom || 0) + (cp || 0) * 1000) + g.total) / 4 : null, pouca = g.patola != null && media != null && g.patola < media;
      add(i, 'Carga por patola', g.patola == null ? 'pendente' : pouca ? 'falha' : g.patolaEst || pref ? 'atencao' : 'ok', f(g.patola, 0) + ' kg', pouca ? 'pelo menos ' + f(media, 0) + ' kg' : 'dado do fabricante',
        pouca ? 'O guindaste e a carga juntos pesam mais que isso por patola. Confira o número e a unidade: o campo é em kg.' : pref ? 'Digitado ' + f(inf, 0) + ' kg para o raio de ' + f(pref) + ' m' + (extra ? '; corrigido para ' + f(g.rmax) + ' m' : '') + '. Confirme com o fabricante.' : g.patolaEst && g.patola != null ? 'Estimada em 75% do peso total. Confirme com o fabricante.' : '', p + 'patola', !pouca && g.patola != null && (g.patolaEst || pref) ? { t: f(g.patola, 0) + ' kg', v: { [p + 'patola']: String(Math.ceil(g.patola)), [p + 'patref']: '' } } : undefined);
      const ndMin = g.patola && dc && dl && n('solo') ? Math.ceil(g.patola / (n('solo') * dc * dl)) : null;
      cmp(i, 'Pressão no solo', g.pressao, pos(n('solo')), 'kg/cm²', 'Supõe carga uniforme sob os dormentes.', 2, p + 'dqtd', ndMin ? 'Use ' + ndMin + ' dormentes deste tamanho por patola, com rigidez para distribuir.' : '', ndMin && ndMin <= 30 ? { fix: 1, t: ndMin + ' dormentes por patola', v: { [p + 'dqtd']: String(ndMin) } } : undefined);
      const vf = pos(N('vento')); g.vlim = vf && fvento ? vf * fvento : null;
      // Sem altura da ponta não dá para levar a previsão até lá: fica pendente em vez de usar o valor menor.
      const naPonta = d.ventotipo === 'media10' || d.ventotipo === 'rajada10';
      g.vprev = vento == null || naPonta && g.ponta == null ? null : vento * (naPonta ? fatorVento(d.ventotipo, g.ponta) : 1);
      const conta = naPonta && g.vprev != null ? ` Previsão de ${f(vento)} m/s a 10 m vira rajada de ${f(g.vprev)} m/s na ponta.` : '';
      cmp(i, 'Vento', g.vprev, g.vlim, 'm/s', (fvento < 1 ? 'Limite reduzido pela área da peça.' : 'Limite do fabricante.') + conta, 1, 'ventoprev', 'Espere o vento baixar.' + conta);
      return g;
    });
    return {
      critico: dois || d.rede === 'sim' || guindastes.some(g => g.pior > 75), destino, hdest, vela, fvento, forma: d.forma || 'caixa',
      dois, peso, pesoCalc, margem, larg, alt, comp, pega, sobe, d1, d2, limite, guindastes, checks,
      veredito: veredito(checks)
    };
  }
  raiz.Calc = { calcular, veredito, config, lancas, lerTabela, fatorVento, SOLOS, num, f, rad, PE_LANCA, FOLGA_MOITAO, MEIA_LANCA, FATOR_PATOLA };
  if (typeof module !== 'undefined') module.exports = raiz.Calc;
})(typeof window !== 'undefined' ? window : globalThis);
