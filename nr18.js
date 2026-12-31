// NR-18 (texto vigente em 2026), item 18.10.1.17: o que o plano de carga precisa conter, e o que falta neste plano.
(function (raiz) {
  const tx = v => String(v ?? '').trim();
  // Uma linha por requisito: { item, exige, tem, k }. tem vazio = falta; k = campo que resolve.
  function itens(d, r) {
    const l = [], G = r.guindastes, gn = i => r.dois ? ` (guindaste ${i})` : '', add = (item, exige, tem, k) => l.push({ item, exige, tem: tx(tem), k });
    // Junta só quando está tudo preenchido; senão aponta o primeiro campo vazio.
    const junto = (item, exige, partes) => { const vazio = partes.find(p => !tx(p[1])); add(item, exige, vazio ? '' : partes.map(p => (p[2] || '') + tx(p[1])).join('; '), vazio?.[0]); };
    junto('a', 'Endereço do local e duração prevista', [['endereco', d.endereco], ['duracao', d.duracao, 'duração: ']]);
    for (const g of G) {
      const p = `g${g.i}_`, v = k => d[p + k];
      junto('b', 'Dono do equipamento: razão social, CNPJ e endereço' + gn(g.i), [[p + 'prop', v('prop')], [p + 'propcnpj', v('propcnpj'), 'CNPJ '], [p + 'propend', v('propend')]]);
      junto('b', 'Responsável por montagem e manutenção: nome, CNPJ e endereço' + gn(g.i), [[p + 'manut', v('manut')]]);
      junto('c', 'Tipo, modelo, ano, capacidade e dimensões' + gn(g.i), [[p + 'modelo', v('modelo')], [p + 'ano', v('ano'), 'ano '], [p + 'nominal', v('nominal') && v('nominal') + ' t'], [p + 'bc', v('bc') && v('bl') && `base ${v('bc')} x ${v('bl')} m`]]);
    }
    add('d', 'Croqui com área coberta, interferências, carga e descarga', r.mapa?.ativo ? 'Folha Vista de topo' : '', 'mapa');
    add('e', 'Isolamento das áreas sob a carga e vizinhas', d.isola, 'isola');
    for (const g of G) { const p = `g${g.i}_`; junto('f', 'Dispositivos e acessórios de içamento' + gn(g.i), [[p + 'ltipo', d[p + 'ltipo']], [p + 'pernas', d[p + 'pernas'], 'pernas: '], [p + 'lcap', d[p + 'lcap'] && d[p + 'lcap'] + ' t']]); }
    add('g', 'Procedimentos especiais, percurso e sequência', 'Folha Sequência da operação');
    add('h', 'Lista de verificação do equipamento e dos acessórios', 'Folha Lista de verificação, a preencher e assinar no dia');
    add('i', 'Lista de verificação da plataforma de carga e descarga', d.plataf === 'nao' ? 'Não há plataforma' : d.plataf === 'sim' ? tx(d.platafdoc) && 'Anexa: ' + tx(d.platafdoc) : '', d.plataf === 'sim' ? 'platafdoc' : 'plataf');
    add('j', 'Medidas quando há outro equipamento de guindar no local', d.outro === 'nao' ? 'Não há outro equipamento' : d.outro === 'sim' ? d.outromed : '', d.outro === 'sim' ? 'outromed' : 'outro');
    junto('18.10.1.16', 'Elaborado por profissional legalmente habilitado', [['aprovador', d.aprovador], ['crea', d.crea, 'CREA '], ['art', d.art, 'ART ']]);
    add('18.10.1.18', 'Análise de risco da movimentação', 'Folha Análise de risco, a completar no local');
    add('18.10.1.19', 'Permissão de trabalho, se não for rotina', d.rotina === 'sim' ? 'Movimentação rotineira' : d.rotina === 'nao' ? tx(d.pt) && 'PT ' + tx(d.pt) : '', d.rotina === 'nao' ? 'pt' : 'rotina');
    return l;
  }
  const verificacoes = (d, r) => d.nr18 !== 'sim' ? [] : itens(d, r).filter(x => !x.tem).map(x => ({ g: 0, nome: 'NR-18, item ' + x.item, status: 'pendente', valor: 'falta', limite: 'exigido na norma', nota: x.exige + '.' + (x.k === 'mapa' ? ' Arraste os guindastes e a peça no mapa.' : ''), k: x.k || '' }));

  // Lista de verificação do dia. Base: 18.10.1.24 a 18.10.1.27 da NR-18.
  function lista(d, r) {
    const todos = r.guindastes.every(g => g.munck), algum = r.guindastes.some(g => g.munck), l = [
      ['Documentos', 'Manutenção em dia, operador e sinaleiro com comprovante de capacitação'],
      ['Documentos', 'Tabela de carga em português, legível, no posto do operador'],
      ['Segurança', 'Limitador de carga e de momento funcionando, com alarme'],
      ['Segurança', 'Alarme sonoro acionado pelo operador'],
      ['Segurança', 'Trava do gancho inteira e fechando'],
      ['Segurança', 'Extintor no lugar e dentro da validade']];
    if (!todos) l.push(['Segurança', 'Limitador de altura do moitão funcionando'], ['Segurança', 'Anemômetro e indicadores de nível funcionando'], ['Cabo', 'Cabo de aço sem fios partidos, amassado ou dobra; bem assentado no tambor'], ['Cabo', 'Polias com proteção contra saída do cabo'], ['Lança', 'Lança sem trinca, amassado ou folga; contrapeso conforme o plano']);
    if (algum) l.push(['Munck', 'Braços, pinos, travas e fixação ao chassi sem trinca ou folga'], ['Munck', 'Freio de estacionamento acionado e rodas calçadas'], ['Munck', 'Controle remoto ou comandos identificados em português']);
    l.push(['Hidráulica', 'Sem vazamento em mangueiras, cilindros e válvulas'], ['Patolas', 'Patolas abertas e travadas, sapatas inteiras, dormentes conforme o plano'],
      ['Acessórios', 'Lingas, manilhas e ganchos com capacidade e identificação legíveis'], ['Acessórios', 'Lingas sem corte, dobra, desgaste ou deformação'], ['Área', 'Isolamento e sinalização montados; ninguém sob a carga']);
    return l;
  }
  raiz.Nr18 = { itens, verificacoes, lista };
  if (typeof module !== 'undefined') module.exports = raiz.Nr18;
})(typeof window !== 'undefined' ? window : globalThis);
