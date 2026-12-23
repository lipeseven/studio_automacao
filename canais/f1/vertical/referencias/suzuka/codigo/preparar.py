"""Converte o circuito INTEIRO de Suzuka (mod do Assetto Corsa, só leitura) para o vídeo.
Uso: python preparar.py <pasta com os .pkl lidos do .kn5> <pasta da pista> <pasta public>
Saída: suzuka.bin + suzuka.json (malhas por grupo, linha do carro, torcida, árvores, mastros)."""
import base64, json, pickle, struct, sys
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d, distance_transform_edt
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

K, PISTA, SAI = sys.argv[1:4]
rng = np.random.default_rng(7)
X0, Z0, X1, Z1 = -1410, -540, 1250, 560
h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)

# ---------------------------------------------------------------- linha ideal
d = open(PISTA + "/suzukagp/data/ideal_line.ai", "rb").read()
n = struct.unpack("<4i", d[:16])[1]
L = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5).astype(float)
V = np.frombuffer(d[20 + n * 20:20 + n * 20 + n * 72], "<f4").reshape(n, 18)[:, 0].astype(float)
S = np.r_[0, np.cumsum(np.hypot(np.diff(L[:, 0]), np.diff(L[:, 2])))]
VOLTA = S[-1] + np.hypot(*(L[0] - L[-1])[[0, 2]])          # volta fechada
nS = int(round(VOLTA / 0.5)); DS = VOLTA / nS; s1 = np.arange(nS) * DS
L = np.r_[L, L[:1]]; V = np.r_[V, V[:1]]; S = np.r_[S, VOLTA]
lin = np.stack([gaussian_filter1d(np.interp(s1, S, L[:, k]), 8, mode="wrap") for k in (0, 2)], 1)
yid = gaussian_filter1d(np.interp(s1, S, L[:, 1]), 8, mode="wrap")
vel = gaussian_filter1d(np.interp(s1, S, V), 40, mode="wrap")
sT = np.arange(0, S[-1], 1.0); YT = np.interp(sT, S, L[:, 1])
PT = np.stack([np.interp(sT, S, L[:, 0]), np.interp(sT, S, L[:, 2])], 1)
TT = np.roll(PT, -1, 0) - np.roll(PT, 1, 0); TT /= np.linalg.norm(TT, axis=1)[:, None]
arv = cKDTree(PT); arv3 = cKDTree(np.c_[PT[:, 0], YT * 4, PT[:, 1]])   # com a altura: na ponte, cada pista fica com o próprio metro
def sd(p):
    _, i = arv3.query(np.c_[p[:, 0], p[:, 1] * 4, p[:, 2]])
    q = p[:, [0, 2]] - PT[i]
    return sT[i] + (q * TT[i]).sum(1), q[:, 0] * -TT[i][:, 1] + q[:, 1] * TT[i][:, 0]   # d > 0 = à direita do carro

# ---------------------------------------------------------------- malhas por grupo
G = {}
def poe(grupo, tri, cor):
    G.setdefault(grupo, []).append((tri, np.broadcast_to(np.asarray(cor, float), (len(tri), 3))))
PULA = ("HORIZON", "NODE", "TREE1", "TREE2", "TREE3", "BUSH", "CABLE", "FENCESEXT", "BUILDINGSALPHA", "NETFENCE", "WHEELLIGHT", "STANDSEMMISIVE", "FENCEDEATAILS",
        "PADDOCKLIGHTS", "SEWER", "TERRAINFAR", "BOXINTERNAL", "BLACKLINE", "SQAURE", "CARGLASS", "GLASS1", "MI_JERSEY", "MARSHALL", "CARPET", "TRUCK2_ALPHA", "STARTPOS")
COR = [("WATER", "agua", "#3f86b0"), ("KERB", "zebra", "#ffffff"), ("SUZUKATRACK1", "pista", "#50545e"), ("TARMACDARKER", "pista", "#50545e"), ("GREENTARMAC", "verde", "#4f8f5c"),
       ("WHTLINES", "linha", "#ffffff"), ("YELLOWLINE", "linha", "#f0c43c"), ("STARTFINISH", "linha", "#ffffff"), ("SANDTRAPBORDER", "chao", "#76a152"), ("SANDTRAPS", "areia", "#d9c794"), ("RUNOFF", "areia", "#c8b384"),
       ("TRACKEDGE", "chao", "#6a9f4a"), ("INFIELDGRASS", "chao", "#6a9f4a"), ("INFEILD", "chao", "#5c9144"), ("OUTFIELD", "chao", "#5c9144"), ("SPOONTERR", "chao", "#5c9144"),
       ("PARKINGAREAS", "piso", "#8d919c"), ("TWALL", "muro", "#ffffff"), ("SOFTBARR", "muro", "#ffffff"), ("TYREBARR", "muro", "#ffffff"), ("GAURDRAIL", "metal", "#dfe5ee"),
       ("FENCEPOLES", "metal", "#cfd6e2"), ("GALVMETAL", "metal", "#c4ccd8"), ("STANDINGS", "arquibancada", "#c9ced9"), ("PADDOCK", "predio", "#e9ecf2"), ("BUILDINGEXT", "predio", "#d9d3c8"),
       ("BUILDINGSEXT", "predio", "#d5dbe6"), ("MARSHAL", "predio", "#f4f5f8"), ("LIGHTPOLEFLAG", "metal", "#27324d"), ("LIGHTPOLES", "metal", "#e4e8ef"), ("BRIDGE", "ponte", "#b9bfca"),
       ("PARKINGCARS", "carros", None), ("TRUCK", "predio", "#f2f4f8"), ("TENT", "predio", "#ffffff"), ("SIMPLEFLAG", None, None), ("SUZUKAFLAG", None, None), ("SPONSOR", "painel", "#1d3f9e"), ("SUZUKAWALLS1", "arquibancada", "#c9ced9"),
       ("ADDS", "painel", "#1d3f9e"), ("SIGN", "predio", "#ffffff"), ("DIGITALFLAGS", "metal", "#1aa35a"), ("", "predio", "#cdd2dc")]
CARROS = [h(c) for c in ("#e8ebf0", "#d8dbe2", "#2a2f3a", "#b32230", "#2456b8", "#8a919d", "#f0c02c")]
torc = []; vazias = []
arvores = []
for arq in ("rt_suzuka", "suzuka_raceday", "suzuka_crowds"):
    mats, ms = pickle.load(open(f"{K}/{arq}.pkl", "rb"))
    for nome, m, v, ix, uv in ms:
        N = mats[m][0].upper()
        t = v[ix].astype(float); c = t.mean(1)
        dentro = (c[:, 0] > X0) & (c[:, 0] < X1) & (c[:, 2] > Z0) & (c[:, 2] < Z1)
        if N.startswith(("TREE", "BUSH")) and arq == "rt_suzuka":
            _, inv = np.unique(np.round(v, 2), axis=0, return_inverse=True); e = inv.ravel()[ix]
            nn = e.max() + 1
            _, l = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (nn, nn)), False)
            l = l[e[:, 0]]
            o = np.argsort(l); cortes = np.flatnonzero(np.diff(l[o])) + 1
            for q in np.split(o, cortes):
                p = t[q].reshape(-1, 3); lo, hi = p.min(0), p.max(0)
                if X0 - 900 < lo[0] < X1 + 900 and Z0 - 900 < lo[2] < Z1 + 900: arvores.append([*(lo + hi)[[0, 2]] / 2, lo[1], hi[1] - lo[1], N.startswith("BUSH")])
            continue
        if arq == "suzuka_crowds":
            torc.append((t[dentro], nome)); continue
        if any(p in N for p in PULA): continue
        if nome.endswith(('Standings_Concrete006', 'Standings_Concrete007', 'concrete_terrain001')): vazias.append(t[dentro])
        t = t[dentro]; c = c[dentro]
        if not len(t): continue
        gr, cor = next((g, co) for k, g, co in COR if k in N)
        if gr is None: continue
        if nome.startswith("suzuka-Paddok007"):  # a roda-gigante é redesenhada (gira): tira a do modelo
            r = np.hypot(c[:, 0] - 367, c[:, 2] + 327.6) < 27
            t = t[~r]; c = c[~r]
        if gr == "painel": q = np.hypot(c[:, 0] - 367, c[:, 2] + 327.6) > 60; t = t[q]; c = c[q]  # placas em volta da roda-gigante redesenhada
        if not len(t): continue
        if gr == "carros":
            _, idc = np.unique(np.round(c[:, [0, 2]] / 6), axis=0, return_inverse=True)
            cor = np.array(CARROS)[(idc.ravel() * 7) % len(CARROS)]; gr = "predio"
        else: cor = h(cor)
        poe(gr, t, cor)

# ---------------------------------------------------------------- grade de altura e classe do chão (1 m)
W, H = X1 - X0, Z1 - Z0
alt = np.full((H, W), np.nan); cls = np.zeros((H, W), np.uint8)
def rasteriza(tri, k, so_marca=False):
    for t in tri:
        x0, x1 = int(max(0, np.floor(t[:, 0].min() - X0))), int(min(W - 1, np.ceil(t[:, 0].max() - X0)))
        z0, z1 = int(max(0, np.floor(t[:, 2].min() - Z0))), int(min(H - 1, np.ceil(t[:, 2].max() - Z0)))
        if x1 < x0 or z1 < z0: continue
        gx, gz = np.meshgrid(np.arange(x0, x1 + 1) + X0, np.arange(z0, z1 + 1) + Z0)
        a, b, c = t
        den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9:
            if so_marca: cls[z0:z1 + 1, x0:x1 + 1] = k
            continue
        u = ((b[2] - c[2]) * (gx - c[0]) + (c[0] - b[0]) * (gz - c[2])) / den
        w = ((c[2] - a[2]) * (gx - c[0]) + (a[0] - c[0]) * (gz - c[2])) / den
        q = (u >= -.02) & (w >= -.02) & (u + w <= 1.02)
        if so_marca: cls[z0:z1 + 1, x0:x1 + 1][q | (x1 - x0 < 3)] = k; continue
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]
        A = alt[z0:z1 + 1, x0:x1 + 1]; Cc = cls[z0:z1 + 1, x0:x1 + 1]
        q &= ~(A > y)
        A[q] = y[q]; Cc[q] = k
for g, k in (("chao", 1), ("areia", 2), ("piso", 3), ("verde", 4), ("pista", 5)):
    if g in G:
        for t, _ in G[g]: rasteriza(t, k)
if "agua" in G:
    for t, _ in G["agua"]: rasteriza(t, 6)
for g in ("predio", "ponte", "painel", "arquibancada", "muro", "metal"):
    for t, _ in G[g]: rasteriza(t, 7, True)
vazio = np.isnan(alt)
ii = distance_transform_edt(vazio, return_distances=False, return_indices=True)
alt = alt[tuple(ii)]
altura = lambda x, z: alt[np.clip(np.round(z - Z0).astype(int), 0, H - 1), np.clip(np.round(x - X0).astype(int), 0, W - 1)]
livre = distance_transform_edt((cls <= 1))   # metros até qualquer coisa que não é grama

# ---------------------------------------------------------------- leito: altura do piso de verdade em (metro da volta, lado), 1 x 1 m
tg = np.roll(lin, -1, 0) - np.roll(lin, 1, 0); tg /= np.linalg.norm(tg, axis=1)[:, None]
tg = gaussian_filter1d(tg, 6, axis=0, mode="wrap"); tg /= np.linalg.norm(tg, axis=1)[:, None]
dr = np.stack([-tg[:, 1], tg[:, 0]], 1)     # direita do carro
ang_ = np.unwrap(np.arctan2(tg[:, 1], tg[:, 0])); curv = np.gradient(ang_, DS); curv[[0, -1]] = curv[[1, -2]]
curv = gaussian_filter1d(curv, 8, mode="wrap")   # > 0 = direita
carro = np.round(np.stack([lin[:, 0], yid, lin[:, 1], tg[:, 0], tg[:, 1], curv, vel], 1), 5)
MD = 30; ds_ = np.arange(-MD, MD + 1.0); sl = np.arange(0, nS, 2)
Q = (lin[sl][:, None] + dr[sl][:, None] * ds_[None, :, None]).reshape(-1, 2); YQ = np.repeat(yid[sl], len(ds_)); leito = np.full(len(Q), -1e9); arq_ = cKDTree(Q)
for g in ("pista", "zebra", "verde", "chao", "areia", "piso"):
    tri = np.concatenate([t for t, _ in G[g]]); cc = tri.mean(1); tri = tri[arv.query(cc[:, [0, 2]])[0] < 70]
    ce = (tri.min(1) + tri.max(1))[:, [0, 2]] / 2; ra = np.linalg.norm((tri.max(1) - tri.min(1))[:, [0, 2]], axis=1) / 2 + .02
    for t, viz in zip(tri, arq_.query_ball_point(ce, ra)):
        if not viz: continue
        viz = np.array(viz); q = Q[viz]; a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9: continue
        u = ((b[2] - c[2]) * (q[:, 0] - c[0]) + (c[0] - b[0]) * (q[:, 1] - c[2])) / den; w = ((c[2] - a[2]) * (q[:, 0] - c[0]) + (a[0] - c[0]) * (q[:, 1] - c[2])) / den
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; k = (u >= -1e-3) & (w >= -1e-3) & (u + w <= 1.001) & (y < YQ[viz] + 2.5)
        leito[viz[k]] = np.maximum(leito[viz[k]], y[k])
leito = leito.reshape(len(sl), -1); furo = leito < -1e8; print("leito: furos", furo.mean().round(4), "na faixa do carro", furo[:, MD - 5:MD + 6].mean().round(5))
ii = distance_transform_edt(furo, return_distances=False, return_indices=True); leito = leito[tuple(ii)]
leito = gaussian_filter1d(leito, 1.2, axis=0, mode="wrap")
print("leito - linha ideal", np.percentile(leito[:, MD] - yid[sl], [0, 1, 50, 99, 100]).round(3))

# ---------------------------------------------------------------- torcida nas arquibancadas
pes = []
for t, nome in torc:
    if not len(t): continue
    nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); a = np.linalg.norm(nn, axis=1) / 2
    k = rng.poisson(a * (1.5 if nome != "STAND1" else 2.2)); q = np.repeat(np.arange(len(t)), k)
    r = rng.random((len(q), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]
    p = t[q, 0] + r[:, :1] * (t[q, 1] - t[q, 0]) + r[:, 1:] * (t[q, 2] - t[q, 0]); pes.append(p)
# lance que o modelo deixou sem torcida (saída dos S): senta gente nos degraus livres
vazia = np.concatenate(vazias)
nn = np.cross(vazia[:, 1] - vazia[:, 0], vazia[:, 2] - vazia[:, 0]); a = np.linalg.norm(nn, axis=1) / 2; q = np.abs(nn[:, 1]) > 1.2 * a; vz, a = vazia[q], a[q]
q = np.repeat(np.arange(len(vz)), rng.poisson(a * 1.5)); r = rng.random((len(q), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]
p = vz[q, 0] + r[:, :1] * (vz[q, 1] - vz[q, 0]) + r[:, 1:] * (vz[q, 2] - vz[q, 0]); longe = cKDTree(np.concatenate(pes)).query(p)[0] > .8; print("lance vazio", len(p), longe.sum()); pes.append(p[longe])
pes = np.concatenate(pes)
_, u = np.unique(np.round(pes / [.5, .3, .5]), axis=0, return_index=True); pes = pes[u]
ss, dd = sd(pes); perto = arv.query(pes[:, [0, 2]])[0]
alvo = PT[arv.query(pes[:, [0, 2]])[1]]
ang = np.arctan2(alvo[:, 0] - pes[:, 0], alvo[:, 1] - pes[:, 2])
print("torcida", len(pes), "y rel", np.percentile(pes[:, 1] - altura(pes[:, 0], pes[:, 2]), [0, 5, 50, 95]).round(1))
torcida = np.round(np.c_[pes, ang, ss], 2)

# ---------------------------------------------------------------- árvores: as do modelo + cerejeiras + mastros
A = np.array(arvores, float)
print("árvores no modelo", len(A))
dt = arv.query(A[:, :2])[0]; A = A[dt > 16]
lista = []; dtq = lambda x, z: arv.query([x, z])[0]
for x, z, y, alt_, b in A:
    dentro = X0 < x < X1 and Z0 < z < Z1
    if dentro and cls[int(z - Z0), int(x - X0)] in (5, 7, 3): continue
    r = dtq(x, z)
    if b: lista.append([x, y, z, max(2.0, alt_ * .6), 1]); continue
    for _ in range(3 if r < 320 else 1):
        a, q = rng.random() * 6.283, rng.random() * 7
        px, pz = x + np.cos(a) * q, z + np.sin(a) * q
        if X0 < px < X1 and Z0 < pz < Z1:
            if cls[int(pz - Z0), int(px - X0)] > 1 or livre[int(pz - Z0), int(px - X0)] < 2: continue
            y = alt[int(pz - Z0), int(px - X0)]
        lista.append([px, y - .3, pz, alt_ * rng.uniform(.6, .95), int(rng.random() * 3)])
sak = []
tent = rng.random((200000, 2)) * [W - 4, H - 4] + 2
for x, z in tent:
    if len(sak) >= 620: break
    if livre[int(z), int(x)] < 3.2: continue
    p = np.array([x + X0, z + Z0]); dl, i = arv.query(p)
    if not (17 < dl < 75): continue
    if any(np.hypot(p[0] - q[0], p[1] - q[2]) < 6.5 for q in sak): continue
    sak.append([p[0], alt[int(z), int(x)] - .2, p[1], rng.uniform(5, 8.5), 3])
print("árvores", len(lista), "cerejeiras", len(sak))
mast = []
for s in np.r_[np.arange(0, 860, 16.0), np.arange(900, 1960, 8.0), np.arange(1970, 5760, 16.0)]:
    i = int(s); 
    for lado in (1, -1):
        for off in np.arange(13, 34, .5):
            p = PT[i] + np.array([-TT[i][1], TT[i][0]]) * lado * off
            z, x = int(p[1] - Z0), int(p[0] - X0)
            if 0 < x < W and 0 < z < H and cls[z, x] == 1 and livre[z, x] >= 1.4:
                if arv.query(p)[0] > 12: mast.append([p[0], alt[z, x], p[1], s, lado]); break
print("mastros", len(mast))
f = rng.random((4000000, 2)) * [W - 4, H - 4] + 2
q = (cls[f[:, 1].astype(int), f[:, 0].astype(int)] == 1) & (livre[f[:, 1].astype(int), f[:, 0].astype(int)] >= 1.6); f = f[q] + [X0, Z0]
dl, i = arv.query(f); q = (dl > 7) & (dl < 26) ; ld = ((f - PT[i]) * np.stack([-TT[i][:, 1], TT[i][:, 0]], 1)).sum(1); q &= ~((ld > 0) & (sT[i] > 1200) & (sT[i] < 1665)); f = f[q][:52000]  # nada colado na câmera (lado direito até ela voltar para trás)
tufos = np.c_[f[:, 0], alt[(f[:, 1] - Z0).round().astype(int), (f[:, 0] - X0).round().astype(int)], f[:, 1]]; print("tufos", len(tufos))

# ---------------------------------------------------------------- grava
bin_ = b""; man = {"malhas": {}, "volta": float(VOLTA), "ds": float(DS), "md": MD}
def grava(a):
    global bin_
    o = len(bin_); bin_ += a.tobytes(); bin_ += b"\0" * (-len(bin_) % 4); return [o, int(a.size)]
for g, partes in G.items():
    t = np.concatenate([p[0] for p in partes]); c = np.concatenate([p[1] for p in partes])
    v = t.reshape(-1, 3); cv = np.repeat(c, 3, 0)
    chave = np.c_[np.round(v, 2), cv]; _, i0, inv = np.unique(chave, axis=0, return_index=True, return_inverse=True)
    v, cv, ix = v[i0], cv[i0], inv.ravel().astype("<u4")
    # pedaços de 260 m: o que está fora do quadro nem é desenhado
    cel = np.floor(t.mean(1)[:, [0, 2]] / 260).astype(int); _, qual = np.unique(cel, axis=0, return_inverse=True); o = np.argsort(qual.ravel(), kind="stable"); ix = ix.reshape(-1, 3)[o]; qo = qual.ravel()[o]
    partes_ = []
    for k in range(qo.max() + 1):
        a, b = np.searchsorted(qo, [k, k + 1]); pv = v[ix[a:b].ravel()]; ce = (pv.min(0) + pv.max(0)) / 2; partes_.append([int(a * 3), int((b - a) * 3), *[round(float(x), 1) for x in ce], round(float(np.linalg.norm(pv - ce, axis=1).max()) + .5, 1)])
    ix = ix.ravel()
    e = {"pos": grava(v.astype("<f4")), "cor": grava(cv.round().astype("u1")), "ind": grava(ix), "partes": partes_}
    if g in ("pista", "zebra", "verde", "linha", "chao", "areia", "muro", "arquibancada"):
        e["sd"] = grava(np.stack(sd(v), 1).astype("<f4"))
    man["malhas"][g] = e; print(g, len(ix) // 3, len(v))
for nome, a in (("carro", carro), ("torcida", torcida), ("arvores", np.array(lista + sak)), ("mastros", np.array(mast)), ("tufos", tufos), ("alt", alt[::2, ::2]), ("leito", leito), ("vazio", vazio[::2, ::2])):
    man[nome] = grava(np.asarray(a, "<f4")); 
man["grade"] = [X0, Z0, 2, alt[::2, ::2].shape[1], alt[::2, ::2].shape[0]]
open(SAI + "/circuito.bin", "wb").write(bin_); json.dump(man, open(SAI + "/circuito.json", "w"))
print("MB", len(bin_) / 1e6)
im = np.zeros((H, W, 3), np.uint8)
for k, c in enumerate([(0, 0, 0), (60, 140, 60), (150, 210, 230), (120, 120, 120), (100, 180, 60), (80, 80, 80), (220, 150, 40), (200, 200, 220)]): im[cls == k] = c
for q in sak: cv2.circle(im, (int(q[0] - X0), int(q[2] - Z0)), 3, (200, 120, 255), -1)
for q in lista: cv2.circle(im, (int(q[0] - X0), int(q[2] - Z0)), 2, (0, 90, 0), -1)
for q in mast: cv2.circle(im, (int(q[0] - X0), int(q[2] - Z0)), 2, (0, 0, 255), -1)
for q in pes[::7]: im[int(np.clip(q[2] - Z0, 0, H - 1)), int(np.clip(q[0] - X0, 0, W - 1))] = (255, 0, 255)
for q in lin: im[int(q[1] - Z0), int(q[0] - X0)] = (0, 255, 255)
cv2.imwrite(SAI + "/../classe_circuito.png", im)
