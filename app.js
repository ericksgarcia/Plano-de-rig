{
  const $ = i => document.getElementById(i), { calcular, f } = Calc, { gerar, corte, topo, iso, NOME, esc } = Folhas;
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
      ['largura', 'Largura', 'm', 'Lado voltado para a lança'],
      ['altura', 'Altura', 'm'],
      ['pega', 'Altura dos pontos de pega', 'm', 'Medida da base da peça']], aqui: [
      ['sobe', 'Quanto a base vai subir', 'm'],
      ['destino', 'Onde a peça vai ficar?', op([['', 'Escolha'], ['piso', 'No piso'], ['carreta', 'Sobre carreta'], ['base', 'Sobre base ou estrutura']])],
      ['hdest', 'Altura do apoio final', 'm', 'Do piso até a carreta ou base'],
      ['d1', 'Do centro de gravidade ao gancho 1', 'm', 'Medida na horizontal', 0, 2],
      ['d2', 'Do centro de gravidade ao gancho 2', 'm', 'Medida na horizontal', 0, 2]] },
    { t: 'Local', aqui: [
      ['solo', 'Resistência do solo', 'kg/cm²', 'Laudo ou ensaio do terreno'],
      ['ventoprev', 'Vento previsto', 'm/s', 'km/h dividido por 3,6'],
      ['rede', 'Há rede elétrica próxima?', SN],
      ['limite', 'Limite de utilização adotado', '%', 'Usual: até 75 com dois guindastes, até 85 com um']] }];
  const GUIN = [
    { t: 'Guindaste', tipo: 'guindaste', cad: [
      ['modelo', 'Marca e modelo', 'txt', '', 1],
      ['nominal', 'Capacidade nominal', 't', '', 1],
      ['contrapeso', 'Contrapeso', 't'],
      ['bc', 'Base de apoio: comprimento', 'm', 'Entre centros das patolas'],
      ['bl', 'Base de apoio: largura', 'm'],
      ['jib', 'Desconto por jib ou acessório', 'kg', 'Digite 0 se não houver'],
      ['tabela', 'Cole a tabela do manual', 'tab', 'Uma linha por raio: raio e capacidade. Com várias lanças, comece com a linha: lança 11,5 17,3 21,9. Use - onde não houver capacidade.', 1],
      ['tabun', 'Unidade da tabela', op([['kg', 'kg'], ['t', 'toneladas']])],
      ['fonte', 'Manual e página', 'txt', 'Use a tabela da configuração exata'],
      ['vento', 'Vento máximo do fabricante', 'm/s'],
      ['moitao', 'Peso do moitão', 'kg'],
      ['capmoitao', 'Capacidade do moitão', 't'],
      ['capperna', 'Capacidade por perna de cabo', 'kg'],
      ['ckgm', 'Peso do cabo', 'kg/m'],
      ['pesog', 'Peso do guindaste sem contrapeso', 'kg', 'Só para estimar a patola', 1],
      ['operador', 'Operador', 'txt', '', 1]], aqui: [
      ['lanca', 'Comprimento da lança', 'm'],
      ['angulo', 'Ângulo da lança', 'graus', 'Em branco: estimado', 1],
      ['rmax', 'Raio máximo de trabalho', 'm'],
      ['cmax', 'Capacidade no raio máximo', 'kg', 'Em branco: lida da tabela'],
      ['rmin', 'Raio mínimo de trabalho', 'm', 'Em branco: igual ao máximo', 1],
      ['cmin', 'Capacidade no raio mínimo', 'kg', 'Em branco: lida da tabela', 1],
      ['passadas', 'Passadas de cabo', 'nº'],
      ['cabo', 'Cabo da ponta ao moitão', 'm', 'Em branco: estimado', 1],
      ['patola', 'Carga máxima por patola', 'kg', 'Do fabricante. Em branco: estimada pelo peso', 1]] },
    { t: 'Amarração', tipo: 'linga', cad: [
      ['ltipo', 'Tipo de linga', op([['', 'Escolha'], ['Linga de corrente', 'Corrente'], ['Cinta', 'Cinta'], ['Linga de cabo de aço', 'Cabo de aço']]), '', 1],
      ['ldesc', 'Bitola ou descrição', 'txt', '', 1],
      ['pernas', 'Número de pernas', 'nº'],
      ['lcomp', 'Comprimento de cada perna', 'm'],
      ['lkgm', 'Peso de cada perna', 'kg/m'],
      ['lcap', 'Capacidade do conjunto', 't', 'Da plaqueta, para o ângulo ao lado'],
      ['lang', 'Ângulo máximo com a vertical', 'graus', 'Da plaqueta, em geral 45 ou 60'],
      ['usaman', 'Usa manilhas?', op([['sim', 'Sim'], ['nao', 'Não']])],
      ['manilha', 'Capacidade de cada manilha', 't'],
      ['outros', 'Peso de manilhas, balancim e outros', 'kg', 'Digite 0 se não houver']], aqui: [
      ['vao', 'Distância entre os pontos de pega', 'm', 'Maior distância. Com 1 perna, digite 0']] },
    { t: 'Dormentes', tipo: 'apoio', cad: [
      ['dqtd', 'Dormentes por patola', 'nº'],
      ['dcomp', 'Comprimento do dormente', 'cm'],
      ['dlarg', 'Largura do dormente', 'cm']], aqui: [] }];
  const DOC = [
    { t: 'Cliente e local', tipo: 'cliente', cad: [
      ['cliente', 'Cliente', 'txt', '', 1],
      ['local', 'Local', 'txt', '', 1],
      ['area', 'Área', 'txt', '', 1]], aqui: [] },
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
  const branco = () => ({ exemplo: false, qtd: '1', forma: 'caixa', g1_tabun: 'kg', g2_tabun: 'kg', revisao: '0', data: hoje(), limite: '80', g1_usaman: 'sim', g2_usaman: 'sim' });
  const doExemplo = () => ({ ...Exemplo, data: hoje() });
  // Só aceita textos de chaves conhecidas, venham de arquivo ou do navegador.
  const chaves = new Set(['logo', 'pid', ...[...GERAL, ...DOC].flatMap(b => [...(b.antes || []), ...(b.cad || []), ...b.aqui].map(c => c[0]).concat(b.tipo ? 'sel_' + b.tipo : [])), ...[1, 2].flatMap(i => ['tabcfg', ...GUIN.flatMap(b => [...b.cad, ...b.aqui].map(c => c[0]).concat('sel_' + b.tipo))].map(k => 'g' + i + '_' + k))]);
  const aceita = o => { if (!o || typeof o !== 'object' || !('qtd' in o)) return null; const r = { exemplo: o.exemplo === true }; for (const k of chaves) if (typeof o[k] === 'string') r[k] = o[k]; if (r.qtd !== '2') r.qtd = '1'; return r; };
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  let D, downloads = null, timer, acao;
  let sumir;
  const aviso = (s, desfazer) => {
    clearTimeout(sumir); $('msg').textContent = s; if (!s) return;
    if (desfazer) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Desfazer'; b.onclick = () => { aviso(''); desfazer(); }; $('msg').append(b); }
    sumir = setTimeout(() => { $('msg').textContent = ''; }, desfazer ? 15000 : 8000);
  };

  function campo([k, rot, tipo, aj, opc, so], pre = '') {
    const id = pre + k, v = D[id] ?? '';
    if (so === 2 && D.qtd !== '2') return '';
    if (k === 'manilha' && D[pre + 'usaman'] === 'nao') return '';
    if (k === 'hdest' && (!D.destino || D.destino === 'piso')) return '';
    const un = typeof tipo === 'string' && !['txt', 'data', 'area', 'tab'].includes(tipo) ? `, ${tipo}` : '';
    const cab = `${esc(rot)}${un}${aj ? `<small>${esc(aj)}</small>` : ''}`, a = `id="${id}" data-k="${id}"${opc ? '' : ' data-r'}`;
    const el = tipo.o ? `<select ${a}>${tipo.o.map(([x, t]) => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`
      : tipo === 'area' || tipo === 'tab' ? `<textarea ${a} rows="${tipo === 'tab' ? 6 : 3}"${tipo === 'tab' ? ' spellcheck="false" wrap="off"' : ''}>${esc(v)}</textarea>`
      : `<input ${a} value="${esc(v)}" type="${tipo === 'data' ? 'date' : 'text'}"${un ? ' inputmode="decimal"' : ''}>`;
    return `<label class="${tipo === 'area' || tipo === 'tab' ? 'l' : ''}">${cab}${el}</label>`;
  }
  // Um "encaixe" é onde se escolhe um item do cadastro: sel_peca, g1_sel_guindaste...
  const tipoDe = z => z.replace(/^(g\d_)?sel_/, ''), preDe = z => z.match(/^g\d_/)?.[0] || '';
  const doPlano = z => Object.fromEntries(Cad.TIPOS[tipoDe(z)].campos.map(k => [k, D[preDe(z) + k] || '']));
  const mudou = (z, it) => { const d = doPlano(z); return Object.keys(d).some(k => d[k] !== (it.dados[k] || '')); };
  let nomeando = null;
  function barra(z) {
    const tipo = tipoDe(z), T = Cad.TIPOS[tipo], its = Cad.lista(tipo), it = Cad.item(D[z]), dif = it && mudou(z, it);
    const tem = Object.entries(doPlano(z)).some(([k, v]) => v && !['usaman', 'tabun', 'forma'].includes(k));
    let h = `<label>${T.um} do cadastro<select id="${z}" data-sel="${z}"><option value="">${its.length ? 'Preencher à mão' : 'Nada cadastrado ainda'}</option>${its.map(o => `<option value="${esc(o.id)}"${it === o ? ' selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></label>`;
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
    let h = b.antes ? cs(b.antes) : '';
    if (b.tipo) {
      const it = Cad.item(D[z]);
      h += `<div class="sl" data-z="${z}">${barra(z)}</div><details id="d_${z}"${it ? '' : ' open'}><summary>Ver ou alterar dados</summary>${cs(b.cad)}${b.tipo === 'empresa' ? `<div class="c"><label>Logotipo, opcional<input type="file" id="logo" accept="image/png,image/jpeg"></label>${D.logo ? '<button type="button" id="tiralogo">Remover logotipo</button>' : ''}</div>` : ''}</details>`;
    }
    return h + (b.aqui.length ? (b.tipo ? '<h4>Neste içamento</h4>' : '') + cs(b.aqui) : '');
  }
  function montar() {
    let ns = 0; const sec = (t, dentro) => `<fieldset id="s${ns}"><legend>${++ns}. ${esc(t)}</legend><div>${dentro}</div></fieldset>`;
    const abertos = new Map([...document.querySelectorAll('#form details')].map(e => [e.id, e.open]));
    $('form').innerHTML = GERAL.map(b => sec(b.t, bloco(b))).join('') +
      (D.qtd === '2' ? [1, 2] : [1]).map(i => sec('Guindaste' + (D.qtd === '2' ? ' ' + i : ''), GUIN.map((b, k) => (k ? `<h3>${esc(b.t)}</h3>` : '') + bloco(b, 'g' + i + '_')).join(''))).join('') +
      sec('Identificação do plano', DOC.map(b => `<h3>${esc(b.t)}</h3>` + bloco(b)).join(''));
    if (manter) document.querySelectorAll('#form details').forEach(e => { if (abertos.has(e.id)) e.open = abertos.get(e.id); });
    manter = true; atualizar();
  }
  let manter = false;
  function escolher(z, id) {
    const antes = { ...D }, tipo = tipoDe(z), p = preDe(z), it = Cad.item(id), T = Cad.TIPOS[tipo];
    if (!it) { delete D[z]; delete D[p + 'tabcfg']; montar(); $('d_' + z).open = true; return; }
    aplicar(D, z, it); montar(); $('d_' + z).open = !!$('d_' + z).querySelector('.falta');
    aviso(`${it.nome}: dados preenchidos.` + (tipo === 'guindaste' ? ' Informe lança, raio e passadas deste içamento.' : ''), () => { D = antes; montar(); });
  }
  function aplicar(d, z, it) {
    const p = preDe(z), T = Cad.TIPOS[it.tipo];
    for (const k of T.campos) if (it.dados[k]) d[p + k] = it.dados[k]; else delete d[p + k];
    for (const k of T.limpa) delete d[p + k];
    d[z] = it.id;
    if (it.tipo === 'guindaste') { d[p + 'tabun'] ||= 'kg'; if (it.dados.tabela) d[p + 'tabcfg'] = Calc.config(d, p); else delete d[p + 'tabcfg']; }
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
    const it = Cad.salvar(tipo, nome, doPlano(z), id);
    if (!it) return aviso('Não consegui salvar. Libere espaço no navegador ou baixe uma cópia do cadastro.');
    D[z] = it.id; if (tipo === 'guindaste' && D[p + 'tabela']) D[p + 'tabcfg'] = Calc.config(D, p);
    nomeando = null; montar(); $('d_' + z).open = !!$('d_' + z).querySelector('.falta');
    aviso(`${it.nome}: salvo no cadastro. No próximo plano é só escolher na lista.`);
  }
  function salvarPlano() {
    if (D.exemplo) return aviso('Este é o exemplo. Comece um plano novo para salvar.');
    const { logo, ...d } = D, nome = Cad.TIPOS.plano.nome(D) || 'Plano sem número';
    const it = Cad.salvar('plano', nome, d, Cad.item(D.pid) ? D.pid : undefined);
    if (!it) return aviso('Não consegui salvar o plano. Baixe o arquivo do plano.');
    D.pid = it.id; gravar('rig-plano', D); aviso(`${it.nome}: salvo em Cadastro e planos.`);
  }
  function abrirPlano(id, modelo) {
    const it = Cad.item(id); if (!it) return;
    trocar(modelo ? 'Um plano novo, copiado deste, vai substituir o que está na tela.' : 'O plano salvo vai substituir o que está na tela.', () => {
      const d = { ...it.dados, exemplo: false }, e = Cad.item(d.sel_empresa); if (e?.dados.logo) d.logo = e.dados.logo;
      // Solo, vento e rede dependem do dia e do lugar: sempre conferidos de novo.
      if (modelo) { for (const k of ['numero', 'art', 'solo', 'ventoprev', 'rede', 'obs']) delete d[k]; d.revisao = '0'; d.data = hoje(); }
      if (modelo) delete d.pid; else d.pid = it.id;
      $('cad').hidden = true; carregar(d); scrollTo(0, 0);
      aviso(modelo ? 'Plano copiado. Informe de novo número, solo, vento e rede elétrica.' : 'Plano aberto.');
    });
  }
  function painel() {
    const tot = Cad.lista().length;
    $('onde').textContent = Cad.modo() === 'conta' ? 'Guardado na sua conta. Só você vê, em qualquer aparelho.' : 'Guardado só neste navegador. Baixe uma cópia para não perder ou para usar em outro aparelho.';
    const h = !tot ? '<p>Nada cadastrado ainda. Escolha um guindaste na biblioteca acima, ou preencha um plano e clique em Salvar no cadastro ao lado de cada item: guindaste, amarração, dormentes, peça, cliente, responsáveis e empresa.</p>' :
      ['plano', 'guindaste', 'linga', 'apoio', 'peca', 'cliente', 'equipe', 'empresa'].map(t => { const l = Cad.lista(t); return l.length ? `<h3>${Cad.TIPOS[t].varios}</h3><ul>${l.map(o => `<li><span>${esc(o.nome)}</span><div class="a">${t === 'plano' ? `<button type="button" data-abre="${o.id}">Abrir</button><button type="button" data-modelo="${o.id}">Usar como modelo</button>` : `<label class="ck"><input type="checkbox" id="pd_${o.id}" data-padrao="${o.id}"${o.padrao ? ' checked' : ''}>Usar sempre</label>`}<button type="button" data-apaga="${o.id}" aria-label="Apagar ${esc(o.nome)}">Apagar</button></div></li>`).join('')}</ul>` : ''; }).join('');
    if ($('itens')._h !== h) { const f = document.activeElement?.id; $('itens').innerHTML = h; $('itens')._h = h; if (f?.startsWith('pd_')) $(f)?.focus(); }
  }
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
    if (!Cad.salvar('guindaste', b.nome, b.dados, b.id)) return aviso('Não consegui salvar. Libere espaço no navegador ou baixe uma cópia do cadastro.');
    aviso(`${b.nome}: adicionado. Confira os números com o manual da máquina que vai ao serviço.`);
  };
  $('cadastro').onclick = () => { $('cad').hidden = !$('cad').hidden; if (!$('cad').hidden) { painel(); $('cad').scrollIntoView({ block: 'start' }); } };
  $('fecha').onclick = () => { $('cad').hidden = true; };
  $('copia').onclick = () => entregar('cadastro-rigging.json', new Blob([JSON.stringify(Cad.copia(), null, 2)], { type: 'application/json' }));
  $('guardar').onclick = salvarPlano;
  let folhas = [], vista = 'iso';
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { vista = b.dataset.v; document.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); atualizar(); });
  $('lista').onclick = e => { const k = e.target.dataset.ir, c = k && $(k); if (c) { const d = c.closest('details'); if (d) d.open = true; c.scrollIntoView({ block: 'center' }); c.focus({ preventScroll: true }); } };
  function atualizar() {
    const r = calcular(D), LC = innerWidth < 700 ? 480 : 1000;
    $('intro').textContent = D.exemplo ? 'Exemplo fictício carregado. Clique em Novo plano para preencher o seu.' : 'Preencha os dados abaixo. As contas, os desenhos e o PDF saem prontos.';
    $('cena').innerHTML = `<svg viewBox="0 0 ${LC} 420" role="img" aria-label="Desenho do içamento">${{ iso, corte, topo }[vista](r, 0, 8, LC, 408)}</svg>`;
    $('cena').hidden = $('vistas').hidden = !Desenhos.pronto(r);
    $('ver').className = 'b ' + r.veredito;
    $('vt').textContent = { falha: 'Não executar: há critério não atendido', pendente: 'Incompleto: faltam dados', atencao: 'Há pontos de atenção a resolver', ok: 'Critérios calculados atendidos' }[r.veredito];
    $('kpi').textContent = r.guindastes.map(g => (r.dois ? `Guindaste ${g.i}: ` : '') + `${f(g.total, 0)} kg, ${f(g.pior)}% da capacidade`).join('  |  ');
    const ordem = { falha: 0, pendente: 1, atencao: 2, ok: 3 };
    $('lista').innerHTML = [0, ...r.guindastes.map(g => g.i)].map(i => `<h3>${i ? 'Guindaste' + (r.dois ? ' ' + i : '') : 'Geral'}</h3><ul>` +
      r.checks.filter(c => c.g === i).sort((a, b) => ordem[a.status] - ordem[b.status]).map(c => `<li class="${c.status}"><div><span>${esc(c.nome)}</span><b>${NOME[c.status]}</b></div><small>${esc(c.valor)} (${esc(c.limite)})${c.nota ? '. ' + esc(c.nota) : ''}</small>${c.k && c.status !== 'ok' && $(c.k) ? `<button type="button" class="ir" data-ir="${c.k}" aria-label="Corrigir: ${esc(c.nome)}">Ir para o campo</button>` : ''}</li>`).join('') + '</ul>').join('');
    document.querySelectorAll('[data-r]').forEach(e => e.classList.toggle('falta', !e.value.trim() && !/^g\d_cmax$/.test(e.id)));
    for (const g of r.guindastes) $(`g${g.i}_cmax`).classList.toggle('falta', !g.cmax && !(g.tab && !g.rmax));
    $('nav').innerHTML = [...document.querySelectorAll('fieldset')].map(s => { const n = s.querySelectorAll('.falta').length; return `<a href="#${s.id}">${esc(s.querySelector('legend').textContent.replace(/^\d+\. /, ''))}${n ? ` <b>${n} a preencher</b>` : ''}</a>`; }).join('') + '<a href="#folhas-t">Folhas e PDF</a>';
    document.querySelectorAll('#form summary').forEach(s => { const n = s.parentNode.querySelectorAll('.falta').length; s.dataset.n = n ? n + ' a preencher' : ''; });
    barras();
    folhas = gerar(D, r);
    $('folhas').innerHTML = folhas.join('');
    gravar('rig-plano', D);
  }
  const carregar = d => { D = d; nomeando = null; manter = false; montar(); };
  const confirmar = (t, fn) => { $('confmsg').textContent = t; $('conf').hidden = false; acao = fn; $('sim').focus(); };
  const trocar = (t, fn) => D.exemplo ? fn() : confirmar(t, fn);

  $('form').addEventListener('submit', e => e.preventDefault());
  $('form').addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    D[k] = e.target.value; clearTimeout(timer); if (k.endsWith('_tabela')) delete D[k.replace('tabela', 'tabcfg')];
    if (k === 'qtd' || k === 'destino' || k.endsWith('usaman')) { if (k === 'qtd') D.limite = D.qtd === '2' ? '75' : '80'; montar(); $(k).focus(); }
    else timer = setTimeout(atualizar, 200);
  });
  $('form').addEventListener('change', async e => {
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
    if (e.target.id === 'tiralogo') { delete D.logo; montar(); }
    if (s.nomear || s.cancela) { nomeando = s.nomear || null; const z = s.nomear || s.cancela, el = document.querySelector(`.sl[data-z="${z}"]`); el.innerHTML = el._h = barra(z); (s.nomear ? $('nome_' + z) : $(z)).focus(); }
    if (s.ok) salvarItem(s.ok, $('nome_' + s.ok).value);
    if (s.atualiza) { const it = Cad.item(D[s.atualiza]); if (it) salvarItem(s.atualiza, it.nome, it.id); }
  });
  $('form').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id.startsWith('nome_')) { e.preventDefault(); salvarItem(e.target.id.slice(5), e.target.value); } });
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(atualizar, 200); });
  $('sim').onclick = () => { $('conf').hidden = true; acao(); };
  $('nao').onclick = () => { $('conf').hidden = true; };
  $('novo').onclick = () => trocar('O plano que está na tela será trocado por um novo. Se precisar dele, cancele e clique em Salvar plano.', () => { aviso(''); carregar(planoNovo()); $('qtd').focus(); });
  $('ex').onclick = () => trocar('O exemplo vai substituir o plano atual.', () => { aviso(''); carregar(doExemplo()); });
  $('abrir').onclick = () => $('arq').click();
  $('arq').onchange = async e => {
    const a = e.target.files[0]; e.target.value = ''; if (!a) return;
    let o = null, d = null; try { o = JSON.parse(await a.text()); d = aceita(o); } catch { }
    if (o?.cadastroRig && Array.isArray(o.itens)) { const n = Cad.juntar(o); return aviso(n ? `Cadastro aberto: ${n} itens adicionados ou atualizados.` : 'Este cadastro não tem nada mais novo que o seu.'); }
    if (!d) return aviso('Esse arquivo não é um plano nem um cadastro desta ferramenta.');
    trocar('O plano aberto vai substituir o atual.', () => { aviso('Plano aberto.'); carregar(d); });
  };
  async function entregar(nome, blob) {
    if (window.claude?.use) {
      if (!downloads) return aviso('O download não está disponível nesta visualização. Abra a página no claude.ai com a sua conta.');
      try { await downloads.save({ filename: nome, data: blob }); aviso('Arquivo enviado: ' + nome); } catch { aviso('O download não foi concluído. Tente de novo e confirme.'); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const nomeArq = () => 'plano-' + ((D.numero || 'rigging').normalize('NFD').replace(/[^\w-]+/g, '-') || 'rigging');
  $('salvar').onclick = () => entregar(nomeArq() + '.json', new Blob([JSON.stringify(D, null, 2)], { type: 'application/json' }));
  $('pdf').onclick = async () => {
    clearTimeout(timer); atualizar(); $('pdf').disabled = true; aviso('Gerando o PDF.');
    try {
      const doc = new jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: [842, 595], compress: true });
      doc.setProperties({ title: 'Plano de movimentação de carga ' + (D.numero || '') });
      for (const [i, s] of folhas.entries()) { if (i) doc.addPage([842, 595], 'landscape'); await svg2pdf.svg2pdf(new DOMParser().parseFromString(s, 'image/svg+xml').documentElement, doc, { x: 0, y: 0, width: 842, height: 595 }); }
      await entregar(nomeArq() + '.pdf', doc.output('blob'));
    } catch (e) { console.error(e); aviso('Não consegui gerar o PDF: ' + e.message); }
    $('pdf').disabled = false;
  };
  if (window.claude?.use) claude.use('downloads').then(d => { downloads = d; }).catch(() => { });
  window.claude?.hot?.snapshot?.(() => ({ D }));
  Cad.iniciar(() => { if (D) barras(); }, o => aceita(o));
  const iniciar = s => carregar(aceita(s?.D) || aceita(ler('rig-plano')) || doExemplo());
  window.claude?.hot?.ready ? claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data);
}
