// Cadastro: itens que se preenchem uma vez e se escolhem em cada plano.
// Guarda na conta da pessoa (db do artifact) quando dá; senão, neste navegador.
(function (raiz) {
  const TIPOS = {
    guindaste: { um: 'Guindaste', varios: 'Guindastes', porG: true,
      campos: ['equip', 'prop', 'propcnpj', 'propend', 'manut', 'ano', 'serie', 'modelo', 'nominal', 'bc', 'bl', 'contrapeso', 'jib', 'pesog', 'cauda', 'tabela', 'tabun', 'fonte', 'vento', 'moitao', 'capmoitao', 'roldanas', 'capperna', 'ckgm', 'operador'],
      // Mudam a cada içamento: apagados ao trocar de guindaste, para ninguém herdar o valor errado.
      limpa: ['lanca', 'angulo', 'rmax', 'rmin', 'cmax', 'cmin', 'patola', 'patref', 'mem', 'passadas', 'cabo', 'hgancho', 'bracook', 'manual'],
      nome: d => [d.modelo, d.contrapeso && `contrapeso ${d.contrapeso} t`, d.bc && d.bl && `base ${d.bc} x ${d.bl} m`].filter(Boolean).join(', ') },
    linga: { um: 'Amarração', varios: 'Amarrações', porG: true, campos: ['ltipo', 'ldesc', 'lforn', 'pernas', 'lcomp', 'lkgm', 'lcap', 'lang', 'usaman', 'manilha', 'outros'],
      limpa: [], nome: d => [d.ltipo, d.ldesc, d.pernas && d.lcomp && `${d.pernas} x ${d.lcomp} m`].filter(Boolean).join(' ') },
    apoio: { um: 'Dormentes', varios: 'Dormentes', porG: true, campos: ['dqtd', 'dcomp', 'dlarg'], limpa: [], nome: d => d.dcomp && d.dlarg ? `${d.dqtd || ''} de ${d.dcomp} x ${d.dlarg} cm`.trim() : '' },
    peca: { um: 'Peça', varios: 'Peças', campos: ['peca', 'forma', 'peso', 'origem', 'margem', 'comprimento', 'largura', 'altura', 'pega'], limpa: ['d1', 'd2'], nome: d => d.peca || '' },
    cliente: { um: 'Cliente e local', varios: 'Clientes e locais', campos: ['cliente', 'local', 'area', 'endereco'], limpa: [], nome: d => [d.cliente, d.local, d.area].filter(Boolean).join(', ') },
    equipe: { um: 'Responsáveis', varios: 'Responsáveis', campos: ['elaborador', 'cargoelab', 'aprovador', 'cargoaprov', 'crea'], limpa: [], nome: d => [d.elaborador, d.aprovador].filter(Boolean).join(' e ') },
    empresa: { um: 'Empresa', varios: 'Empresas', campos: ['empresa', 'contato', 'logo'], limpa: [], nome: d => d.empresa || '' },
    plano: { um: 'Plano', varios: 'Planos', nome: d => [d.numero, d.peca, d.cliente].filter(Boolean).join(', ') }
  };
  const CHAVE = 'rig-cad';
  let itens = {}, col = null, modo = 'local', avisar = () => {}, planoOk = () => null;
  const enviando = new Set();
  const novoId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  // Conteúdo de arquivo ou banco é só dado: tipo conhecido, chaves conhecidas, textos.
  function aceita(o) {
    if (!o || typeof o !== 'object' || !Object.hasOwn(TIPOS, o.tipo) || !/^[\w-]{1,60}$/.test(o.id || '') || typeof o.nome !== 'string' || !o.nome.trim()) return null;
    const src = o.dados && typeof o.dados === 'object' ? o.dados : {};
    const dados = o.tipo === 'plano' ? planoOk(src) : Object.fromEntries(TIPOS[o.tipo].campos.filter(k => typeof src[k] === 'string').map(k => [k, src[k]]));
    return dados && { id: o.id, tipo: o.tipo, nome: o.nome.trim().slice(0, 120), padrao: o.padrao === true, em: Number(o.em) || 0, dados };
  }
  function guardarLocal() { try { localStorage.setItem(CHAVE, JSON.stringify(itens)); return true; } catch { return false; } }
  async function enviar(id) {
    if (!col || enviando.has(id) || !itens[id]?.pend) return;
    enviando.add(id); const it = itens[id];
    try {
      if (it.apagado) await col.doc(id).delete(); else { const { pend, ...limpo } = it; await col.doc(id).set(JSON.parse(JSON.stringify(limpo))); }
      if (itens[id] === it) { if (it.apagado) delete itens[id]; else itens[id] = { ...it, pend: undefined }; }
      modo = 'conta';
    } catch (e) { console.warn('cadastro', e?.code); modo = 'local'; }
    enviando.delete(id); guardarLocal(); avisar();
    if (modo === 'conta' && itens[id]?.pend) enviar(id); // mudou enquanto enviava
  }
  function por(it) { itens[it.id] = { ...it, pend: true }; const ok = guardarLocal(); avisar(); enviar(it.id); return ok || !!col; }
  const Cad = {
    TIPOS, aceita,
    iniciar(cb, validaPlano) {
      avisar = cb; planoOk = validaPlano;
      let l = {}; try { l = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { }
      for (const [id, o] of Object.entries(l)) { const a = aceita(o); if (a) itens[id] = { ...a, ...(o.pend && { pend: true }), ...(o.apagado && { apagado: true }) }; }
      // Guindastes salvos pela versão anterior.
      try {
        const v = JSON.parse(localStorage.getItem('rig-frota'));
        if (v && !localStorage.getItem('rig-frota-ok')) { for (const [nome, dados] of Object.entries(v)) { const a = aceita({ id: novoId(), tipo: 'guindaste', nome, dados, em: Date.now() }); if (a) itens[a.id] = { ...a, pend: true }; } guardarLocal(); localStorage.setItem('rig-frota-ok', '1'); }
      } catch { }
      if (raiz.claude?.use) Promise.all([raiz.claude.use('db'), raiz.claude.use('user')]).then(async ([db, user]) => {
        const uid = db && user && await user.id(); if (!uid) return;
        col = db.collection('data/users/' + uid);
        col.onSnapshot(s => {
          const n = {};
          for (const d of s.docs) { const a = aceita({ ...d.data(), id: d.id }); if (a) n[a.id] = a; }
          // O que ainda não subiu daqui prevalece; o resto vem da conta, só quando ela confirma.
          if (s.metadata.fromCache) { itens = { ...itens, ...Object.fromEntries(Object.entries(n).filter(([id]) => !itens[id])) }; }
          else { const p = Object.entries(itens).filter(([, o]) => o.pend); itens = { ...n, ...Object.fromEntries(p) }; if (!p.length) modo = 'conta'; p.forEach(([id]) => enviar(id)); }
          guardarLocal(); avisar();
        }, () => { col = null; modo = 'local'; avisar(); });
      }).catch(() => { });
    },
    modo: () => modo,
    lista: tipo => Object.values(itens).filter(o => !o.apagado && (!tipo || o.tipo === tipo)).sort((a, b) => tipo === 'plano' ? b.em - a.em : a.nome.localeCompare(b.nome, 'pt-BR')),
    item: id => itens[id] && !itens[id].apagado ? itens[id] : null,
    padrao: tipo => Cad.lista(tipo).find(o => o.padrao) || null,
    repetido: (tipo, nome, id) => Cad.lista(tipo).some(o => o.id !== id && o.nome.toLowerCase() === nome.trim().toLowerCase()),
    salvar(tipo, nome, dados, id) {
      const a = aceita({ id: id || novoId(), tipo, nome, dados, em: Date.now(), padrao: !!Cad.item(id)?.padrao });
      return a && por(a) ? a : null;
    },
    marcar(id, sim) { const it = Cad.item(id); if (sim) Cad.lista(it.tipo).filter(o => o.padrao).forEach(o => por({ ...o, padrao: false })); por({ ...it, padrao: sim }); },
    apagar(id) { const it = Cad.item(id); if (it) por({ ...it, apagado: true }); return () => por({ ...it, apagado: undefined }); },
    copia: () => ({ cadastroRig: 1, itens: Cad.lista().map(({ pend, ...o }) => o) }),
    // Junta ao que existe. Mesmo id: fica o mais recente.
    juntar(o) { let n = 0; for (const x of o.itens) { const a = aceita(x); if (a && !(itens[a.id] && !itens[a.id].apagado && itens[a.id].em >= a.em)) { por({ ...a, padrao: a.padrao && !Cad.padrao(a.tipo) }); n++; } } return n; }
  };
  raiz.Cad = Cad;
})(window);
