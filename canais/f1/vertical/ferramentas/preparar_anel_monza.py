"""Tira da pista oficial ks_monza66 (Assetto Corsa, só leitura) o anel de alta velocidade de 1955 e o traçado combinado de 10 km,
nas coordenadas da nossa pista de hoje (preparar_monza.py). Quem usa é src/comum/anel_monza.ts.
Uso: python preparar_anel_monza.py <pasta ks_monza66> <pasta com circuito.json e circuito.bin> [pasta public ...]
Saída: anel_monza.json + anel_monza.bin (na pasta da pista e em cada pasta public).
O perfil da inclinação é o do modelo, sem exagero: o script imprime o ângulo máximo de cada curva."""
import json, mmap, struct, sys
from pathlib import Path
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d, distance_transform_edt
from scipy.spatial import cKDTree
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))
from kn5_para_glb import L as Leitor

KS, PISTA, PUB = Path(sys.argv[1]), Path(sys.argv[2]), [Path(x) for x in sys.argv[3:]]
# as duas pistas saíram do mesmo levantamento: só muda a origem (achada casando ponte, reta, Lesmos e as curvas do anel; giro nulo)
ORIGEM = np.array([-187.038, 47.60, 152.910])
rng = np.random.default_rng(11)

# ---------------------------------------------------------------- pista de hoje
man = json.loads((PISTA / "circuito.json").read_text()); buf = (PISTA / "circuito.bin").read_bytes()
pega = lambda r, t="<f4": np.frombuffer(buf, t, r[1], r[0])
X0, Z0, PG, W, H = man["grade"]; ALT = pega(man["alt"]).reshape(H, W).astype(float); VAZIO = pega(man["vazio"]).reshape(H, W) > .5
carro = pega(man["carro"]).reshape(-1, 7).astype(float); LIN, YLIN = carro[:, [0, 2]], carro[:, 1]; T_LIN = cKDTree(LIN)
def bil(G, x, z):
    u, v = np.clip((x - X0) / PG, 0, W - 1.001), np.clip((z - Z0) / PG, 0, H - 1.001); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
    return (G[j, i] * (1 - a) + G[j, i + 1] * a) * (1 - b) + (G[j + 1, i] * (1 - a) + G[j + 1, i + 1] * a) * b
def tris_de(g):
    m = man["malhas"][g]; return pega(m["pos"]).reshape(-1, 3)[pega(m["ind"], "<u4").reshape(-1, 3)].astype(float)

# ---------------------------------------------------------------- pista de 1966
def ler(nome):
    with open(KS / nome, "rb") as fh: r = Leitor(mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ)); assert r.raw(6) == b"sc6969"
    v = r.u(); mats, ms = [], []
    if v > 5: r.u()
    for _ in range(r.u()): r.u(); r.s_(); k = r.u(); r.p += k
    for _ in range(r.u()):
        q = r.s_(); r.s_(); r.by(); r.by()
        if v > 4: r.u()
        for _ in range(r.u()): r.s_(); r.f(10)
        for _ in range(r.u()): r.s_(); r.u(); r.s_()
        mats.append(q)
    def no(M):
        t = r.u(); q = r.s_(); nf = r.u(); r.by()
        if t == 1: M = np.array(r.f(16)).reshape(4, 4) @ M
        else:
            r.raw(3); passo = 44 if t == 2 else 76
            if t == 3: [(r.s_(), r.f(16)) for _ in range(r.u())]
            nv = r.u(); V = np.frombuffer(r.raw(nv * passo), "<f4").reshape(nv, passo // 4); ni = r.u(); I = np.frombuffer(r.raw(ni * 2), "<u2").reshape(-1, 3).astype(int); m = r.u(); r.u()
            if t == 2: r.f(6); r.by()
            else: r.f(2)
            if len(I): ms.append((q, mats[m], ((np.c_[V[:, :3], np.ones(nv)] @ M)[:, :3] + ORIGEM)[I]))
        for _ in range(nf): no(M)
    no(np.eye(4)); return ms
M66 = ler("ks_monza66.kn5") + ler("6.kn5")
junta = lambda f: np.concatenate([t for q, m, t in M66 if f(q, m)])
d = (KS / "full/ai/fast_lane.ai").read_bytes(); n = np.frombuffer(d[:16], "<i4")[1]
IA = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5)[:, :3].astype(float) + ORIGEM
S = np.r_[0, np.cumsum(np.hypot(*np.diff(IA[:, [0, 2]], axis=0).T))]; COMP = S[-1] + np.hypot(*(IA[0] - IA[-1])[[0, 2]])
print("traçado combinado", round(COMP), "m")

# ---------------------------------------------------------------- o anel fora da reta principal: do metro 5960 ao 9700 do traçado combinado
PASSO, DE, ATE = 3.0, 5960.0, 9700.0; sa = np.arange(DE, ATE + .1, PASSO); N = len(sa)
c = np.stack([gaussian_filter1d(np.interp(sa, S, IA[:, k]), 6, mode="nearest") for k in (0, 2)], 1)
piso = junta(lambda q, m: m == "oval-shader" and "Object621" not in q or (m == "apsh-shader" and ("ROAD" in q or q.startswith("asph_oval"))))
chao = junta(lambda q, m: m in ("grass-shader", "sbancamento", "grass_ext-shader", "sand") and not q.startswith("AC_"))
def rumo(c):
    t = np.gradient(c, axis=0); t = gaussian_filter1d(t / np.linalg.norm(t, axis=1)[:, None], 3, axis=0, mode="nearest"); t /= np.linalg.norm(t, axis=1)[:, None]
    return t, np.stack([-t[:, 1], t[:, 0]], 1)      # lado > 0 = à direita de quem anda (o miolo do anel); lado < 0 = a borda alta
class Fatia:
    def __init__(s, t): s.t = t; s.c = t.mean(1)[:, [0, 2]]; s.r = np.linalg.norm(t[:, :, [0, 2]] - s.c[:, None], axis=2).max(1); s.T = cKDTree(s.c); s.rm = np.percentile(s.r, 99.5); s.g = np.flatnonzero(s.r > s.rm)
    def corta(s, p, t, lado, meia):
        k = np.unique(np.r_[s.T.query_ball_point(p, meia + s.rm), s.g]).astype(int); q = s.t[k]; w = q[:, :, [0, 2]] - p; d = w @ t; l = w @ lado; k = (d.min(1) <= 0) & (d.max(1) > 0); d, l, y = d[k], l[k], q[k][:, :, 1]; o = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            m = (d[:, a] <= 0) != (d[:, b] <= 0); u = np.where(m, d[:, a] / np.where(m, d[:, a] - d[:, b], 1), 0); o.append(np.where(m[:, None], np.stack([l[:, a] + u * (l[:, b] - l[:, a]), y[:, a] + u * (y[:, b] - y[:, a])], 1), np.nan))
        o = np.stack(o, 1); r = np.array([x[~np.isnan(x[:, 0])][:2] for x in o if (~np.isnan(x[:, 0])).sum() >= 2]); return r.reshape(-1, 2, 2)
def altura_na_fatia(seg, l, topo=True):
    y = np.full(len(l), np.nan)
    for (a, ya), (b, yb) in seg:
        if a > b: a, ya, b, yb = b, yb, a, ya
        k = (l >= a - .02) & (l <= b + .02)
        if b - a < 1e-4 or not k.any(): continue
        v = ya + (l[k] - a) / (b - a) * (yb - ya); y[k] = np.where(np.isnan(y[k]), v, np.maximum(y[k], v))
    return y
FP, FC = Fatia(piso), Fatia(chao); fino = np.arange(-22, 22.01, .1)
for volta in range(2):      # 1ª passada: acha as bordas a partir da linha do jogo; 2ª: confere já no meio do anel
    tg, dr = rumo(c); bor = np.full((N, 2), np.nan)
    for i in range(N):
        y = altura_na_fatia(FP.corta(c[i], tg[i], dr[i], 24), fino); y0 = len(fino) // 2; ok = ~np.isnan(y)
        if not ok[y0]: continue
        a = b = y0
        while a > 0 and ok[a - 1] and abs(y[a - 1] - y[a]) < .25: a -= 1
        while b < len(fino) - 1 and ok[b + 1] and abs(y[b + 1] - y[b]) < .25: b += 1
        bor[i] = fino[a], fino[b]
    larg = bor[:, 1] - bor[:, 0]; bom = (larg > 7) & (larg < 14.5)
    print("passada", volta, "largura p5/50/95", np.nanpercentile(larg, [5, 50, 95]).round(1), "fora do padrão", (~bom).sum(), "metros", sa[~bom][:6], sa[~bom][-6:])
    for k in (0, 1): bor[:, k] = gaussian_filter1d(np.interp(sa, sa[bom], bor[bom, k]), 3, mode="nearest")
    if volta == 0: c = c + dr * bor.mean(1)[:, None]
meio = bor.mean(1); MEIA = (bor[:, 1] - bor[:, 0]) / 2
KP = 12; u = np.linspace(-1, 1, KP + 1); perfil = np.full((N, KP + 1), np.nan)
for i in range(N):
    perfil[i] = altura_na_fatia(FP.corta(c[i], tg[i], dr[i], 24), meio[i] + u * (MEIA[i] - .06))
for k in range(KP + 1): q = ~np.isnan(perfil[:, k]); perfil[:, k] = gaussian_filter1d(np.interp(sa, sa[q], perfil[q, k]), 1.2, mode="nearest")
c = c + dr * meio[:, None]
# a borda de cima do modelo tem um cordão que passa da conta: o real chega a 80% (38,7 graus) no alto e é esse o teto
for k in range(KP - 1, -1, -1): perfil[:, k] = np.minimum(perfil[:, k], perfil[:, k + 1] + .80 * MEIA * (u[1] - u[0]))
ang = np.degrees(np.arctan2(-np.diff(perfil, axis=1), np.diff(u) * MEIA[:, None])); incl = np.degrees(np.arctan2(perfil[:, 0] - perfil[:, -1], 2 * MEIA))
norte, sul = (sa > 6200) & (sa < 7300), (sa > 8200) & (sa < 9400)
for nome, q in (("curva norte", norte), ("curva sul", sul)): print(nome, "inclinação no alto: máx", ang[q].max().round(1), "graus; corda média", incl[q].max().round(1), "graus; altura", (perfil[q, 0] - perfil[q, -1]).max().round(1), "m; meia largura", MEIA[q].mean().round(1))

# ---------------------------------------------------------------- terreno em volta: fatias do chão de 1966, que se emendam no terreno de hoje
lados = np.r_[-46, -40, -34, -29, -25, -21.5, -18.5, -16, -14, -12, -10.5, -9, -7.5, -6, -4, -2, 0, 2, 4, 5.5, 6.5, 8, 10, 12, 14, 16, 18.5, 21.5, 25, 29, 34, 40, 46]
perto = np.abs(bil(ALT, c[:, 0], c[:, 1])); terr = np.full((N, len(lados)), np.nan)
for i in range(N): terr[i] = altura_na_fatia(FC.corta(c[i], tg[i], dr[i], 48), lados)
# debaixo da pista inclinada o chão não pode furar o concreto
xz = c[:, None] + dr[:, None] * lados[None, :, None]; hoje = bil(ALT, xz[..., 0], xz[..., 1]); vz = bil(VAZIO.astype(float), xz[..., 0], xz[..., 1]) > .02
# correção de altura ao longo do anel: onde o mod de hoje tem gramado de verdade ao lado do anel, os dois chãos têm de bater
q = ~np.isnan(terr) & ~vz & (np.abs(lados) > 9) & (np.abs(lados) < 26) & (T_LIN.query(xz.reshape(-1, 2))[0].reshape(xz.shape[:2]) > 25); dif = np.where(q, hoje - terr, np.nan); med = np.array([np.nanmedian(x) if (~np.isnan(x)).sum() > 3 else np.nan for x in dif]); k = ~np.isnan(med)
print("diferença de altura para o chão de hoje (m)", np.nanpercentile(med, [5, 50, 95]).round(2), "em", k.sum(), "de", N, "fatias")
sobe = gaussian_filter1d(np.interp(sa, sa[k], np.clip(med[k], -1.2, 1.2)), 25, mode="nearest"); 
perfil += sobe[:, None]; terr += sobe[:, None]
# nas pontas, onde o anel se junta à reta principal de hoje, ele acompanha o asfalto atual
pp = np.clip((6190 - sa) / 80, 0, 1) + np.clip((sa - 9385) / 40, 0, 1); xp = c[:, None] + dr[:, None] * (u[None] * MEIA[:, None])[..., None]; perfil = perfil * (1 - pp[:, None]) + (bil(ALT, xp[..., 0], xp[..., 1]) + .03) * pp[:, None]
k = sa > 9385; perfil[k] = np.maximum(perfil[k], bil(ALT, xp[k][..., 0], xp[k][..., 1]) + .03)
for i in range(N):
    k = ~np.isnan(terr[i]); terr[i] = np.interp(lados, lados[k], terr[i][k]) if k.sum() > 2 else hoje[i]
    dentro = np.abs(lados) < MEIA[i] + .01; yp = np.interp(lados, u * MEIA[i], perfil[i]); terr[i] = np.where(dentro, np.minimum(terr[i], yp - .35), terr[i])
peso = np.clip((np.abs(lados) - 24) / 20, 0, 1); peso = peso * peso * (3 - 2 * peso); terr = terr * (1 - peso) + (hoje - .02) * peso
terr = gaussian_filter1d(terr, 1.0, axis=0, mode="nearest")

# ---------------------------------------------------------------- máscara (2 m): onde o nosso chão entra no lugar do gramado de hoje
T_C = cKDTree(c); gx, gz = np.meshgrid(np.arange(W) * PG + X0, np.arange(H) * PG + Z0); P = np.stack([gx, gz], 2).reshape(-1, 2)
dist, viz = T_C.query(P); ponta = ((viz < 2) | (viz > N - 3)); dist = dist.reshape(H, W); viz = viz.reshape(H, W)
ocupa = np.zeros((H, W), np.uint8)
def risca(img, tri, v=1):
    for t in ((tri[:, :, [0, 2]] - [X0, Z0]) / PG * 16).astype(np.int32): cv2.fillConvexPoly(img, t, v, 8, 4)
anel_velho = np.zeros((H, W), np.uint8)
# estrada de serviço do mod feita de dois triângulos de 400 m que atravessam o concreto (metro 6660): sai inteira, senão corta o anel ao meio
def atravessa(t):
    w = np.array([(i, j, 40 - i - j) for i in range(41) for j in range(41 - i)]) / 40; k = np.zeros(len(t), bool)
    for q in np.flatnonzero(np.ptp(t[:, :, [0, 2]], axis=1).max(1) > 150): p = (w @ t[q])[:, [0, 2]]; d, i = T_C.query(p); k[q] = ((d < 6) & (i > 60) & (i < N - 60)).any()
    return k
corta = atravessa(tris_de("pista")); print("estrada que corta o anel:", corta.sum(), "triângulos")
for g in ("pista", "areia", "verde", "zebra"): risca(ocupa, tris_de(g)[~corta] if g == "pista" else tris_de(g))
t = tris_de("piso"); cd = T_C.query(t.mean(1)[:, [0, 2]])[0]; risca(ocupa, t[cd > 13])
longe_da_pista = T_LIN.query(P)[0].reshape(H, W)
mask = (dist < 44) & ~ponta.reshape(H, W) & (cv2.dilate(ocupa, np.ones((3, 3), np.uint8)) == 0) & (longe_da_pista > 15)
mask = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
borda = distance_transform_edt(cv2.dilate(mask, np.ones((1, 1), np.uint8))) * PG
# perto da borda da máscara o nosso chão desce/sobe até o de hoje (sem degrau), menos debaixo do próprio anel
kb = np.clip(bil(borda, xz[..., 0], xz[..., 1]) / 9, 0, 1); kb = kb * kb * (3 - 2 * kb); sob = np.abs(lados)[None] < MEIA[:, None] + 2.5
terr = np.where(sob, terr, terr * kb + (bil(ALT, xz[..., 0], xz[..., 1]) - .02) * (1 - kb))
lat = ((P - c[viz.ravel()]) * dr[viz.ravel()]).sum(1).reshape(H, W)
altN = ALT.copy(); j, i = np.nonzero(mask); vv, ll = viz[j, i], lat[j, i]; altN[j, i] = [np.interp(l, lados, terr[v]) for v, l in zip(vv, ll)]

# ---------------------------------------------------------------- estrutura de concreto do modelo (vigas, pilares, passagem sobre a pista)
est = junta(lambda q, m: m == "serraglio" and not q.startswith(("Cylinder", "Box")))
ce = est.mean(1)[:, [0, 2]]; dd, ii = T_C.query(ce); est = est[(dd < 26) & (ii > 1) & (ii < N - 2)]; ii = T_C.query(est[:, :, [0, 2]].reshape(-1, 2))[1]; est = est.reshape(-1, 3); est[:, 1] += sobe[ii]
sd_est = np.c_[sa[ii] + ((est[:, [0, 2]] - c[ii]) * tg[ii]).sum(1), ((est[:, [0, 2]] - c[ii]) * dr[ii]).sum(1)]
print("estrutura", len(est) // 3, "triângulos")

# ---------------------------------------------------------------- o que sai da pista de hoje: triângulos do anel do mod, por grupo
fora = {}
fora["pista"] = np.flatnonzero(corta)
for g in ("piso", "ponte", "metal", "muro", "predio", "painel", "arquibancada"):
    t = tris_de(g); ce = t.mean(1); dd, ii = T_C.query(ce[:, [0, 2]]); l = ((ce[:, [0, 2]] - c[ii]) * dr[ii]).sum(1); naponta = (ii < 2) | (ii > N - 3); lp = T_LIN.query(ce[:, [0, 2]])[0]
    if g == "piso": k = (dd < 13) & ~naponta
    elif g == "ponte": k = (dd < 26) & (ii > 40) & (ii < N - 30) & (np.abs(l) < 26)
    elif g == "metal": k = (l > -9.5) & (l < 9) & (dd < 10) & ~naponta & (lp > 13)
    elif g == "muro": k = (np.abs(l) < 8) & (dd < 8.5) & ~naponta & (lp > 20)
    else: k = np.zeros(len(t), bool)
    k = np.flatnonzero(k); fora[g] = k; print("sai do mod de hoje:", g, len(k), "de", len(t))

# ---------------------------------------------------------------- árvores: tira as do corredor do anel e põe a mata dos dois lados
arv = pega(man["arvores"]).reshape(-1, 5); da, ia = T_C.query(arv[:, [0, 2]]); la = ((arv[:, [0, 2]] - c[ia]) * dr[ia]).sum(1)
some = np.flatnonzero((da < 60) & (ia > 0) & (ia < N - 1) & (la > -(MEIA[ia] + 6)) & (la < MEIA[ia] + 9))
mov = np.flatnonzero(bil(mask.astype(float), arv[:, 0], arv[:, 2]) > .5); novas = []
for i in range(4, N - 4):
    for lado, a, b, dens in ((-1, 7.5, 40, .95), (1, 14, 40, .5)):
        for _ in range(rng.poisson(dens)):
            q = a + (b - a) * rng.random() ** 1.3; l = lado * (MEIA[i] + q); p = c[i] + dr[i] * l + tg[i] * rng.uniform(-1.5, 1.5)
            if T_C.query(p)[0] < MEIA[i] + a - .5 or T_LIN.query(p)[0] < 24: continue
            u_, v_ = int(round((p[0] - X0) / PG)), int(round((p[1] - Z0) / PG))
            if not (2 < u_ < W - 3 and 2 < v_ < H - 3) or not mask[v_, u_]: continue
            novas.append([p[0], float(np.interp(l, lados, terr[i])) - .3, p[1], rng.uniform(9, 19) * (.8 if q < 12 else 1), int(rng.choice([0, 0, 2, 2, 3]))])
novas = np.array(novas); novas = novas[np.unique(np.round(novas[:, [0, 2]] / 3.2), axis=0, return_index=True)[1]]; print("árvores: saem", len(some), "entram", len(novas))
arv_y = np.c_[mov, bil(altN, arv[mov, 0], arv[mov, 2]) - .3]

# ---------------------------------------------------------------- traçado combinado de 10 km sobre a pista de hoje
st = np.arange(0, COMP, 4.0); q = np.r_[IA, IA[:1]]; Sf = np.r_[S, COMP]; tr = np.stack([np.interp(st, Sf, q[:, k]) for k in (0, 2)], 1)
no_anel = (st > DE) & (st < ATE); dl, il = T_LIN.query(tr); metro = il * man["ds"]
chic = ((metro > 840) & (metro < 1160)) | ((metro > 2040) & (metro < 2290)) | ((metro > 3830) & (metro < 4230)); usa = (dl < 24) & ~chic & (st < 5450)
des = np.where(usa[:, None], LIN[il] - tr, np.nan); 
for k in (0, 1): z = ~np.isnan(des[:, k]); des[:, k] = gaussian_filter1d(np.interp(st, np.r_[st[z], 5700, COMP], np.r_[des[z, k], 0, 0]), 6, mode="nearest")
tr = tr + des; yt = bil(ALT, tr[:, 0], tr[:, 1]); da, ia = T_C.query(tr); l = ((tr - c[ia]) * dr[ia]).sum(1)
yan = np.array([np.interp(b, u * MEIA[a], perfil[a]) for a, b in zip(ia, l)]); k = no_anel & (np.abs(l) < MEIA[ia] + .5); yt = np.where(k, yan, yt); yt = np.maximum(yt, gaussian_filter1d(yt, 2, mode="wrap"))
tr3 = np.c_[tr[:, 0], yt, tr[:, 1], np.where(no_anel, 1, 0)]; print("traçado: distância à linha de hoje fora das chicanes (m)", np.percentile(T_LIN.query(tr[usa])[0], [50, 95, 100]).round(1), "comprimento", np.linalg.norm(np.diff(tr, axis=0), axis=1).sum().round())

# até onde o anel de hoje aparece solto: fora da areia, da pista e dos muros atuais
pegado = bil(cv2.dilate(ocupa, np.ones((3, 3), np.uint8)).astype(float), c[:, 0], c[:, 1]) > .3
lpc = T_LIN.query(c)[0]; print("trechos do anel em cima de piso de hoje:", [(round(sa[a]), round(sa[b - 1])) for a, b in zip(*[np.flatnonzero(np.diff(np.r_[0, pegado.astype(int), 0]) == s) for s in (1, -1)])])
asf = np.zeros((H, W), np.uint8); risca(asf, tris_de("pista")); k = np.flatnonzero((bil(asf.astype(float), c[:, 0], c[:, 1]) > .5) & (sa > 9400)); fim_uso = float(sa[k[0]] + 6); print("em uso, o anel encosta no asfalto da reta no metro", fim_uso)
bin_ = bytearray(); sai = {}
def grava(nome, a, t="<f4"):
    a = np.asarray(a, t); bin_.extend(b"\0" * (-len(bin_) % 4)); sai[nome] = [len(bin_), int(a.size)]; bin_.extend(a.tobytes())
sai |= {"passo": PASSO, "de": DE, "n": N, "kp": KP, "grade": [X0, Z0, PG, W, H], "comp": float(COMP), "passo_tr": 4.0, "fim_uso": fim_uso}
grava("centro", np.c_[c[:, 0], c[:, 1], tg, MEIA]); grava("perfil", perfil); grava("lados", lados); grava("terreno", terr); grava("alt", altN); grava("mask", mask * 255, "u1"); grava("pegado", pegado.astype("u1"), "u1")
grava("estrutura", est); grava("estrutura_sd", sd_est); grava("some", some, "<u4"); grava("arv_y", arv_y); grava("novas", novas); grava("tracado", tr3)
for g, k in fora.items(): grava("fora_" + g, k, "<u4")
for p in [PISTA, *PUB]: (p / "anel_monza.bin").write_bytes(bytes(bin_)); (p / "anel_monza.json").write_text(json.dumps(sai))
print("MB", round(len(bin_) / 1e6, 1))
