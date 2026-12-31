// Textos gerados do plano para quem executa: sequência, riscos, conferência em campo e pedido de dados. Só dados, sem desenho.
(function (raiz) {
  const Calc = raiz.Calc || require('./calc.js'), f = Calc.f, graus = r => r * 180 / Math.PI;
  const gn = (r, g) => r.dois ? `guindaste ${g.i}` : 'guindaste', Gn = (r, g) => r.dois ? `Guindaste ${g.i}` : 'Guindaste';
  const tem = (r, t) => (r.mapa?.obst || []).some(o => o.t === t);

  // Giro da lança ao longo do trajeto. Horário visto de cima, porque no mapa o y cresce para baixo.
  function giro(m, k) {
    let soma = 0, vai = 0, volta = 0, ant = null;
    for (const p of m.poses) { const [x, y] = m.gancho(p, k), a = Math.atan2(y - m.g[k].y, x - m.g[k].x); if (ant != null) { let d = a - ant; d = Math.atan2(Math.sin(d), Math.cos(d)); soma += d; if (d > 0) vai += d; else volta -= d; } ant = a; }
    return Math.min(vai, volta) > .05 ? null : Math.round(graus(soma));
  }

  // O que o indicador do guindaste mostra no teste: peça, moitão, lingas, acessórios e cabo. O desconto por jib não é peso.
  const noTeste = g => g.total == null ? null : g.total - (g.jib || 0);
  // Limite de vento para quem mede no local: na ponta da lança e a 10 m do piso.
  const vento10 = r => { const l = r.guindastes.filter(g => g.vlim && g.pontaMax).map(g => g.vlim / Calc.fatorVento('rajada10', g.pontaMax)); return l.length ? Math.min(...l) : null; };
  const onde = r => { const v = vento10(r); return 'de rajada na altura da ponta da lança' + (v ? `, ou ${f(v)} m/s de rajada medidos a 10 m do piso` : ''); };
  function sequencia(d, r) {
    const l = [], G = r.guindastes, v = (g, k) => d[`g${g.i}_${k}`] || '-', andar = r.mapa?.ativo && r.mapa.fim;
    l.push(['Preparar', `Reunir a equipe, ler este plano e definir um único sinaleiro. Isolar a área${G.some(g => g.rmax) ? ` num raio de pelo menos ${G.map(g => `${f(g.isola)} m${r.dois ? ` do guindaste ${g.i}` : ''}`).join(' e ')}` : ''}.`]);
    if (d.rede === 'sim') l.push(['Rede elétrica', 'Confirmar o desligamento ou a distância mínima com o responsável pela rede antes de levantar a lança. Manter um observador só para a rede.']);
    for (const g of G) {
      l.push([`Posicionar${r.dois ? ' ' + g.i : ''}`, `${Gn(r, g)} (${v(g, 'modelo')}): posicionar conforme a vista de topo, com raio de ${f(g.rmax)} m${g.rmin < g.rmax ? ` no ponto mais distante e ${f(g.rmin)} m no mais próximo` : ''}.${g.munck ? '' : ` Contrapeso de ${v(g, 'contrapeso')} t.`}`]);
      l.push([`Patolar${r.dois ? ' ' + g.i : ''}`, `Abrir as patolas em ${v(g, 'bc')} x ${v(g, 'bl')} m sobre ${v(g, 'dqtd')} dormentes de ${v(g, 'dcomp')} x ${v(g, 'dlarg')} cm cada. ${Calc.num(d.incl, false) > 0 ? 'Calçar o lado baixo. ' : ''}Tirar o peso dos pneus e conferir o nível.`]);
      if (g.munck) l.push([`Preparar o munck${r.dois ? ' ' + g.i : ''}`, `Freio de estacionamento acionado e rodas calçadas. Abrir os braços sem passar por cima da cabine.${g.cmax ? ` Conferir na tabela a capacidade de ${f(g.cmax, 0)} kg no alcance de ${f(g.rmax)} m` : ' Conferir a tabela de carga'} e a altura do gancho.`]);
      else l.push([`Montar${r.dois ? ' ' + g.i : ''}`, `Lança de ${v(g, 'lanca')} m, ${v(g, 'passadas')} passadas de cabo. Configurar o limitador de carga com estes dados${g.cmax ? ` e conferir a capacidade de ${f(g.cmax, 0)} kg no raio de ${f(g.rmax)} m` : ''}.`]);
    }
    l.push(['Amarrar', G.map(g => `${r.dois ? Gn(r, g) + ': ' : ''}${v(g, 'pernas')} perna(s) de ${v(g, 'lcomp')} m, ${(v(g, 'ltipo') === '-' ? 'linga' : v(g, 'ltipo')).toLowerCase()} ${d[`g${g.i}_ldesc`] || ''}`.trim()).join('; ') + '. Gancho na vertical do ponto de içamento, travas fechadas, quinas protegidas e cabo-guia preso à peça.']);
    l.push(['Testar', `Tensionar devagar e tirar a peça poucos centímetros do ${r.saida === 'carreta' ? 'apoio na carreta' : r.saida === 'base' ? 'apoio' : 'piso'}. Parar. Conferir nível, freios, patolas e dormentes. Comparar o peso indicado com o previsto: ${G.map(g => `${f(noTeste(g), 0)} kg${r.dois ? ` no guindaste ${g.i}` : ''}`).join(' e ')} (peça, moitão, lingas, acessórios e cabo). Se passar do previsto, baixar e revisar o plano.`]);
    l.push(['Subir', `Elevar a base da peça até ${f(r.sobe, 2)} m do piso, na vertical${r.hsaida > 0 ? `. Ela começa a ${f(r.hsaida, 2)} m` : ''}${r.dois ? ', com os dois guindastes juntos e a peça nivelada' : ''}.`]);
    if (andar) {
      const t = G.map((g, k) => { const a = giro(r.mapa, k); return a == null || !a ? '' : `${r.dois ? Gn(r, g) + ' gira' : 'Girar'} cerca de ${Math.abs(a)}° no sentido ${a > 0 ? 'horário' : 'anti-horário'}, visto de cima.`; }).filter(Boolean).join(' ');
      l.push(['Deslocar', `Seguir o trajeto da vista de topo${r.mapa.via.length ? `, passando pelos ${r.mapa.via.length === 1 ? 'ponto marcado' : r.mapa.via.length + ' pontos marcados'}`.replace('pelos ponto', 'pelo ponto') : ''}. ${t} ${r.dois ? 'Um movimento por vez.' : 'Movimentos lentos, sem arrancos.'}`.replace(/ +/g, ' ').trim()]);
    }
    l.push(['Apoiar', r.destino === 'carreta' ? `Baixar sobre a carreta, a ${f(r.hdest, 2)} m do piso. Carreta freada e calçada, motorista fora da cabine.` : r.destino === 'base' ? `Baixar sobre a base, a ${f(r.hdest, 2)} m do piso. Conferir encaixe e alinhamento antes de aliviar o cabo.` : 'Baixar sobre calços firmes no piso. Conferir a estabilidade antes de aliviar o cabo.']);
    l.push(['Encerrar', 'Aliviar o cabo, confirmar que a peça está estável e travada e só então soltar as lingas. ' + (G.every(g => g.munck) ? 'Recolher os braços antes das patolas.' : 'Recolher a lança antes das patolas.')]);
    return l;
  }

  function riscos(d, r) {
    const G = r.guindastes, vl = G.map(g => g.vlim).filter(v => v), l = [];
    const add = (p, q, c) => l.push([p, q, c]);
    add('Tombamento do guindaste', 'Raio maior que o previsto, solo que cede ou base desnivelada.', `Não passar de ${G.map(g => `${f(g.rmax)} m${r.dois ? ` no guindaste ${g.i}` : ''}`).join(' e ')} de raio. Dormentes conforme o plano. Nível conferido antes e durante. Limitador de carga ligado.`);
    add('Queda da carga', 'Linga danificada, ângulo aberto demais ou gancho sem trava.', `Inspecionar lingas e ganchos antes do uso. Ângulo com a vertical até ${G.map(g => (d[`g${g.i}_lang`] || '-') + '°').filter((x, i, a) => a.indexOf(x) === i).join(' e ')}. Fazer o teste a poucos centímetros do piso.`);
    add('Esmagamento de pessoas', 'Gente sob a carga ou entre a peça e um ponto fixo.', 'Área isolada. Ninguém sob a carga. Guiar a peça só com cabo-guia. Mãos longe das lingas ao tensionar.');
    add('Vento', 'Rajada balança ou gira a peça.', `${vl.length ? `Parar com vento acima de ${f(Math.min(...vl))} m/s (${f(Math.min(...vl) * 3.6, 0)} km/h) ${onde(r)}.` : 'Definir o limite de vento antes de içar.'} Medir com anemômetro. Usar cabo-guia.`);
    if (G.some(g => g.munck)) add('Caminhão munck deslocar', 'Freio solto, piso inclinado ou içamento por cima da cabine.', 'Freio acionado, rodas calçadas, patolas abertas. Não girar a carga por cima da cabine nem do operador.');
    if (d.outro === 'sim') add('Choque com outro guindaste', 'Dois equipamentos trabalham no mesmo espaço.', d.outromed || 'Sinaleiro único para coordenar os dois. Definir a prioridade antes de içar.');
    if (d.rede === 'sim') add('Choque elétrico', 'Lança, cabo ou peça chega perto da rede.', `${tem(r, 'rede') ? r.mapa.obst.filter(o => o.t === 'rede').map(o => o.R ? `Manter ${f(o.R)} m de ${o.rot}.` : `Definir a distância mínima de ${o.rot}.`).join(' ') + ' ' : ''}Pedir desligamento sempre que possível. Limitar o giro da lança. Observador exclusivo. Análise pela NR-10.`);
    if (r.dois) add('Sobrecarga em um dos guindastes', 'Subida desigual ou cabo fora da vertical transfere carga.', 'Um só comando para os dois operadores. Peça nivelada, um movimento por vez. Parar se um dos pesos indicados passar do previsto.');
    if (r.vira) add('Peça virada no ar', 'Ao girar, o peso passa quase todo para um guindaste.', 'Seguir estudo próprio do movimento. Cada guindaste foi calculado com 100% da peça. Movimento lento, com pausa a cada etapa.');
    if (tem(r, 'caixa')) add('Batida em obstáculo', 'Lança, contrapeso ou peça encosta ao girar.', `Seguir o trajeto do plano. Observador junto de ${r.mapa.obst.filter(o => o.t === 'caixa').map(o => o.rot).join(', ')}.`);
    if (tem(r, 'vala')) add('Desmoronamento de vala ou talude', 'Patola perto demais da borda.', 'Respeitar o afastamento da folha de verificações. Vistoriar a borda depois de chuva.');
    if (r.forma === 'cilindro' || r.forma === 'rodas') add('Peça se mover após apoiada', r.forma === 'rodas' ? 'Máquina com rodas destravada.' : 'Cilindro rola sobre o apoio.', r.forma === 'rodas' ? 'Freio acionado, rodas calçadas e articulação travada antes de içar e antes de soltar.' : 'Berço ou calços dos dois lados antes de aliviar o cabo.');
    add('Queda de altura', 'Subir na peça ou na carreta para amarrar.', 'Escada ou plataforma. Acima de 2 m, proteção contra queda conforme a NR-35.');
    add('Falha de comunicação', 'Sinais trocados ou rádio sem alcance.', 'Um sinaleiro identificado. Testar o rádio antes. Qualquer pessoa pode mandar parar.');
    return l;
  }

  function conferencia(d, r) {
    const l = [['Peso da peça', d.peso ? f(r.peso, 0) + ' kg' : '-'], ['Medidas da peça (C x L x A)', `${d.comprimento || '-'} x ${d.largura || '-'} x ${d.altura || '-'} m`]];
    for (const g of r.guindastes) {
      const p = 'g' + g.i + '_', q = r.dois ? `G${g.i}: ` : '', v = k => d[p + k] || '-';
      l.push([q + 'modelo e capacidade', `${v('modelo')}, ${v('nominal')} t`], ...(g.munck ? [] : [[q + 'contrapeso', v('contrapeso') + ' t']]), [q + 'abertura das patolas', `${v('bc')} x ${v('bl')} m`], ...(g.munck ? [[q + 'altura do gancho', `${f(g.gancho)} m`]] : [[q + 'comprimento da lança', v('lanca') + ' m']]), [q + 'raio máximo', f(g.rmax) + ' m'], ...(g.munck ? [] : [[q + 'passadas de cabo', v('passadas')]]), [q + 'linga e capacidade', `${v('pernas')} x ${v('lcomp')} m, ${v('lcap')} t`], [q + 'dormentes por patola', `${v('dqtd')} de ${v('dcomp')} x ${v('dlarg')} cm`], [q + 'peso indicado no teste', `até ${f(noTeste(g), 0)} kg`]);
    }
    const vl = r.guindastes.map(g => g.vlim).filter(v => v);
    l.push(['Vento na hora, em rajada', vl.length ? `até ${f(Math.min(...vl))} m/s na ponta${vento10(r) ? `; a 10 m do piso, ${f(vento10(r))}` : ''}` : '-'], ['Distância até a rede elétrica', d.rede === 'nao' ? 'não há rede' : tem(r, 'rede') && r.mapa.obst.every(o => o.t !== 'rede' || o.R) ? 'pelo menos ' + f(Math.max(...r.mapa.obst.filter(o => o.t === 'rede').map(o => o.R || 0))) + ' m' : d.rede === 'sim' ? 'definir antes de içar' : '-']);
    return l;
  }

  // Perguntas do jeito que o cliente entende. O que não está aqui usa o rótulo do formulário.
  const CLIENTE = {
    peso: 'Qual o peso da peça, em kg?', origem: 'De onde veio esse peso: plaqueta, projeto, balança ou é estimativa?', comprimento: 'Comprimento da peça, em metros', largura: 'Largura da peça, em metros', altura: 'Altura da peça, em metros',
    pega: 'A que altura da base ficam os pontos para prender a peça?', sobe: 'A peça precisa passar por cima de algo? Que altura?', saida: 'Onde a peça está agora: no piso, na carreta ou sobre uma base?', hsaida: 'Qual a altura desse apoio?', vira: 'A peça vai ser virada ou posta de pé durante o içamento?', interf: 'Tem prédio, vala, árvore ou outra coisa perto?', destino: 'Onde a peça vai ficar: no piso, na carreta ou sobre uma base?', hdest: 'Qual a altura da carreta ou da base?',
    solo: 'O terreno é de quê: concreto, asfalto, brita ou terra? Existe laudo do solo?', incl: 'O terreno é plano ou inclinado?', nr18: 'O serviço é em obra de construção civil?', outro: 'Vai ter outro guindaste, munck ou grua trabalhando no mesmo lugar?', plataf: 'A obra tem plataforma de carga e descarga em balanço?', rotina: 'Essa movimentação já faz parte da rotina, com procedimento escrito?', rede: 'Tem rede elétrica por perto? Qual a tensão e a altura dos fios?' };
  // Mensagem pronta com o que falta. grupos: [{t, itens}].
  function pedido(d, quem, grupos) {
    const oi = quem === 'cliente' ? 'Olá! Para montar o plano de içamento' : 'Olá! Para montar o plano de içamento com o guindaste';
    const extra = quem === 'cliente' ? ['foto da plaqueta da peça', 'fotos do local e do caminho até ele'] : ['tabela de carga do manual, na configuração que vai ao serviço', 'foto da plaqueta do guindaste, do moitão e das lingas'];
    return `${oi}${d.peca ? ` (${d.peca})` : ''}, preciso destes dados:\n\n` + grupos.map(g => `*${g.t}*\n` + g.itens.map(i => '- ' + i).join('\n')).join('\n\n') + `\n\n*Se puder, mande também*\n` + extra.map(i => '- ' + i).join('\n');
  }
  raiz.Campo = { noTeste, CLIENTE, sequencia, riscos, conferencia, pedido, giro };
  if (typeof module !== 'undefined') module.exports = raiz.Campo;
})(typeof window !== 'undefined' ? window : globalThis);
