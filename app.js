{
  const $ = i => document.getElementById(i), { calcular, f } = Calc, { gerar, corte, topo, iso, alcance, NOME, esc } = Folhas;
  // [chave, rótulo, unidade ou tipo, ajuda, opcional]
  const op = (o, v) => ({ o, v });
  const SN = op([['', 'Escolha'], ['nao', 'Não'], ['sim', 'Sim']]);
  // Blocos do formulário: campos do cadastro (preenchidos uma vez) e campos deste plano.
  const GERAL = [
    { t: 'Peça', tipo: 'peca', antes: [['qtd', 'Quantos guindastes?', op([['1', 'Um'], ['2', 'Dois (içamento em conjunto)']])]], cad: [
      ['peca', 'Peça ou máquina', 'txt', '', 1],
      ['forma', 'Formato para o desenho', op([['caixa', 'Caixa'], ['rodas', 'Máquina com rodas'], ['cilindro', 'Cilindro deitado']])],
      ['peso', 'Peso', 'kg'],
      ['origem', 'De onde veio o peso?', op([['', 'Escolha'], ['fabricante', 'Fabricante ou plaqueta'], ['balança', 'Balança'], ['projeto', 'Projeto'], ['estimado', 'Estimado']])],
      ['margem', 'Margem sobre o peso', '%', 'Cobre incerteza e impacto. Digite 0 se não houver.'],
      ['comprimento', 'Comprimento', 'm'],
      ['largura', 'Largura', 'm', 'Na direção da lança: de perto para longe do guindaste'],
      ['altura', 'Altura', 'm'],
      ['pega', 'Altura dos pontos de pega', 'm', 'Medida da base da peça']], aqui: [
      ['saida', 'De onde a peça sai?', op([['', 'Escolha'], ['piso', 'Do piso'], ['carreta', 'De cima da carreta'], ['base', 'De cima de base ou estrutura']])],
      ['hsaida', 'Altura desse apoio', 'm', 'Do piso até a carreta ou base'],
      ['sobe', 'Altura máxima da base da peça', 'm', 'Medida do piso, no ponto mais alto do trajeto'],
      ['vira', 'A peça vai ser virada ou posta de pé?', SN, 'Se for, cada guindaste é calculado com o peso todo', 0, 2],
      ['destino', 'Onde a peça vai ficar?', op([['', 'Escolha'], ['piso', 'No piso'], ['carreta', 'Sobre carreta'], ['base', 'Sobre base ou estrutura']])],
      ['hdest', 'Altura do apoio final', 'm', 'Do piso até a carreta ou base'],
      ['d1', 'Do centro de gravidade ao gancho 1', 'm', 'Medida na horizontal', 0, 2],
      ['d2', 'Do centro de gravidade ao gancho 2', 'm', 'Medida na horizontal', 0, 2]] },
    { t: 'Local', aqui: [
      ['nr18', 'É obra, reforma, demolição ou manutenção de edifício ou via?', SN, 'Se for, o plano segue o conteúdo da NR-18'],
      ['solotipo', 'Não tem laudo? Tipo de solo', op([['', 'Tenho laudo ou ensaio'], ...Calc.SOLOS.map(s => [s[0], `${s[1]}: ${s[2]} kg/cm²`])]), 'Só para estudo. Aterro e solo mole: peça ensaio', 1],
      ['solo', 'Resistência do solo', 'kg/cm²', 'Laudo ou ensaio. 10 t/m² são 1 kg/cm²'],
      ['incl', 'Inclinação do terreno', '%', 'Plano: 0. Desce 10 cm em 2 m: 5'],
      ['calco', 'Calço disponível por patola', 'cm', 'Só se o terreno for inclinado', 1],
      ['ventoprev', 'Vento previsto', 'num'],
      ['ventoun', 'Unidade do vento', op([['', 'm/s'], ['km/h', 'km/h']]), '', 1],
      ['ventotipo', 'Esse vento é', op([['', 'Rajada na ponta da lança'], ['media10', 'Vento médio da previsão do tempo'], ['rajada10', 'Rajada da previsão do tempo']]), 'A previsão vale a 10 m do piso; na ponta venta mais', 1],
      ['rede', 'Há rede elétrica próxima?', SN],
      ['limite', 'Limite de utilização adotado', '%', 'Usual: até 75 com dois guindastes, até 85 com um']] }];
  // Só aparecem quando a obra é de construção civil.
  const OBRA = { t: 'Obra: conteúdo da NR-18', aqui: [
    ['duracao', 'Duração prevista do uso', 'txt', 'Ex.: 1 dia, 3 semanas'],
    ['rotina', 'É movimentação de rotina?', SN],
    ['pt', 'Permissão de trabalho', 'txt', 'Obrigatória quando não é rotina'],
    ['interf', 'Há prédio, vala, árvore ou outra interferência perto?', SN, 'Se houver, marque no mapa'],
    ['desloca', 'A peça vai para outro lugar?', SN, 'Se for, marque a posição final no mapa'],
    ['outro', 'Há outro equipamento de guindar perto?', SN, 'Além dos deste plano'],
    ['outromed', 'O que evita o choque entre eles', 'txt', 'Sinaleiro coordenando ou sistema anticolisão'],
    ['plataf', 'Há plataforma de carga e descarga?', SN],
    ['platafdoc', 'Lista de verificação da plataforma', 'txt', 'Número ou nome do documento anexo'],
    ['isola', 'Como a área será isolada', 'area']] };
  const EQUIP = ['equip', 'Tipo de equipamento', op([['', 'Guindaste telescópico'], ['munck', 'Caminhão munck (guindauto)']]), '', 1];
  const DONO = new Set(['prop', 'propcnpj', 'propend', 'manut', 'ano', 'serie']);
  // O munck não tem moitão com passadas nem contrapeso; o alcance e a altura saem do diagrama dele.
  const SO_GUINDASTE = new Set(['roldanas', 'contrapeso', 'cauda', 'capperna', 'ckgm', 'lanca', 'angulo', 'passadas', 'cabo']), SO_MUNCK = new Set(['hgancho', 'bracook']);
  const NO_MUNCK = { moitao: ['Peso do gancho', 'Digite 0 se a tabela já desconta'], capmoitao: ['Capacidade do gancho'], rmax: ['Alcance máximo de trabalho'], rmin: ['Alcance mínimo de trabalho'], tabela: ['Cole a tabela do manual', 'Uma linha por alcance: alcance e capacidade. Use a tabela com as patolas como vão ficar.'], pesog: ['Peso do caminhão com o munck'], jib: ['Desconto por lança manual ou acessório'], bc: ['Base de apoio: comprimento', 'Da patola ao eixo traseiro, ou entre patolas'], fonte: ['Manual e página', 'Se vale por cima da cabine, escreva 360'] };
  const GUIN = [
    { t: 'Guindaste', tipo: 'guindaste', cad: [
      ['modelo', 'Marca e modelo', 'txt', '', 1],
      ['nominal', 'Capacidade nominal', 't'],
      ['contrapeso', 'Contrapeso', 't', 'Digite 0 se não houver'],
      ['bc', 'Base de apoio: comprimento', 'm', 'Entre centros das patolas'],
      ['bl', 'Base de apoio: largura', 'm'],
      ['jib', 'Desconto por jib ou acessório', 'kg', 'Digite 0 se não houver'],
      ['tabela', 'Cole a tabela do manual', 'tab', 'Uma linha por raio: raio e capacidade. Com várias lanças, comece com a linha: lança 11,5 17,3 21,9. Use - onde não houver capacidade.', 1],
      ['tabun', 'Unidade da tabela', op([['kg', 'kg'], ['t', 'toneladas']])],
      ['fonte', 'Manual e página', 'txt', 'Use a tabela da configuração exata'],
      ['vento', 'Vento máximo do fabricante', 'm/s'],
      ['moitao', 'Peso do moitão', 'kg', 'Bloco do gancho. Está na plaqueta dele'],
      ['capmoitao', 'Capacidade do moitão', 't'],
      ['roldanas', 'Número de roldanas do moitão', 'nº', '', 1],
      ['capperna', 'Capacidade por perna de cabo', 'kg', 'Tração máxima do guincho em uma linha'],
      ['ckgm', 'Peso do cabo', 'kg/m'],
      ['pesog', 'Peso do guindaste sem contrapeso', 'kg', 'Só para estimar a patola', 1],
      ['cauda', 'Raio de giro do contrapeso', 'm', 'Em branco: 4,5', 1],
      ['operador', 'Operador', 'txt', '', 1],
      ['serie', 'Número de série', 'txt', '', 1],
      ['ano', 'Ano de fabricação', 'txt', '', 1],
      ['prop', 'Dono ou locador: razão social', 'txt', '', 1],
      ['propcnpj', 'CNPJ do dono ou locador', 'txt', '', 1],
      ['propend', 'Endereço do dono ou locador', 'txt', '', 1],
      ['manut', 'Quem monta e faz manutenção', 'txt', 'Nome, CNPJ e endereço', 1]], aqui: [
      ['lanca', 'Comprimento da lança', 'm'],
      ['angulo', 'Ângulo da lança', 'graus', 'Em branco: calculado', 1],
      ['rmax', 'Raio máximo de trabalho', 'm', 'Do centro de giro do guindaste ao gancho'],
      ['cmax', 'Capacidade no raio máximo', 'kg', 'Em branco: lida da tabela'],
      ['rmin', 'Raio mínimo de trabalho', 'm', 'Em branco: igual ao máximo', 1],
      ['cmin', 'Capacidade no raio mínimo', 'kg', 'Em branco: lida da tabela', 1],
      ['hgancho', 'Altura máxima do gancho nesse alcance', 'm', 'Do piso. Leia no diagrama do manual'],
      ['bracook', 'No diagrama, o braço passa livre da peça?', SN],
      ['passadas', 'Passadas de cabo', 'nº', 'Linhas de cabo entre a ponta e o moitão'],
      ['cabo', 'Cabo da ponta ao moitão', 'm', 'Em branco: estimado', 1],
      ['patola', 'Carga máxima por patola', 'kg', 'Do fabricante. Em branco: estimada pelo peso', 1]] },
    { t: 'Amarração', tipo: 'linga', cad: [
      ['ltipo', 'Tipo de linga', op([['', 'Escolha'], ['Linga de corrente', 'Corrente'], ['Cinta', 'Cinta'], ['Linga de cabo de aço', 'Cabo de aço']]), '', 1],
      ['ldesc', 'Bitola ou descrição', 'txt', '', 1],
      ['lforn', 'Quem fornece os acessórios', 'txt', 'Em branco: sua empresa', 1],
      ['pernas', 'Número de pernas', 'nº'],
      ['lcomp', 'Comprimento de cada perna', 'm'],
      ['lkgm', 'Peso de cada perna', 'kg/m'],
      ['lcap', 'Capacidade do conjunto', 't', 'Da plaqueta, para o ângulo ao lado'],
      ['lang', 'Ângulo máximo com a vertical', 'graus', 'Da plaqueta, em geral 45 ou 60'],
      ['usaman', 'Usa manilhas?', op([['sim', 'Sim'], ['nao', 'Não']])],
      ['manilha', 'Capacidade de cada manilha', 't'],
      ['outros', 'Peso de manilhas, balancim e outros', 'kg', 'Digite 0 se não houver'],
      ['alte', 'Altura do balancim e das manilhas', 'm', 'Espaço que ocupam entre a peça e o gancho', 1]], aqui: [
      ['vao', 'Distância entre os pontos de pega', 'm', 'Com 4 pernas, na diagonal. Com 1 perna, digite 0']] },
    { t: 'Dormentes', tipo: 'apoio', cad: [
      ['dqtd', 'Dormentes por patola', 'nº', 'Lado a lado. Conte só a camada que toca o solo'],
      ['dcomp', 'Comprimento do dormente', 'cm'],
      ['dlarg', 'Largura do dormente', 'cm']], aqui: [] }];
  const DOC = [
    { t: 'Cliente e local', tipo: 'cliente', cad: [
      ['cliente', 'Cliente', 'txt', '', 1],
      ['local', 'Local', 'txt', '', 1],
      ['area', 'Área', 'txt', '', 1],
      ['endereco', 'Endereço completo', 'txt', '', 1]], aqui: [] },
    { t: 'Responsáveis', tipo: 'equipe', cad: [
      ['elaborador', 'Elaborado por', 'txt', '', 1],
      ['cargoelab', 'Cargo', 'txt', '', 1],
      ['aprovador', 'Responsável técnico', 'txt', '', 1],
      ['cargoaprov', 'Título profissional', 'txt', '', 1],
      ['crea', 'CREA', 'txt', '', 1]], aqui: [] },
    { t: 'Empresa', tipo: 'empresa', cad: [
      ['empresa', 'Sua empresa', 'txt', '', 1],
      ['contato', 'Endereço e contato', 'txt', '', 1]], aqui: [] },
    { t: 'Dados deste plano', aqui: [
      ['numero', 'Número do plano', 'txt', '', 1],
      ['revisao', 'Revisão', 'txt', '', 1],
      ['data', 'Data de emissão', 'data', '', 1],
      ['descricao', 'Descrição do serviço', 'txt', '', 1],
      ['art', 'Número da ART', 'txt', '', 1],
      ['obs', 'Observações', 'area', '', 1]] }];
  const hoje = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const branco = () => ({ exemplo: false, qtd: '1', forma: 'caixa', g1_tabun: 'kg', g2_tabun: 'kg', revisao: '0', data: hoje(), limite: '80', ventoun: 'km/h', ventotipo: 'media10', g1_usaman: 'sim', g2_usaman: 'sim' });
  const doExemplo = () => ({ ...Exemplo, data: hoje() });
  // Só aceita textos de chaves conhecidas, venham de arquivo ou do navegador.
  const chaves = new Set([...Faixas.chaves.map(k => 'ok_' + k), 'ok_estab', ...[1, 2].flatMap(i => ['tab', 'umalanca', 'dentro', 'carroc', 'patmin', 'dorm', 'nota'].map(k => `ok_g${i}_${k}`).concat(['patcfg', 'patapp', 'angapp', 'bracfg', 'nota'].map(k => `g${i}_${k}`))), 'logo', 'pid', 'obst', ...[1, 2].flatMap(i => [`g${i}_patref`, `g${i}_mem`, `g${i}_equip`, `g${i}_manual`]), ...Mapa.CHAVES, ...Mapa.FOTO, ...OBRA.aqui.map(c => c[0]), ...[...GERAL, ...DOC].flatMap(b => [...(b.antes || []), ...(b.cad || []), ...b.aqui].map(c => c[0]).concat(b.tipo ? 'sel_' + b.tipo : [])), ...[1, 2].flatMap(i => ['tabcfg', ...GUIN.flatMap(b => [...b.cad, ...b.aqui].map(c => c[0]).concat('sel_' + b.tipo))].map(k => 'g' + i + '_' + k))]);
  const aceita = o => { if (!o || typeof o !== 'object' || !('qtd' in o)) return null; const r = { exemplo: o.exemplo === true }; for (const k of chaves) if (typeof o[k] === 'string') r[k] = o[k]; if (r.qtd !== '2') r.qtd = '1'; return r; };
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const semOk = d => { for (const k in d) if (k.startsWith('ok_')) delete d[k]; return d; }; // quem recebe o plano confere de novo
  let D, downloads = null, timer, acao, edicao = null, comVolta = false;
  let sumir;
  const aviso = (s, desfazer) => {
    clearTimeout(sumir); $('msg').textContent = s; comVolta = !!(s && desfazer); if (!s) return;
    if (desfazer) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Desfazer'; b.onclick = () => { aviso(''); desfazer(); }; $('msg').append(b); }
    const x = document.createElement('button'); x.type = 'button'; x.textContent = 'Fechar'; x.onclick = () => aviso(''); $('msg').append(x);
    sumir = setTimeout(() => { $('msg').textContent = ''; comVolta = false; }, desfazer ? 15000 : 8000);
  };

  function campo([k, rot, tipo, aj, opc, so], pre = '') {
    const id = pre + k, v = D[id] ?? '';
    if (so === 2 && D.qtd !== '2') return '';
    const munck = pre && D[pre + 'equip'] === 'munck';
    if (pre && (munck ? SO_GUINDASTE : SO_MUNCK).has(k)) return '';
    if (munck && NO_MUNCK[k]) [rot, aj = aj] = NO_MUNCK[k];
    if (DONO.has(k) && D.nr18 === 'sim' && k !== 'serie') opc = 0;
    if (k === 'endereco' && D.nr18 === 'sim' || ['aprovador', 'crea', 'art'].includes(k) && D.nr18 === 'sim') opc = 0;
    if (k === 'pt' && D.rotina !== 'nao' || k === 'outromed' && D.outro !== 'sim' || k === 'platafdoc' && D.plataf !== 'sim') return '';
    if (k === 'manilha' && D[pre + 'usaman'] === 'nao') return '';
    // Com posição final no mapa, os dois raios saem do trajeto.
    const doMapa = /^r(max|min)$/.test(k) && Mapa.ativo(D) && D.f_x; if (doMapa) aj = 'Calculado no mapa';
    if (k === 'hdest' && (!D.destino || D.destino === 'piso') || k === 'hsaida' && (!D.saida || D.saida === 'piso')) return '';
    const un = typeof tipo === 'string' && !['txt', 'data', 'area', 'tab', 'num'].includes(tipo) ? `, ${tipo}` : '';
    const cab = `${esc(rot)}${un}${aj ? `<small>${esc(aj)}</small>` : ''}`, a = `id="${id}" data-k="${id}"${opc ? '' : ' data-r'}${doMapa ? ' readonly' : ''}`;
    const el = tipo.o ? `<select ${a}>${tipo.o.map(([x, t]) => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`
      : tipo === 'area' || tipo === 'tab' ? `<textarea ${a} rows="${tipo === 'tab' ? 6 : 3}"${tipo === 'tab' ? ' spellcheck="false" wrap="off"' : ''}>${esc(v)}</textarea>`
      : `<input ${a} value="${esc(v)}" type="${tipo === 'data' ? 'date' : 'text'}"${un || tipo === 'num' ? ' inputmode="decimal"' : ''}>`;
    return `<label class="${tipo === 'area' || tipo === 'tab' ? 'l' : ''}">${cab}${el}${un || tipo === 'num' ? `<span class="av" id="av_${id}"></span>` : ''}</label>`;
  }
  // Um "encaixe" é onde se escolhe um item do cadastro: sel_peca, g1_sel_guindaste...
  const tipoDe = z => z.replace(/^(g\d_)?sel_/, ''), preDe = z => z.match(/^g\d_/)?.[0] || '';
  const doPlano = z => Object.fromEntries(Cad.TIPOS[tipoDe(z)].campos.map(k => [k, D[preDe(z) + k] || '']));
  const mudou = (z, it) => { const d = doPlano(z); return Object.keys(d).some(k => k !== 'tabcfg' && k !== 'nota' && d[k] !== (it.dados[k] || '')); };
  let nomeando = null, tela = null, aba = 0, okAberto = false, esperaAberto = false, mapaJa = false; const achados = {};
  function barra(z) {
    const tipo = tipoDe(z), T = Cad.TIPOS[tipo], its = Cad.lista(tipo), it = Cad.item(D[z]), dif = it && mudou(z, it);
    const tem = Object.entries(doPlano(z)).some(([k, v]) => v && !['usaman', 'tabun', 'forma', 'equip', 'tabcfg', 'nota'].includes(k));
    let h = !its.length ? '' : `<label>${T.um} do cadastro<select id="${z}" data-sel="${z}"><option value="">${its.length ? 'Preencher à mão' : 'Nada cadastrado ainda'}</option>${its.map(o => `<option value="${esc(o.id)}"${it === o ? ' selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></label>`;
    if (tipo === 'linga') {
      const i = +z[1], q = tela?.guindastes[i - 1]?.carga;
      h += `<label>Corrente grau 8 pronta<select data-cor="${z}"><option value="">Escolha a bitola</option>${[1, 2, 4].map(n => { let ok = false; return `<optgroup label="${n} perna${n > 1 ? 's' : ''}">` + Sugestao.CORRENTES.map(c => { const cap = c[Math.min(n, 3)], s = q && !ok && cap * 1000 >= q; ok ||= s; return `<option value="${c[0]}:${n}">${c[0]} mm: ${f(cap, 2)} t${s ? ' (a menor que serve)' : ''}</option>`; }).join('') + '</optgroup>'; }).join('')}</select></label>`;
    }
    if (nomeando === z) return h + `<label>Nome no cadastro<input id="nome_${z}" value="${esc(T.nome(doPlano(z)))}" maxlength="120"></label><button type="button" class="p" data-ok="${z}">Salvar no cadastro</button><button type="button" data-cancela="${z}">Cancelar</button>`;
    if (dif) h += `<span class="n">Alterado só neste plano.</span><button type="button" data-atualiza="${z}">Atualizar cadastro</button>`;
    if (tem && (!it || dif)) h += `<button type="button" data-nomear="${z}">Salvar ${it ? 'como novo' : 'no cadastro'}</button>`;
    return h;
  }
  // Redesenha as barras sem tirar o foco de quem está digitando.
  function barras() {
    document.querySelectorAll('.sl[data-z]').forEach(e => { if (!e.contains(document.activeElement)) { const h = barra(e.dataset.z); if (e.innerHTML !== h && e._h !== h) { e.innerHTML = h; e._h = h; } } });
    if (!$('cad').hidden) painel();
  }
  function bloco(b, pre = '') {
    const cs = l => `<div class="c">${l.map(x => campo(x, pre)).join('')}</div>`, z = pre + 'sel_' + b.tipo;
    let h = b.antes ? cs(b.antes) : b.tipo === 'guindaste' ? `<div class="c" style="margin-bottom:14px">${campo(EQUIP, pre)}</div>` + (D[pre + 'equip'] === 'munck' ? '' : buscador(+pre[1])) : b.tipo === 'peca' ? '' : '';
    if (b.tipo === 'peca') h += pesar();
    if (b.tipo) {
      const it = Cad.item(D[z]);
      h += `<div class="sl" data-z="${z}">${barra(z)}</div><details id="d_${z}"${it ? '' : ' open'}><summary>Ver ou alterar dados</summary>${b.tipo === 'guindaste' ? cs(b.cad.filter(c => !DONO.has(c[0]))) + `<details id="dono_${pre}"${D.nr18 === 'sim' ? ' open' : ''}><summary>Dono, ano e número de série${D.nr18 === 'sim' ? '' : ' (opcional)'}</summary>${cs(b.cad.filter(c => DONO.has(c[0])))}</details>` : cs(b.cad)}${b.tipo === 'empresa' ? `<div class="c"><label>Logotipo, opcional<input type="file" id="logo" accept="image/png,image/jpeg"></label>${D.logo ? '<button type="button" id="tiralogo">Remover logotipo</button>' : ''}</div>` : ''}${b.tipo === 'guindaste' ? `<div class="c" style="margin-top:14px"><label>Foto da página da tabela, opcional<small>Sai como anexo no PDF</small><input type="file" data-manual="${pre}manual" accept="image/*"></label>${D[pre + 'manual'] ? `<button type="button" data-tiramanual="${pre}manual">Remover foto da tabela</button>` : ''}</div>` : ''}</details>`;
    }
    return h + (b.aqui.length ? (b.tipo ? '<h4>Neste içamento</h4>' : '') + cs(b.aqui) : '');
  }
  // Calculadora de peso: forma e material. O resultado entra como estimado, com margem.
  const PS = { forma: 'bloco', mat: 'aco', q: '1', m: ['', '', ''] };
  const pesoCalc = () => Sugestao.peso(PS.forma, PS.m.map((v, i) => Calc.num(v, /mm$/.test(Sugestao.FORMAS[PS.forma][1][i]))), PS.mat, Calc.num(PS.q, false) || 0);
  function pesar() {
    const F = Sugestao.FORMAS;
    return `<details id="d_peso" class="ac"><summary>Não sabe o peso? Calcule pela forma</summary><div class="c"><label>Forma<select data-ps="forma">${Object.entries(F).map(([k, v]) => `<option value="${k}"${k === PS.forma ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label>${PS.forma === 'perfil' ? '' : `<label>Material<select data-ps="mat">${Sugestao.MATERIAIS.map(([k, n]) => `<option value="${k}"${k === PS.mat ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`}${F[PS.forma][1].map((t, i) => `<label>${t}<input data-ps="${i}" inputmode="decimal" value="${esc(PS.m[i])}"></label>`).join('')}<label>Quantidade<input data-ps="q" inputmode="numeric" value="${esc(PS.q)}"></label></div><p id="ps_r"></p><button type="button" id="ps_usa">Usar este peso</button></details>`;
  }
  function mostrarPeso() { const p = pesoCalc(), e = $('ps_r'); if (!e) return; e.textContent = p ? `Peso calculado: ${f(p, p < 100 ? 1 : 0)} kg. Some à parte soldas, acessórios e o que houver dentro.` : 'Preencha as medidas para ver o peso.'; $('ps_usa').disabled = !p; }
  // Quem não sabe que guindaste usar informa o raio e recebe os que atendem.
  function buscador(i) {
    const a = achados[i], p = `g${i}_`;
    let h = `<div class="ac"><div class="li"><label>Raio que precisa, m<input id="ach_r${i}" inputmode="decimal" value="${esc(a?.r || D[p + 'rmax'] || '')}"${D.f_x ? ' readonly' : ''}></label><button type="button" data-acha="${i}">Achar guindaste que serve</button></div>`;
    if (a) h += a.falta.length ? `<p>Antes, preencha na etapa Peça: ${esc(a.falta.join(', '))}.</p>` : a.lista.length
      ? `<ul>${a.lista.slice(0, a.mais ? 30 : 5).map(g => `<li><span>${esc(g.meu ? g.nome : `${g.modelo}, ${f(g.nominal)} t`)}<small>${g.meu ? 'No seu cadastro. ' : ''}${isFinite(g.cp) ? `Contrapeso ${f(g.cp)} t, lança` : 'Lança'} ${g.lanca} m: ${f(g.uso)}% da capacidade a ${g.raio} m</small></span><button type="button" data-usa="${i}:${esc(g.id)}">Usar</button></li>`).join('')}</ul>${!a.mais && a.lista.length > 5 ? `<button type="button" class="ir" data-maisg="${i}">Ver mais ${a.lista.length - 5}</button>` : ''}<p class="n">Conta rápida com os catálogos da biblioteca. Reserva 1,5% da capacidade nominal para moitão e cabo. Sem linga informada, supõe uma com 60% da maior medida da peça. Depois de escolher, complete os dados e confira com o manual.</p>`
      : `<p>${a.perto ? `Nenhum guindaste da lista serve a ${esc(a.r)} m. Chegando a ${f(a.perto)} m da peça, ${a.quantos > 1 ? a.quantos + ' modelos servem' : 'um modelo serve'}.` : 'Nenhum guindaste da lista serve. Aproxime o guindaste, reduza a altura ou divida a carga entre dois.'}</p>`;
    return h + '</div>';
  }
  Biblioteca.forEach(Modelos.completar);
  const frota = () => { const m = Cad.lista('guindaste').map(o => ({ ...o, meu: true })), ids = new Set(m.map(o => o.id)); return [...m, ...Biblioteca.filter(b => !ids.has(b.id))]; };
  function acharGuindaste(i) {
    const r = $('ach_r' + i).value.trim(), R = Calc.num(r, false);
    if (!(R > 0 && R < 200)) { $('ach_r' + i).focus(); return aviso('Digite o raio em metros: a distância do centro do guindaste ao centro da peça.'); }
    aviso(''); achados[i] = { ...Sugestao.guindastes(Faixas.limpar(D), i, frota(), R, geo), r }; montar(); document.querySelector(`[data-acha="${i}"]`).focus({ preventScroll: true });
  }
  function usarGuindaste(i, id) {
    const antes = { ...D }, a = achados[i].lista.find(g => g.id === id), b = Biblioteca.find(x => x.id === id), z = `g${i}_sel_guindaste`, p = `g${i}_`;
    const it = Cad.item(id) || Cad.salvar('guindaste', b.nome, { ...b.dados, nota: b.nota }, b.id); if (!it) return aviso('Não consegui salvar. Libere espaço no navegador ou baixe uma cópia do cadastro.');
    passo(); aplicar(D, z, it); D[p + 'lanca'] = a.lanca;
    if (!Mapa.ativo(D)) D[p + 'rmax'] = a.raio; else if (!D.f_x) Mapa.aoRaio(D, i, Calc.num(a.raio, false));
    delete achados[i]; montar(); $('d_' + z).open = !!$('d_' + z).querySelector('.falta');
    aviso(`${it.nome}: escolhido com lança de ${a.lanca} m. Complete moitão, cabo e vento com o manual da máquina.`, () => { D = antes; montar(); });
  }
  function mostrar(n, foco) {
    const l = [...document.querySelectorAll('#form fieldset')]; aba = Math.max(0, Math.min(n, l.length - 1));
    l.forEach((s, i) => { s.hidden = i !== aba; }); document.querySelectorAll('#nav [data-aba]').forEach(b => { if (+b.dataset.aba === aba) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    document.body.classList.toggle('vazio', semPeca());
    if (foco) { $('nav').scrollIntoView({ block: 'start' }); const g = l[aba].querySelector('legend'); g.tabIndex = -1; g.focus({ preventScroll: true }); }
  }
  function montar() {
    const nomes = ['Peça', 'Local', ...(D.qtd === '2' ? ['Guindaste 1', 'Guindaste 2'] : ['Guindaste']), 'Identificação do plano'];
    let ns = 0; const sec = (t, dentro) => `<fieldset id="s${ns}"><legend>${++ns}. ${esc(t)}</legend><div>${dentro}<div class="a px">${ns > 1 ? `<button type="button" data-aba="${ns - 2}">Voltar</button>` : ''}${nomes[ns] ? `<button type="button" class="p" data-aba="${ns}">Continuar: ${nomes[ns]}</button>` : '<button type="button" class="p" data-folhas>Ver folhas e PDF</button>'}</div></div></fieldset>`;
    const abertos = new Map([...document.querySelectorAll('#form details')].map(e => [e.id, e.open]));
    $('form').innerHTML = GERAL.map(b => sec(b.t, bloco(b) + (b.t === 'Local' && D.nr18 === 'sim' ? `<h3>${OBRA.t}</h3>` + bloco(OBRA) : ''))).join('') +
      (D.qtd === '2' ? [1, 2] : [1]).map(i => sec('Guindaste' + (D.qtd === '2' ? ' ' + i : ''), GUIN.map((b, k) => (k ? `<h3>${esc(b.t)}</h3>` : '') + bloco(b, 'g' + i + '_')).join(''))).join('') +
      sec('Identificação do plano', DOC.map(b => `<h3>${esc(b.t)}</h3>` + bloco(b)).join(''));
    if (manter) document.querySelectorAll('#form details').forEach(e => { if (abertos.has(e.id)) e.open = abertos.get(e.id); });
    manter = true; mostrar(aba); mostrarPeso(); atualizar();
  }
  let manter = false;
  function escolher(z, id) {
    const antes = { ...D }, tipo = tipoDe(z), p = preDe(z), it = Cad.item(id), T = Cad.TIPOS[tipo];
    if (!it) { delete D[z]; montar(); $('d_' + z).open = true; return; }
    aplicar(D, z, it); montar(); $('d_' + z).open = !!$('d_' + z).querySelector('.falta');
    aviso(`${it.nome}: dados preenchidos.` + (tipo === 'guindaste' ? Mapa.ativo(D) ? ' O raio vem do mapa. Informe lança e passadas.' : ' Informe lança, raio e passadas deste içamento.' : ''), () => { D = antes; montar(); });
  }
  function aplicar(d, z, it) {
    const p = preDe(z), T = Cad.TIPOS[it.tipo];
    for (const k of T.campos) if (it.dados[k]) d[p + k] = it.dados[k]; else delete d[p + k];
    for (const k of T.limpa) delete d[p + k];
    // Conferências feitas para o item anterior não valem para este.
    for (const k in d) if (k.startsWith('ok_') && (p ? k.startsWith('ok_' + p) : it.tipo === 'peca')) delete d[k];
    if (it.tipo === 'peca') for (const g of ['g1_', 'g2_']) for (const k of ['patola', 'patref', 'patcfg', 'patapp', 'mem', 'vao', 'bracook', 'bracfg']) delete d[g + k];
    d[z] = it.id;
    if (it.tipo === 'guindaste') { d[p + 'tabun'] ||= 'kg'; if (it.dados.tabela) d[p + 'tabcfg'] ||= Calc.config(d, p); else delete d[p + 'tabcfg']; }
    if (it.tipo === 'linga') d[p + 'usaman'] ||= 'sim';
    if (it.tipo === 'peca') d.forma ||= 'caixa';
  }
  const ENCAIXES = ['sel_peca', 'sel_cliente', 'sel_equipe', 'sel_empresa', ...[1, 2].flatMap(i => ['guindaste', 'linga', 'apoio'].map(t => `g${i}_sel_${t}`))];
  // Plano novo já nasce com o que está marcado como "usar sempre". O segundo guindaste não repete o primeiro.
  function planoNovo() { const d = branco(); for (const z of ENCAIXES) { const it = Cad.padrao(tipoDe(z)); if (it && z !== 'g2_sel_guindaste') aplicar(d, z, it); } return d; }
  function salvarItem(z, nome, id) {
    if (D.exemplo) return aviso('Os números do exemplo são inventados e não entram no cadastro. Comece um plano novo.');
    const tipo = tipoDe(z), p = preDe(z);
    if (!nome.trim()) return aviso('Dê um nome para encontrar este item depois.');
    if (Cad.repetido(tipo, nome, id)) return aviso('Já existe um item com esse nome. Escolha outro.');
    if (tipo === 'guindaste' && D[p + 'tabela']) D[p + 'tabcfg'] ||= Calc.config(D, p);
    const it = Cad.salvar(tipo, nome, doPlano(z), id);
    if (!it) return aviso('Não consegui salvar. Libere espaço no navegador ou baixe uma cópia do cadastro.');
    D[z] = it.id;
    nomeando = null; montar(); $('d_' + z).open = !!$('d_' + z).querySelector('.falta');
    aviso(`${it.nome}: salvo no cadastro. No próximo plano é só escolher na lista.`);
  }
  function salvarPlano() {
    if (D.exemplo) return aviso('Este é o exemplo. Comece um plano novo para salvar.');
    const { logo, ...d } = D, velho = Cad.item(D.pid), igual = velho && ['numero', 'revisao'].every(k => (velho.dados[k] || '') === (D[k] || '')); if (logo && Cad.item(D.sel_empresa)?.dados.logo !== logo) d.logo = logo;
    const nome = Cad.TIPOS.plano.nome(D) || 'Plano sem número';
    const it = Cad.salvar('plano', nome, d, igual ? D.pid : undefined); // número ou revisão nova: outro plano, sem apagar o anterior
    if (!it) return aviso('Não consegui salvar o plano. Baixe o arquivo do plano.');
    D.pid = it.id; gravar('rig-plano', D); aviso(`${it.nome}: salvo em Cadastro e planos.` + (velho && !igual ? ' O anterior continua guardado.' : ''));
  }
  function abrirPlano(id, modelo) {
    const it = Cad.item(id); if (!it) return;
    trocar(modelo ? 'Um plano novo, copiado deste, vai substituir o que está na tela.' : 'O plano salvo vai substituir o que está na tela.', () => {
      const d = { ...it.dados, exemplo: false }, e = Cad.item(d.sel_empresa); if (!d.logo && e?.dados.logo) d.logo = e.dados.logo;
      // Solo, vento e rede dependem do dia e do lugar: sempre conferidos de novo.
      if (modelo) { semOk(d); for (const k of ['rotina', 'interf', 'desloca', 'numero', 'art', 'solo', 'ventoprev', 'rede', 'incl', 'calco', 'obst', 'obs', 'solotipo', 'pt', 'duracao', 'outro', 'outromed', 'plataf', 'platafdoc', 'isola', 'g1_bracook', 'g2_bracook', ...Mapa.FOTO]) delete d[k]; d.revisao = '0'; d.data = hoje(); }
      if (modelo) delete d.pid; else d.pid = it.id;
      $('cad').hidden = true; carregar(d); scrollTo(0, 0);
      aviso(modelo ? 'Plano copiado. Informe de novo número, solo, inclinação, vento, rede elétrica e obstáculos.' : 'Plano aberto.');
    });
  }
  function painel() {
    const tot = Cad.lista().length;
    $('onde').textContent = Cad.modo() === 'conta' ? 'Guardado na sua conta. Só você vê, em qualquer aparelho.' : 'Guardado só neste navegador. Baixe uma cópia para não perder ou para usar em outro aparelho.';
    const h = !tot ? '<p>Nada cadastrado ainda. Escolha um guindaste na biblioteca acima, ou preencha um plano e clique em Salvar no cadastro ao lado de cada item: guindaste, amarração, dormentes, peça, cliente, responsáveis e empresa.</p>' :
      ['plano', 'guindaste', 'linga', 'apoio', 'peca', 'cliente', 'equipe', 'empresa'].map(t => { const l = Cad.lista(t); return l.length ? `<h3>${Cad.TIPOS[t].varios}</h3><ul>${l.map(o => `<li><span>${esc(o.nome)}</span><div class="a">${t === 'plano' ? `<button type="button" data-abre="${o.id}">Abrir</button><button type="button" data-modelo="${o.id}">Usar como modelo</button>` : `<label class="ck"><input type="checkbox" id="pd_${o.id}" data-padrao="${o.id}"${o.padrao ? ' checked' : ''}>Usar sempre</label>`}<button type="button" data-apaga="${o.id}" aria-label="Apagar ${esc(o.nome)}">Apagar</button></div></li>`).join('')}</ul>` : ''; }).join('');
    if ($('itens')._h !== h) { const f = document.activeElement?.id; $('itens').innerHTML = h; $('itens')._h = h; if (f?.startsWith('pd_')) $(f)?.focus(); }
  }
  // Pedido de dados: o que falta, dito para quem tem a resposta.
  let para = 'cliente';
  function pedir() {
    if (!$('ped').open) return;
    const gs = [], dele = para === 'cliente';
    document.querySelectorAll('#form .falta').forEach(e => {
      const fs = e.closest('fieldset'), i = +fs.id.slice(1), h = [...fs.querySelectorAll('h3')].filter(h => h.compareDocumentPosition(e) & 4).pop();
      if ((i < 2) !== dele || i > 1 + (D.qtd === '2' ? 2 : 1) || /^(limite|margem|ventoprev|d[12])$|_(rmax|cmax|lanca|passadas|fonte|tabun|bracook)$|^(isola|pt|duracao)$/.test(e.id)) return;
      const t = fs.querySelector('legend').textContent.replace(/^\d+\. /, '') + (h ? `: ${h.textContent.toLowerCase()}` : ''), lb = e.closest('label'), aj = lb.querySelector('small')?.textContent;
      let g = gs.find(g => g.t === t); if (!g) gs.push(g = { t, itens: [] });
      g.itens.push(dele && Campo.CLIENTE[e.id] || lb.firstChild.textContent.trim() + (aj && !/^Digite|^Em branco/.test(aj) ? ` (${aj.charAt(0).toLowerCase() + aj.slice(1)})` : ''));
    });
    const m = gs.length ? Campo.pedido(D, para, gs) : dele ? 'Não falta nenhum dado do cliente.' : 'Não falta nenhum dado do guindaste.';
    if (document.activeElement !== $('pedt')) $('pedt').value = m; linkar();
    $('pedc').disabled = !gs.length; $('pedw').hidden = !gs.length;
    document.querySelectorAll('[data-para]').forEach(b => b.setAttribute('aria-pressed', b.dataset.para === para));
  }
  const linkar = () => { $('pedw').href = 'https://wa.me/?text=' + encodeURIComponent($('pedt').value); };
  $('ped').addEventListener('toggle', pedir); $('pedt').oninput = linkar;
  $('ped').addEventListener('click', e => { if (e.target.dataset.para) { para = e.target.dataset.para; pedir(); } });
  $('pedc').onclick = async () => { try { await navigator.clipboard.writeText($('pedt').value); aviso('Mensagem copiada.'); } catch { $('pedt').focus(); $('pedt').select(); aviso(document.execCommand('copy') ? 'Mensagem copiada.' : 'Mensagem selecionada: copie com o menu do aparelho.'); } };
  const folhasJa = () => $('folhas-t').scrollIntoView({ block: 'start' });
  $('nav').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('folhas' in b.dataset) folhasJa(); else mostrar(+b.dataset.aba); };
  $('cad').addEventListener('click', e => {
    const s = e.target.dataset;
    if (s.abre) abrirPlano(s.abre); if (s.modelo) abrirPlano(s.modelo, true);
    if (s.apaga) { const n = Cad.item(s.apaga).nome; aviso(`${n}: apagado do cadastro. Os planos já feitos não mudam.`, Cad.apagar(s.apaga)); }
  });
  $('cad').addEventListener('change', e => { const id = e.target.dataset.padrao; if (id) Cad.marcar(id, e.target.checked); });
  // Biblioteca: tabelas de fabricante prontas. Só vira item do cadastro quando a pessoa escolhe.
  const modelos = [...new Set(Biblioteca.map(b => b.dados.modelo))];
  $('bib').innerHTML = `<option value="">Escolha entre ${modelos.length} modelos</option>` + modelos.map(m => `<optgroup label="${esc(m)}">${Biblioteca.filter(b => b.dados.modelo === m).map(b => `<option value="${b.id}">${esc(m)}, ${b.dados.contrapeso ? `contrapeso ${b.dados.contrapeso} t` : 'contrapeso não informado'}</option>`).join('')}</optgroup>`).join('');
  $('bib').onchange = () => {
    const b = Biblioteca.find(x => x.id === $('bib').value);
    $('bibn').innerHTML = b ? `${esc(b.dados.fonte)}. ${esc(b.nota)} <a href="${esc(b.url)}" target="_blank" rel="noopener">Abrir o catálogo</a>` : 'Escolha o modelo e o contrapeso que vão ao serviço.';
  };
  $('bib').onchange();
  $('bibmais').onclick = () => {
    const b = Biblioteca.find(x => x.id === $('bib').value);
    if (!b) return $('bib').focus();
    if (Cad.item(b.id)) return aviso(`${b.nome}: já está no seu cadastro.`);
    if (!Cad.salvar('guindaste', b.nome, { ...b.dados, nota: b.nota }, b.id)) return aviso('Não consegui salvar. Libere espaço no navegador ou baixe uma cópia do cadastro.');
    aviso(`${b.nome}: adicionado. Confira os números com o manual da máquina que vai ao serviço.`);
  };
  $('cadastro').onclick = () => { $('cad').hidden = !$('cad').hidden; if (!$('cad').hidden) { painel(); $('cad').scrollIntoView({ block: 'start' }); } };
  $('fecha').onclick = () => { $('cad').hidden = true; };
  $('copia').onclick = () => entregar('cadastro-rigging.json', new Blob([JSON.stringify(Cad.copia(), null, 2)], { type: 'application/json' }));
  $('guardar').onclick = salvarPlano;
  let folhas = [], vista = 'mapa', geo = null;
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { vista = b.dataset.v; document.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); atualizar(); });
  $('lista').onclick = e => {
    if (e.target.dataset.conf) { const antes = { ...D }, v = JSON.parse(e.target.dataset.conf); passo(); for (const [c, x] of Object.entries(v)) if (x) D[c] = x; else delete D[c]; montar(); const l = $('lista'); l.tabIndex = -1; l.focus({ preventScroll: true }); return aviso('Valor gravado no plano.', () => { D = antes; montar(); }); }
    if (/^(o_|mapa$)/.test(e.target.dataset.ir || '')) document.querySelector('[data-v=mapa]').click();
    const k = e.target.dataset.ir, c = k && $(k); if (c) irPara(c);
  };
  const CONTAS = ['hgancho', 'bracook', 'rmax', 'rmin', 'angulo', 'cabo', 'cmax', 'cmin', 'lanca', 'patola'];
  // leve = durante o arraste: refaz contas, mapa e verificações, e deixa formulário e folhas para o fim.
  function atualizar(leve) {
    const r = Mapa.analisar(D), LC = innerWidth < 700 ? 480 : 1000; geo = r.geo; tela = r;
    if ($('rede') && $('rede') !== document.activeElement) $('rede').value = D.rede || '';
    for (const g of r.guindastes) for (const k of CONTAS) { const e = $(`g${g.i}_${k}`), v = D[e?.id] || ''; if (e && e !== document.activeElement && e.value !== v) e.value = v; }
    $('intro').textContent = D.exemplo ? 'Exemplo fictício, com dois guindastes. Clique em Apresentar para ver o içamento passo a passo, ou em Novo plano para fazer o seu.' : document.body.classList.contains('vazio') ? 'Comece pela peça. O desenho aparece quando ela tiver peso e medidas. O plano fica salvo sozinho neste navegador.' : 'Arraste os guindastes e a peça no mapa. Raio, capacidade e folgas mudam na hora.';
    if (vista === 'mapa') desenharMapa(r, LC, leve);
    else if (vista === 'iso') ver3d(r);
    else $('cena').innerHTML = `<svg viewBox="0 0 ${LC} 420" role="img" aria-label="Desenho do içamento">${{ corte, alcance }[vista](r, 0, 8, LC, 408, vista === 'alcance' ? r.d : undefined)}</svg>`;
    $('mostrar').hidden = !da3d(r); document.body.classList.toggle('em3d', vista === 'iso');
    $('mover').hidden = vista !== 'mapa'; if (vista === 'mapa') painelMapa(r, leve);
    $('ver').className = 'b ' + r.veredito;
    $('vt').textContent = { falha: 'Não executar: há critério não atendido', pendente: 'Incompleto: faltam dados', atencao: 'Há pontos de atenção a resolver', ok: 'Critérios calculados atendidos' }[r.veredito];
    $('kpi').textContent = r.guindastes.filter(g => g.pior).map(g => (r.dois ? `Guindaste ${g.i}: ` : '') + `${f(g.total, 0)} kg, ${f(g.pior)}% da capacidade`).join('  |  ') || (n => `${n} ${n > 1 ? 'itens pendentes' : 'item pendente'}`)(r.checks.filter(c => c.status === 'pendente').length);
    const ordem = { falha: 0, pendente: 1, atencao: 2, ok: 3 };
    const item = c => `<li class="${c.status}"><div><span>${esc(c.nome)}</span><b>${NOME[c.status]}</b></div><small>${semDado(c) && /^-/.test(c.valor) ? 'Falta o dado' + (c.limite === '-' ? '' : `. Critério: ${esc(c.limite)}`) : `${esc(c.valor)}${c.limite === '-' ? '. Falta o dado para comparar' : ` (${esc(c.limite)})`}`}${c.nota ? '. ' + esc(c.nota) : ''}</small>${c.conf ? `<button type="button" class="ir cf" data-conf='${esc(JSON.stringify(c.conf.v))}'>${c.conf.rot || `${c.conf.fix ? 'Corrigir' : 'Conferi no manual'}: ${c.conf.fix ? '' : 'usar '}${esc(c.conf.t)}`}</button>` : ''}${c.k && c.status !== 'ok' && $(c.k) ? `<button type="button" class="ir" data-ir="${c.k}" aria-label="Corrigir: ${esc(c.nome)}">Ir para o campo</button>` : ''}</li>`;
    // Primeiro o que falta resolver; o que já atende fica recolhido.
    const grupos = l => [0, ...r.guindastes.map(g => g.i)].map(i => { const q = l.filter(c => c.g === i); return q.length ? `<h3>${i ? 'Guindaste' + (r.dois ? ' ' + i : '') : 'Geral'}</h3><ul>${q.sort((a, b) => ordem[a.status] - ordem[b.status]).map(item).join('')}</ul>` : ''; }).join('');
    const bons = r.checks.filter(c => c.status === 'ok');
    const espera = r.checks.filter(semDado), resolver = r.checks.filter(c => c.status !== 'ok' && !espera.includes(c));
    $('lista').innerHTML = (grupos(resolver) || `<p>${espera.length ? 'Nenhum problema até aqui.' : 'Nada a resolver.'}</p>`) + (espera.length ? `<details id="espera"${esperaAberto ? ' open' : ''}><summary>${espera.length > 1 ? espera.length + ' verificações esperam' : '1 verificação espera'} dados</summary>${grupos(espera)}</details>` : '') + (bons.length ? `<details id="bons"${okAberto ? ' open' : ''}><summary>${bons.length > 1 ? bons.length + ' itens atendem' : '1 item atende'}</summary>${grupos(bons)}</details>` : '');
    if (leve) return;
    document.querySelectorAll('[data-r]').forEach(e => e.classList.toggle('falta', !e.value.trim() && !/^g\d_cmax$/.test(e.id)));
    for (const g of r.guindastes) $(`g${g.i}_cmax`).classList.toggle('falta', !g.cmax && !(g.tab && !g.rmax));
    $('nav').innerHTML = [...document.querySelectorAll('#form fieldset')].map(s => { const n = s.querySelectorAll('.falta').length; return `<button type="button" data-aba="${s.id.slice(1)}"${+s.id.slice(1) === aba ? ' aria-current="step"' : ''}>${esc(s.querySelector('legend').textContent.replace(/^\d+\. /, ''))}${n ? ` <b>${n} a preencher</b>` : ''}</button>`; }).join('') + '<button type="button" data-folhas>Folhas e PDF</button>';
    document.querySelectorAll('#form summary').forEach(s => { const n = s.parentNode.querySelectorAll('.falta').length; s.dataset.n = n ? n + ' a preencher' : ''; });
    avisar(); barras(); pedir(); revisar(r);
    folhas = gerar(D, r, fotos?.s === JSON.stringify(D) ? fotos : null);
    $('folhas').innerHTML = folhas.join(''); if (!fotos || fotos.s !== JSON.stringify(D)) preverDepois();
    if (!guardar() && !cheio) { cheio = true; aviso('O navegador está sem espaço para guardar este plano. Baixe o arquivo do plano para não perder.'); }
  }

  // Só grava quando algo mudou: outra aba aberta e parada não apaga o que esta gravou.
  let gravado = null;
  function guardar() { const s = JSON.stringify(D); if (s === gravado) return true; try { localStorage.setItem('rig-plano', s); gravado = s; return true; } catch { return false; } }
  addEventListener('pagehide', () => { if (D) guardar(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && D) guardar(); });
  let avisouAba = false; addEventListener('storage', e => { if (e.key === 'rig-plano' && !avisouAba) { avisouAba = true; aviso('Há outra aba com um plano aberto. As duas gravam no mesmo lugar. Use só uma, ou clique em Salvar plano antes.'); } });
  const semDado = c => c.status === 'pendente' && (/^-( |$)/.test(c.valor) || c.limite === '-');
  // Aviso embaixo do campo, na hora em que a pessoa digita.
  function avisar() {
    for (const e of document.querySelectorAll('#form .av')) { const k = e.id.slice(3), a = Faixas.ver(k, D), c = $(k), t = a?.t || ''; if (e.textContent !== t) e.textContent = t; e.classList.toggle('erro', a?.nivel === 'erro'); if (a?.nivel === 'erro') { c.setAttribute('aria-invalid', 'true'); c.classList.add('falta'); } else c.removeAttribute('aria-invalid'); }
  }
  // Leva ao próximo campo vazio, a partir de onde a pessoa está.
  function irPara(c) { for (let d = c.closest('details'); d; d = d.parentNode.closest('details')) d.open = true; const s = c.closest('#form fieldset'); if (s) mostrar(+s.id.slice(1)); c.scrollIntoView({ block: 'center' }); c.focus({ preventScroll: true }); }
  let ultimoCampo = null;
  $('form').addEventListener('focusin', e => { if (e.target.dataset.k) ultimoCampo = e.target.id; });
  $('prox').onclick = () => {
    clearTimeout(timer); atualizar(); const l = [...document.querySelectorAll('#form .falta')], de = $(ultimoCampo); if (!l.length) l.push(...tela.checks.filter(c => c.status === 'pendente' && c.k && $(c.k)).map(c => $(c.k))); if (!l.length) return $('folhas-t').scrollIntoView({ block: 'start' });
    irPara(l.find(e => de && e !== de && de.compareDocumentPosition(e) & 4) || l.find(e => e !== de) || l[0]);
  };
  // Revisão antes do PDF: o que impede, o que falta e o que sai em branco.
  const BRANCO = [['numero', 'número do plano'], ['cliente', 'cliente'], ['local', 'local'], ['descricao', 'descrição do serviço'], ['peca', 'nome da peça'], ['elaborador', 'quem elaborou'], ['aprovador', 'responsável técnico'], ['crea', 'CREA'], ['art', 'ART'], ['empresa', 'sua empresa'], ['g1_modelo', 'modelo do guindaste'], ['g2_modelo', 'modelo do guindaste 2']];
  function revisar(r) {
    const n = document.querySelectorAll('#form .falta').length, por = s => r.checks.filter(c => c.status === s), ruins = por('falha'), dev = por('atencao'), vagos = BRANCO.filter(([k]) => $(k) && !String(D[k] || '').trim());
    const pend = por('pendente'); $('prox').textContent = n || pend.some(c => c.k && $(c.k)) ? 'Próximo dado' : 'Ver folhas'; if (!n && pend.length) $('kpi').textContent = `${pend.length > 1 ? pend.length + ' verificações pendentes' : '1 verificação pendente'}: ${pend[0].nome.toLowerCase()}`; if (n) $('kpi').textContent = `${n} ${n > 1 ? 'dados a preencher' : 'dado a preencher'}` + (r.guindastes.some(g => g.pior) ? '  |  ' + $('kpi').textContent : '');
    const li = c => `<li><span>${esc(c.nome)}${c.g && r.dois ? ` (guindaste ${c.g})` : ''}: ${esc(semDado(c) ? 'falta o dado' : c.valor)}</span>${c.k && $(c.k) ? `<button type="button" class="ir" data-ir="${c.k}">Ir para o campo</button>` : ''}</li>`;
    const h = '<h3>Revisão antes do PDF</h3>' + (D.exemplo ? '<p>Este é o exemplo. O PDF sai marcado para não usar em campo.</p>' : ruins.length ? `<p><b>Não execute este plano.</b> ${ruins.length > 1 ? ruins.length + ' critérios não são atendidos' : 'Um critério não é atendido'}:</p><ul>${ruins.map(li).join('')}</ul>` : '')
      + (n ? `<p>${n > 1 ? `Faltam ${n} dados. O PDF sai` : 'Falta 1 dado. O PDF sai'} marcado como incompleto.</p><div class="a"><button type="button" data-rev="prox">Preencher o que falta</button></div>` : '')
      + (!n && pend.length ? `<p>O plano ainda está incompleto. ${pend.length > 1 ? 'Estas verificações esperam' : 'Esta verificação espera'} um dado:</p><ul>${pend.map(li).join('')}</ul>` : '')
      + (dev.length ? `<p>${dev.length > 1 ? dev.length + ' pontos pedem' : 'Um ponto pede'} atenção:</p><ul>${dev.map(li).join('')}</ul>` : '')
      + (!D.exemplo && vagos.length ? `<p>Sai em branco no PDF: ${vagos.map(([k, t]) => `<button type="button" class="ir" data-ir="${k}">${t}</button>`).join(', ')}.</p>` : '')
      + (!D.exemplo && !n && r.veredito === 'ok' ? '<p>Todos os critérios calculados foram atendidos. Falta a revisão e a assinatura do responsável técnico.</p>' : '');
    if ($('rev')._h !== h) { $('rev').innerHTML = h; $('rev')._h = h; }
  }
  $('rev').onclick = e => { const k = e.target.dataset.ir; if (e.target.dataset.rev) $('prox').click(); else if (k && $(k)) irPara($(k)); };
  // Plano novo começa pelo formulário. O desenho entra quando a peça tem peso e medidas.
  const semPeca = () => !D.exemplo && !mapaJa && !Mapa.ativo(D) && !['peso', 'comprimento', 'largura', 'altura'].every(k => Calc.num(D[k], k === 'peso') > 0);
  $('abremapa').onclick = () => { mapaJa = true; document.body.classList.remove('vazio'); atualizar(); $('vistas').querySelector('button').focus(); };

  // ---- Vista 3D ----
  let fotos = null, no3d = null, final3d = false, pede3d = null;
  const da3d = r => r.larg && r.alt && r.comp && r.sobe != null && r.guindastes.every(g => g.rmax && g.lanca && g.angulo && g.ponta && g.bc && g.bl);
  function ver3d(r) {
    if (!da3d(r)) { $('cena').innerHTML = `<svg viewBox="0 0 1000 420" role="img" aria-label="Desenho do içamento">${iso(r, 0, 8, 1000, 408)}</svg>`; return; }
    if (!r.mapa.fim) final3d = false;
    if (!no3d) { no3d = document.createElement('div'); no3d.id = 'v3d'; no3d.innerHTML = '<div class="a" id="v3b"></div><details><summary>Sobre este desenho</summary><p id="v3o"></p></details>'; no3d.addEventListener('click', e => {
      const s = e.target.dataset; if (s.v3) { pede3d = s.v3; ver3d(tela); } if (s.z3) Visor3d.zoom(+s.z3); if ('fim3' in s) { final3d = !final3d; ver3d(tela); }
      if ('dxf' in s) { aviso('Montando o arquivo CAD.'); setTimeout(() => entregar(nomeArq() + '.dxf', new Blob([Modelo3d.dxf(Modelo3d.montar(tela, { d: tela.d, final: final3d }))], { type: 'application/dxf' })), 30); }
    }); }
    if (no3d.parentNode !== $('cena')) $('cena').replaceChildren(no3d);
    const foco = document.activeElement?.dataset?.v3 || null;
    $('v3b').innerHTML = [['livre', 'Perspectiva'], ['lateral', 'Lateral'], ['cima', 'De cima'], ['frente', 'De frente']].map(([k, t]) => `<button type="button" data-v3="${k}">${t}</button>`).join('') + '<button type="button" data-z3=".8" aria-label="Aproximar">+</button><button type="button" data-z3="1.25" aria-label="Afastar">-</button>' + (r.mapa.fim ? `<button type="button" data-fim3 aria-pressed="${final3d}">Posição final</button>` : '') + '<button type="button" data-dxf>Baixar CAD 3D (DXF)</button>';
    if (foco) $('v3b').querySelector(`[data-v3=${foco}]`)?.focus();
    $('v3o').textContent = 'Arraste para girar. Clique no desenho para usar a roda ou dois dedos e aproximar. ' + Folhas.origem(D, r);
    const v = pede3d; pede3d = null;
    Visor3d.mostrar(no3d, r, r.d, { vista: v, final: final3d, vale: () => vista === 'iso' }).then(() => { if (tela === r) $('v3o').textContent = 'Arraste para girar. Clique no desenho para usar a roda ou dois dedos e aproximar. ' + Folhas.origem(D, r) + ' ' + Folhas.creditos(r, D); }).catch(e => { console.error(e); vista === 'iso' && ($('cena').innerHTML = `<svg viewBox="0 0 1000 420" role="img" aria-label="Desenho do içamento">${iso(r, 0, 8, 1000, 408)}</svg>`); });
  }
  // Prévia com o desenho definitivo: só quando as folhas estão à vista e a pessoa parou de mexer.
  let previa = null, aVista = false, semTraco = false;
  function preverDepois() { clearTimeout(previa); if (!aVista || semTraco) return; previa = setTimeout(async () => { if (Apresentar.aberto()) return; const s = JSON.stringify(D), t0 = performance.now(), im = await fazerFotos();
    // Aparelho lento: a prévia deixa de se refazer sozinha. O PDF continua saindo com o desenho em traço.
    if (performance.now() - t0 > 2500) { semTraco = true; $('exp').textContent = 'O PDF sai com estas folhas. Neste aparelho, o desenho em traço entra só ao baixar. Quem assina é o responsável técnico habilitado.'; } if (!im) { semTraco = da3d(tela); return; } if (s === JSON.stringify(D)) { folhas = gerar(D, tela, im); $('folhas').innerHTML = folhas.join(''); } }, 900); }
  if ('IntersectionObserver' in window) new IntersectionObserver(l => { aVista = l.at(-1).isIntersecting; if (aVista && tela && fotos?.s !== JSON.stringify(D)) preverDepois(); }).observe($('folhas'));
  // Imagens do modelo para o PDF. Se o aparelho não tiver 3D, as folhas saem com o desenho simples.
  async function fazerFotos() {
    const s = JSON.stringify(D), r = tela; if (!da3d(r)) return null; if (fotos?.s === s) return fotos;
    try {
      // 3 pontos de imagem por ponto do papel, na proporção exata de cada quadro da folha.
      const K = 3, tres = [{ w: 1167, h: 797, tipo: 'cima', margem: [.11, .07, .1, .07] }, { w: 1167, h: 801, tipo: 'corte', foco: /^(?!OBSTACULOS)/, margem: [.14, .1, .06, .1] }, { w: 1167, h: 1604, tipo: 'iso', margem: [.07, .05, .05, .05] }], n = r.guindastes.length;
      const ini = await Visor3d.traco(r, r.d, false, [...tres, ...r.guindastes.map((g, k) => ({ w: 1167, h: Math.round((n > 1 ? k ? 251 : 249.1 : 500.1) * K), tipo: g.pernas !== 1 && Calc.pegas(g, r.larg, r.comp).every(p => !p[0]) ? 'lado' : 'frente', so: new RegExp(`^(PECA|LINGAS_${g.i}|CABO_${g.i})$`), foco: new RegExp(`^(PECA|LINGAS_${g.i})$`), margem: [.2, .06, .05, .06] }))]);
      fotos = { s, ini: ini.slice(0, 3), amarra: ini.slice(3), fim: r.hdest > 0 || r.mapa.fim ? await Visor3d.traco(r, r.d, true, tres) : null, livre: await Visor3d.foto(r, r.d, 2100, 1190) };
    } catch (e) { console.error(e); fotos = null; }
    if (vista === 'iso') ver3d(tela); return fotos;
  }

  // ---- Mapa: arrastar guindastes e peça ----
  let cheio = false, win = null, arr = null, feitos = [];
  const passo = () => { feitos.push(JSON.stringify(D)); if (feitos.length > 50) feitos.shift(); };
  const ALVOS = { p: 'Peça', f: 'Posição final da peça', g1: 'Guindaste 1', g2: 'Guindaste 2' };
  function desenharMapa(r, LC, leve) {
    if (!leve || !win || win.LC !== LC) win = { LC, ...Desenhos.janela(r, 0, 0, LC, 420, 4, false) };
    const des = topo(r, 0, 0, LC, 420, { mapa: win, t: LC < 700 ? 15 : 12, sim: sim == null ? null : r.mapa.poses[sim] });
    // Durante o arraste só o desenho muda: trocar a área tocada interromperia o gesto no celular.
    if (leve && $('mapa-d')) { $('mapa-d').innerHTML = des; return; }
    const m = r.mapa, pj = l => l.map(p => [win.ox + p[0] * win.e, win.oy + p[1] * win.e].join()).join(' '), foco = document.activeElement?.id;
    const nome = k => k[0] === 'o' ? m.obst[k.slice(1)].rot : k[0] === 'v' ? `Ponto ${+k.slice(1) + 1} do trajeto` : ALVOS[k];
    const alvo = (k, l) => `<polygon id="alvo-${k}" data-m="${k}" points="${pj(l)}" tabindex="0" role="button" aria-label="${esc(nome(k))}: arraste ou use as setas" fill="transparent" stroke="transparent" stroke-width="16"/>`;
    $('cena').innerHTML = `<svg id="mapa" viewBox="0 0 ${LC} 420" role="group" aria-label="Mapa visto de cima, em escala"><g id="mapa-f" opacity=".85">${r.mapa.foto ? Desenhos.imagem(r.mapa.foto, win) : ''}</g><g id="mapa-d">${des}</g>${m.obst.map(o => alvo('o' + o.i, o.base)).join('') + (m.fim ? alvo('f', m.peca(m.fim)) : '') + alvo('p', m.peca(m.ini)) + m.g.map(g => alvo('g' + g.i, g.base)).join('') + m.via.map(([x, y], i) => { const q = 12 / win.e; return alvo('v' + i, [[x - q, y - q], [x + q, y - q], [x + q, y + q], [x - q, y + q]]); }).join('')}<g id="mapa-m" pointer-events="none"></g></svg>`;
    desenharMedida();
    if (foco?.startsWith('alvo-')) $(foco)?.focus({ preventScroll: true });
  }
  const aqui = e => { const s = $('mapa'), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [(p.x - win.ox) / win.e, (p.y - win.oy) / win.e]; };
  // Medir: dois toques no mapa. Com foto, a distância real entre eles acerta a escala da imagem.
  let medida = null, movefoto = false;
  function desenharMedida() {
    const g = $('mapa-m'); if (!g) return; const { T, L, C, R } = Desenhos, p = (medida || []).map(([x, y]) => [win.ox + x * win.e, win.oy + y * win.e]), t = win.LC < 700 ? 15 : 12;
    let s = p.length > 1 ? L(...p[0], ...p[1], { c: '#fff', w: 5 }) + L(...p[0], ...p[1], { c: '#1f6feb', w: 2.5 }) : '';
    for (const q of p) s += C(...q, 5, { f: '#1f6feb', c: '#fff', w: 1.5 });
    if (p.length > 1) { const x = (p[0][0] + p[1][0]) / 2, y = (p[0][1] + p[1][1]) / 2 - 12, tx = f(distMedida(), 1) + ' m', l = tx.length * t * .6 + 12; s += R(x - l / 2, y - t, l, t * 1.5, { f: '#fff', c: '#1f6feb', w: 1 }) + T(x, y + t * .1, tx, { a: 'middle', b: 1, t }); }
    g.innerHTML = s;
  }
  const distMedida = () => Math.hypot(medida[1][0] - medida[0][0], medida[1][1] - medida[0][1]);
  // Reduz a foto e grava como JPEG: cabe no navegador, no arquivo e no PDF.
  async function jpeg(arq, max, q) {
    const im = await createImageBitmap(arq), z = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * z)); c.height = Math.max(1, Math.round(im.height * z));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/jpeg', q), p: c.height / c.width };
  }
  // Leva um item para (x, y). Perto de um raio inteiro ou meio, encaixa nele: a tabela anda nesses passos.
  function levar(k, x, y, ima) {
    x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10;
    Mapa.por(D, k, x, y);
    if (!ima || k[0] !== 'g') return;
    const m = Mapa.layout(D), g = m.g[k[1] - 1], [hx, hy] = m.gancho(m.ini, k[1] - 1), R = Math.hypot(hx - g.x, hy - g.y), q = Math.round(R * 2) / 2;
    if (q > 0 && Math.abs(R - q) < .18) Mapa.aoRaio(D, g.i, q);
  }
  $('cena').addEventListener('pointerdown', e => {
    if (vista === 'mapa' && medida && !e.button && $('mapa')?.contains(e.target)) {
      e.preventDefault(); if (medida.length > 1) medida = []; medida.push(aqui(e)); desenharMedida(); painelMapa(tela); return;
    }
    if (movefoto && tela?.mapa.foto && !e.button && !e.target.dataset?.m && $('mapa')?.contains(e.target)) {
      const [x, y] = aqui(e); passo(); arr = { foto: 1, id: e.pointerId, dx: tela.mapa.foto.x - x, dy: tela.mapa.foto.y - y, andou: true }; $('cena').setPointerCapture(e.pointerId); e.preventDefault(); return;
    }
    const k = e.target.dataset?.m; if (!k || e.button || arr) return;
    // No toque, o primeiro toque seleciona e o segundo arrasta. Assim, rolar a página por cima do mapa não move nada.
    if (e.pointerType === 'touch' && document.activeElement !== e.target) return;
    const o = Mapa.onde(D, k), [x, y] = aqui(e);
    arr = { k, id: e.pointerId, dx: o.x - x, dy: o.y - y, x0: e.clientX, y0: e.clientY, andou: false, toque: e.pointerType === 'touch', raios: tela.guindastes.map(g => g.rmax) };
    $('cena').setPointerCapture(e.pointerId); e.target.focus({ preventScroll: true }); e.preventDefault();
  });
  $('cena').addEventListener('pointermove', e => {
    if (!arr || e.pointerId !== arr.id) return;
    if (arr.foto) { const [x, y] = aqui(e); D.foto_x = Mapa.txt(x + arr.dx); D.foto_y = Mapa.txt(y + arr.dy); const im = $('mapa-f').firstElementChild, ft = Mapa.layout(D).foto; if (im && ft) { im.setAttribute('x', win.ox + (ft.x - ft.w / 2) * win.e); im.setAttribute('y', win.oy + (ft.y - ft.h / 2) * win.e); } return; }
    if (!arr.andou) { if (Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 4) return; passo(); Mapa.fixar(D); arr.andou = true; }
    const [x, y] = aqui(e), lim = (v, o, t) => Math.min((t - 6 - o) / win.e, Math.max((6 - o) / win.e, v));
    levar(arr.k, lim(x + arr.dx, win.ox, win.LC), lim(y + arr.dy, win.oy, 420), true);
    arr.f ||= requestAnimationFrame(() => { if (arr) { arr.f = 0; atualizar(true); } });
  });
  const largar = e => { if (!arr || e.pointerId !== arr.id) return; const a = arr; arr = null; if (a.andou) { cancelAnimationFrame(a.f); clearTimeout(timer); atualizar(); if (a.toque) { const rs = tela.guindastes.map((g, i) => g.rmax !== a.raios[i] ? `${tela.dois ? `guindaste ${g.i}: ` : ''}raio ${f(a.raios[i])} para ${f(g.rmax)} m` : '').filter(Boolean).join('; '); aviso(`Movido no mapa${rs ? ': ' + rs : ''}.`, () => { if (feitos.length) { D = JSON.parse(feitos.pop()); montar(); } }); } } };
  $('cena').addEventListener('click', e => { const k = e.target.dataset?.m; if (k && document.activeElement !== e.target) { e.target.focus({ preventScroll: true }); if (matchMedia('(pointer:coarse)').matches) aviso('Selecionado. Agora arraste para mover.'); } });
  $('cena').addEventListener('pointerup', largar); $('cena').addEventListener('pointercancel', largar);
  // Arrastar ou medir no mapa não pode selecionar o texto da página.
  $('cena').addEventListener('mousedown', e => { if ((medida || movefoto) && $('mapa')?.contains(e.target)) { e.preventDefault(); document.activeElement?.blur?.(); } });
  // Sem isto o celular rola a página em vez de arrastar.
  $('cena').addEventListener('touchstart', e => { if (e.target.dataset?.m && document.activeElement === e.target || medida || movefoto) e.preventDefault(); }, { passive: false });
  $('cena').addEventListener('keydown', e => {
    const k = e.target.dataset?.m, v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k || !v) return;
    e.preventDefault(); if (!e.repeat) passo(); Mapa.fixar(D);
    const z = e.shiftKey ? 1 : .1, o = Mapa.onde(D, k); levar(k, o.x + v[0] * z, o.y + v[1] * z);
    atualizar(true); clearTimeout(timer); timer = setTimeout(() => atualizar(), 300);
  });

  // Controles do mapa. O HTML só é refeito quando muda a estrutura; fora isso, só os valores.
  function lancasDe(r, i, leve) {
    const p = `g${i}_`, ls = Calc.lancas(D[p + 'tabela']); if (!ls.length || leve) return null;
    return ls.map(l => {
      const v = String(l).replace('.', ','), atual = Calc.num(D[p + 'lanca'], false) === l, d = atual ? D : { ...D, [p + 'lanca']: v };
      if (!atual) for (const c of ['angulo', 'cabo', 'cmax', 'cmin']) delete d[p + c];
      const g = calcular(Faixas.limpar(d), geo).guindastes[i - 1];
      const nota = !g.rmax ? '' : !g.cmax || !g.cmin ? 'fora da tabela' : g.folgaAlt < 0 ? 'baixa demais' : g.folgaLanca < 0 ? 'encosta na peça' : g.pior ? f(g.pior) + '% da capacidade' : f(g.cmax, 0) + ' kg de capacidade';
      return [v, `${f(l, 2)} m${nota ? ': ' + nota : ''}`, atual];
    });
  }
  // Tensão: menor distância da OSHA 1926.1408, tabela A, arredondada para cima.
  const KV = [['', 'Escolha'], ['3,1', 'Até 50 kV'], ['4,6', 'De 50 a 200 kV'], ['6,1', 'De 200 a 350 kV'], ['7,7', 'De 350 a 500 kV'], ['10,7', 'De 500 a 750 kV']];
  let sim = null;
  function cartao(o) {
    const cp = (k, rot, un = 'm') => `<label>${rot}${un ? ', ' + un : ''}<input id="o_${o.i}_${k}" data-ob="${o.i}:${k}"${un ? ' inputmode="decimal"' : ' maxlength="40"'}></label>`;
    return `<li><div class="c">${cp('nome', 'Nome', '')}${o.t === 'rede' ? cp('c', 'Comprimento') + cp('h', 'Altura do cabo mais baixo') + `<label>Tensão da rede<select id="o_${o.i}_kv" data-ob="${o.i}:kv">${KV.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>` + cp('req', 'Distância mínima') : cp('w', 'Largura') + cp('c', 'Comprimento') + cp('h', o.t === 'vala' ? 'Profundidade' : 'Altura')}<label>Girar<input type="range" id="o_${o.i}_a" data-ob="${o.i}:a" min="0" max="355" step="5"></label><button type="button" data-tira="${o.i}">Tirar</button></div></li>`;
  }
  function painelMapa(r, leve) {
    const m = r.mapa, chave = [D.qtd, !!m.foto, movefoto, medida ? medida.length : '-', ...r.guindastes.map(g => g.munck), !!m.fim, m.via.length > 0, m.obst.map(o => o.t), ...r.guindastes.map(g => Calc.lancas(D[`g${g.i}_tabela`]).join())].join('|'), giro = a => String(Math.round((a * 180 / Math.PI % 360 + 360) % 360));
    const gira = (id, rot) => `<label>${rot}<input type="range" id="${id}" data-giro="${id.slice(2)}" min="0" max="360" step="5"></label>`;
    if ($('mover')._k !== chave) {
      $('mover')._k = chave;
      $('mover').innerHTML = '<p class="leg">Círculo branco: onde o gancho pode ficar dentro do limite. Tracejado: raio atual.</p>' + r.guindastes.map(g => `<fieldset class="mg"><legend>${r.dois ? 'Guindaste ' + g.i : 'Guindaste'}</legend><p id="m_res${g.i}"></p><div class="c">
        <label>${m.fim ? 'Raio máximo' : 'Raio'}, m<input id="m_raio${g.i}" data-raio="${g.i}" inputmode="decimal"${m.fim ? ' readonly' : ''}></label>
        ${g.munck ? `<label>Altura do gancho, m<input id="m_hg${g.i}" data-hg="${g.i}" inputmode="decimal"></label>` : `<label>Lança, m${Calc.lancas(D[`g${g.i}_tabela`]).length ? `<select id="m_lanca${g.i}" data-lanca="${g.i}"></select>` : `<input id="m_lanca${g.i}" data-lanca="${g.i}" inputmode="decimal">`}</label>`}
        ${gira('m_g' + g.i, 'Girar a base')}</div></fieldset>`).join('') +
        `<fieldset class="mg"><legend>Peça</legend><p>${m.fim ? 'A linha pontilhada é o trajeto. Adicione pontos e arraste para desviar.' : 'Marque a posição final se a peça for para outro lugar.'}</p><div class="c">${gira('m_p', m.fim ? 'Girar no início' : 'Girar a peça')}${m.fim ? gira('m_f', 'Girar no final') + '<label>Percorrer o trajeto<input type="range" id="m_sim" min="0" step="1"></label>' : ''}</div>${m.fim ? '<p id="m_simt" class="st"></p><button type="button" data-toca style="margin-bottom:12px">Reproduzir o trajeto</button>' : ''}<div class="a"><button type="button" data-fim>${m.fim ? 'Tirar posição final' : 'Marcar posição final'}</button>${m.fim ? `<button type="button" data-mais>Adicionar ponto</button>${m.via.length ? '<button type="button" data-menos>Tirar ponto</button>' : ''}` : ''}<button type="button" data-volta>Desfazer</button><button type="button" data-alinha>Alinhar de novo</button></div></fieldset>
        <fieldset class="mg ob"><legend>Foto do local e medidas</legend><p>${medida ? medida.length > 1 ? 'Toque de novo no mapa para medir outra distância.' : medida.length ? 'Agora toque no segundo ponto.' : 'Toque em dois pontos do mapa.' : m.foto ? movefoto ? 'Arraste o fundo do mapa para encaixar a foto.' : 'Para acertar a escala, meça algo de tamanho conhecido, como a base de um prédio ou uma vaga.' : 'Ponha uma foto de drone, imagem de satélite ou planta atrás do mapa, sempre vista de cima.'}</p><div class="a"><label class="bt" for="m_foto">${m.foto ? 'Trocar foto' : 'Pôr foto do local'}</label><input type="file" id="m_foto" class="so" accept="image/*"><button type="button" data-medir aria-pressed="${!!medida}">${medida ? 'Parar de medir' : 'Medir no mapa'}</button>${m.foto ? `<button type="button" data-movefoto aria-pressed="${movefoto}">${movefoto ? 'Foto no lugar' : 'Mover foto'}</button><button type="button" data-tirafoto>Tirar foto</button>` : ''}</div>${medida?.length > 1 && m.foto ? '<div class="a esc"><label>Distância real entre os pontos, m<input id="m_real" inputmode="decimal"></label><button type="button" data-escala>Acertar escala da foto</button></div>' : ''}</fieldset>
        <details class="mg ob"${m.obst.length ? ' open' : ''}><summary>O que há em volta: prédios, rede elétrica, valas</summary><p>Marque o que pode atrapalhar. A ferramenta mede a distância até a lança, o contrapeso, as patolas e a peça.</p><div class="a"><button type="button" data-poe="caixa">Prédio ou obstáculo</button><button type="button" data-poe="rede">Rede elétrica</button><button type="button" data-poe="vala">Vala ou talude</button></div>${m.obst.length ? `<ul>${m.obst.map(cartao).join('')}</ul>` : ''}${m.obst.some(o => o.t === 'rede') ? '<p>A distância sugerida pela tensão vem da norma americana <a href="https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XVII/part-1926/subpart-CC/section-1926.1408" target="_blank" rel="noopener">OSHA 1926.1408</a>. Se a concessionária, a NR-10 ou a empresa exigir mais, digite o valor maior.</p>' : ''}</details>`;
    }
    const por = (id, v) => { const e = $(id); if (e && e !== document.activeElement && e.value !== v) e.value = v; };
    for (const g of r.guindastes) {
      const falta = [!g.rmax && 'raio', !g.lanca && (g.munck ? 'linga e subida' : 'lança'), !g.tab && !g.cmax && 'tabela de carga', !r.peso && 'peso da peça'].filter(Boolean);
      const tx = g.cmax && g.total ? `${f(g.pior)}% usado: ${f(g.total, 0)} de ${f(g.cmax, 0)} kg.` : g.tab?.erro ? g.tab.erro : falta.length ? `Falta informar: ${falta.join(', ')}.` : g.tab && !g.cmax ? 'Fora do alcance da tabela.' : `Capacidade: ${f(g.cmax, 0)} kg. Complete os dados abaixo.`;
      const ate = !g.rPermitido || !r.limite ? '' : ` ${g.munck ? 'Com esta carga' : 'Com esta lança'}, o limite de ${f(r.limite)}% vai até ${f(g.rPermitido)} m.`;
      $('m_res' + g.i).textContent = tx + ate; $('m_res' + g.i).className = g.pior > r.limite || g.tab && g.rmax && !g.cmax ? 'mal' : '';
      if (g.munck) { por('m_hg' + g.i, D[`g${g.i}_hgancho`] || ''); por('m_raio' + g.i, D[`g${g.i}_rmax`] || ''); por('m_g' + g.i, giro(m.g[g.i - 1].a)); continue; }
      const ls = lancasDe(r, g.i, leve), sel = $('m_lanca' + g.i);
      if (ls && sel !== document.activeElement) sel.innerHTML = (ls.some(l => l[2]) ? '' : '<option value="">Escolha</option>') + ls.map(([v, n, a]) => `<option value="${v}"${a ? ' selected' : ''}>${esc(n)}</option>`).join('');
      else if (sel.tagName === 'INPUT') por(sel.id, D[`g${g.i}_lanca`] || '');
      por('m_raio' + g.i, D[`g${g.i}_rmax`] || ''); por('m_g' + g.i, giro(m.g[g.i - 1].a));
    }
    m.obst.forEach(o => { for (const k of ['nome', 'w', 'c', 'h', 'req', 'kv']) por(`o_${o.i}_${k}`, o[k]); por(`o_${o.i}_a`, String(Math.round(o.a * 180 / Math.PI))); });
    if (m.fim) {
      const u = m.poses.length - 1, i = Math.min(sim ?? 0, u), e = $('m_sim'); e.max = u; por('m_sim', String(i));
      $('m_simt').textContent = `${i ? i === u ? 'No final' : Math.round(i / u * 100) + '% do trajeto' : 'No início'}: ` + r.guindastes.map((g, k) => {
        const [x, y] = m.gancho(m.poses[i], k), R = Math.ceil((Math.hypot(x - m.g[k].x, y - m.g[k].y) - .002) * 10) / 10, c = g.tab?.busca?.(R);
        return `${r.dois ? `guindaste ${g.i}, ` : ''}raio ${f(R)} m${c && g.total ? `, ${f(g.total / c * 100)}%` : g.tab?.pts ? ', fora da tabela' : ''}`;
      }).join('; ') + '.';
    } else sim = null;
    por('m_p', giro(m.ini.a)); if (m.fim) por('m_f', giro(m.fim.a));
    $('mover').querySelector('[data-volta]').disabled = !feitos.length;
  }
  let girando = null, tocando = 0;
  function tocar() {
    const b = $('mover').querySelector('[data-toca]'); if (tocando) { cancelAnimationFrame(tocando); tocando = 0; b.textContent = 'Reproduzir o trajeto'; return; }
    const n = Mapa.layout(D).poses.length - 1, dur = Math.min(12000, Math.max(4000, n * 70)), t0 = performance.now(); b.textContent = 'Parar';
    const q = t => { const x = Math.min(1, (t - t0) / dur), bt = $('mover').querySelector('[data-toca]'); if (!bt || vista !== 'mapa' || arr) { tocando = 0; if (bt) bt.textContent = 'Reproduzir o trajeto'; return; } sim = Math.round(x * n); atualizar(true); if (x < 1) tocando = requestAnimationFrame(q); else { tocando = 0; bt.textContent = 'Reproduzir o trajeto'; } };
    tocando = requestAnimationFrame(q);
  }
  const mudaObst = (i, o) => { const l = Mapa.obstaculos(D); if (o) Object.assign(l[i], o); else l.splice(i, 1); if (l.length) D.obst = JSON.stringify(l); else delete D.obst; };
  // Lugar vazio do mapa para nascer um obstáculo: perto do canto, dentro da vista.
  const canto = (n, tipo) => { const W = win.LC / win.e, H = 420 / win.e; return [W * (tipo === 'rede' ? .5 : .1 + .2 * (n % 5)) - win.ox / win.e, H * { rede: .04, caixa: .16, vala: .92 }[tipo] - win.oy / win.e].map(v => Math.round(v)); };
  // Rolar a página com o dedo em cima de um controle deslizante não pode mudar o plano: o valor volta.
  let toque = null;
  $('mover').addEventListener('pointerdown', e => { toque = e.pointerType === 'touch' && e.target.type === 'range' ? { e: e.target, v: e.target.value, n: feitos.length } : null; });
  $('mover').addEventListener('pointercancel', () => { const t = toque; toque = null; if (!t) return; t.e.value = t.v; girando = null; if (t.e.id === 'm_sim') { sim = +t.v; return atualizar(true); } if (feitos.length > t.n) { D = JSON.parse(feitos.pop()); atualizar(); } });
  $('mover').addEventListener('input', e => {
    if (e.target.id === 'm_sim') { sim = +e.target.value; return atualizar(true); }
    const ob = e.target.type === 'range' && e.target.dataset.ob;
    if (ob) { if (girando !== ob) { passo(); girando = ob; } mudaObst(+ob.split(':')[0], { a: +e.target.value }); return atualizar(true); }
    const k = e.target.dataset.giro; if (!k) return;
    if (girando !== k) { passo(); girando = k; }
    Mapa.fixar(D); D[k + '_giro'] = String(e.target.value % 360); atualizar(true);
  });
  $('mover').addEventListener('change', e => {
    const s = e.target.dataset, v = e.target.value.trim();
    if (s.giro) { girando = null; return atualizar(); }
    if (s.ob) {
      const [i, k] = s.ob.split(':'); if (k === 'a') { girando = null; return atualizar(); }
      if (!['nome', 'kv'].includes(k) && v && !(Calc.num(v, false) > 0 && Calc.num(v, false) <= 300)) { e.target.value = Mapa.obstaculos(D)[i][k]; return aviso('Digite a medida em metros, como 8,5.'); }
      passo(); mudaObst(+i, k === 'kv' ? { kv: v, req: v } : { [k]: v }); return atualizar();
    }
    if (s.raio) {
      const R = Calc.num(v, false); if (!(R > 0 && R < 200)) { e.target.value = D[`g${s.raio}_rmax`] || ''; return aviso('Digite o raio em metros, como 8,5.'); }
      passo(); Mapa.fixar(D); Mapa.aoRaio(D, +s.raio, R); atualizar(); e.target.value = D[`g${s.raio}_rmax`];
    }
    if (e.target.id === 'm_foto' && e.target.files[0]) {
      const a = e.target.files[0]; aviso('Preparando a foto.');
      return jpeg(a, 1400, .6).then(({ url, p }) => { passo(); const w = win.LC / win.e, c = [(win.LC / 2 - win.ox) / win.e, (210 - win.oy) / win.e]; Object.assign(D, { foto: url, foto_p: String(+p.toFixed(5)), foto_w: Mapa.txt(Math.min(w, 420 / win.e / p)), foto_x: Mapa.txt(c[0]), foto_y: Mapa.txt(c[1]) }); medida = []; movefoto = false; atualizar(); aviso('Foto no mapa. Agora toque em dois pontos de distância conhecida para acertar a escala.'); }).catch(() => aviso('Não consegui ler essa imagem. Use JPEG ou PNG.'));
    }
    if (s.hg) { passo(); D[`g${s.hg}_hgancho`] = v; return atualizar(); }
    if (s.lanca) { passo(); Mapa.mudar(D, +s.lanca, () => { D[`g${s.lanca}_lanca`] = v; }); const id = e.target.id; e.target.blur(); atualizar(); $(id)?.focus({ preventScroll: true }); }
  });
  $('mover').addEventListener('click', e => {
    const s = e.target.dataset;
    if ('volta' in s && feitos.length) { D = JSON.parse(feitos.pop()); montar(); }
    if ('fim' in s) {
      passo(); Mapa.fixar(D);
      if (D.f_x) { for (const k of ['f_x', 'f_y', 'f_giro', 'via', 'g1_rmin', 'g2_rmin']) delete D[k]; }
      else { const m = Mapa.layout(D), a = m.ini.a, d = m.c + 1.5; D.f_x = Mapa.txt(m.ini.x - Math.sin(a) * d); D.f_y = Mapa.txt(m.ini.y + Math.cos(a) * d); }
      montar(); $('mover').querySelector('[data-fim]').focus();
    }
    if ('toca' in s) tocar();
    if ('medir' in s) { medida = medida ? null : []; movefoto = false; desenharMedida(); painelMapa(tela); $('mover').querySelector('[data-medir]').focus(); }
    if ('movefoto' in s) { movefoto = !movefoto; medida = null; desenharMedida(); painelMapa(tela); $('mover').querySelector('[data-movefoto]').focus(); }
    if ('tirafoto' in s) { passo(); for (const k of Mapa.FOTO) delete D[k]; movefoto = false; medida = null; atualizar(); }
    if ('escala' in s) {
      const real = Calc.num($('m_real').value, false), k = real / distMedida(), ft = Mapa.layout(D).foto; if (!(real > 0) || !isFinite(k) || !ft) return aviso('Digite a distância real em metros, como 12,5.');
      if (ft.w * k > 500 || ft.w * k < 2) return aviso('Com essa medida a foto teria menos de 2 m ou mais de 500 m de largura. Confira os dois pontos.');
      passo(); const [x, y] = medida[0]; D.foto_w = Mapa.txt(ft.w * k); D.foto_x = Mapa.txt(x + (ft.x - x) * k); D.foto_y = Mapa.txt(y + (ft.y - y) * k); medida = null; movefoto = true; atualizar(); aviso('Escala acertada. Arraste o fundo do mapa para encaixar a foto.');
    }
    if ('mais' in s) {
      const l = Mapa.via(D); if (l.length > 5) return aviso('O trajeto aceita até 6 pontos.');
      passo(); const p = Mapa.layout(D).poses, q = p[Mapa.layout(D).ultimo]; l.push([+q.x.toFixed(1), +q.y.toFixed(1)]); D.via = JSON.stringify(l); atualizar(); $('mover').querySelector('[data-mais]').focus(); aviso('Arraste o ponto numerado para mudar o caminho.');
    }
    if ('menos' in s) { passo(); D.via = JSON.stringify(Mapa.via(D).slice(0, -1)); atualizar(); }
    if (s.poe) {
      const l = Mapa.obstaculos(D); if (l.length > 11) return aviso('O mapa aceita até 12 itens.');
      passo(); Mapa.fixar(D); const [x, y] = canto(l.length, s.poe), m = { caixa: { w: '3', c: '3', h: '4' }, rede: { c: '30', h: '', a: 90 }, vala: { w: '2', c: '6', h: '1' } }[s.poe];
      l.push({ t: s.poe, x, y, a: 0, nome: '', w: '', c: '', h: '', req: '', kv: '', ...m }); D.obst = JSON.stringify(l); if (s.poe === 'rede') D.rede = 'sim';
      atualizar(); $(`o_${l.length - 1}_h`).focus({ preventScroll: true }); aviso('Confira as medidas e arraste até o lugar certo.');
    }
    if (s.tira) { passo(); mudaObst(+s.tira); atualizar(); }
    if ('alinha' in s) { passo(); Mapa.soltar(D); for (const g of [1, 2]) if (D[`g${g}_rmin`]) delete D[`g${g}_rmin`]; montar(); }
  });

  const irVista = v => { vista = v; document.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); };
  $('mostrar').onclick = () => { clearTimeout(timer); atualizar(); clearTimeout(previa); Apresentar.abrir(D, tela, pdf => { if (vista === 'iso') ver3d(tela); if (pdf) { $('folhas-t').scrollIntoView({ block: 'start' }); $('pdf').click(); } }); };
  const carregar = d => { irVista(d.exemplo ? 'iso' : 'mapa'); medida = null; movefoto = false; feitos = []; sim = null; D = d; nomeando = null; edicao = null; manter = false; aba = 0; mapaJa = false; ultimoCampo = null; delete achados[1]; delete achados[2]; montar(); };
  const confirmar = (t, fn) => { $('confmsg').textContent = t; $('conf').hidden = false; acao = fn; $('nao').focus(); };
  const trocar = (t, fn) => D.exemplo ? fn() : confirmar(t, fn);
  // Trocou o plano da tela: dá para voltar atrás.
  const trocou = (t, d) => { const antes = D; carregar(d); aviso(t, () => carregar(antes)); };
  $('conf').addEventListener('keydown', e => { if (e.key === 'Escape') $('nao').click(); });

  $('form').addEventListener('submit', e => e.preventDefault());
  $('form').addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    clearTimeout(timer); feitos = []; if (comVolta) aviso(''); // o Desfazer apagaria o que está sendo digitado
    const p = /^g\d_/.test(k) ? k.slice(0, 3) : '', c = k.slice(3), equipAntes = { ...D };
    if (p && ['lanca', 'rmax', 'contrapeso', 'bc', 'bl'].includes(c)) {
      // Capacidade, ângulo, cabo e patola digitados valiam para o valor anterior. Cada tecla parte do plano de antes da edição.
      if (edicao?.k !== k) edicao = { k, g: Object.fromEntries(Object.entries(D).filter(([x]) => x.startsWith(p))) };
      for (const x in D) if (x.startsWith(p)) delete D[x]; Object.assign(D, edicao.g); const R = Calc.num(e.target.value, false);
      if (c === 'rmax' && Mapa.ativo(D) && R > 0) Mapa.aoRaio(D, +k[1], R); else Mapa.mudar(D, +k[1], () => { D[k] = e.target.value; });
    } else { edicao = null; D[k] = e.target.value; }
    if (k === 'solo') { delete D.solotipo; $('solotipo').value = ''; }
    if (k === 'solotipo') { const s = Calc.SOLOS.find(s => s[0] === D[k]); D.solo = s ? String(s[2]) : ''; $('solo').value = D.solo; }
    if (c === 'patola') { delete D[p + 'patref']; delete D[p + 'patapp']; } if (c === 'angulo') delete D[p + 'angapp']; if (c === 'bracook') delete D[p + 'bracfg'];
    // Tabela digitada vale para a configuração que está na tela agora.
    if (c === 'tabela') { D[p + 'tabcfg'] = Calc.config(D, p); delete D[p + 'nota']; }
    // Telescópico e munck não têm nada em comum: começa o equipamento do zero.
    if (c === 'equip') { for (const x of [...Cad.TIPOS.guindaste.campos, ...Cad.TIPOS.guindaste.limpa, 'sel_guindaste']) if (x !== 'equip' && !DONO.has(x)) delete D[p + x]; D[p + 'tabun'] = 'kg'; montar(); $(k).focus(); return aviso('Dados do equipamento anterior apagados: a tabela e os pesos não servem para o novo.', () => { D = equipAntes; montar(); }); }
    if (k === 'qtd' || ['destino', 'saida', 'nr18', 'rotina', 'outro', 'plataf'].includes(k) || k.endsWith('usaman')) { if (k === 'qtd') { const [de, para] = D.qtd === '2' ? ['80', '75'] : ['75', '80']; if (!D.limite || D.limite === de) D.limite = para; } montar(); $(k).focus(); }
    else timer = setTimeout(() => atualizar(), 200);
  });
  $('form').addEventListener('input', e => { const k = e.target.dataset.ps; if (!k) return; if (/^\d$/.test(k)) PS.m[k] = e.target.value; else PS[k] = e.target.value; if (k === 'forma') { PS.m = ['', '', '']; montar(); $('d_peso').querySelector('select').focus(); } else mostrarPeso(); });
  $('form').addEventListener('focusout', () => { edicao = null; });
  // Configuração preenchida depois da tabela: completa o que faltava, sem mexer no que já estava.
  $('form').addEventListener('change', e => { const m = /^(g\d_)(modelo|nominal|contrapeso|bc|bl)$/.exec(e.target.dataset.k || ''), c = m && D[m[1] + 'tabcfg']; if (!c) return; const novo = Calc.config(D, m[1]).split('|'), a = c.split('|'); while (a.length < 5) a.unshift(''); D[m[1] + 'tabcfg'] = a.map((v, i) => v && v !== 'null' ? v : novo[i]).join('|'); });
  $('form').addEventListener('change', async e => {
    if (e.target.dataset.manual && e.target.files[0]) { const k = e.target.dataset.manual; try { D[k] = (await jpeg(e.target.files[0], 1700, .65)).url; montar(); aviso('Foto da tabela anexada. Ela sai no fim do PDF.'); } catch { aviso('Não consegui ler essa imagem. Use JPEG ou PNG.'); } return; }
    if (e.target.dataset.cor && e.target.value) {
      const z = e.target.dataset.cor, p = preDe(z), [mm, n] = e.target.value.split(':').map(Number), antes = { ...D };
      Object.assign(D, Object.fromEntries(Object.entries(Sugestao.corrente(mm, n)).map(([k, v]) => [p + k, v]))); delete D[z]; if (n === 1) D[p + 'vao'] = '0'; montar();
      return aviso('Corrente preenchida. Informe o comprimento da perna e confira a capacidade na plaqueta.', () => { D = antes; montar(); });
    }
    if (e.target.dataset.sel) return escolher(e.target.dataset.sel, e.target.value);
    if (e.target.id === 'logo' && e.target.files[0]) try {
      const im = await createImageBitmap(e.target.files[0]), z = Math.min(1, 312 / im.width, 96 / im.height), c = document.createElement('canvas');
      c.width = Math.max(1, im.width * z); c.height = Math.max(1, im.height * z);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      D.logo = c.toDataURL('image/png'); montar();
    } catch { aviso('Não consegui ler essa imagem. Use PNG ou JPEG.'); }
  });
  $('form').addEventListener('click', e => {
    const s = e.target.dataset;
    if (s.aba) mostrar(+s.aba, true);
    if ('folhas' in s) folhasJa();
    if (s.acha) acharGuindaste(+s.acha);
    if (s.usa) usarGuindaste(+s.usa[0], s.usa.slice(2));
    if (s.maisg) { achados[s.maisg].mais = true; montar(); }
    if (s.tiramanual) { delete D[s.tiramanual]; montar(); }
    if (e.target.id === 'ps_usa') { const p = pesoCalc(), antes = { ...D }; if (!p) return; D.peso = String(Math.ceil(p)); D.origem = 'estimado'; if (!(Calc.num(D.margem, false) >= 10)) D.margem = '10'; montar(); $('d_sel_peca').open = true; $('peso').focus(); aviso('Peso preenchido como estimado, com margem de 10% ou mais.', () => { D = antes; montar(); }); }
    if (e.target.id === 'tiralogo') { delete D.logo; montar(); }
    if (s.nomear || s.cancela) { nomeando = s.nomear || null; const z = s.nomear || s.cancela, el = document.querySelector(`.sl[data-z="${z}"]`); el.innerHTML = el._h = barra(z); (s.nomear ? $('nome_' + z) : $(z) || el.querySelector('button'))?.focus(); }
    if (s.ok) salvarItem(s.ok, $('nome_' + s.ok).value);
    if (s.atualiza) { const it = Cad.item(D[s.atualiza]); if (it) salvarItem(s.atualiza, it.nome, it.id); }
  });
  $('lista').addEventListener('toggle', e => { if (e.target.id === 'bons') okAberto = e.target.open; if (e.target.id === 'espera') esperaAberto = e.target.open; }, true);
  $('form').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id.startsWith('ach_r')) { e.preventDefault(); return acharGuindaste(+e.target.id.slice(5)); } if (e.key === 'Enter' && e.target.id.startsWith('nome_')) { e.preventDefault(); salvarItem(e.target.id.slice(5), e.target.value); } });
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => atualizar(), 200); });
  $('sim').onclick = () => { $('conf').hidden = true; acao(); };
  $('nao').onclick = () => { $('conf').hidden = true; };
  $('novo').onclick = () => trocar('O plano que está na tela será trocado por um novo. Se precisar dele, cancele e clique em Salvar plano.', () => { trocou('Plano novo.', planoNovo()); $('qtd').focus(); });
  $('ex').onclick = () => trocar('O exemplo vai substituir o plano atual.', () => trocou('Exemplo aberto.', doExemplo()));
  $('abrir').onclick = () => $('arq').click();
  $('arq').onchange = async e => {
    const a = e.target.files[0]; e.target.value = ''; if (!a) return;
    let o = null, d = null; try { o = JSON.parse(await a.text()); d = aceita(o); } catch { }
    if (o?.cadastroRig && Array.isArray(o.itens)) { const n = Cad.juntar(o); return aviso(n.cheio ? `Sem espaço: só ${n.novos + n.copias} itens entraram. Apague algo do cadastro e tente de novo.` : n.novos + n.copias ? `Cadastro aberto: ${n.novos + n.copias} itens adicionados.${n.copias ? ` ${n.copias} já existiam com outros dados e entraram como cópia, com "(importado)" no nome.` : ''}` : 'Este cadastro não tem nada que o seu já não tenha.'); }
    if (!d) return aviso('Esse arquivo não é um plano nem um cadastro desta ferramenta.');
    trocar('O plano aberto vai substituir o atual.', () => trocou('Plano aberto. Valores fora do comum precisam ser conferidos de novo.', semOk(d)));
  };
  async function entregar(nome, blob) {
    if (window.claude?.use) {
      if (!downloads) return aviso('O download não está disponível nesta visualização. Abra a página no claude.ai com a sua conta.');
      try { await downloads.save({ filename: nome, data: blob }); aviso('Arquivo enviado: ' + nome); } catch { aviso('O download não foi concluído. Tente de novo e confirme.'); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const nomeArq = () => 'plano-' + ((D.numero || 'rigging').normalize('NFD').replace(/[^\w-]+/g, '-') || 'rigging');
  $('salvar').onclick = () => entregar(nomeArq() + '.json', new Blob([JSON.stringify(D, null, 2)], { type: 'application/json' }));
  async function fazerPdf(bt, fim) {
    clearTimeout(timer); atualizar(); bt.disabled = true; aviso('Gerando o PDF. Espere terminar para continuar editando.');
    try {
      // Desenho, números e nome do arquivo saem do mesmo plano. Se mudou durante o desenho, refaz.
      let s, im; for (let i = 0; i < 4; i++) { s = JSON.stringify(D); im = await fazerFotos(); if (s === JSON.stringify(D)) break; clearTimeout(timer); atualizar(); }
      if (s !== JSON.stringify(D)) throw new Error('o plano mudou enquanto o PDF era feito. Espere e tente de novo.');
      if (im) { folhas = gerar(D, tela, im); $('folhas').innerHTML = folhas.join(''); }
      const paginas = folhas.slice(), nome = nomeArq();
      const doc = new jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: [842, 595], compress: true });
      doc.setProperties({ title: 'Plano de movimentação de carga ' + (D.numero || '') });
      for (const [i, s] of paginas.entries()) { if (i) doc.addPage([842, 595], 'landscape'); await svg2pdf.svg2pdf(new DOMParser().parseFromString(s, 'image/svg+xml').documentElement, doc, { x: 0, y: 0, width: 842, height: 595 }); }
      await fim(doc.output('blob'), nome, s);
      if (s !== JSON.stringify(D)) aviso('Este PDF tem os dados de quando você clicou. O plano mudou depois: gere outro.');
    } catch (e) { console.error(e); aviso('Não consegui gerar o PDF: ' + e.message); }
    bt.disabled = false;
  }
  $('pdf').onclick = () => fazerPdf($('pdf'), (b, nome) => entregar(nome + '.pdf', b));
  // Celular: manda o PDF direto para o WhatsApp ou e-mail. O navegador só abre a janela logo após um toque, daí o segundo botão.
  { let pronto = null; const podeArq = (() => { try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch { return false; } })();
    $('enviar').hidden = !podeArq || !!window.claude?.use;
    const manda = async (a, s) => { try { await navigator.share({ files: [a], title: a.name }); pronto = null; $('enviar').textContent = 'Enviar PDF'; } catch (e) { if (e.name === 'AbortError') { pronto = null; $('enviar').textContent = 'Enviar PDF'; } else { pronto = { a, s }; $('enviar').textContent = 'PDF pronto: enviar agora'; aviso('PDF pronto. Toque em Enviar agora.'); } } };
    $('enviar').onclick = () => pronto && pronto.s === JSON.stringify(D) ? manda(pronto.a, pronto.s) : fazerPdf($('enviar'), (b, nome, s) => manda(new File([b], nome + '.pdf', { type: 'application/pdf' }), s)); }
  // Link com o plano dentro do próprio endereço, depois do #: nada passa por servidor.
  const naWeb = /^https?:$/.test(location.protocol) && !window.claude?.use && 'CompressionStream' in window;
  const passar = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
  $('link').hidden = !naWeb;
  $('link').onclick = async () => {
    const d = { ...D }; for (const k of ['logo', 'pid', 'foto', 'g1_mem', 'g2_mem', 'g1_manual', 'g2_manual']) delete d[k]; for (const k in d) if (d[k] === '' || k.includes('sel_')) delete d[k];
    const z = await passar(new TextEncoder().encode(JSON.stringify(d)), CompressionStream), u = location.origin + location.pathname + '#p=' + btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    try { await navigator.clipboard.writeText(u); aviso('Link copiado. Quem abrir vê e altera uma cópia do plano. Fotos e logotipo não vão no link.'); } catch { prompt('Copie o link do plano:', u); }
  };
  async function doLink() {
    if (!naWeb || !location.hash.startsWith('#p=')) return; const p = location.hash.match(/^#p=([\w-]+)/)?.[1] || ''; // o WhatsApp às vezes cola um ponto ou parêntese no fim
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const b = Uint8Array.from(atob(p.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), d = aceita(JSON.parse(new TextDecoder().decode(await passar(b, DecompressionStream)))); if (!d) throw 0;
      delete d.pid; semOk(d); trocar('O plano do link vai substituir o que está na tela.', () => trocou('Plano do link aberto. As alterações ficam só neste aparelho.', d));
    } catch { aviso('Este link de plano está incompleto. Peça para enviarem de novo.'); }
  }
  addEventListener('hashchange', doLink);
  // Funciona sem internet depois da primeira visita.
  if (naWeb && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(g => {
    // A versão nova só entra quando todas as abas fecham: nunca mistura contas de uma com a tela da outra.
    const espera = () => { if (g.waiting && navigator.serviceWorker.controller) aviso('Há uma versão nova do app. Feche todas as abas dele e abra de novo.'); };
    espera(); g.addEventListener('updatefound', () => g.installing?.addEventListener('statechange', espera));
  }).catch(() => { });
  // Pede ao navegador para não apagar os dados sozinho.
  navigator.storage?.persist?.().catch?.(() => { });
  new ResizeObserver(() => document.documentElement.style.setProperty('--ver', $('ver').offsetHeight + 'px')).observe($('ver'));
  if (window.claude?.use) claude.use('downloads').then(d => { downloads = d; }).catch(() => { });
  window.claude?.hot?.snapshot?.(() => ({ D }));
  Cad.iniciar(() => { if (D) barras(); }, o => aceita(o));
  const iniciar = s => { carregar(aceita(s?.D) || aceita(ler('rig-plano')) || doExemplo()); doLink(); };
  window.claude?.hot?.ready ? claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data);
}
