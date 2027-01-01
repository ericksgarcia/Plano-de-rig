// Modo Apresentar: tela cheia, câmera que passeia pelo içamento e os números do plano, um assunto por vez.
(function (raiz) {
  const f = raiz.Calc.f, $ = (e, s) => e.querySelector(s);
  const n = (v, c = 1) => v == null ? '-' : f(v, c);
  // Cada passo: nome curto, número grande, unidade, frase, linhas de dados e para onde a câmera olha. Só usa números do plano.
  function passos(d, r) {
    const G = r.guindastes, maq = g => (g.munck ? 'Munck' : 'Guindaste') + (r.dois ? ' ' + g.i : ''), v = (g, k) => String(d[`g${g.i}_${k}`] || '').trim() || '-', l = [];
    l.push({ t: 'Içamento', x: n(r.peso / 1000, 1), u: 'toneladas', p: d.descricao || (d.peca ? 'Içamento de ' + d.peca : 'Peça a içar'), d: [['Peça', d.peca || '-'], ['Medidas', `${n(r.comp)} x ${n(r.larg)} x ${n(r.alt)} m`], ['Equipamento', r.dois ? `${G.length} máquinas juntas` : v(G[0], 'modelo')], ['Local', d.local || '-']], c: { az: 1.0, el: .24 } });
    for (const g of G) l.push({ t: maq(g), x: n(g.pior) + '%', u: 'da capacidade em uso', p: v(g, 'modelo'), ruim: g.pior > r.limite, barra: [g.pior, r.limite],
      d: [['Carga no gancho', n(g.total, 0) + ' kg'], ['Capacidade na tabela', n(g.cmax, 0) + ' kg'], ['Raio máximo', n(g.rmax) + ' m'], g.munck ? ['Altura do gancho', n(g.gancho) + ' m'] : ['Lança', `${n(g.lanca)} m a ${n(g.angulo)}°`]], c: { g: g.i, re: `^(CAMINHAO|SUPERIOR|LANCA|PATOLAS|CONTRAPESO)_${g.i}$`, az: .85, el: .16 } });
    for (const g of G.slice(0, 1)) {
      l.push({ t: 'Amarração', x: n(g.tracao, 0), u: 'kg em cada perna', p: `${v(g, 'ltipo') === '-' ? 'Linga' : v(g, 'ltipo')} de ${n(g.pernas, 0)} perna${g.pernas > 1 ? 's' : ''}${r.dois ? ', guindaste ' + g.i : ''}`, d: [['Comprimento', n(g.lcomp) + ' m'], ['Capacidade do conjunto', v(g, 'lcap') + ' t'], ['Ângulo com a vertical', n(g.beta) + '°'], ['Altura do gancho', n(g.gancho) + ' m']], c: { g: g.i, re: `^(PECA|LINGAS_${g.i})$`, az: 1.15, el: .2 } });
      l.push({ t: 'Patolamento', x: n(g.pressao, 2), u: 'kg/cm² no solo', p: `Solo informado: ${d.solo || '-'} kg/cm²`, ruim: g.pressao > raiz.Calc.num(d.solo), d: [['Carga por patola', n(g.patola, 0) + ' kg'], ['Dormentes', `${v(g, 'dqtd')} de ${v(g, 'dcomp')} x ${v(g, 'dlarg')} cm`], ['Base de apoio', `${v(g, 'bc')} x ${v(g, 'bl')} m`], ['Vento até', n(g.vlim) + ' m/s']], c: { g: g.i, re: `^PATOLAS_${g.i}$`, az: 2.3, el: .3 } });
    }
    l.push({ t: 'Área isolada', x: G.map(g => g.isola).join(' e '), u: 'metros de raio', p: 'Ninguém entra no tracejado vermelho durante o içamento', d: G.map(g => [maq(g), `gancho até ${n(g.rmax)} m`]), c: { chao: 1, az: .5, el: .95 } });
    if (r.hdest > 0 || r.mapa.fim) l.push({ t: 'Posição final', x: n(r.hdest || 0, 2), u: 'metros do piso', p: r.destino === 'carreta' ? 'Peça apoiada na carreta' : r.destino === 'base' ? 'Peça apoiada na base' : 'Peça apoiada no piso', d: [['Altura máxima no trajeto', n(r.sobe, 2) + ' m'], ['Raio máximo', G.map(g => n(g.rmax) + ' m').join(' e ')]], final: true, c: { re: '^(PECA|APOIO|LINGAS_.)$', az: .6, el: .22 } });
    const s = q => r.checks.filter(c => c.status === q).length, bons = s('ok'), ok = r.veredito === 'ok';
    l.push({ t: 'Resultado', x: `${bons} de ${r.checks.length}`, u: 'verificações atendidas', ruim: r.veredito === 'falha', p: { ok: 'Critérios calculados atendidos', atencao: 'Há pontos de atenção a resolver', pendente: 'Faltam dados para concluir', falha: 'Não executar: há critério não atendido' }[r.veredito],
      d: [...(ok ? [] : [['Não atende', s('falha')], ['Pontos de atenção', s('atencao')], ['Faltam dados', s('pendente')]]), ['Folhas do PDF', 'desenhos, memória de cálculo, riscos e conferência'], ['Validade', 'só com a assinatura do responsável técnico']], fim: true, c: { az: 1.9, el: .2 } });
    return l;
  }

  let aberto = null;
  async function abrir(d, r, aoFechar) {
    if (aberto) return; const P = passos(d, r), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, volta = document.activeElement, e = document.createElement('div');
    e.id = 'show'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Apresentação do plano');
    e.innerHTML = `<div id="palco"><p>Montando o modelo 3D</p></div><div id="fala"><div class="cab"><span></span><button type="button" data-s="sai">Fechar</button></div><div id="txt" aria-live="polite"></div><div class="pe"><div class="tr">${P.map((p, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}: ${p.t}"></button>`).join('')}</div><div class="a"><button type="button" data-s="ant">Voltar</button><button type="button" data-s="toca"></button><button type="button" class="p" data-s="prox">Avançar</button></div></div></div>`;
    $(e, '.cab span').textContent = d.exemplo ? 'Exemplo fictício' : [d.empresa, d.numero && 'Plano ' + d.numero].filter(Boolean).join(', ') || 'Plano de rigging';
    const fora = [...document.body.children].filter(x => !x.inert && x.tagName !== 'SCRIPT'); fora.forEach(x => { x.inert = true; }); document.body.append(e); document.body.classList.add('mostra');
    let i = 0, toca = !calmo, relogio, cena = null;
    const fechar = pdf => { if (!aberto) return; aberto = null; clearTimeout(relogio); cena?.parar(); removeEventListener('keydown', tecla, true); e.remove(); fora.forEach(x => { x.inert = false; }); document.body.classList.remove('mostra'); volta?.focus?.({ preventScroll: true }); aoFechar(pdf); };
    const marcar = () => { $(e, '[data-s=toca]').textContent = toca ? 'Pausar' : 'Continuar'; clearTimeout(relogio); if (toca && cena && i < P.length - 1) relogio = setTimeout(() => ir(i + 1), 8000); };
    function ir(k) {
      i = Math.max(0, Math.min(P.length - 1, k)); const p = P[i], t = $(e, '#txt'); t.replaceChildren(); const add = (pai, tag, c, s) => { const x = document.createElement(tag); if (c) x.className = c; if (s != null) x.textContent = s; pai.append(x); return x; };
      add(t, 'h2', '', p.t); add(t, 'strong', p.ruim ? 'ruim' : '', p.x); add(t, 'em', '', p.u);
      if (p.barra && p.barra[0] != null) { const b = add(t, 'div', 'barra'); b.style.setProperty('--u', Math.min(100, p.barra[0]) + '%'); b.style.setProperty('--l', Math.min(100, p.barra[1] || 100) + '%'); add(t, 'small', '', `Limite adotado: ${n(p.barra[1])}%`); }
      add(t, 'p', '', p.p); const l = add(t, 'dl'); for (const [a, b] of p.d) { const q = add(l, 'div'); add(q, 'dt', '', a); add(q, 'dd', '', b); }
      if (p.fim) { const q = add(t, 'button', 'p', 'Baixar o PDF completo'); q.type = 'button'; q.dataset.s = 'pdf'; }
      e.querySelectorAll('[data-i]').forEach((b, j) => { b.classList.toggle('ja', j <= i); j === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
      $(e, '[data-s=ant]').disabled = !i; $(e, '[data-s=prox]').disabled = i === P.length - 1; $(e, '[data-s=toca]').hidden = i === P.length - 1; cena?.ir(p); marcar();
    }
    const tecla = ev => { const a = { Escape: () => fechar(), ArrowRight: () => ir(i + 1), ArrowLeft: () => ir(i - 1) }[ev.key]; if (a && !(ev.target.tagName === 'CANVAS' && ev.key !== 'Escape')) { ev.preventDefault(); ev.stopPropagation(); a(); } else if (ev.key === 'Tab') { const q = [...e.querySelectorAll('button:not(:disabled):not([hidden]),canvas')], a0 = q[0], z = q.at(-1); if (ev.shiftKey && document.activeElement === a0) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a0.focus(); } } };
    addEventListener('keydown', tecla, true);
    e.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.i) { toca = false; ir(+b.dataset.i); } else ({ sai: () => fechar(), pdf: () => fechar(true), ant: () => { toca = false; ir(i - 1); }, prox: () => ir(i + 1), toca: () => { toca = !toca; marcar(); } })[b.dataset.s]?.(); };
    aberto = { fechar }; ir(0); $(e, '[data-s=prox]').focus();
    try { const c = await raiz.Visor3d.palco($(e, '#palco'), r, r.d || d, { calmo, mexeu: () => { toca = false; marcar(); } }); if (!aberto) return c.parar(); cena = c; ir(i); }
    catch (err) { console.error(err); const q = $(e, '#palco p'); if (q) q.textContent = 'Este aparelho não abriu o 3D. Os números continuam valendo.'; }
  }
  raiz.Apresentar = { abrir, passos, aberto: () => !!aberto };
  if (typeof module !== 'undefined') module.exports = raiz.Apresentar;
})(typeof window !== 'undefined' ? window : globalThis);
