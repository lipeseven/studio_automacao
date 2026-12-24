"""Converte o circuito de Marina Bay (mod do Assetto Corsa, só leitura) para o vídeo, no traçado de 19 curvas.
Uso: python preparar_singapura.py <pasta do mod> <pasta public>
O mod é o traçado antigo (23 curvas): as curvas 16 a 19 (a volta por baixo da arquibancada da baía) saem e entra a reta
atual, que segue pela Raffles Avenue (asfalto e muros feitos aqui). Volta pela linha ideal: 4,87 km (a oficial, pelo eixo da pista: 4,94 km). Saída: circuito.bin + circuito.json, no formato que dados.ts lê (o mesmo de Suzuka)."""
import json, sys
from pathlib import Path
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d, distance_transform_edt, binary_dilation
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))
from kn5_para_glb import ler

MOD, SAI = Path(sys.argv[1]), Path(sys.argv[2])
rng = np.random.default_rng(7)
h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
CORTE = (3885.0, 4350.0)                                   # metros da linha do mod que viram reta

# ---------------------------------------------------------------- linha ideal, já com a reta
d = (MOD / "night/ai/fast_lane.ai").read_bytes()
n = np.frombuffer(d[:16], "<i4")[1]
L = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5)[:, :3].astype(float)
V = np.frombuffer(d[20 + n * 20:20 + n * 20 + n * 72], "<f4").reshape(n, 18)[:, 0].astype(float)
S = np.r_[0, np.cumsum(np.hypot(np.diff(L[:, 0]), np.diff(L[:, 2])))]
ia, ib = np.searchsorted(S, CORTE[0]), np.searchsorted(S, CORTE[1])
A, B = L[ia], L[ib]
m = int(np.hypot(*(B - A)[[0, 2]]))
u = np.linspace(0, 1, m)[1:-1, None]
L = np.r_[L[:ia + 1], A + (B - A) * u, L[ib:]]
V = np.r_[V[:ia + 1], np.linspace(V[ia], 82.0, m // 2), np.linspace(82.0, V[ib], m - 2 - m // 2), V[ib:]]
S = np.r_[0, np.cumsum(np.hypot(np.diff(L[:, 0]), np.diff(L[:, 2])))]
VOLTA = S[-1] + np.hypot(*(L[0] - L[-1])[[0, 2]])
nS = int(round(VOLTA / 0.5)); DS = VOLTA / nS; s1 = np.arange(nS) * DS
L = np.r_[L, L[:1]]; V = np.r_[V, V[:1]]; S = np.r_[S, VOLTA]
lin = np.stack([gaussian_filter1d(np.interp(s1, S, L[:, k]), 8, mode="wrap") for k in (0, 2)], 1)
yid = gaussian_filter1d(np.interp(s1, S, L[:, 1]), 8, mode="wrap")
vel = gaussian_filter1d(np.interp(s1, S, V), 40, mode="wrap")
sT = np.arange(0, S[-1], 1.0); YT = np.interp(sT, S, L[:, 1])
PT = np.stack([np.interp(sT, S, L[:, 0]), np.interp(sT, S, L[:, 2])], 1)
TT = np.roll(PT, -1, 0) - np.roll(PT, 1, 0); TT /= np.linalg.norm(TT, axis=1)[:, None]
arv = cKDTree(PT)
def sd(p):
    _, i = arv.query(p[:, [0, 2]])
    q = p[:, [0, 2]] - PT[i]
    return sT[i] + (q * TT[i]).sum(1), q[:, 0] * -TT[i][:, 1] + q[:, 1] * TT[i][:, 0]
A2 = A[[0, 2]]; CR = float(np.hypot(*(B - A)[[0, 2]])); UR = (B - A)[[0, 2]] / CR; NR = np.array([-UR[1], UR[0]])  # reta nova: começo, rumo, lado
print("volta", round(VOLTA), "m", "reta", round(CR), "m")

# ---------------------------------------------------------------- malhas do mod
_, _, mats, raiz, _ = ler(MOD / "2.kn5")
malhas = []
def no(q, M):
    if q["tipo"] == 1: M = np.array(q["m"]).reshape(4, 4) @ M
    elif len(q["i"]):
        p = (np.c_[q["v"][:, :3], np.ones(len(q["v"]))] @ M)[:, :3]
        malhas.append((mats[q["mat"]]["nome"].lower(), p, q["i"].reshape(-1, 3).astype(int)))
    for c in q["filhos"]: no(c, M)
no(raiz, np.eye(4))

FORA = ("skydome", "skyshadow", "sin_sky_b", "sin_skyline", "spritelight", "fence_concrete_base_a_mesh", "fencemesh", "groove", "skidmark", "water",
        "sin_wheel", "sing_wheel", "car_b", "screen", "sin_mud", "decaldrain")
LUZES = (("sing_wheel_lights3", "#ab2dc1"), ("lightball", "#fff1c9"), ("lights2", "#ffd99a"), ("blinking", "#ff5b4d"), ("lightingmaterial", "#eaf4ff"), ("street_lamp_a_01", "#ffd28a"), ("street_lamp_01_bright", "#eaf4ff"), ("motorway_a_01_d!3", "#ffc877"))
GRUPO = (  # trecho do nome do material -> (grupo, cor); None = a média do material, puxada para o azul da noite
    ("curb_strip", "zebra", "#ffffff"), ("rumble_strip", "zebra", "#ffffff"), ("whiteline", "linha", "#dfe4f2"), ("yellow", "linha", "#d9b13a"),
    ("track_pristine", "pista", "#343a4f"), ("material #2185", "pista", "#343a4f"), ("material #2249", "piso", "#59607a"), ("offtrack_02", "piso", "#c07a1c"), ("offtrack", "piso", "#4a5170"),
    ("drainage", "linha", "#20242f"), ("grass", "chao", "#1f4a3a"), ("astro_turf", "chao", "#245540"), ("singterrain", "chao", "#1b3142"),
    ("safety_grey", "muro", "#c3cade"), ("armco", "muro", "#aeb7cf"), ("concrete_tile", "muro", "#aeb4c6"), ("pitlane_wall", "muro", "#98a2bd"),
    ("fence_concrete", "metal", "#4a5680"), ("privacy_fence", "metal", "#232d48"), ("fence", "metal", "#5b6688"), ("railing", "metal", "#8e98b4"),
    ("crowd", "torcida", None), ("trees", "arvore", None), ("stadium", "arquibancada", "#39466e"), ("grandstand", "arquibancada", "#46537c"), ("podium", "arquibancada", "#46537c"),
    ("bridge", "ponte", None), ("overpass", "ponte", None), ("motorway", "ponte", None),
    ("lamp", "metal", "#7f89a3"), ("light_rig", "metal", "#7f89a3"), ("lightrig", "metal", "#7f89a3"), ("flyer", "ponte", "#8d9ac4"), ("", "predio", None))
media = {}
def cor_media(nome):
    """Cor do material quando não há cor fixa: tons de prédio na noite (a janela acesa é feita no shader)."""
    if nome not in media:
        base = [h(c) for c in ("#2a3561", "#323b6b", "#243052", "#3a3f66", "#2d4668", "#453d64")]
        media[nome] = base[sum(map(ord, nome)) % len(base)]
    return media[nome]

G = {}
def poe(grupo, tri, cor):
    if len(tri): G.setdefault(grupo, []).append((tri, np.broadcast_to(np.asarray(cor, float), (len(tri), 3))))
torc, folhas, ocupado = [], [], []
for nome, v, ix in malhas:
    if any(p in nome for p in FORA) and "lights3" not in nome: continue
    t = v[ix]
    ocupado.append(v[::5, [0, 2]])
    luz = next((c for k, c in LUZES if k in nome), None)
    if luz:
        c = t.mean(1)[:, [0, 2]] - A2; t = t[~((c @ UR > -2) & (c @ UR < CR + 2) & (np.abs(c @ NR) < 9.6))]
        poe("luz", t, h(luz)); continue
    gr, cor = next((g, c) for k, g, c in GRUPO if k in nome)
    if gr == "torcida": torc.append(t); continue
    if gr == "arvore": folhas.append((v, ix)); continue
    c = t.mean(1); w, e = (c[:, [0, 2]] - A2) @ UR, (c[:, [0, 2]] - A2) @ NR     # corredor da reta nova: nada antigo atravessa
    t = t[~((w > -2) & (w < CR + 2) & (np.abs(e) < 9.6) & (c[:, 1] > -16) & (c[:, 1] < 6))]
    poe(gr, t, h(cor) if cor else cor_media(nome))

# ---------------------------------------------------------------- a reta no lugar das curvas 16 a 19
SR = np.arange(sT[arv.query(A2)[1]] - 3, sT[arv.query(B[[0, 2]])[1]] + 5, 2.0)
PR = np.stack([np.interp(SR, sT, PT[:, 0]), np.interp(SR, sT, YT) + 0.03, np.interp(SR, sT, PT[:, 1])], 1)
DR = np.stack([-np.interp(SR, sT, TT[:, 1]), np.zeros(len(SR)), np.interp(SR, sT, TT[:, 0])], 1)
def fita(grupo, a, b, cor): poe(grupo, np.concatenate([np.stack([a[:-1], b[:-1], a[1:]], 1), np.stack([a[1:], b[:-1], b[1:]], 1)]), h(cor))
def faixa(grupo, d0, d1, dy, cor): fita(grupo, PR + DR * d0 + [0, dy, 0], PR + DR * d1 + [0, dy, 0], cor)
def parede(d_, alt, cor, grupo="muro", y0=0.0): fita(grupo, PR + DR * d_ + [0, y0, 0], PR + DR * d_ + [0, y0 + alt, 0], cor)
faixa("pista", -7.0, 7.0, 0.0, "#343a4f")
for lado in (-1, 1):
    faixa("linha", lado * 6.75, lado * 6.95, 0.02, "#dfe4f2"); faixa("piso", lado * 7.0, lado * 9.8, -0.01, "#4a5170")
    parede(lado * 8.4, 1.1, "#c3cade"); parede(lado * 8.75, 1.1, "#c3cade"); fita("muro", PR + DR * lado * 8.4 + [0, 1.1, 0], PR + DR * lado * 8.75 + [0, 1.1, 0], "#c3cade")
    for y0 in (1.9, 2.7, 3.5): parede(lado * 8.6, 0.06, "#8e98b4", "metal", y0)
    for k in range(2, len(PR) - 1, 2): q = PR[k] + DR[k] * lado * 8.6; r = np.r_[UR[0], 0, UR[1]] * 0.05; poe("metal", np.stack([[q - r, q + r, q + r + [0, 3.6, 0]], [q - r, q + r + [0, 3.6, 0], q - r + [0, 3.6, 0]]]), h("#8e98b4"))

# ---------------------------------------------------------------- grade de altura (2 m) e chão onde há cidade
tudo = np.concatenate([t.reshape(-1, 3) for g in ("pista", "piso") for t, _ in G[g]])
P2 = 4.0
X0, Z0, X1, Z1 = lin[:, 0].min() - 420, lin[:, 1].min() - 420, lin[:, 0].max() + 420, lin[:, 1].max() + 420
W, H = int((X1 - X0) / P2) + 1, int((Z1 - Z0) / P2) + 1
def celula(x, z): return np.clip(((z - Z0) / P2).round().astype(int), 0, H - 1), np.clip(((x - X0) / P2).round().astype(int), 0, W - 1)
alt = np.full((H, W), np.nan)
perto = tudo[arv.query(tudo[:, [0, 2]])[0] < 14]
j, i = celula(perto[:, 0], perto[:, 2])
alt[j, i] = perto[:, 1]
ii = distance_transform_edt(np.isnan(alt), return_distances=False, return_indices=True); alt = alt[tuple(ii)]
alt = cv2.GaussianBlur(alt, (0, 0), 1.5)
occ = np.zeros((H, W), bool)
q = np.concatenate(ocupado); q = q[(q[:, 0] > X0) & (q[:, 0] < X1) & (q[:, 1] > Z0) & (q[:, 1] < Z1)]
occ[celula(q[:, 0], q[:, 1])] = True
occ = binary_dilation(occ, iterations=7)
jj, ii_ = np.nonzero(occ[::2, ::2]); jj *= 2; ii_ *= 2
def canto(dj, di): a, b = np.minimum(jj + dj, H - 1), np.minimum(ii_ + di, W - 1); return np.stack([X0 + (ii_ + di) * P2, alt[a, b] - 0.55, Z0 + (jj + dj) * P2], 1)
for tri in (((0, 0), (0, 2), (2, 0)), ((0, 2), (2, 2), (2, 0))):
    poe("terra", np.stack([canto(*c) for c in tri], 1), h("#1a2440"))

# ---------------------------------------------------------------- leito: altura do piso em (metro da volta, lado), 1 x 1 m
tg = np.roll(lin, -1, 0) - np.roll(lin, 1, 0); tg /= np.linalg.norm(tg, axis=1)[:, None]
tg = gaussian_filter1d(tg, 6, axis=0, mode="wrap"); tg /= np.linalg.norm(tg, axis=1)[:, None]
dr = np.stack([-tg[:, 1], tg[:, 0]], 1)
ang_ = np.unwrap(np.arctan2(tg[:, 1], tg[:, 0])); curv = np.gradient(ang_, DS); curv[[0, -1]] = curv[[1, -2]]
curv = gaussian_filter1d(curv, 8, mode="wrap")
carro = np.round(np.stack([lin[:, 0], yid, lin[:, 1], tg[:, 0], tg[:, 1], curv, vel], 1), 5)
MD = 30; ds_ = np.arange(-MD, MD + 1.0); sl = np.arange(0, nS, 2)
Q = (lin[sl][:, None] + dr[sl][:, None] * ds_[None, :, None]).reshape(-1, 2); YQ = np.repeat(yid[sl], len(ds_)); leito = np.full(len(Q), -1e9); arq_ = cKDTree(Q)
for g in ("pista", "zebra", "piso", "chao"):
    tri = np.concatenate([t for t, _ in G[g]]); cc = tri.mean(1); tri = tri[arv.query(cc[:, [0, 2]])[0] < 80]
    ce = (tri.min(1) + tri.max(1))[:, [0, 2]] / 2; ra = np.linalg.norm((tri.max(1) - tri.min(1))[:, [0, 2]], axis=1) / 2 + .02
    for t, viz in zip(tri, arq_.query_ball_point(ce, ra)):
        if not viz: continue
        viz = np.array(viz); q = Q[viz]; a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9: continue
        u = ((b[2] - c[2]) * (q[:, 0] - c[0]) + (c[0] - b[0]) * (q[:, 1] - c[2])) / den; w = ((c[2] - a[2]) * (q[:, 0] - c[0]) + (a[0] - c[0]) * (q[:, 1] - c[2])) / den
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; k = (u >= -1e-3) & (w >= -1e-3) & (u + w <= 1.001) & (y < YQ[viz] + 1.2) & (y > YQ[viz] - 2.5)
        leito[viz[k]] = np.maximum(leito[viz[k]], y[k])
leito = leito.reshape(len(sl), -1); furo = leito < -1e8; print("leito: furos na faixa do carro", furo[:, MD - 5:MD + 6].mean().round(4))
ii = distance_transform_edt(furo, return_distances=False, return_indices=True); leito = leito[tuple(ii)]
leito = gaussian_filter1d(leito, 1.2, axis=0, mode="wrap")
print("leito - linha", np.percentile(leito[:, MD] - yid[sl], [0, 1, 50, 99, 100]).round(2))

# ---------------------------------------------------------------- torcida, árvores, postes de luz da pista
t = np.concatenate(torc)
a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2
q = np.repeat(np.arange(len(t)), rng.poisson(a * 0.55)); r = rng.random((len(q), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]
pes = t[q, 0] + r[:, :1] * (t[q, 1] - t[q, 0]) + r[:, 1:] * (t[q, 2] - t[q, 0])
_, uq = np.unique(np.round(pes / [.55, .4, .55]), axis=0, return_index=True); pes = pes[uq]
pes = pes[arv.query(pes[:, [0, 2]])[0] > 9]
if len(pes) > 26000: pes = pes[rng.choice(len(pes), 26000, replace=False)]
pes[:, 1] -= 0.4
alvo = PT[arv.query(pes[:, [0, 2]])[1]]
torcida = np.round(np.c_[pes, np.arctan2(alvo[:, 0] - pes[:, 0], alvo[:, 1] - pes[:, 2]), sd(pes)[0]], 2)
arvores = []
for v, ix in folhas:
    _, inv = np.unique(np.round(v, 2), axis=0, return_inverse=True); e = inv.ravel()[ix]; nn = e.max() + 1
    _, l = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (nn, nn)), False)
    l = l[e[:, 0]]; o = np.argsort(l); cortes = np.flatnonzero(np.diff(l[o])) + 1
    for g_ in np.split(o, cortes):
        p = v[ix[g_]].reshape(-1, 3); lo, hi = p.min(0), p.max(0)
        arvores.append([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2, max(3.0, min(14.0, hi[1] - lo[1])), int(rng.random() * 3)])
arvores = np.array(arvores); arvores = arvores[arv.query(arvores[:, [0, 2]])[0] > 11]
_, uq = np.unique(np.round(arvores[:, [0, 2]] / 2.5), axis=0, return_index=True); arvores = arvores[uq]
mast = []
for k, s in enumerate(np.arange(0, S[-1], 32.0)):
    i = int(s); lado = 1 if k % 2 else -1
    p = PT[i] + np.array([-TT[i][1], TT[i][0]]) * lado * 11.5
    if arv.query(p)[0] > 10: mast.append([p[0], YT[i], p[1], s, lado])
print("torcida", len(torcida), "árvores", len(arvores), "postes", len(mast))

# ---------------------------------------------------------------- grava
bin_ = bytearray(); man = {"malhas": {}, "volta": float(VOLTA), "ds": float(DS), "md": MD}
def grava(a):
    o = len(bin_); bin_.extend(a.tobytes()); bin_.extend(b"\0" * (-len(bin_) % 4)); return [o, int(a.size)]
for g, partes in G.items():
    t = np.concatenate([p[0] for p in partes]); c = np.concatenate([p[1] for p in partes])
    v = t.reshape(-1, 3); cv = np.repeat(c, 3, 0)
    chave = np.c_[np.round(v, 2), cv]; _, i0, inv = np.unique(chave, axis=0, return_index=True, return_inverse=True)
    v, cv, ix = v[i0], cv[i0], inv.ravel().astype("<u4")
    cel = np.floor(t.mean(1)[:, [0, 2]] / 260).astype(int); _, qual = np.unique(cel, axis=0, return_inverse=True); o = np.argsort(qual.ravel(), kind="stable"); ix = ix.reshape(-1, 3)[o]; qo = qual.ravel()[o]
    cortes = []
    for k in range(qo.max() + 1):
        a, b = np.searchsorted(qo, [k, k + 1]); pv = v[ix[a:b].ravel()]; ce = (pv.min(0) + pv.max(0)) / 2; cortes.append([int(a * 3), int((b - a) * 3), *[round(float(x), 1) for x in ce], round(float(np.linalg.norm(pv - ce, axis=1).max()) + .5, 1)])
    ix = ix.ravel()
    e = {"pos": grava(v.astype("<f4")), "cor": grava(cv.round().astype("u1")), "ind": grava(ix), "partes": cortes}
    if g in ("pista", "zebra", "linha", "piso", "muro", "chao"):
        e["sd"] = grava(np.stack(sd(v), 1).astype("<f4"))
    man["malhas"][g] = e; print(g, len(ix) // 3)
vazio = np.zeros((H, W))
for nome, a in (("carro", carro), ("torcida", torcida), ("arvores", arvores), ("mastros", np.array(mast)), ("tufos", np.zeros((0, 3))), ("alt", alt), ("leito", leito), ("vazio", vazio)):
    man[nome] = grava(np.asarray(a, "<f4"))
man["grade"] = [float(X0), float(Z0), P2, W, H]
SAI.mkdir(parents=True, exist_ok=True)
(SAI / "circuito.bin").write_bytes(bytes(bin_)); (SAI / "circuito.json").write_text(json.dumps(man))
print("MB", len(bin_) / 1e6)
# conferência: a linha nova sobre o asfalto, vista de cima
esc = 1600 / max(X1 - X0, Z1 - Z0)
im = np.zeros((int((Z1 - Z0) * esc), int((X1 - X0) * esc), 3), np.uint8)
for g, c in (("terra", (40, 30, 20)), ("predio", (110, 80, 70)), ("arquibancada", (150, 90, 60)), ("pista", (130, 130, 130)), ("muro", (0, 200, 255))):
    for t, _ in G[g]:
        cv2.polylines(im, list(((t[:, :, [0, 2]] - [X0, Z0]) * esc).astype(np.int32)), True, c, 1)
cv2.polylines(im, [((lin - [X0, Z0]) * esc).astype(np.int32)], True, (0, 255, 255), 1)
cv2.imwrite(str(SAI.parent / "planta.png"), im)
