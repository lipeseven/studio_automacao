"""Converte Canais/F1/dados/modelos3d/pistas/monaco.glb no cenário de Mônaco do vertical (monaco3d.json).

Modelo de origem: "real racing 3 monaco", Sketchfab, amogusstrikesback2 (CC-BY-4.0 declarada no arquivo).
O que sai: geometria em metros com cor chapada por vértice (sem torcida, carros nem céu; o arquivo já vem sem texturas), árvores viram
posições (desenhadas no nosso estilo) e o traçado (x, altura, z) alinhado à pista do modelo.
Uso: .venv\\Scripts\\python.exe -I preparar_monaco.py [--so-alinhar previa.png]
"""
import base64
import json
import re
import struct
import sys
import zlib
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial import cKDTree

AQUI = Path(__file__).resolve().parent
GLB = AQUI.parents[2] / "acervo" / "modelos3d" / "pistas" / "monaco.glb"
DT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

with GLB.open("rb") as f:
    f.read(12)
    n, _ = struct.unpack("<II", f.read(8))
    J = json.loads(f.read(n))
    n2, _ = struct.unpack("<II", f.read(8))
    BIN = f.read(n2)


def ler(i):
    a = J["accessors"][i]
    v = J["bufferViews"][a["bufferView"]]
    dt, nc = DT[a["componentType"]], NC[a["type"]]
    tam = np.dtype(dt).itemsize * nc
    off, passo = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride", tam)
    cru = np.frombuffer(BIN, np.uint8, count=passo * (a["count"] - 1) + tam, offset=off)
    idx = np.arange(a["count"])[:, None] * passo + np.arange(tam)[None, :]
    return np.frombuffer(cru[idx].tobytes(), dt).reshape(a["count"], nc)


def matriz(no):
    if "matrix" in no:
        return np.array(no["matrix"]).reshape(4, 4).T
    x, y, z, w = no.get("rotation", [0, 0, 0, 1])
    r = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    m = np.eye(4)
    m[:3, :3] = r @ np.diag(no.get("scale", [1, 1, 1]))
    m[:3, 3] = no.get("translation", [0, 0, 0])
    return m


def andar(i, pai, nome):
    no = J["nodes"][i]
    m = pai @ matriz(no)
    nome = no.get("name", nome)
    if "mesh" in no:
        yield nome, m, no["mesh"]
    for c in no.get("children", []):
        yield from andar(c, m, nome)


PARTES = []  # (nome, material, vértices no mundo, índices (n,3), uv)
for raiz in J["scenes"][0]["nodes"]:
    for nome, m, mi in andar(raiz, np.eye(4), ""):
        for p in J["meshes"][mi]["primitives"]:
            v = ler(p["attributes"]["POSITION"]) @ m[:3, :3].T + m[:3, 3]
            ind = ler(p["indices"]).reshape(-1, 3).astype(np.int64)
            uv = ler(p["attributes"]["TEXCOORD_0"]) if "TEXCOORD_0" in p["attributes"] else None
            mat = J["materials"][p["material"]] if "material" in p else {}
            PARTES.append((nome, mat, v, ind, uv))

# ------------------------------------------------------------------ alinhar o traçado real à pista do modelo
pista = np.concatenate([v for nome, mat, v, ind, uv in PARTES
                        if nome.startswith("gnd_track") and ("road_common" in nome or "asphalt" in nome)])
arv = cKDTree(pista[:, [0, 2]])

dados = json.loads((AQUI / "circuitos.json").read_text(encoding="utf-8"))["monaco"]
ll = np.array(dados["pontos"][:-1])
lon0, lat0 = ll.mean(0)
xy = np.stack([(ll[:, 0] - lon0) * 111320 * np.cos(np.radians(lat0)), -(ll[:, 1] - lat0) * 110540], 1)


def reamostrar(p, n):
    q = np.vstack([p, p[:1]])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    s = np.linspace(0, d[-1], n, endpoint=False)
    return np.stack([np.interp(s, d, q[:, k]) for k in range(q.shape[1])], 1)


linha = reamostrar(xy, 800)
pts_pista = pista[:, [0, 2]][::3]


def ajuste(a, b, pesos):  # similaridade 2D (sem espelho) que leva a em b
    wa = pesos / pesos.sum()
    ca, cb = wa @ a, wa @ b
    A, B = a - ca, b - cb
    U, S, Vt = np.linalg.svd((A * wa[:, None]).T @ B)
    d = np.sign(np.linalg.det(U @ Vt))
    D = np.diag([1, d])
    R = (U @ D @ Vt).T
    s = (S * np.diag(D)).sum() / (wa @ (A ** 2).sum(1))
    return s, R, cb - s * R @ ca


melhor = None
for espelho in (1, -1):
    base = linha * [espelho, 1]
    for ang in range(0, 360, 10):
        t = np.radians(ang)
        R = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
        for s0 in (0.0095, 0.01, 0.0105):
            s, T = s0, pts_pista.mean(0) - s0 * R @ base.mean(0)
            Ri = R
            for it in range(40):
                p = s * base @ Ri.T + T
                d, i = arv.query(p)
                corte = np.quantile(d, 0.85)
                s, Ri, T = ajuste(base, pista[:, [0, 2]][i], (d <= corte).astype(float) + 1e-9)
                s = float(np.clip(s, 0.0085, 0.0115))
            p = s * base @ Ri.T + T
            d, _ = arv.query(p)
            custo = np.minimum(d, 0.3).mean()
            if melhor is None or custo < melhor[0]:
                melhor = (custo, s, Ri, T, espelho)

custo, s, R, T, espelho = melhor
ESC = 1 / s  # metros por unidade do modelo
linha = reamostrar(s * (xy * [espelho, 1]) @ R.T + T, 1200)

# centra na largura da pista só no que varia devagar (centrar ponto a ponto fazia o carro andar em zigue-zague)
def alisa(v, sigma):
    x = np.arange(-int(3 * sigma), int(3 * sigma) + 1)
    g = np.exp(-x ** 2 / (2 * sigma ** 2))
    g /= g.sum()
    n = len(x) // 2
    return np.convolve(np.concatenate([v[-n:], v, v[:n]]), g, "valid")


tg = np.roll(linha, -3, 0) - np.roll(linha, 3, 0)
tg /= np.linalg.norm(tg, axis=1)[:, None]
nl = np.stack([-tg[:, 1], tg[:, 0]], 1)
desvio = np.zeros(len(linha))
for k, p in enumerate(linha):
    viz = arv.query_ball_point(p, 12 / ESC)
    if viz:
        rel = pista[viz][:, [0, 2]] - p
        perto = np.abs(rel @ tg[k]) < 3 / ESC
        if perto.sum() >= 4:
            lado = rel[perto] @ nl[k]
            desvio[k] = np.clip((lado.max() + lado.min()) / 2, -4 / ESC, 4 / ESC)
linha = linha + nl * alisa(desvio, 22)[:, None]
linha = np.stack([alisa(linha[:, 0], 1.6), alisa(linha[:, 1], 1.6)], 1)

altura = np.full(len(linha), np.nan)
for k, p in enumerate(linha):
    viz = arv.query_ball_point(p, 9 / ESC)
    if viz:
        ys = pista[viz][:, 1]
        anterior = altura[k - 1] if k and not np.isnan(altura[k - 1]) else None
        if anterior is not None:  # viaduto/túnel: fica no mesmo nível do ponto anterior
            ys = ys[np.abs(ys - anterior) < 3 / ESC] if (np.abs(ys - anterior) < 3 / ESC).any() else ys
        altura[k] = np.median(ys)
i = np.arange(len(linha))
altura = np.interp(i, i[~np.isnan(altura)], altura[~np.isnan(altura)], period=len(linha))
altura = np.convolve(np.concatenate([altura[-12:], altura, altura[:12]]), np.ones(25) / 25, "valid")

centro = linha.mean(0)
chao = np.percentile(pista[:, 1], 1)


def metros(v):
    return np.stack([(v[:, 0] - centro[0]) * ESC, (v[:, 1] - chao) * ESC, (v[:, 2] - centro[1]) * ESC], 1)


trac = metros(np.stack([linha[:, 0], altura, linha[:, 1]], 1))
# curva contínua: spline periódica suavizada (tolerância 0,25 m) reamostrada a cada ~1,5 m. Com pontos a 5 m, câmera e carro
# a 10 m de distância ficavam em trechos diferentes da poligonal e a imagem oscilava a ~11 Hz a 60 m/s (card 85, 2026-12-17)
from scipy.interpolate import splev, splprep

u0 = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([trac, trac[:1]]), axis=0), axis=1))])
tck, _ = splprep([*np.vstack([trac, trac[:1]]).T], u=u0, s=len(trac) * 0.25 ** 2, per=True)
grade = np.arange(0, u0[-1], 1.5)
trac = np.stack(splev(grade, tck), 1)
comp = np.linalg.norm(np.diff(np.vstack([trac, trac[:1]]), axis=0), axis=1).sum()
d, _ = arv.query(linha)
print(f"escala {ESC:.1f} m/unidade, espelho {espelho}, volta {comp:.0f} m, erro mediano {np.median(d) * ESC:.1f} m, "
      f"95% {np.quantile(d, .95) * ESC:.1f} m, desnível {np.ptp(trac[:, 1]):.0f} m")

if "--so-alinhar" in sys.argv:
    saida = sys.argv[sys.argv.index("--so-alinhar") + 1]
    tudo = metros(pista)
    img = np.zeros((1400, 1400, 3), np.uint8)
    px = lambda q: (q * 0.85 + 700).astype(int)
    for q in px(tudo[:, [0, 2]]):
        cv2.circle(img, q, 1, (110, 110, 110), -1)
    cv2.polylines(img, [px(trac[:, [0, 2]])], True, (0, 220, 255), 2)
    cv2.circle(img, px(trac[0, [0, 2]]), 10, (0, 0, 255), -1)
    cv2.circle(img, px(trac[60, [0, 2]]), 7, (0, 255, 0), -1)
    cv2.imwrite(saida, img)
    sys.exit()

# ------------------------------------------------------------------ geometria com cor chapada (nossa paleta)
# O arquivo veio sem texturas ("Merged_materials"): o material de cada peça está no nome do nó.
FORA = ("fence", "ripple", "asphalt", "road_common", "road-", "mm2_poles", "fencewire", "metal_rail_p", "building_alpha", "overlay", "mm5_atlas", "scafolding", "shadow")
CORES = (  # (trecho do nome, cor); a primeira que casar vale
    ("lit-tunnel", "#ffd98a"), ("tunnel", "#8a8f99"), ("water", "#1f86bd"), ("road_common", "#4a4f59"), ("asphalt", "#4a4f59"),
    ("road-", "#565b66"), ("grass", "#4f8a45"), ("cobble", "#9a8f82"), ("mountain_range", "#6f8a68"), ("rock", "#b39a78"),
    ("orange_armco", "#ff7a1a"), ("armco", "#dfe3e8"), ("tyrewall_red", "#c8353a"), ("tyrewall", "#e8e4dc"), ("techpro", "#2f5fc4"),
    ("seats_a_blue", "#2f5fc4"), ("roof", "#c4633f"), ("window", "#2b3f63"), ("glass-", "#2b3f63"), ("boatmain", "#eef1f4"),
    ("sandstone", "#dcc08f"), ("steps", "#cfc4ae"), ("concrete_painted_beige", "#cdbb98"), ("painted_white", "#e6e3da"),
    ("concrete", "#c9c2b4"), ("metal_light_grey", "#c3cad2"), ("metal_painted", "#aab2bd"), ("grandstand", "#8b929c"),
    ("seafoam", "#8fc9bd"), ("ground", "#c2b193"),
)
PREDIO = ("#f1d9a7", "#eeb189", "#e59079", "#f6ead0", "#dca86a", "#f2c6b4", "#cfd9e2", "#efd885")
hexa = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)

grupos = {"solido": [], "pista": [], "predio": []}
arvores = []
for nome, mat, v, ind, uv in PARTES:
    baixo = nome.lower()
    if baixo.startswith("org"):
        if "tree" in baixo and "treeline" not in baixo:
            mv = metros(v)
            arvores.append((nome.rsplit("_", 1)[0], mv.mean(0)[0], mv[:, 1].min(), mv.mean(0)[2], np.ptp(mv[:, 1]), "palm" in baixo))
        continue
    if baixo.startswith(("crowd", "veh", "sky")) or any(k in baixo for k in FORA):
        continue
    mv = metros(v)
    facade = baixo.startswith("arc") and ("monaco_wall" in baixo or ("bldg" in baixo and "roof" not in baixo and "metal" not in baixo
                                                                   and "concrete" not in baixo and "window" not in baixo))
    cor_fixa = next((c for k, c in CORES if k in baixo), None)
    grupo = "pista" if baixo.startswith("gnd") else "solido"
    if facade:  # fachada: cor do prédio; as janelas são desenhadas pelo material na cena
        chave = re.split(r"_mm\d|_glass|_nobias|_\d+$", nome)[0]
        cor_fixa, grupo = PREDIO[zlib.crc32(chave.encode()) % len(PREDIO)], "predio"
    cor = np.tile(hexa(cor_fixa or "#bdb6a8"), (len(v), 1))
    if "ripple" in baixo or "white_red" in baixo:  # zebra e barreira de pneus: faixas vermelhas e brancas
        tri = mv[ind].reshape(-1, 3)
        mv, ind = tri, np.arange(len(tri)).reshape(-1, 3)
        par = (np.floor((tri.reshape(-1, 3, 3).mean(1)[:, [0, 2]].sum(1)) / 1.6).astype(int) % 2) == 0
        cor = np.repeat(np.where(par[:, None], hexa("#d92b2b"), hexa("#f2f2f2")), 3, axis=0)
    grupos[grupo].append((mv, cor, ind))

# nivelar: cada ponto desce a altura da pista mais próxima (pista em y = 0; câmeras e carros das cenas continuam valendo)
arv_t = cKDTree(trac[:, [0, 2]])


def nivel(xz):
    d, i = arv_t.query(xz, k=24)
    p = 1 / np.maximum(d, 2.0) ** 4
    return (trac[i, 1] * p).sum(1) / p.sum(1)


barcos = np.concatenate([metros(v) for nome, mat, v, ind, uv in PARTES if nome.startswith("prop_boats")])
linha_dagua = float(np.percentile(barcos[:, 1], 2))
mar = {"y": round(linha_dagua + 0.6 - float(np.median(nivel(barcos[::50][:, [0, 2]]))), 2),
       "x": [round(float(barcos[:, 0].min()) - 250, 1), round(float(barcos[:, 0].max()) + 1500, 1)],
       "z": [round(float(barcos[:, 2].min()) - 600, 1), round(float(barcos[:, 2].max()) + 600, 1)]}
for g in grupos.values():
    for mv, cor, ind in g:
        mv[:, 1] -= nivel(mv[:, [0, 2]])
for mv, cor, ind in grupos["pista"]:
    mv[:, 1] -= 0.07  # o asfalto, as linhas e as zebras do nosso circuito ficam por cima
arvores = [(c, x, y - float(nivel(np.array([[x, z]]))[0]), z, h, p) for c, x, y, z, h, p in arvores]
trac[:, 1] = 0

# corredor da pista livre: nada em cima do asfalto (postes, muros, ruas sobrepostas); o que é chão encosta abaixo dele
pesos = np.array([(i, j, 6 - i - j) for i in range(7) for j in range(7 - i)]) / 6
denso = cKDTree(np.stack([np.interp(np.arange(0, len(trac), 0.25), np.arange(len(trac)), trac[:, k], period=len(trac)) for k in (0, 2)], 1))
for nome_g, g in grupos.items():
    for n_p, (mv, cor, ind) in enumerate(g):
        amostras = np.einsum("sk,tkc->tsc", pesos, mv[ind])
        d, _ = denso.query(amostras[..., [0, 2]].reshape(-1, 2))
        d = d.reshape(len(ind), -1)
        y = amostras[..., 1]
        no_ar = ((d < 8.0) & (y > 0.25) & (y < 6.0)).any(1)
        g[n_p] = (mv, cor, ind[~no_ar])
        dv, _ = denso.query(mv[:, [0, 2]])
        baixo_v = (dv < 8) & (mv[:, 1] > -0.07) & (mv[:, 1] <= 0.6)
        mv[baixo_v, 1] = -0.07
arvores = [a for a in arvores if denso.query([a[1], a[3]])[0] > 8]
vistas, lista = set(), []
for chave, x, y, z, h, palma in arvores:  # uma árvore por posição (o modelo tem 3 malhas por árvore)
    k = (round(float(x) / 3), round(float(z) / 3))
    if k not in vistas and 2 < h < 40:
        vistas.add(k)
        lista.append([round(float(x), 1), round(float(y), 1), round(float(z), 1), round(float(h), 1), int(palma)])

# mar só onde é porto ou mar aberto: longe da pista e sem terra por cima (um retângulo único alagava a cidade)
CEL = 12.0
terra = cKDTree(np.concatenate([np.einsum("sk,tkc->tsc", pesos, mv[ind]).reshape(-1, 3)[:, [0, 2]]
                                for nome_g, g in grupos.items() for mv, cor, ind in g if len(ind)]))
xs = np.arange(mar["x"][0], mar["x"][1], CEL)
zs = np.arange(mar["z"][0], mar["z"][1], CEL)
cx, cz = np.meshgrid(xs + CEL / 2, zs + CEL / 2)
q = np.stack([cx.ravel(), cz.ravel()], 1)
d_barco = cKDTree(barcos[::20][:, [0, 2]]).query(q)[0]
d_terra = terra.query(q)[0]
d_pista = denso.query(q)[0]
agua = ((d_barco < 170) & (d_pista > 13)) | ((d_terra > 90) & (d_pista > 90) & (q[:, 0] > np.median(barcos[:, 0])))
agua = agua.reshape(cz.shape)
faixas = []
for j, linha_a in enumerate(agua):  # células vizinhas viram um retângulo por linha
    i = 0
    while i < len(linha_a):
        if linha_a[i]:
            k = i
            while k < len(linha_a) and linha_a[k]:
                k += 1
            faixas.append([round(float(xs[i]), 1), round(float(zs[j]), 1), round(float(xs[i] + (k - i) * CEL), 1), round(float(zs[j] + CEL), 1)])
            i = k
        else:
            i += 1
mar = {"y": mar["y"], "faixas": faixas}

saida = {"credito": "real racing 3 monaco (Sketchfab, amogusstrikesback2, CC-BY-4.0)", "arvores": lista, "mar": mar,
         "tracado": [[round(float(a), 2) for a in p] for p in trac], "modelo": {"esc": round(float(ESC), 4), "centro": [float(centro[0]), float(centro[1])], "chao": float(chao)}, "malhas": {}}
ESCALA_POS = 0.06  # metros por passo do Int16 (±1966 m)
for nome, partes in grupos.items():
    base = 0
    P, C, I = [], [], []
    for mv, cor, ind in partes:
        dentro = (np.abs(mv[:, 0]) < 1500) & (np.abs(mv[:, 2]) < 1500)
        ind = ind[dentro[ind].all(1)]
        if not len(ind):
            continue
        usados, novo = np.unique(ind, return_inverse=True)
        P.append(mv[usados])
        C.append(cor[usados])
        I.append(novo.reshape(-1, 3) + base)
        base += len(usados)
    P, C, I = np.concatenate(P), np.concatenate(C), np.concatenate(I)
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    saida["malhas"][nome] = {"pos": b64(np.clip(np.round(P / ESCALA_POS), -32767, 32767).astype("<i2")), "cor": b64(C.astype(np.uint8)),
                             "ind": b64(I.astype("<u4")), "escala": ESCALA_POS}
    print(nome, len(P), "vértices", len(I), "triângulos")
destino = AQUI / "monaco3d.json"
destino.write_text(json.dumps(saida), encoding="utf-8")
print(len(lista), "árvores;", destino.name, f"{destino.stat().st_size / 1e6:.1f} MB")
