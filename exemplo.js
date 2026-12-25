// Exemplo fictício: dois guindastes tirando uma motoniveladora de 18 t.
(function (raiz) {
  const g = (i, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => ['g' + i + '_' + k, v]));
  raiz.Exemplo = {
    exemplo: true, qtd: '2', empresa: 'Sua Empresa Ltda.', contato: 'Endereço, telefone e e-mail', numero: 'EXEMPLO-001', revisao: '0', data: '',
    cliente: 'Cliente de exemplo', local: 'Pátio de exemplo', area: 'Área de carga', descricao: 'Içamento e carregamento de motoniveladora',
    elaborador: '', cargoelab: 'Supervisor de rigging', aprovador: '', cargoaprov: 'Eng. mecânico', crea: '', art: '',
    peca: 'Motoniveladora', peso: '18000', origem: 'fabricante', margem: '0', comprimento: '9', largura: '2,6', altura: '3,4', pega: '1,2', sobe: '1,6',
    d1: '2', d2: '4,68', limite: '75', solo: '4', ventoprev: '6', rede: 'nao', obs: '',
    ...g(1, { modelo: 'Guindaste telescópico 80 t', nominal: '80', bc: '7,7', bl: '6,3', contrapeso: '3', pesog: '', lanca: '21,9', angulo: '69,6',
      rmax: '8', rmin: '8', cmax: '23500', cmin: '23500', fonte: 'Exemplo', jib: '0', moitao: '595', capmoitao: '55', passadas: '4', capperna: '5000', cabo: '11,5', ckgm: '1,81',
      ltipo: 'Linga de corrente', ldesc: 'Ø19 mm', pernas: '2', lcomp: '12', vao: '1,78', lkgm: '7,92', lcap: '14', lang: '45', usaman: 'nao', manilha: '', outros: '0',
      patola: '40040', dqtd: '4', dcomp: '140', dlarg: '20', vento: '9,9' }),
    ...g(2, { modelo: 'Guindaste telescópico 60 t', nominal: '60', bc: '6', bl: '7,2', contrapeso: '4,6', pesog: '', lanca: '17,3', angulo: '61',
      rmax: '7', rmin: '7', cmax: '18000', cmin: '18000', fonte: 'Exemplo', jib: '0', moitao: '610', capmoitao: '60', passadas: '4', capperna: '5000', cabo: '10', ckgm: '1,45',
      ltipo: 'Linga de corrente', ldesc: 'Ø19 mm', pernas: '2', lcomp: '4', vao: '0,474', lkgm: '7,92', lcap: '16', lang: '45', usaman: 'nao', manilha: '', outros: '0',
      patola: '34255', dqtd: '4', dcomp: '140', dlarg: '20', vento: '9,9' })
  };
  if (typeof module !== 'undefined') module.exports = raiz.Exemplo;
})(typeof window !== 'undefined' ? window : globalThis);
