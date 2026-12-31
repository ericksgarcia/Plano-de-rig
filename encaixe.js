// Encaixe das peças CAD (pasta cad/) nas medidas de cada guindaste. Formato das peças: triângulos em inteiros de 16 bits, por função e por cor.
(function (raiz) {
  const ARQS = ['at', 'mega', 'rt', 'moitao', 'munck'], prontas = {}; let pedido = null;
  // No navegador os arquivos só entram quando a vista 3D ou o PDF é usado. Se um faltar, sai o desenho simples.
  const carregar = () => pedido ||= typeof document === 'undefined' ? Promise.resolve() : Promise.all(ARQS.map(b => new Promise(ok => {
    if (raiz.CAD?.[b]) return ok(); const s = document.createElement('script'); s.src = `cad/${b}.js`; s.onload = ok; s.onerror = () => { pedido = null; ok(); }; document.head.append(s);
  })));
  function bytes(t) { if (typeof atob !== 'function') return new Uint8Array(Buffer.from(t, 'base64')); const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u; }
  // Prepara uma peça: normais suaves até 35 graus, arestas fortes e pares de triângulos no mesmo plano (para o DXF).
  function preparar(lista) {
    const ps = lista.map(q => { const b = bytes(q.p), a = new Int16Array(b.buffer, b.byteOffset, b.length >> 1), n = Math.floor(a.length / 9) * 9, v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = a[i] * q.e; return { cor: q.cor, v, n: n / 9 }; });
    const T = ps.reduce((s, p) => s + p.n, 0), V = new Float32Array(T * 9), dono = new Uint16Array(T); { let i = 0; ps.forEach((p, k) => { p.i = i; V.set(p.v, i * 9); dono.fill(k, i, i + p.n); i += p.n; }); }
    const ids = new Map(), id = new Int32Array(T * 3); for (let i = 0; i < T * 3; i++) { const k = (Math.round(V[i * 3] * 1000) + 65536) * 17179869184 + (Math.round(V[i * 3 + 1] * 1000) + 65536) * 131072 + Math.round(V[i * 3 + 2] * 1000) + 65536; let j = ids.get(k); if (j === undefined) ids.set(k, j = ids.size); id[i] = j; }
    const N = new Float32Array(T * 3), A = new Float32Array(T);
    for (let t = 0; t < T; t++) { const o = t * 9, a = V[o + 3] - V[o], b = V[o + 4] - V[o + 1], c = V[o + 5] - V[o + 2], d = V[o + 6] - V[o], e = V[o + 7] - V[o + 1], f = V[o + 8] - V[o + 2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, l = Math.hypot(x, y, z); A[t] = l; if (l) { N[t * 3] = x / l; N[t * 3 + 1] = y / l; N[t * 3 + 2] = z / l; } }
    const ini = new Int32Array(ids.size + 1); for (let i = 0; i < T * 3; i++) ini[id[i] + 1]++; for (let i = 1; i < ini.length; i++) ini[i] += ini[i - 1]; const pos = ini.slice(), usa = new Int32Array(T * 3); for (let i = 0; i < T * 3; i++) usa[pos[id[i]]++] = i / 3 | 0;
    const S = new Float32Array(T * 9); for (let i = 0; i < T * 3; i++) { const t = i / 3 | 0, nx = N[t * 3], ny = N[t * 3 + 1], nz = N[t * 3 + 2]; let x = 0, y = 0, z = 0; for (let k = ini[id[i]]; k < ini[id[i] + 1]; k++) { const q = usa[k]; if (nx * N[q * 3] + ny * N[q * 3 + 1] + nz * N[q * 3 + 2] > .819) { x += N[q * 3] * A[q]; y += N[q * 3 + 1] * A[q]; z += N[q * 3 + 2] * A[q]; } } const l = Math.hypot(x, y, z); S[i * 3] = l ? x / l : nx; S[i * 3 + 1] = l ? y / l : ny; S[i * 3 + 2] = l ? z / l : nz; }
    // Só junta em quadrilátero convexo, que todo programa de CAD mostra igual.
    const convexo = (t, k, q, w) => { const pt = i => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]], a = pt(t * 3 + k), b = pt(t * 3 + (k + 1) % 3), c = pt(t * 3 + (k + 2) % 3), d = pt(q * 3 + (w + 2) % 3), n = [N[t * 3], N[t * 3 + 1], N[t * 3 + 2]], g = (p, r, s) => { const u = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], v = [s[0] - r[0], s[1] - r[1], s[2] - r[2]]; return (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; }; return g(d, b, c) > 1e-7 && g(c, a, d) > 1e-7; };
    const viz = new Map(), forte = new Uint8Array(T * 3), par = new Int32Array(T).fill(-1), fios = ps.map(() => []);
    for (let t = 0; t < T; t++) if (A[t]) for (let k = 0; k < 3; k++) {
      const i = t * 3 + k, j = t * 3 + (k + 1) % 3, a = id[i], b = id[j]; if (a === b) continue; const c = a < b ? a * 4194304 + b : b * 4194304 + a, o = viz.get(c); if (o === undefined) { viz.set(c, i); forte[i] = 1; continue; }
      const q = o / 3 | 0, dot = N[t * 3] * N[q * 3] + N[t * 3 + 1] * N[q * 3 + 1] + N[t * 3 + 2] * N[q * 3 + 2], dobra = Math.abs(dot) < .7, L = Math.hypot(V[i * 3] - V[j * 3], V[i * 3 + 1] - V[j * 3 + 1], V[i * 3 + 2] - V[j * 3 + 2]);
      forte[i] = forte[o] = dobra || dono[t] !== dono[q] ? 1 : 0; if (dobra && L > .07) fios[dono[t]].push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2], V[j * 3], V[j * 3 + 1], V[j * 3 + 2]);
      if (dot > .99999 && dono[t] === dono[q] && par[t] === -1 && par[q] === -1 && convexo(t, k, q, o % 3)) { par[t] = q * 3 + o % 3; par[q] = -2 - (t * 3 + k); }
    }
    const cx = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { const k = i % 3; if (V[i] < cx[k]) cx[k] = V[i]; if (V[i] > cx[k + 3]) cx[k + 3] = V[i]; }
    return { caixa: cx, partes: ps.map((p, k) => ({ cor: p.cor, v: p.v, n: S.subarray(p.i * 9, (p.i + p.n) * 9), fio: new Float32Array(fios[k]), forte: forte.subarray(p.i * 3, (p.i + p.n) * 3), par: par.slice(p.i, p.i + p.n).map(x => x >= 0 ? x - p.i * 3 : x < -1 ? x + p.i * 3 : x) })) };
  }
  function base(b) {
    const d = raiz.CAD?.[b]; if (!d) return null; if (prontas[b]?.d === d) return prontas[b];
    const cache = {}; return prontas[b] = { d, id: b, m: d.medidas || {}, tem: n => !!d.pecas[n]?.length, peca: n => d.pecas[n]?.length ? cache[n] ||= preparar(d.pecas[n]) : null };
  }
  const qual = (M, munck) => munck ? 'munck' : M.tipo === 'rt' ? 'rt' : M.eixos.length >= 7 && raiz.CAD?.mega ? 'mega' : 'at';
  // Função de ajuste por trechos: pares [origem, destino]. Mantém as pontas e descarta âncora que inverteria ou deformaria demais.
  function trechos(pares) {
    const u = pares.at(-1), k = [pares[0]]; for (const p of pares.slice(1, -1)) { const a = k.at(-1), i = (p[1] - a[1]) / (p[0] - a[0]), j = (u[1] - p[1]) / (u[0] - p[0]); if (p[0] > a[0] + .05 && u[0] > p[0] + .05 && i > .3 && i < 3.5 && j > .3 && j < 3.5) k.push(p); } k.push(u);
    const n = k.length, ks = k.slice(1).map((p, i) => (p[1] - k[i][1]) / ((p[0] - k[i][0]) || 1)); return x => { let i = 0; while (i < n - 2 && x > k[i + 1][0]) i++; return k[i][1] + (x - k[i][0]) * ks[i]; };
  }
  const escala = (k, c = 0) => x => x * k + c;
  // Leva a peça para o lugar. q = { o: origem, x, y, z: eixos }, f = [ajuste em x, y, z] no referencial da peça.
  function levar(peca, q, f, cores, camada, sai) {
    const [fx, fy, fz] = f, [a, b, c] = [q.x, q.y, q.z], o = q.o;
    const vai = v => { const w = new Float32Array(v.length); for (let i = 0; i < v.length; i += 3) { const x = fx(v[i]), y = fy(v[i + 1]), z = fz(v[i + 2]); w[i] = o[0] + a[0] * x + b[0] * y + c[0] * z; w[i + 1] = o[1] + a[1] * x + b[1] * y + c[1] * z; w[i + 2] = o[2] + a[2] * x + b[2] * y + c[2] * z; } return w; };
    for (const p of peca.partes) { if (!p.v.length) continue; const n = new Float32Array(p.n.length); for (let i = 0; i < n.length; i += 3) for (let k = 0; k < 3; k++) n[i + k] = a[k] * p.n[i] + b[k] * p.n[i + 1] + c[k] * p.n[i + 2]; sai.push({ cor: cores[p.cor] || p.cor, camada, faces: [], tri: vai(p.v), nor: n, fio: vai(p.fio), forte: p.forte, par: p.par }); }
  }
  const eixos = (a, o) => ({ o, x: [Math.cos(a), -Math.sin(a), 0], y: [Math.sin(a), Math.cos(a), 0], z: [0, 0, 1] }); // a = ângulo no mapa, y do mapa para baixo
  const volta = q => ({ ...q, x: q.x.map(v => -v), y: q.y.map(v => -v) });
  const credito = b => { const d = raiz.CAD?.[b]; return d ? `"${d.titulo}", de ${d.autor} (${d.licenca})` : ''; };
  raiz.Encaixe = { carregar, base, qual, trechos, escala, levar, eixos, volta, credito, ARQS };
  if (typeof module !== 'undefined') module.exports = raiz.Encaixe;
})(typeof window !== 'undefined' ? window : globalThis);
