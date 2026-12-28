"""Vale das Ardenas em volta de Spa e o traçado antigo pelas estradas, no mesmo espaço (metros) da pista convertida por preparar_spa.py.
Uso: python preparar_ardenas.py <…/acervo/modelos3d/pistas/spa/geo-spa> <pasta public do vídeo (com circuito.bin/json)>
Fontes (baixadas em acervo/modelos3d/pistas/spa/geo-spa):
- osm.json e osm_casas.json: estradas, bosques, vilas e casas do OpenStreetMap (Overpass, dados sob ODbL, © colaboradores do OpenStreetMap).
- dem/: relevo Terrarium (elevation-tiles-prod, AWS Open Data; SRTM e outros), zoom 13.
O que faz: encaixa o mapa na pista do mod (giro, escala e posição pela linha ideal), traça o circuito antigo pelas estradas de hoje
(La Source, Eau Rouge, Les Combes, Burnenville, Malmedy, Masta, Stavelot, Blanchimont), alisa a altura da estrada, planta a floresta
onde o mapa diz que há bosque (mais densa perto das pistas) e guarda as casas. Saída: ardenas.bin + ardenas.json."""
import heapq, json, math, sys
from pathlib import Path
import cv2, numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
GEO, PUB = Path(sys.argv[1]), Path(sys.argv[2]); rng = np.random.default_rng(11)
LA0, LO0 = 50.437, 5.971; KX, KZ = 111320 * math.cos(math.radians(LA0)), 111240
xy = lambda la, lo: ((lo - LO0) * KX, -(la - LA0) * KZ)
E = json.load(open(GEO / "osm.json", encoding="utf-8"))["elements"]
if (GEO / "osm_casas.json").exists(): ja = {e["id"] for e in E}; E += [e for e in json.load(open(GEO / "osm_casas.json", encoding="utf-8"))["elements"] if e["id"] not in ja]
man = json.loads((PUB / "circuito.json").read_text()); buf = (PUB / "circuito.bin").read_bytes()
f32 = lambda r: np.frombuffer(buf, "<f4", r[1], r[0])
carro = f32(man["carro"]).reshape(-1, 7); linha = carro[:, [0, 2]].astype(float); arvP = cKDTree(linha)
x0, z0, passo, W, H = man["grade"]; alt = f32(man["alt"]).reshape(int(H), int(W)).astype(float); vazio = f32(man["vazio"]).reshape(int(H), int(W)) > .5; X1, Z1 = x0 + passo * (W - 1), z0 + passo * (H - 1)

# ---------------------------------------------------------------- mapa -> espaço da pista
fora = ("Kart", "Pit", "Moto", "Support")
p = np.array([xy(g["lat"], g["lon"]) for e in E if e.get("tags", {}).get("highway") == "raceway" and e["tags"].get("name") and not any(q in e["tags"]["name"] for q in fora) for g in e["geometry"]])
def poe(v, q): c, s = math.cos(v[2]), math.sin(v[2]); q = np.asarray(q, float); return np.stack([(q[:, 0] * c - q[:, 1] * s) * v[3] + v[0], (q[:, 0] * s + q[:, 1] * c) * v[3] + v[1]], 1)
melhor = min((least_squares(lambda v: arvP.query(poe(v, p))[0], [a, b, g, 1], loss="soft_l1", f_scale=6) for a in (0, 120) for b in (0, 120) for g in (-.08, .08)), key=lambda r: r.cost); v = melhor.x
print("encaixe", v.round(4), "erro mediano (m)", round(float(np.median(arvP.query(poe(v, p))[0])), 2), "p90", round(float(np.percentile(arvP.query(poe(v, p))[0], 90)), 2))
def volta(q): c, s = math.cos(-v[2]), math.sin(-v[2]); a = (np.asarray(q, float) - v[:2]) / v[3]; return np.stack([a[:, 0] * c - a[:, 1] * s, a[:, 0] * s + a[:, 1] * c], 1)

# ---------------------------------------------------------------- relevo
z = 13; tiles = {tuple(map(int, t.stem.split("_")[1:])): t for t in (GEO / "dem").glob("*.png")}; tx0, ty0 = min(a for a, _ in tiles), min(b for _, b in tiles); tx1, ty1 = max(a for a, _ in tiles), max(b for _, b in tiles)
D = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
for (a, b), t in tiles.items():
    q = cv2.imread(str(t))[:, :, ::-1].astype(float); D[(b - ty0) * 256:(b - ty0 + 1) * 256, (a - tx0) * 256:(a - tx0 + 1) * 256] = q[:, :, 0] * 256 + q[:, :, 1] + q[:, :, 2] / 256 - 32768
D = gaussian_filter(D, 1.6)
def dem(q):
    m = volta(q); la, lo = LA0 - m[:, 1] / KZ, LO0 + m[:, 0] / KX; n = 2 ** z
    return map_coordinates(D, [((1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n - ty0) * 256 - .5, ((lo + 180) / 360 * n - tx0) * 256 - .5], order=1, mode="nearest")
P = 25.0; GX, GZ = -6000.0, -4600.0; NX, NZ = 481, 481
gx, gz = np.meshgrid(GX + np.arange(NX) * P, GZ + np.arange(NZ) * P); pts = np.stack([gx.ravel(), gz.ravel()], 1)
T = dem(pts).reshape(NZ, NX); desvio = np.median(carro[:, 1] - dem(linha)); T += desvio; print("altitude do zero da pista", round(-desvio, 1), "m; diferença mod-relevo na linha", np.percentile(carro[:, 1] - dem(linha) - desvio, [5, 50, 95]).round(1))
dentro = (gx > x0 + 4) & (gx < X1 - 4) & (gz > z0 + 4) & (gz < Z1 - 4)
mod = map_coordinates(gaussian_filter(alt, 3), [(gz - z0) / passo, (gx - x0) / passo], order=1, mode="nearest"); dif = np.where(dentro, mod - T, 0)
d_, (i_, j_) = distance_transform_edt(~dentro, return_indices=True); corr = gaussian_filter(dif[i_, j_], 3); corr = np.where(dentro, dif, corr * np.exp(-(d_ * P / 420) ** 1.5)); T = T + corr
print("desnível no vale", round(T.min()), round(T.max()))
bil = lambda A, q: map_coordinates(A, [(q[:, 1] - GZ) / P, (q[:, 0] - GX) / P], order=1, mode="nearest")
def altura(q):
    q = np.asarray(q, float); r = bil(T, q); d = (q[:, 0] > x0) & (q[:, 0] < X1) & (q[:, 1] > z0) & (q[:, 1] < Z1)
    r[d] = map_coordinates(alt, [(q[d, 1] - z0) / passo, (q[d, 0] - x0) / passo], order=1, mode="nearest"); return r

# ---------------------------------------------------------------- circuito antigo pelas estradas
G, N, ID = {}, [], {}
def no(g):
    k = (round(g["lat"], 7), round(g["lon"], 7))
    if k not in ID: ID[k] = len(N); N.append(xy(*k)); G[ID[k]] = []
    return ID[k]
for e in E:
    h = e.get("tags", {}).get("highway")
    if h in ("primary", "secondary", "tertiary", "unclassified", "residential", "raceway"):
        n = [no(g) for g in e["geometry"]]; pen = 1 if h in ("primary", "secondary", "raceway", "tertiary") else 2.5
        for a, b in zip(n, n[1:]): w = math.dist(N[a], N[b]) * pen; G[a].append((b, w)); G[b].append((a, w))
arvN = cKDTree(np.array(N))
def caminho(a, b):
    C, pr, q = {a: 0}, {}, [(0, a)]
    while q:
        c, u = heapq.heappop(q)
        if u == b: break
        for w, l in G[u]:
            if c + l < C.get(w, 1e18): C[w] = c + l; pr[w] = u; heapq.heappush(q, (c + l, w))
    if b not in pr: return [a, b]
    r = [b]
    while r[-1] != a: r.append(pr[r[-1]])
    return r[::-1]
px = lambda a, b: (a * 5.5 - 3600, b * 5.5 - 1500)
W_ = [xy(50.4459926, 5.9634405), xy(50.4428321, 5.9700244), xy(50.4405599, 5.972344), xy(50.4317583, 5.9774656), xy(50.4290, 5.9776), xy(50.4282, 5.9821), px(980, 450), px(1043, 512), px(1005, 605), px(916, 686), xy(50.4073, 5.964), xy(50.4029, 5.9478), xy(50.4304, 5.9583), xy(50.4334236, 5.9639606), xy(50.4402, 5.9658)]
w = [int(arvN.query(q)[1]) for q in W_]; r = [w[0]]
for a, b in zip(w, w[1:]): r += caminho(a, b)[1:]
r = poe(v, np.array(N)[r]); r = np.r_[r, linha[-200:-60:20], r[:1]]
s = np.r_[0, np.cumsum(np.hypot(*np.diff(r, axis=0).T))]; ok = np.r_[True, np.diff(s) > .5]; r, s = r[ok], s[ok]; n = int(s[-1] / 4)
R = np.stack([gaussian_filter1d(np.interp(np.arange(n) * s[-1] / n, s, r[:, k]), 4, mode="wrap") for k in (0, 1)], 1)
# no trecho que os dois traçados dividem, a estrada antiga é a própria pista
dl, il = arvP.query(R); junto = dl < 22; R = np.where(junto[:, None], linha[il], R); R = np.stack([gaussian_filter1d(R[:, k], 3, mode="wrap") for k in (0, 1)], 1)
L = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[R, R[:1]], axis=0).T))]; comp = L[-1]; n = int(comp / 4); R = np.stack([np.interp(np.arange(n) * comp / n, L, np.r_[R[:, k], R[0, k]]) for k in (0, 1)], 1); ds = comp / n
ry = altura(R); ry = np.where(arvP.query(R)[0] < 8, ry, gaussian_filter1d(gaussian_filter1d(ry, 9, mode="wrap"), 6, mode="wrap")); ry = gaussian_filter1d(ry, 4, mode="wrap")
print("circuito antigo", round(comp), "m; desnível", round(ry.max() - ry.min()))
arvR = cKDTree(R); foraCaixa = (R[:, 0] < x0) | (R[:, 0] > X1) | (R[:, 1] < z0) | (R[:, 1] > Z1)
def chao(q):  # altura final: terreno que encosta na estrada
    q = np.asarray(q, float); h = altura(q); d, i = arvR.query(q); k = np.clip((d - 7) / 35, 0, 1); k = k * k * (3 - 2 * k); m = foraCaixa[i]; return np.where(m, ry[i] * (1 - k) + h * k, h)
dR = arvR.query(pts)[0].reshape(NZ, NX); dR = np.where(foraCaixa[arvR.query(pts)[1]].reshape(NZ, NX), dR, 999)

# ---------------------------------------------------------------- bosques, vilas, casas
M = 5.0; mw, mh = int(NX * P / M), int(NZ * P / M); bosque = np.zeros((mh, mw), np.uint8); vila = bosque.copy()
pol = lambda g: np.round((poe(v, [xy(q["lat"], q["lon"]) for q in g]) - [GX, GZ]) / M).astype(np.int32)
for e in E:
    t = e.get("tags", {}); eb = t.get("landuse") == "forest" or t.get("natural") == "wood"
    if e["type"] == "way" and eb: cv2.fillPoly(bosque, [pol(e["geometry"])], 1)
    if e["type"] == "way" and t.get("landuse") == "residential" and len(e["geometry"]) > 2: cv2.fillPoly(vila, [pol(e["geometry"])], 1)
for e in E:
    t = e.get("tags", {})
    if e["type"] == "relation" and (t.get("landuse") == "forest" or t.get("natural") == "wood"):
        for papel, c in (("outer", 1), ("inner", 0)):
            aneis = [[(q["lat"], q["lon"]) for q in m["geometry"]] for m in e["members"] if m.get("geometry") and m.get("role") == papel]
            while aneis:
                a = aneis.pop()
                while a[0] != a[-1]:
                    j = next((k for k, b in enumerate(aneis) if a[-1] in (b[0], b[-1])), None)
                    if j is None: break
                    b = aneis.pop(j); a += b[1:] if b[0] == a[-1] else b[-2::-1]
                if a[0] == a[-1]: cv2.fillPoly(bosque, [pol([dict(lat=q, lon=l) for q, l in a])], c)
casas = []
for e in E:
    if e["type"] == "way" and "building" in e.get("tags", {}) and len(e["geometry"]) > 3:
        q = poe(v, [xy(g["lat"], g["lon"]) for g in e["geometry"]]); (cx, cz), (a, b), ang = cv2.minAreaRect(q.astype(np.float32))
        if a * b < 25 or max(a, b) > 70: continue
        if a < b: a, b, ang = b, a, ang + 90
        if x0 < cx < X1 and z0 < cz < Z1: continue
        if arvR.query([cx, cz])[0] < b / 2 + 6.5: continue
        casas.append([cx, chao([[cx, cz]])[0], cz, a, b, math.radians(ang)])
casas = np.array(casas); print("bosque", round(bosque.mean() * 100), "% | casas", len(casas))
for c in casas: i, j = int((c[2] - GZ) / M), int((c[0] - GX) / M); cv2.circle(bosque, (j, i), 3, 0, -1)
# o que já ocupa o chão do mod (pista, prédios, muros, árvores): nada de árvore nova em cima
oc = np.zeros((int(H), int(W)), np.uint8)
for nome, m in man["malhas"].items():
    if nome in ("chao", "longe"): continue
    q = f32(m["pos"]).reshape(-1, 3); ix = np.frombuffer(buf, "<u4", m["ind"][1], m["ind"][0]).reshape(-1, 3)
    if len(ix): cv2.fillPoly(oc, list(np.round((q[ix][:, :, [0, 2]] - [x0, z0]) / passo).astype(np.int32)), 1) if len(ix) < 20000 else [cv2.fillConvexPoly(oc, t, 1) for t in np.round((q[ix][:, :, [0, 2]] - [x0, z0]) / passo).astype(np.int32)]
livre = distance_transform_edt(oc == 0) * passo; modA = f32(man["arvores"]).reshape(-1, 5); arvM = cKDTree(modA[:, [0, 2]])
def semear(esp, dmin, dmax):
    a, b = np.meshgrid(np.arange(GX + 40, GX + NX * P - 40, esp), np.arange(GZ + 40, GZ + NZ * P - 40, esp)); q = np.stack([a.ravel(), b.ravel()], 1) + rng.uniform(-.42, .42, (a.size, 2)) * esp
    q = q[bosque[((q[:, 1] - GZ) / M).astype(int), ((q[:, 0] - GX) / M).astype(int)] > 0]; dp, da = arvP.query(q)[0], arvR.query(q)[0]; d = np.minimum(dp, da + 0); q = q[(d >= dmin) & (d < dmax) & (dp > 24) & (da > 9.5)]
    k = (q[:, 0] > x0) & (q[:, 0] < X1) & (q[:, 1] > z0) & (q[:, 1] < Z1); i, j = np.clip(((q[:, 1] - z0) / passo).round().astype(int), 0, int(H) - 1), np.clip(((q[:, 0] - x0) / passo).round().astype(int), 0, int(W) - 1)
    return q[~k | ((livre[i, j] > 7) & (arvM.query(q)[0] > 5.5))]
A = []
ru = gaussian_filter(rng.normal(size=(NZ, NX)), 5); ru /= ru.std()
for esp, a, b, alto in ((9.5, 0, 420, (13, 21)), (13, 420, 1100, (14, 22)), (19, 1100, 2400, (17, 25))):
    q = semear(esp, a, b); hh = rng.uniform(*alto, len(q)); conif = bil(ru, q) + rng.normal(0, .5, len(q)) > -.35; A.append(np.c_[q[:, 0], chao(q) - .4, q[:, 1], np.where(conif, hh, hh * .78), np.where(conif, 1, np.where(rng.random(len(q)) < .7, 0, 2)), np.full(len(q), esp)]); print("floresta", esp, len(q))
A = np.concatenate(A)
bm = cv2.resize(cv2.GaussianBlur(bosque.astype(np.float32), (0, 0), 2), (NX, NZ), interpolation=cv2.INTER_AREA); vm = cv2.resize(vila.astype(np.float32), (NX, NZ), interpolation=cv2.INTER_AREA)
dist = np.minimum(arvP.query(pts)[0], arvR.query(pts)[0]).reshape(NZ, NX)
out, pos = [], 0
def grava(a):
    global pos
    b = np.asarray(a, "<f4").tobytes(); r = [pos, len(b) // 4]; out.append(b); pos += len(b); return r
j = dict(grade=[GX, GZ, P, NX, NZ], comp=comp, ds=ds, alt=grava(T), bosque=grava(bm), vila=grava(vm), dEstrada=grava(dR), dist=grava(dist), estrada=grava(np.c_[R[:, 0], ry, R[:, 1], foraCaixa]), arvores=grava(A), casas=grava(casas))
# marcos do traçado antigo: metro mais perto de cada lugar
nomes = dict(francorchamps=xy(50.4535, 5.9535), malmedy=xy(50.4262, 6.0270), stavelot=xy(50.3945, 5.9310), burnenville=px(980, 450), malmedyCurva=px(1043, 512), masta=xy(50.4115, 5.976), stavelotCurva=px(355, 958)); j["marcos"] = {}
for k, q in nomes.items(): m = poe(v, [q])[0]; i = int(arvR.query(m)[1]); j["marcos"][k] = dict(x=round(m[0], 1), z=round(m[1], 1), y=round(float(chao([m])[0]), 1), s=round(i * ds, 1))
(PUB / "ardenas.bin").write_bytes(b"".join(out)); (PUB / "ardenas.json").write_text(json.dumps(j)); print(j["marcos"], round(pos / 1e6, 1), "MB")
C = PUB.parent / "conferencia"; im = np.full((NZ, NX, 3), 0, np.uint8); g = np.gradient(T); s_ = np.clip(170 + 22 * (g[0] + g[1]) * .5, 60, 250); im[:] = s_[:, :, None]; im[bm > .5] = (im[bm > .5] * [.55, .8, .5]).astype(np.uint8); im = cv2.resize(im, None, fx=3, fy=3)
S = lambda q: tuple(int(a) for a in ((q - np.array([GX, GZ])) / P * 3)); [cv2.line(im, S(a), S(b), (0, 200, 255), 3) for a, b in zip(R, np.roll(R, -1, 0))]; [cv2.line(im, S(a), S(b), (255, 60, 0), 2) for a, b in zip(linha[::8], np.roll(linha[::8], -1, 0))]; [cv2.circle(im, S(c[[0, 2]]), 1, (0, 0, 220), -1) for c in casas]; cv2.imwrite(str(C / "ardenas.png"), im)
