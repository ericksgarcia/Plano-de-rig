"""Segunda conta: refaz em Python, sem usar calc.js, os números de planos sorteados e compara.
Uso: python3 testes/segunda-conta.py [quantos]"""
import json, math, subprocess, sys, pathlib
RAIZ = pathlib.Path(__file__).resolve().parent.parent
GERA = r"""
const Mapa=require('./mapa.js'),ex=require('./exemplo.js');let s=+process.argv[2]||7;const R=()=>(s=s*16807%2147483647)/2147483647,e=(a,b,c=2)=>String(+(a+R()*(b-a)).toFixed(c)).replace('.',','),de=l=>l[Math.floor(R()*l.length)],out=[];
for(let i=0;i<+process.argv[1];i++){const d={...ex,exemplo:false,qtd:de(['1','2']),peso:e(500,30000,0),margem:e(0,20,0),comprimento:e(1,12),largura:e(.5,4),altura:e(.5,4),pega:e(.2,3),sobe:e(.1,6),d1:e(.5,5),d2:e(.5,5),limite:e(60,90,0),solo:e(1,8,1),ventoprev:e(1,40,1),ventoun:de(['','km/h']),ventotipo:de(['','media10','rajada10'])};
for(const g of ['g1_','g2_'])Object.assign(d,{[g+'rmax']:e(5,17,1),[g+'rmin']:de(['',e(5,9,1)]),[g+'lanca']:de(g==='g1_'?['17,3','21,9','26,5']:['14','17,3','20,6']),[g+'angulo']:de(['',e(40,80,1)]),[g+'moitao']:e(100,900,0),[g+'passadas']:e(1,10,0),[g+'cabo']:de(['',e(2,20,1)]),[g+'ckgm']:e(.8,3),[g+'jib']:e(0,500,0),[g+'pernas']:de(['1','2','3','4']),[g+'lcomp']:e(1.5,8),[g+'vao']:e(0,4),[g+'lkgm']:e(.5,9),[g+'outros']:e(0,200,0),[g+'patola']:de(['',e(9000,50000,0)]),[g+'pesog']:e(20000,60000,0),[g+'dqtd']:e(1,8,0),[g+'vento']:e(7,14,1)});
const copia={...d},r=Mapa.analisar(d);out.push({d:copia,g:r.guindastes.map(g=>Object.fromEntries(['total','util','utilMin','beta','tracao','angulo','ponta','pesoCabo','patola','pressao','vlim','vprev','cmax','cmin','gancho'].map(k=>[k,g[k]]))),checks:r.checks.map(c=>[c.g,c.nome,c.status]),v:r.veredito})}
console.log(JSON.stringify(out))"""
quantos = sys.argv[1] if len(sys.argv) > 1 else '2000'
planos = json.loads(subprocess.run(['node', '-e', GERA, quantos, '7'], cwd=RAIZ, capture_output=True, text=True, check=True).stdout)

def n(t): return float(t.replace(',', '.')) if t else None
def tabela(txt, lanca, raio):
    linhas = [l.split() for l in txt.split('\n')]; col = [n(x) for x in linhas[0][1:]].index(lanca) + 1
    pts = sorted((n(l[0]), None if l[col] == '-' else n(l[col])) for l in linhas[1:])
    if raio < pts[0][0]: return None
    return next((c for r, c in pts if r >= raio), None)  # vale o próximo raio da tabela, sem interpolar

dif, contas = [], 0
def igual(i, nome, a, b):
    global contas; contas += 1
    if (a is None) != (b is None) or a is not None and abs(a - b) > 1e-6 * max(1, abs(a)): dif.append((i, nome, a, b))
for i, x in enumerate(planos):
    d = x['d']; dois = d['qtd'] == '2'; carga = n(d['peso']) * (100 + n(d['margem'])) / 100; st = {(g, nome): s for g, nome, s in x['checks']}
    for k, g in enumerate(x['g'], 1):
        q = lambda c: n(d[f'g{k}_{c}'])
        parte = carga * (n(d['d2'] if k == 1 else d['d1']) / (n(d['d1']) + n(d['d2'])) if dois else 1)
        rmax, rmin, L = q('rmax'), q('rmin') or q('rmax'), q('lanca'); cmax, cmin = tabela(d[f'g{k}_tabela'], L, rmax), tabela(d[f'g{k}_tabela'], L, rmin)
        igual(i, 'cmax', cmax, g['cmax']); igual(i, 'cmin', cmin if cmin or rmin != rmax else cmax, g['cmin'])
        meia = q('vao') / 2; alt = math.sqrt(q('lcomp')**2 - meia**2) if meia < q('lcomp') else None
        gancho = None if alt is None else n(d['sobe']) + n(d['pega']) + alt; igual(i, 'gancho', gancho, g['gancho'])
        ang = q('angulo') or (math.degrees(math.atan2(math.sqrt(L*L - rmax*rmax), rmax)) if rmax < L else None); igual(i, 'angulo', ang, g['angulo'])
        ponta = None if ang is None else 2.5 + L * math.cos(math.radians(90 - ang)); igual(i, 'ponta', ponta, g['ponta'])
        cabo = q('cabo') if d[f'g{k}_cabo'] else None if ponta is None or gancho is None else max(0, ponta - gancho)
        pc = None if cabo is None else cabo * q('ckgm') * q('passadas'); igual(i, 'pesoCabo', pc, g['pesoCabo'])
        total = None if pc is None else parte + q('moitao') + q('pernas') * q('lcomp') * q('lkgm') + q('outros') + pc + q('jib'); igual(i, 'total', total, g['total'])
        igual(i, 'util', 100 * total / cmax if total and cmax else None, g['util'])
        contam = 1 if q('pernas') == 1 else 2; igual(i, 'tracao', None if alt is None else parte * q('lcomp') / alt / contam, g['tracao'])
        pat = q('patola') or (None if total is None else .75 * (q('pesog') + 1000 * q('contrapeso') + total)); igual(i, 'patola', pat, g['patola'])
        pr = None if pat is None else pat / (q('dqtd') * q('dcomp') * q('dlarg')); igual(i, 'pressao', pr, g['pressao'])
        area = max(n(d['comprimento']), n(d['largura'])) * n(d['altura']); fv = min(1, math.sqrt(1.2 * n(d['peso']) / 1000 / (1.2 * area))); igual(i, 'vlim', q('vento') * fv, g['vlim'])
        v = n(d['ventoprev']) / (3.6 if d['ventoun'] else 1); z = None if ponta is None else max(10, ponta)
        if d['ventotipo']: v = None if z is None else v * ((z / 10)**.14 + .4) / (1.4 if d['ventotipo'] == 'rajada10' else 1)
        igual(i, 'vprev', v, g['vprev'])
        # A situação de cada critério também é refeita. Dado ausente nunca pode dar "ok".
        def crit(nome, valor, lim):
            global contas; contas += 1; esp = 'pendente' if valor is None or lim is None else 'ok' if valor <= lim + 1e-9 else 'falha'
            if st.get((k, nome)) != esp: dif.append((i, nome, esp, st.get((k, nome))))
        us = [total / c * 100 if total and c else None for c in (cmax, cmin or (cmax if rmin == rmax else None))]
        crit('Utilização da capacidade', None if None in us else max(us), n(d['limite'])); crit('Pressão no solo', pr, n(d['solo'])); crit('Vento', v, q('vento') * fv)
        crit('Cabo do guincho', total, q('passadas') * q('capperna')); crit('Capacidade da linga', parte / 1000, q('lcap'))
        crit('Capacidade do moitão', None if total is None else (parte + q('pernas') * q('lcomp') * q('lkgm') + q('outros')) / 1000, q('capmoitao'))
    if x['v'] == 'ok' and any(s != 'ok' for *_, s in x['checks']): dif.append((i, 'veredito', '', x['v']))
print(f'{len(planos)} planos, {contas} comparações, {len(dif)} diferenças')
for l in dif[:12]: print('  ', l)
sys.exit(bool(dif))
