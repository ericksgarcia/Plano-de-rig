// Exemplo fictício: dois guindastes tirando uma motoniveladora de 18 t.
(function (raiz) {
  const g = (i, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => ['g' + i + '_' + k, v]));
  raiz.Exemplo = {
    exemplo: true, qtd: '2', empresa: 'Sua Empresa Ltda.', contato: 'Endereço, telefone e e-mail', numero: 'EXEMPLO-001', revisao: '0', data: '',
    cliente: 'Cliente de exemplo', local: 'Pátio de exemplo', area: 'Área de carga', descricao: 'Içamento e carregamento de motoniveladora',
    elaborador: '', cargoelab: 'Supervisor de rigging', aprovador: '', cargoaprov: 'Eng. mecânico', crea: '', art: '',
    peca: 'Motoniveladora', peso: '18000', origem: 'fabricante', margem: '0', comprimento: '9', largura: '2,6', altura: '3,4', pega: '1,8', sobe: '1,6',
    forma: 'rodas', saida: 'piso', vira: 'nao', destino: 'carreta', hdest: '1,2', d1: '2', d2: '4,68', limite: '75', solo: '4', incl: '0', ventoprev: '6', rede: 'nao', nr18: 'nao', obs: '',
    ...g(1, { modelo: 'Guindaste telescópico 80 t', nominal: '80', bc: '7,7', bl: '6,3', contrapeso: '3', pesog: '', lanca: '21,9', angulo: '64,5',
      rmax: '8', rmin: '', cmax: '', cmin: '', tabun: 'kg', tabela: 'lança 17,3 21,9 26,5\n6 31000 30000 26000\n7 27000 26500 24000\n8 24000 23500 21500\n9 20500 20000 19000\n10 17500 17000 16500\n12 12500 12200 12000\n14 9300 9100 9000\n16 - 7000 6900', fonte: 'Exemplo', jib: '0', moitao: '595', capmoitao: '55', passadas: '4', capperna: '5000', cabo: '11,5', ckgm: '1,81',
      ltipo: 'Linga de corrente', ldesc: 'Ø19 mm', pernas: '2', lcomp: '12', vao: '1,78', lkgm: '7,92', lcap: '14', lang: '45', usaman: 'nao', manilha: '', outros: '0',
      patola: '40040', dqtd: '4', dcomp: '140', dlarg: '20', vento: '9,9' }),
    ...g(2, { modelo: 'Guindaste telescópico 60 t', nominal: '60', bc: '6', bl: '7,2', contrapeso: '4,6', pesog: '', lanca: '17,3', angulo: '58,5',
      rmax: '7', rmin: '', cmax: '', cmin: '', tabun: 'kg', tabela: 'lança 14 17,3 20,6\n5 26000 25000 22000\n6 22000 21500 19500\n7 18500 18000 17000\n8 15000 14800 14500\n9 12300 12200 12000\n10 10200 10100 10000\n12 - 7300 7300', fonte: 'Exemplo', jib: '0', moitao: '610', capmoitao: '60', passadas: '4', capperna: '5000', cabo: '10', ckgm: '1,45',
      ltipo: 'Linga de corrente', ldesc: 'Ø19 mm', pernas: '2', lcomp: '4', vao: '0,474', lkgm: '7,92', lcap: '16', lang: '45', usaman: 'nao', manilha: '', outros: '0',
      patola: '34255', dqtd: '4', dcomp: '140', dlarg: '20', vento: '9,9' })
  };
  if (typeof module !== 'undefined') module.exports = raiz.Exemplo;
})(typeof window !== 'undefined' ? window : globalThis);
