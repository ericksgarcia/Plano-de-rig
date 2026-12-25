{
  const $ = i => document.getElementById(i), { calcular, f } = Calc, { gerar, corte, topo, iso, NOME, esc } = Folhas;
  // [chave, rótulo, unidade ou tipo, ajuda, opcional]
  const op = (o, v) => ({ o, v });
  const SN = op([['', 'Escolha'], ['nao', 'Não'], ['sim', 'Sim']]);
  const GERAL = [
    ['1. Peça', [['qtd', 'Quantos guindastes?', op([['1', 'Um'], ['2', 'Dois (içamento em conjunto)']])], ['peca', 'Peça ou máquina', 'txt', '', 1], ['forma', 'Formato para o desenho', op([['caixa', 'Caixa'], ['rodas', 'Máquina com rodas'], ['cilindro', 'Cilindro deitado']])], ['peso', 'Peso', 'kg'],
      ['origem', 'De onde veio o peso?', op([['', 'Escolha'], ['fabricante', 'Fabricante ou plaqueta'], ['balança', 'Balança'], ['projeto', 'Projeto'], ['estimado', 'Estimado']])],
      ['margem', 'Margem sobre o peso', '%', 'Cobre incerteza e impacto. Digite 0 se não houver.'],
      ['comprimento', 'Comprimento', 'm'], ['largura', 'Largura', 'm', 'Lado voltado para a lança'], ['altura', 'Altura', 'm'], ['pega', 'Altura dos pontos de pega', 'm', 'Medida da base da peça'], ['sobe', 'Quanto a base vai subir', 'm'],
      ['destino', 'Onde a peça vai ficar?', op([['', 'Escolha'], ['piso', 'No piso'], ['carreta', 'Sobre carreta'], ['base', 'Sobre base ou estrutura']])], ['hdest', 'Altura do apoio final', 'm', 'Do piso até a carreta ou base'],
      ['d1', 'Do centro de gravidade ao gancho 1', 'm', 'Medida na horizontal', 0, 2], ['d2', 'Do centro de gravidade ao gancho 2', 'm', 'Medida na horizontal', 0, 2]]],
    ['2. Local', [['solo', 'Resistência do solo', 'kg/cm²', 'Laudo ou ensaio do terreno'], ['ventoprev', 'Vento previsto', 'm/s', 'km/h dividido por 3,6'], ['rede', 'Há rede elétrica próxima?', SN], ['limite', 'Limite de utilização adotado', '%', 'Usual: até 75 com dois guindastes, até 85 com um']]]];
  const GUIN = [
    ['Equipamento', [['modelo', 'Marca e modelo', 'txt', '', 1], ['nominal', 'Capacidade nominal', 't', '', 1], ['bc', 'Base de apoio: comprimento', 'm', 'Entre centros das patolas'], ['bl', 'Base de apoio: largura', 'm'], ['contrapeso', 'Contrapeso', 't'], ['lanca', 'Comprimento da lança', 'm'], ['angulo', 'Ângulo da lança', 'graus', 'Em branco: estimado', 1], ['jib', 'Desconto por jib ou acessório', 'kg', 'Digite 0 se não houver']]],
    ['Tabela de carga do fabricante', [['tabela', 'Cole a tabela do manual', 'tab', 'Uma linha por raio: raio e capacidade. Com várias lanças, comece com a linha: lança 11,5 17,3 21,9. Use - onde não houver capacidade.', 1], ['tabun', 'Unidade da tabela', op([['kg', 'kg'], ['t', 'toneladas']])],
      ['rmax', 'Raio máximo de trabalho', 'm'], ['cmax', 'Capacidade no raio máximo', 'kg', 'Em branco: lida da tabela'], ['rmin', 'Raio mínimo de trabalho', 'm', 'Em branco: igual ao máximo', 1], ['cmin', 'Capacidade no raio mínimo', 'kg', 'Em branco: lida da tabela', 1], ['fonte', 'Manual e página', 'txt', 'Use a tabela da configuração exata'], ['vento', 'Vento máximo do fabricante', 'm/s']]],
    ['Moitão e cabo', [['moitao', 'Peso do moitão', 'kg'], ['capmoitao', 'Capacidade do moitão', 't'], ['passadas', 'Passadas de cabo', 'nº'], ['capperna', 'Capacidade por perna de cabo', 'kg'], ['ckgm', 'Peso do cabo', 'kg/m'], ['cabo', 'Cabo da ponta ao moitão', 'm', 'Em branco: estimado', 1]]],
    ['Lingas e acessórios', [['ltipo', 'Tipo de linga', op([['', 'Escolha'], ['Linga de corrente', 'Corrente'], ['Cinta', 'Cinta'], ['Linga de cabo de aço', 'Cabo de aço']]), '', 1], ['ldesc', 'Bitola ou descrição', 'txt', '', 1], ['pernas', 'Número de pernas', 'nº'], ['lcomp', 'Comprimento de cada perna', 'm'], ['vao', 'Distância entre os pontos de pega', 'm', 'Maior distância. Com 1 perna, digite 0'], ['lkgm', 'Peso de cada perna', 'kg/m'], ['lcap', 'Capacidade do conjunto', 't', 'Da plaqueta, para o ângulo ao lado'], ['lang', 'Ângulo máximo com a vertical', 'graus', 'Da plaqueta, em geral 45 ou 60'], ['usaman', 'Usa manilhas?', op([['sim', 'Sim'], ['nao', 'Não']])], ['manilha', 'Capacidade de cada manilha', 't'], ['outros', 'Peso de manilhas, balancim e outros', 'kg', 'Digite 0 se não houver']]],
    ['Patolamento', [['patola', 'Carga máxima por patola', 'kg', 'Do fabricante. Em branco: estimada pelo peso', 1], ['pesog', 'Peso do guindaste sem contrapeso', 'kg', 'Só para estimar a patola', 1], ['dqtd', 'Dormentes por patola', 'nº'], ['dcomp', 'Comprimento do dormente', 'cm'], ['dlarg', 'Largura do dormente', 'cm']]],
    ['Operação', [['operador', 'Operador', 'txt', '', 1]]]];
  const DOC = ['Identificação do plano', [['empresa', 'Sua empresa', 'txt', '', 1], ['contato', 'Endereço e contato', 'txt', '', 1], ['numero', 'Número do plano', 'txt', '', 1], ['revisao', 'Revisão', 'txt', '', 1], ['data', 'Data de emissão', 'data', '', 1], ['cliente', 'Cliente', 'txt', '', 1], ['local', 'Local', 'txt', '', 1], ['area', 'Área', 'txt', '', 1], ['descricao', 'Descrição do serviço', 'txt', '', 1], ['elaborador', 'Elaborado por', 'txt', '', 1], ['cargoelab', 'Cargo', 'txt', '', 1], ['aprovador', 'Responsável técnico', 'txt', '', 1], ['cargoaprov', 'Título profissional', 'txt', '', 1], ['crea', 'CREA', 'txt', '', 1], ['art', 'Número da ART', 'txt', '', 1], ['obs', 'Observações', 'area', '', 1]]];
  const hoje = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const branco = () => ({ exemplo: false, qtd: '1', forma: 'caixa', g1_tabun: 'kg', g2_tabun: 'kg', revisao: '0', data: hoje(), limite: '80', g1_usaman: 'sim', g2_usaman: 'sim' });
  const doExemplo = () => ({ ...Exemplo, data: hoje() });
  // Só aceita textos de chaves conhecidas, venham de arquivo ou do navegador.
  const chaves = new Set(['logo', ...GERAL.flatMap(s => s[1]).map(c => c[0]), ...DOC[1].map(c => c[0]), ...[1, 2].flatMap(i => GUIN.flatMap(s => s[1]).map(c => 'g' + i + '_' + c[0]))]);
  const aceita = o => { if (!o || typeof o !== 'object' || !('qtd' in o)) return null; const r = { exemplo: o.exemplo === true }; for (const k of chaves) if (typeof o[k] === 'string') r[k] = o[k]; if (r.qtd !== '2') r.qtd = '1'; return r; };
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  let D, frota = ler('rig-frota') || {}, downloads = null, timer, acao;
  const aviso = s => { $('msg').textContent = s; };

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
  function montar() {
    let ns = 0; const sec = (t, dentro) => `<fieldset id="s${ns++}"><legend>${esc(t)}</legend><div>${dentro}</div></fieldset>`;
    let h = GERAL.map(([t, c]) => sec(t, `<div class="c">${c.map(x => campo(x)).join('')}</div>`)).join('');
    for (const i of D.qtd === '2' ? [1, 2] : [1]) {
      const nomes = Object.keys(frota);
      h += sec(`${i + 2}. Guindaste${D.qtd === '2' ? ' ' + i : ''}`, `<div class="c"><label>Usar guindaste salvo<select data-frota="${i}" id="frota${i}"><option value="">${nomes.length ? 'Escolha' : 'Nenhum salvo ainda'}</option>${nomes.map(n => `<option>${esc(n)}</option>`).join('')}</select></label><button type="button" data-guardar="${i}">Salvar este guindaste</button></div>` +
        GUIN.map(([t, c]) => `<h3>${esc(t)}</h3><div class="c">${c.map(x => campo(x, 'g' + i + '_')).join('')}</div>`).join(''));
    }
    h += sec(`${D.qtd === '2' ? 5 : 4}. ${DOC[0]}`, `<div class="c">${DOC[1].map(x => campo(x)).join('')}<label>Logotipo, opcional<input type="file" id="logo" accept="image/png,image/jpeg"></label>${D.logo ? '<button type="button" id="tiralogo">Remover logotipo</button>' : ''}</div>`);
    $('form').innerHTML = h;
    atualizar();
  }
  let folhas = [], vista = 'iso';
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { vista = b.dataset.v; document.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); atualizar(); });
  $('lista').onclick = e => { const k = e.target.dataset.ir, c = k && $(k); if (c) { c.scrollIntoView({ block: 'center' }); c.focus({ preventScroll: true }); } };
  function atualizar() {
    const r = calcular(D), LC = innerWidth < 700 ? 480 : 1000;
    $('intro').textContent = D.exemplo ? 'Exemplo fictício carregado. Clique em Novo plano para preencher o seu.' : 'Preencha os dados abaixo. As contas, os desenhos e o PDF saem prontos.';
    $('cena').innerHTML = `<svg viewBox="0 0 ${LC} 420" role="img" aria-label="Desenho do içamento">${{ iso, corte, topo }[vista](r, 0, 8, LC, 408)}</svg>`;
    $('ver').className = 'b ' + r.veredito;
    $('vt').textContent = { falha: 'Não executar: há critério não atendido', pendente: 'Incompleto: faltam dados', atencao: 'Há pontos de atenção a resolver', ok: 'Critérios calculados atendidos' }[r.veredito];
    $('kpi').textContent = r.guindastes.map(g => (r.dois ? `Guindaste ${g.i}: ` : '') + `${f(g.total, 0)} kg, ${f(g.pior)}% da capacidade`).join('  |  ');
    const ordem = { falha: 0, pendente: 1, atencao: 2, ok: 3 };
    $('lista').innerHTML = [0, ...r.guindastes.map(g => g.i)].map(i => `<h3>${i ? 'Guindaste' + (r.dois ? ' ' + i : '') : 'Geral'}</h3><ul>` +
      r.checks.filter(c => c.g === i).sort((a, b) => ordem[a.status] - ordem[b.status]).map(c => `<li class="${c.status}"><div><span>${esc(c.nome)}</span><b>${NOME[c.status]}</b></div><small>${esc(c.valor)} (${esc(c.limite)})${c.nota ? '. ' + esc(c.nota) : ''}</small>${c.k && c.status !== 'ok' && $(c.k) ? `<button type="button" class="ir" data-ir="${c.k}" aria-label="Corrigir: ${esc(c.nome)}">Ir para o campo</button>` : ''}</li>`).join('') + '</ul>').join('');
    document.querySelectorAll('[data-r]').forEach(e => e.classList.toggle('falta', !e.value.trim() && !/^g\d_cmax$/.test(e.id)));
    for (const g of r.guindastes) $(`g${g.i}_cmax`).classList.toggle('falta', !g.cmax);
    $('nav').innerHTML = [...document.querySelectorAll('fieldset')].map(s => { const n = s.querySelectorAll('.falta').length; return `<a href="#${s.id}">${esc(s.querySelector('legend').textContent.replace(/^\d+\. /, ''))}${n ? ` <b>${n} a preencher</b>` : ''}</a>`; }).join('') + '<a href="#folhas-t">Folhas e PDF</a>';
    folhas = gerar(D, r);
    $('folhas').innerHTML = folhas.join('');
    gravar('rig-plano', D);
  }
  const carregar = d => { D = d; montar(); };
  const confirmar = (t, fn) => { $('confmsg').textContent = t; $('conf').hidden = false; acao = fn; $('sim').focus(); };
  const trocar = (t, fn) => D.exemplo ? fn() : confirmar(t, fn);

  $('form').addEventListener('submit', e => e.preventDefault());
  $('form').addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    D[k] = e.target.value; clearTimeout(timer);
    if (k === 'qtd' || k === 'destino' || k.endsWith('usaman')) { if (k === 'qtd') D.limite = D.qtd === '2' ? '75' : '80'; montar(); $(k).focus(); }
    else timer = setTimeout(atualizar, 200);
  });
  $('form').addEventListener('change', async e => {
    const i = e.target.dataset.frota;
    if (i && frota[e.target.value]) { for (const [k, v] of Object.entries(frota[e.target.value])) if (chaves.has('g' + i + '_' + k)) D['g' + i + '_' + k] = String(v); montar(); aviso('Guindaste carregado. Confira se a tabela vale para este contrapeso e esta base. Informe lança, raio, passadas e carga por patola.'); }
    if (e.target.id === 'logo' && e.target.files[0]) try {
      const im = await createImageBitmap(e.target.files[0]), z = Math.min(1, 416 / im.width, 128 / im.height), c = document.createElement('canvas');
      c.width = Math.max(1, im.width * z); c.height = Math.max(1, im.height * z);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      D.logo = c.toDataURL('image/png'); montar();
    } catch { aviso('Não consegui ler essa imagem. Use PNG ou JPEG.'); }
  });
  const DA_MAQUINA = ['modelo', 'nominal', 'bc', 'bl', 'contrapeso', 'jib', 'vento', 'moitao', 'capmoitao', 'capperna', 'ckgm', 'pesog', 'tabela', 'tabun', 'fonte'];
  $('form').addEventListener('click', e => {
    if (e.target.id === 'tiralogo') { delete D.logo; montar(); }
    const i = e.target.dataset.guardar; if (!i) return;
    const nome = (D['g' + i + '_modelo'] || '').trim();
    if (!nome) return aviso('Preencha marca e modelo antes de salvar o guindaste.');
    // Raio, capacidade e patola mudam a cada içamento: limpos ao carregar para ninguém herdar o valor errado.
    frota[nome] = Object.fromEntries([...DA_MAQUINA.map(k => [k, D['g' + i + '_' + k] || '']), ...['lanca', 'angulo', 'rmax', 'rmin', 'cmax', 'cmin', 'patola', 'passadas', 'cabo'].map(k => [k, ''])]);
    const ok = gravar('rig-frota', frota); montar(); aviso(ok ? `${nome} salvo neste navegador.` : 'Este navegador não permitiu salvar.');
  });
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(atualizar, 200); });
  $('sim').onclick = () => { $('conf').hidden = true; acao(); };
  $('nao').onclick = () => { $('conf').hidden = true; };
  $('novo').onclick = () => trocar('O plano atual será apagado deste navegador. Salve-o antes se precisar dele.', () => { aviso(''); carregar(branco()); $('qtd').focus(); });
  $('ex').onclick = () => trocar('O exemplo vai substituir o plano atual.', () => { aviso(''); carregar(doExemplo()); });
  $('abrir').onclick = () => $('arq').click();
  $('arq').onchange = async e => {
    const a = e.target.files[0]; e.target.value = ''; if (!a) return;
    let d = null; try { d = aceita(JSON.parse(await a.text())); } catch { }
    if (!d) return aviso('Esse arquivo não é um plano salvo por esta ferramenta.');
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
  const iniciar = s => carregar(aceita(s?.D) || aceita(ler('rig-plano')) || doExemplo());
  window.claude?.hot?.ready ? claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data);
}
