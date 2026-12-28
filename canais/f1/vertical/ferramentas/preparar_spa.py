"""Converte o circuito de Spa-Francorchamps 2026 (mod do Assetto Corsa, só leitura) para o vídeo, no estilo desenho animado.
Uso: python preparar_spa.py <pasta do mod (…/modelos3d/pistas/spa/pista)> <pasta public>
Saída: circuito.bin + circuito.json, no formato que dados.ts lê (o mesmo de Suzuka), e as imagens de conferência em <public>/../conferencia.
Nenhuma altura é mexida: todo y é o do mod, em metros. A volta e os metros são medidos na horizontal, pela linha ideal.

ENTROU
- layout F1 2026: spa_2022 e 2_2022 (cenário), mais o que os .ini do layout inserem: zebras, arquibancadas, paddock e placas de 2026,
  pintura do chão, pessoas, bandeiras, roda-gigante grande, telões, relógio, semáforo e postes de luz.
- as malhas que os .ini escondem (HIDE, textura Transparent ou IS_RENDERABLE = 0) saem daqui também (lista ESCONDE).
- cores: chão com cor fixa; construções, veículos, barreiras e placas com a cor da textura no próprio triângulo, avivada. Assim nenhum
  logotipo ou texto sobrevive: vira cor chapada. As zebras são cortadas nas listras (vermelho e amarelo; preto, amarelo e vermelho nas da Bélgica).
- floresta: cada árvore de cartão do mod vira uma árvore plantada (x, y, z, altura, espécie); as cortinas de floresta ("treesline") viram fileiras.
- público: sentado e em pé, nas áreas que o mod reserva (people.kn5, conjunto de 2023, o mesmo das arquibancadas de 2026).
Grupos além dos de Suzuka (dados.ts já os lê em `geo`): longe (relevo distante), cerca, vidro, telao, luz, relogio, roda_giro, roda_gondolas, roda_base.
Chave "extras" do json (dados.ts ignora): curvas, largada, roda, relogio, telões, placas de freada, fiscais.

FICOU DE FORA
- 3_2022.kn5 (595 mil triângulos): é a malha de colisão, invisível no jogo. O leito gravado bate com ela em ±3 cm na volta toda. 1_2022.kn5: faces de câmera.
- equipes de boxe, com macacão e marca (AC_CREW, 450 mil triângulos); versões de longe (LOW) de peças que têm a de perto (HI).
- marcas de pneu, sombras pintadas, remendos do asfalto, cones, objetos invisíveis do jogo (AC_*).
- o que só existe no motor do jogo: grama 3D (GrassFX), helicóptero/balão (11.kn5 e 12.kn5 não vieram no mod), imagem dos telões, luz da noite.
- ferris_small, grandstands, displays, alternate_starts, old_pits_clock e spa__eaurouge_fix: são de outros layouts."""
import colorsys, fnmatch, gc, io, json, mmap, struct, sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter1d, distance_transform_edt
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))
import kn5_para_glb as kn5

MOD, SAI = Path(sys.argv[1]), Path(sys.argv[2])
CONF = SAI.parent / "conferencia"
rng = np.random.default_rng(7)
X0, Z0, X1, Z1 = -1060, -1420, 860, 1460
h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


class Mapeado:
    """O leitor pede o arquivo inteiro na memória; mapeado, um .kn5 de 380 MB não ocupa a RAM duas vezes."""
    def __init__(self, arq, _): self.f = open(arq, "rb")
    def read(self): return mmap.mmap(self.f.fileno(), 0, access=mmap.ACCESS_READ)
kn5.open = Mapeado

# ---------------------------------------------------------------- linha ideal
d = (MOD / "layout_f1_2026/data/ideal_line.ai").read_bytes()
n = struct.unpack("<4i", d[:16])[1]
L = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5).astype(float)
V = np.frombuffer(d[20 + n * 20:20 + n * 20 + n * 72], "<f4").reshape(n, 18)[:, 0].astype(float)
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
    return sT[i] + (q * TT[i]).sum(1), q[:, 0] * -TT[i][:, 1] + q[:, 1] * TT[i][:, 0]   # d > 0 = à direita do carro
print("volta", round(VOLTA, 1), "m | desnível", round(yid.max() - yid.min(), 1), "m")

# ---------------------------------------------------------------- o que os .ini escondem ("?" do CSP = qualquer sequência)
ESCONDE = [p.replace("?", "*") for p in (
    "start_lights, spa-start-lights_0?, Object237, Object240, Object411, Object448, Line8657, Box056, Line8627, Loft172, Object722, Object1054, cone, cone2, "  # cleanup
    "Object799_SUB8, Object806_SUB6, Object808_SUB1, Object808_SUB2, Object809_SUB0, Object834, Object835, Object1055, "   # grounds-update (o GroundReplace2022.belgium? da lista é o do cenário original; o de grounds-replace é o asfalto que entra no lugar)
    "GroundReplace2022.sponsor?, Plane173, Truck009, CAR, Object730, flagSeries6.?, flagPole6.?, Tv_stuff_HI3, Tv_stuff_LOW4, "                                 # grounds, paddock, flags, displays
    "Mesh022, fLAG023, Object579, Fence15, Tv_stuff_HI4, Tv_stuff_LOW2, Gazebos_HI1, Gazebos_LOW2, Line8220, Object748, Object750, Object752, "                 # grandstands-2026
    "Gazebos_HI3, Gazebos_LOW1, Camper074, Fence16, Camper007, Camper").split(", ")]
ESCONDE_MAT = ("kerb_new", "curb_b")                                                                                                                          # kerbs-2026
EXATO = {p for p in ESCONDE if "*" not in p}; CURINGA = [p for p in ESCONDE if "*" in p]
def escondida(nome, mat): return nome in EXATO or mat in ESCONDE_MAT or any(fnmatch.fnmatchcase(nome, p) for p in CURINGA)

# ---------------------------------------------------------------- material -> grupo e cor ("tex" = cor da textura no triângulo)
FORA = ("transparent", "groove", "new_ao", "asph_patch", "doted", "driver_", "pannello", "pitlane_props", "cone", "cat", "null", "led display", "pyyer", "stones_detail")
REGRA = (
    ("asph", "pista", "#50545e"), ("road-ext", "piso", "#8d919c"), ("parking", "piso", "#8d919c"), ("grilles", "piso", "#7b808c"),
    ("construction", "piso", "#b59a78"), ("kerb", "zebra", "listra"), ("curb_b", "zebra", "listra"), ("blueline", "linha", "#2f62d8"), ("whiteline", "linha", "#ffffff"), ("line", "linha", "faixa"),
    ("sand", "areia", "#d9c794"), ("carpet-blue", "verde", "#3f7fb8"), ("carpet", "verde", "#4f8f5c"),
    ("groundt_black", "linha", "#1f2129"), ("groundt_yellow", "linha", "#ffcf1c"), ("groundt_red", "linha", "#dc2430"), ("groundt_pink", "linha", "#e8747c"), ("groundt_white", "linha", "#f6f6f4"),
    ("groundt", "linha", "chapada"), ("groundpitexit", "linha", "chapada"), (".ground", "linha", "chapada"), ("alltodrivefor", "linha", "chapada"),
    ("grass", "chao", "#5c9144"), ("top-ext", "chao", "#5c9144"), ("sbancamento", "chao", "#5c9144"), ("water", "agua", "#3f86b0"),
    ("tractor", "predio", "tex"), ("trees", "arvore", None), ("bushes", "arvore", None), ("hedge", "predio", "#3f8a45"), ("ivy", "predio", "#4d9450"),
    ("concrete-barr", "muro", "tex"), ("barriers", "muro", "tex"), ("walls", "muro", "tex"), ("jersey", "muro", "tex"), ("stone-wall", "muro", "tex"),
    ("grails", "metal", "#d3dae5"), ("fence-special", "metal", "#2f7a4c"), ("fence2", "cerca", "#c2cad6"), ("fences", "cerca", "#c2cad6"), ("grille-", "cerca", "#c2cad6"),
    ("marshall", "fiscal", None), ("marshal-post", "predio", "tex"), ("diss2", "metal", "#ffcf1c"), ("digitalflag_led", "luz", "#35d36b"), ("digitalflag", "metal", "#5b6272"),
    ("screendisplay", "telao", "#1b2a4a"), ("clockscreen", "telao", "#1b2a4a"), ("display_2026", "telao", "tex"), ("jumbotron", "metal", "#4a5060"), ("displaysupport", "metal", "#4a5060"),
    ("tagheuerclock", "relogio", "tex"), ("ferris_gondola", "roda_gondolas", "tex"), ("ferris_pylons", "roda_base", "#e8ecf3"), ("ferris_railing", "roda_base", "#e8ecf3"), ("ferris_metalgrate", "roda_base", "#c9cfda"),
    ("ferris_lights", "luz", "#ffc53d"), ("ferris", "roda_giro", "tex"), ("light_green", "luz", "#35d36b"), ("light_red", "luz", "#ff3b30"), ("core_start", "metal", "#3a3f4d"),
    ("matspotpits", "luz", "#fff1c9"), ("matinfieldspotglow", "luz", "#fff1c9"), ("mat667", "luz", "#fff1c9"), ("matledpanel", "telao", "#1b2a4a"), ("mat", "metal", "#d5dbe6"),
    ("seat", "arquibancada", "tex"), ("grandstand_light", "luz", "#fff1c9"), ("grandstand", "arquibancada", "tex"), ("gstand", "arquibancada", "tex"), ("structures", "arquibancada", "tex"), ("concrete", "arquibancada", "#c9ced9"),
    ("glass", "vidro", "#5f86a8"), ("transp-alpha", "metal", "tex"), ("metal", "metal", "tex"),
    ("billboardbackground", "metal", "#c9cfda"), ("backboard", "metal", "#c9cfda"), ("flag_pole", "mastro", None), ("flagf1", "mastro", None),
    ("section", "painel", "chapada"), ("bridge0", "painel", "chapada"), ("sign", "painel", "chapada"), ("bm1", "painel", "chapada"), ("bm2", "painel", "chapada"), ("bm5", "painel", "chapada"),
    ("fencemarker", "painel", "chapada"), ("boardfia", "painel", "chapada"), ("pitnames", "painel", "chapada"), ("pitarrow", "luz", "#35d36b"), ("texts", "painel", "tex"), ("", "predio", "tex"))
VAZADA = ("transp-alpha", "grandstand_transparent", "grandstand_structure", "genericstand", "structures", "ferris_tines", "seats_", "metal_beam", "box-door", "house7")   # a textura tem recorte: triângulo quase vazio sai


def vivo(c):
    """Cor da foto -> cor de desenho: mais clara, mais viva e em poucos degraus."""
    c = np.clip(np.asarray(c, float), 0, 255); u, inv = np.unique(np.round(c / 6), axis=0, return_inverse=True)
    o = np.empty_like(u)
    for i, q in enumerate(u * 6 / 255):
        a, s, v = colorsys.rgb_to_hsv(*np.minimum(q, 1))
        o[i] = colorsys.hsv_to_rgb(a, min(1, s * 1.45) if s > .16 else s * .7, .26 + .72 * v ** .75)
    return (np.round(o * 14) / 14 * 255)[inv.ravel()]


B = rng.dirichlet((1, 1, 1), 14)
def amostra(im, uv):
    """Cor mediana e cobertura da textura em cada triângulo (o y da textura do jogo cresce para baixo)."""
    H, W = im.shape[:2]
    p = np.einsum("kv,tvc->tkc", B, uv)
    q = im[(np.floor((p[..., 1] % 1) * H)).astype(int) % H, (np.floor((p[..., 0] % 1) * W)).astype(int) % W].astype(float)
    return q, q[..., 3].mean(1) / 255


def corta(t, uv, eixo, passo, desloca=0.0):
    """Corta os triângulos nas linhas (uv[eixo] - desloca) = k * passo: cada pedaço fica dentro de uma listra só."""
    for _ in range(40):
        w = (uv[..., eixo] - desloca) / passo; lo, hi = w.min(1), w.max(1); k = np.floor(lo + 1e-4) + 1; m = k < hi - 1e-4
        if not m.any(): break
        a, b, c, cw = t[m], uv[m], k[m], w[m]; abaixo = cw < c[:, None]; so = abaixo.sum(1) == 1
        i = np.where(so, abaixo.argmax(1), (~abaixo).argmax(1)); r = (i[:, None] + np.arange(3)) % 3; l = np.arange(len(a))[:, None]
        a, b, cw = a[l, r], b[l, r], cw[l, r]                                                          # o vértice sozinho vem primeiro
        f1, f2 = ((c - cw[:, 0]) / (cw[:, j] - cw[:, 0]) for j in (1, 2))
        mix = lambda z, f, j: z[:, 0] + (z[:, j] - z[:, 0]) * f[:, None]
        novo = [np.concatenate([np.stack([z[:, 0], mix(z, f1, 1), mix(z, f2, 2)], 1), np.stack([mix(z, f1, 1), z[:, 1], z[:, 2]], 1), np.stack([mix(z, f1, 1), z[:, 2], mix(z, f2, 2)], 1)]) for z in (a, b)]
        t = np.concatenate([t[~m], novo[0]]); uv = np.concatenate([uv[~m], novo[1]])
    return t, uv


PALETA = np.array([h(c) for c in ("#d8222a", "#ffcf1c", "#1f2129", "#f6f6f4", "#2f62d8")]); FOTO = np.array([[165, 30, 33], [172, 165, 35], [25, 25, 25], [225, 225, 222], [85, 85, 235]], float)
G, folhas, torc, fiscais, mastros, telas, placas = {}, [], [], [], {}, [], []
def poe(grupo, tri, cor):
    if len(tri): G.setdefault(grupo, []).append((tri.astype("f4"), np.broadcast_to(np.asarray(cor, float), (len(tri), 3)).round().astype("u1")))


def pedacos(v, ix):
    """Separa a malha em ilhas ligadas: uma árvore, uma pessoa, uma placa."""
    _, inv = np.unique(np.round(v, 2), axis=0, return_inverse=True); e = inv.ravel()[ix]; nn = e.max() + 1
    _, l = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (nn, nn)), False)
    l = l[e[:, 0]]; o = np.argsort(l, kind="stable"); return np.split(o, np.flatnonzero(np.diff(l[o])) + 1)


def le(arq):
    _, tex, mats, raiz, _ = kn5.ler(str(MOD / arq)); itens = []
    def no(q, M):
        if q["tipo"] == 1: M = np.array(q["m"]).reshape(4, 4) @ M
        elif len(q["i"]) and q["ativo"] and q["visivel"] and q["render"]:
            itens.append((q["nome"], mats[q["mat"]], (np.c_[q["v"][:, :3], np.ones(len(q["v"]))] @ M)[:, :3], q["v"][:, 6:8].astype(float), q["i"].reshape(-1, 3).astype(int)))
        for c in q["filhos"]: no(c, M)
    no(raiz, np.eye(4)); del raiz
    fotos = {}
    def foto(nome):
        if nome not in fotos:
            b = tex[nome]
            if b[:4] == b"DDS " and b[84:88] == b"DX10" and (f := struct.unpack_from("<I", b, 128)[0]) in (72, 75, 78): b = b[:128] + struct.pack("<I", f - 1) + b[132:]
            im = Image.open(io.BytesIO(b)); r = max(1, max(im.size) // 1024); im = im.convert("RGBA")
            a = np.asarray(im.getchannel("A").reduce(r)); fotos[nome] = np.dstack([np.asarray(im.convert("RGB").reduce(r)), a])
        return fotos[nome]
    # versão de longe (LOW) só onde não há a de perto (HI)
    perto = {}
    for nome, m, v, _, ix in itens:
        if "_HI" in nome: perto.setdefault(nome.split("_HI")[0], []).append(v[ix].mean(1))
    perto = {k: cKDTree(np.concatenate(p)) for k, p in perto.items()}
    for nome, m, v, uv, ix in itens:
        N = m["nome"].lower()
        if nome.startswith(("people_seats", "standingZones")):
            if nome.endswith("2023"): torc.append((nome, v[ix]))
            continue
        if escondida(nome, N) or nome.startswith(("AC_TIME", "AC_START", "AC_PIT", "AC_HOTLAP", "AC_CREW")) or N.startswith("ferris_spots") or any(N.startswith(p) for p in FORA): continue
        if "_LOW" in nome and nome.split("_LOW")[0] in perto and not nome.startswith("krb"):
            ix = ix[perto[nome.split("_LOW")[0]].query(v[ix].mean(1))[0] > 2]
            if not len(ix): continue
        gr, cor = next((g, c) for k, g, c in REGRA if (k in N if k not in ("mat", "line", "sign", "metal", "glass") else N.startswith(k) or (k == "glass" and "glass" in N)))
        t = v[ix].astype(float); tuv = uv[ix]
        if gr == "arvore": folhas.append((N, v, tuv, ix)); continue
        if gr == "fiscal":
            p = t.reshape(-1, 3); lo, hi = p.min(0), p.max(0); fiscais.append([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]); continue
        if gr == "mastro":
            serie, k = nome.replace("flagSeries", "").replace("flagPole", "").split("."); mastros.setdefault((serie, k), {})["pano" if "Series" in nome else "haste"] = t.reshape(-1, 3); continue
        if gr == "telao":
            nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]).sum(0); p = t.reshape(-1, 3); c = (p.min(0) + p.max(0)) / 2
            telas.append({"nome": nome, "centro": c.round(2).tolist(), "tamanho": np.ptp(p, axis=0).round(2).tolist(), "normal": (nn / (np.linalg.norm(nn) + 1e-9)).round(3).tolist()})
        if nome.startswith(("AC_POBJECT_BM", "FenceMarker", "AC_POBJECT_SM", "AC_POBJECT_OT")):
            p = t.reshape(-1, 3); placas.append({"tipo": nome.split(".")[0].split("_")[-1], "nome": nome, "centro": ((p.min(0) + p.max(0)) / 2).round(2).tolist()})
        if cor == "listra":
            lista = 6 if "belgium" in N else 8
            if N.startswith("curb_b"): lista = 6
            t, tuv = corta(t, tuv, 1, 1 / lista); t, tuv = corta(t, tuv, 0, 1, .235)
            q, _ = amostra(foto(m["t"]["txDiffuse"]), tuv); q = np.median(q[..., :3], 1); c = PALETA[((q[:, None] - FOTO[None]) ** 2).sum(-1).argmin(1)]
        elif cor == "faixa":
            q, _ = amostra(foto(m["t"]["txDiffuse"]), tuv); q = np.median(q[..., :3], 1); c = PALETA[[0, 1, 3]][((q[:, None] - FOTO[[0, 1, 3]][None]) ** 2).sum(-1).argmin(1)]
        elif cor == "tex":
            if N == "barriers": t, tuv = corta(t, tuv, 0, .5)
            im = foto(m["t"]["txDiffuse"]); q, cob = amostra(im, tuv); c = vivo(np.median(q[..., :3], 1))
            if N.startswith(VAZADA): k = cob > .3; t, c = t[k], c[k]
        elif cor == "chapada":                                       # placa: uma cor só, a que mais aparece na arte (o texto some)
            q = (foto(m["t"]["txDiffuse"])[::4, ::4, :3] // 20).reshape(-1, 3); u, k = np.unique(q, axis=0, return_counts=True); c = vivo((u[k.argmax()] * 20 + 10)[None])[0]
        else: c = h(cor)
        c = np.broadcast_to(c, (len(t), 3))
        if gr == "chao":                                             # fora da grade (e o terreno de 12 km) é relevo distante
            m_ = t.mean(1); k = (m_[:, 0] > X0) & (m_[:, 0] < X1) & (m_[:, 2] > Z0) & (m_[:, 2] < Z1) & (nome != "Plane002"); poe("longe", t[~k], h("#5b8f52")); t, c = t[k], c[k]
        poe(gr, t, c)
    print(arq, len(itens), "malhas", flush=True); del itens, tex, fotos; gc.collect()

EXT = "layout_f1_2026/extension/"
for arq in ("spa_2022.kn5", "2_2022.kn5", "common/grounds-replace.kn5", "common/replace.kn5", "common/flags.kn5", "common/people.kn5", "common/ferris.kn5", "common/displays2023.kn5", "common/startlights.kn5",
            "extension/spa__lights.kn5", EXT + "kerbs2026.kn5", EXT + "grandstands2026.kn5", EXT + "paddock2026.kn5", EXT + "billboards2026.kn5"): le(arq)

# ---------------------------------------------------------------- grade de altura e classe do chão (1 m)
W, H = X1 - X0, Z1 - Z0
alt = np.full((H, W), np.nan, "f4"); cls = np.zeros((H, W), np.uint8)
def rasteriza(tri, k, so_marca=False):
    for t in tri.astype(float):
        x0, x1 = int(max(0, np.floor(t[:, 0].min() - X0))), int(min(W - 1, np.ceil(t[:, 0].max() - X0)))
        z0, z1 = int(max(0, np.floor(t[:, 2].min() - Z0))), int(min(H - 1, np.ceil(t[:, 2].max() - Z0)))
        if x1 < x0 or z1 < z0: continue
        gx, gz = np.meshgrid(np.arange(x0, x1 + 1) + X0, np.arange(z0, z1 + 1) + Z0)
        a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9:
            if so_marca and x1 - x0 < 4 and z1 - z0 < 4: cls[z0:z1 + 1, x0:x1 + 1] = k
            continue
        u = ((b[2] - c[2]) * (gx - c[0]) + (c[0] - b[0]) * (gz - c[2])) / den; w = ((c[2] - a[2]) * (gx - c[0]) + (a[0] - c[0]) * (gz - c[2])) / den
        q = (u >= -.02) & (w >= -.02) & (u + w <= 1.02)
        if so_marca: cls[z0:z1 + 1, x0:x1 + 1][q | (x1 - x0 < 3)] = k; continue
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; A = alt[z0:z1 + 1, x0:x1 + 1]; Cc = cls[z0:z1 + 1, x0:x1 + 1]
        q &= ~(A > y); A[q] = y[q]; Cc[q] = k
for g, k in (("chao", 1), ("areia", 2), ("piso", 3), ("verde", 4), ("pista", 5), ("linha", 5), ("zebra", 5)):   # a pintura também é chão: em parte das áreas não há asfalto embaixo dela
    for t, _ in G[g]: rasteriza(t, k)
vazio = np.isnan(alt); print("grade sem chão:", round(vazio.mean() * 100, 1), "%")
for t, _ in G["longe"]:                                              # onde o detalhado não chega vale o relevo distante
    p = t[(t[:, :, 0].max(1) > X0) & (t[:, :, 0].min(1) < X1) & (t[:, :, 2].max(1) > Z0) & (t[:, :, 2].min(1) < Z1)]; velho = alt.copy(); rasteriza(p, 1); alt[~vazio] = velho[~vazio]
for t, _ in G["agua"]: rasteriza(t, 6, True)
for g in ("predio", "arquibancada", "muro", "metal", "painel", "roda_base"):
    for t, _ in G.get(g, []): rasteriza(t, 7, True)
ii = distance_transform_edt(np.isnan(alt), return_distances=False, return_indices=True); alt = alt[tuple(ii)]
altura = lambda x, z: alt[np.clip(np.round(z - Z0).astype(int), 0, H - 1), np.clip(np.round(x - X0).astype(int), 0, W - 1)]
livre = distance_transform_edt(cls <= 1)

# ---------------------------------------------------------------- leito: altura do piso de verdade em (metro da volta, lado), 1 x 1 m
tg = np.roll(lin, -1, 0) - np.roll(lin, 1, 0); tg /= np.linalg.norm(tg, axis=1)[:, None]
tg = gaussian_filter1d(tg, 6, axis=0, mode="wrap"); tg /= np.linalg.norm(tg, axis=1)[:, None]
dr = np.stack([-tg[:, 1], tg[:, 0]], 1)
ang_ = np.unwrap(np.arctan2(tg[:, 1], tg[:, 0])); curv = np.gradient(ang_, DS); curv[[0, -1]] = curv[[1, -2]]
curv = gaussian_filter1d(curv, 8, mode="wrap")                       # > 0 = direita
carro = np.round(np.stack([lin[:, 0], yid, lin[:, 1], tg[:, 0], tg[:, 1], curv, vel], 1), 5)
MD = 30; ds_ = np.arange(-MD, MD + 1.0); sl = np.arange(0, nS, 2)
Q = (lin[sl][:, None] + dr[sl][:, None] * ds_[None, :, None]).reshape(-1, 2); arq_ = cKDTree(Q)
TETO = np.repeat(yid[sl], len(ds_)) + 2.5 + .5 * np.abs(np.tile(ds_, len(sl)))   # o morro ao lado do Raidillon sobe de verdade; ponte não entra
leito = np.full(len(Q), -1e9)
for g in ("pista", "linha", "zebra", "verde", "chao", "areia", "piso"):
    tri = np.concatenate([t for t, _ in G[g]]).astype(float); lo, hi = tri.min(1), tri.max(1)
    ce = (lo + hi)[:, [0, 2]] / 2; ra = np.linalg.norm((hi - lo)[:, [0, 2]], axis=1) / 2 + .02; q = arv.query(ce)[0] - ra < 45; tri, ce, ra = tri[q], ce[q], ra[q]
    for t, viz in zip(tri, arq_.query_ball_point(ce, ra)):
        if not viz: continue
        viz = np.array(viz); q = Q[viz]; a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9: continue
        u = ((b[2] - c[2]) * (q[:, 0] - c[0]) + (c[0] - b[0]) * (q[:, 1] - c[2])) / den; w = ((c[2] - a[2]) * (q[:, 0] - c[0]) + (a[0] - c[0]) * (q[:, 1] - c[2])) / den
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; k = (u >= -1e-3) & (w >= -1e-3) & (u + w <= 1.001) & (y < TETO[viz])
        leito[viz[k]] = np.maximum(leito[viz[k]], y[k])
leito = leito.reshape(len(sl), -1); furo = leito < -1e8; print("leito: furos", furo.mean().round(4), "na faixa do carro", furo[:, MD - 5:MD + 6].mean().round(5))
ii = distance_transform_edt(furo, return_distances=False, return_indices=True); leito = leito[tuple(ii)]
leito = gaussian_filter1d(leito, 1.2, axis=0, mode="wrap")
print("leito - linha ideal", np.percentile(leito[:, MD] - yid[sl], [0, 1, 50, 99, 100]).round(3))

# ---------------------------------------------------------------- público
def semeia(t, dens):
    a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; q = np.repeat(np.arange(len(t)), rng.poisson(a * dens))
    r = rng.random((len(q), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; return t[q, 0] + r[:, :1] * (t[q, 1] - t[q, 0]) + r[:, 1:] * (t[q, 2] - t[q, 0])
pes = np.concatenate([semeia(t.astype(float), 1.9 if "seats" in nome else 1.0) for nome, t in torc])
_, u = np.unique(np.round(pes / [.55, .4, .55]), axis=0, return_index=True); pes = pes[u]; pes = pes[arv.query(pes[:, [0, 2]])[0] > 9]
alvo = PT[arv.query(pes[:, [0, 2]])[1]]
torcida = np.round(np.c_[pes, np.arctan2(alvo[:, 0] - pes[:, 0], alvo[:, 1] - pes[:, 2]), sd(pes)[0]], 2)
print("público", len(torcida), "y acima do chão", np.percentile(pes[:, 1] - altura(pes[:, 0], pes[:, 2]), [0, 5, 50, 95, 100]).round(1))

# ---------------------------------------------------------------- floresta (0 folhosa, 1 conífera, 2 folhosa clara: as espécies de Suzuka, sem a cerejeira)
arvores, cortina = [], []
for N, v, tuv, ix in folhas:
    if N.startswith("treesline"):
        t = v[ix].astype(float); a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; q = np.repeat(np.arange(len(t)), np.ceil(a * .4).astype(int) + 3)
        r = rng.random((len(q), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; cortina.append(t[q, 0] + r[:, :1] * (t[q, 1] - t[q, 0]) + r[:, 1:] * (t[q, 2] - t[q, 0])); continue
    for q in pedacos(v, ix):
        p = v[ix[q]].reshape(-1, 3); lo, hi = p.min(0), p.max(0); a = hi[1] - lo[1]
        if a < (1.4 if "bush" in N else 2): continue
        esp = 1 if N.startswith("trees1") else 2 if "bush" in N else int(rng.random() < .3) * 2
        arvores.append([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2, a, esp])
A = np.array(arvores); do_mod = len(A)
c = np.concatenate(cortina); _, inv = np.unique(np.floor(c[:, [0, 2]] / 9), axis=0, return_inverse=True); inv = inv.ravel(); nc = inv.max() + 1
lo, hi = np.full(nc, 1e9), np.full(nc, -1e9); np.minimum.at(lo, inv, c[:, 1]); np.maximum.at(hi, inv, c[:, 1]); m = np.stack([np.bincount(inv, c[:, k]) / np.bincount(inv) for k in (0, 2)], 1)
F = np.c_[m[:, 0], lo, m[:, 1], np.clip(hi - lo, 12, 32), np.where(rng.random(nc) < .7, 1, 0)]; F = F[arv.query(F[:, [0, 2]])[0] < 1100]
A = np.concatenate([A, F]); dt = arv.query(A[:, [0, 2]])[0]; A = A[dt > np.where(A[:, 3] < 6, 9, 11)]
dentro = (A[:, 0] > X0) & (A[:, 0] < X1 - 1) & (A[:, 2] > Z0) & (A[:, 2] < Z1 - 1); cc = np.zeros(len(A), int); cc[dentro] = cls[(A[dentro, 2] - Z0).astype(int), (A[dentro, 0] - X0).astype(int)]
A = A[~np.isin(cc, (3, 5, 6))]; _, u = np.unique(np.round(A[:, [0, 2]] / 2), axis=0, return_index=True); A = A[u]
print("árvores", len(A), "| do mod", do_mod, "| das cortinas", len(F), "| coníferas", int((A[:, 4] == 1).sum()))

mast = []
for q in mastros.values():
    if "haste" not in q: continue
    p = q["haste"]; b = p[p[:, 1] < p[:, 1].min() + .3].mean(0); s, l = sd(b[None]); mast.append([b[0], b[1], b[2], s[0], np.sign(l[0]) or 1])
f = rng.random((5000000, 2)) * [W - 4, H - 4] + 2; a, b = f[:, 1].astype(int), f[:, 0].astype(int)
f = f[(cls[a, b] == 1) & (livre[a, b] >= 1.6) & ~vazio[a, b]] + [X0, Z0]; dl = arv.query(f)[0]; f = f[(dl > 7) & (dl < 26)][:60000]
tufos = np.c_[f[:, 0], altura(f[:, 0], f[:, 1]), f[:, 1]]; print("mastros", len(mast), "tufos", len(tufos), "fiscais", len(fiscais), "telões", len(telas))

# ---------------------------------------------------------------- extras: curvas, largada, roda-gigante, relógio
CURVAS = [("La Source", 380), ("Eau Rouge", 1051), ("Raidillon", 1155), ("Kemmel", 1900), ("Les Combes", 2415), ("Malmedy", 2610), ("Bruxelles", 3050), ("Pouhon", 3810), ("Fagnes", 4460), ("Campus", 4890), ("Stavelot", 5150), ("Blanchimont", 6150), ("Bus Stop", 6700)]
curvas = [{"nome": q, "s": s, "x": round(float(np.interp(s, s1, lin[:, 0])), 1), "y": round(float(np.interp(s, s1, yid)), 1), "z": round(float(np.interp(s, s1, lin[:, 1])), 1)} for q, s in CURVAS]
r = np.concatenate([t.reshape(-1, 3) for t, _ in G["roda_giro"]]).astype(float); ce = (r.min(0) + r.max(0)) / 2; eixo = np.linalg.svd(r - r.mean(0), full_matrices=False)[2][2]
extras = {"curvas": curvas, "largada": {"pole": 121, "semaforo": 147, "cronometragem": 1}, "roda": {"centro": ce.round(2).tolist(), "eixo": eixo.round(4).tolist(), "raio": round(float(np.linalg.norm(r - ce, axis=1).max()), 2)},
          "relogio": {"centro": [-390.0, 28.16, -888.2], "eixo": [0.514, 0, 0.858]}, "teloes": telas, "placas": placas, "fiscais": np.round(fiscais, 2).tolist()}

# ---------------------------------------------------------------- grava
bin_ = bytearray(); man = {"malhas": {}, "volta": float(VOLTA), "ds": float(DS), "md": MD}; total = 0
def grava(a):
    o = len(bin_); bin_.extend(a.tobytes()); bin_.extend(b"\0" * (-len(bin_) % 4)); return [o, int(a.size)]
if "ponte" not in G: G["ponte"] = []                                 # o mundo copiado de Suzuka espera o grupo; em Spa as passarelas são "painel" e "metal"
for g, partes in G.items():
    if not partes: man["malhas"][g] = {"pos": [0, 0], "cor": [0, 0], "ind": [0, 0], "partes": []}; continue
    t = np.concatenate([p[0] for p in partes]).astype(float); c = np.concatenate([p[1] for p in partes])
    a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); t, c = t[a > 1e-6], c[a > 1e-6]
    v = t.reshape(-1, 3); cv = np.repeat(c, 3, 0)
    _, i0, inv = np.unique(np.c_[np.round(v, 2), cv], axis=0, return_index=True, return_inverse=True); v, cv, ix = v[i0], cv[i0], inv.ravel().astype("<u4")
    cel = np.floor(t.mean(1)[:, [0, 2]] / (4000 if g == "longe" else 260)).astype(int); _, qual = np.unique(cel, axis=0, return_inverse=True); o = np.argsort(qual.ravel(), kind="stable"); ix = ix.reshape(-1, 3)[o]; qo = qual.ravel()[o]
    cortes = []
    for k in range(qo.max() + 1):
        a, b = np.searchsorted(qo, [k, k + 1]); pv = v[ix[a:b].ravel()]; ce = (pv.min(0) + pv.max(0)) / 2; cortes.append([int(a * 3), int((b - a) * 3), *[round(float(x), 1) for x in ce], round(float(np.linalg.norm(pv - ce, axis=1).max()) + .5, 1)])
    e = {"pos": grava(v.astype("<f4")), "cor": grava(cv.astype("u1")), "ind": grava(ix.ravel()), "partes": cortes}
    if g in ("pista", "zebra", "verde", "linha", "chao", "areia", "muro", "arquibancada", "piso"): e["sd"] = grava(np.stack(sd(v), 1).astype("<f4"))
    man["malhas"][g] = e; total += len(ix); print(f"{g:14} {len(ix):8} tri {len(v):8} vért")
for nome, a in (("carro", carro), ("torcida", torcida), ("arvores", A), ("mastros", np.array(mast)), ("tufos", tufos), ("alt", alt[::2, ::2]), ("leito", leito), ("vazio", vazio[::2, ::2])): man[nome] = grava(np.asarray(a, "<f4"))
man["grade"] = [X0, Z0, 2, alt[::2, ::2].shape[1], alt[::2, ::2].shape[0]]; man["extras"] = extras
SAI.mkdir(parents=True, exist_ok=True); CONF.mkdir(parents=True, exist_ok=True)
(SAI / "circuito.bin").write_bytes(bin_); (SAI / "circuito.json").write_text(json.dumps(man, ensure_ascii=False), encoding="utf-8")
print("triângulos", total, "| MB", round(len(bin_) / 1e6, 1))

# ---------------------------------------------------------------- conferência: vista de cima e perfil de altura
def escreve(im, txt, x, y, tam=.8, cor=(255, 255, 255)):
    txt = txt.replace("é", "e").replace("í", "i"); cv2.putText(im, txt, (int(x), int(y)), 0, tam, (0, 0, 0), 5, cv2.LINE_AA); cv2.putText(im, txt, (int(x), int(y)), 0, tam, cor, 2, cv2.LINE_AA)
E = 1.25; im = np.full((int(H * E), int(W * E), 3), (70, 110, 70), np.uint8); px = lambda p: ((p - [X0, Z0]) * E)
for g in ("longe", "chao", "piso", "agua", "areia", "verde", "pista", "zebra", "linha", "muro", "metal", "arquibancada", "predio", "painel", "roda_base", "roda_giro", "roda_gondolas", "relogio", "telao"):
    for t, c in G.get(g, []):
        for q, k in zip((px(t[:, :, [0, 2]]) * 16).astype(np.int32), c[:, ::-1].tolist()): cv2.fillPoly(im, [q], k, cv2.LINE_8, 4)
for x, y, z, a, e in A: cv2.circle(im, px(np.array([x, z])).astype(int).tolist(), max(1, int(a * .16 * E)), (52, 105, 38) if e == 1 else (70, 145, 80), -1)
for x, y, z, *_ in torcida[::2]: im[tuple(np.clip(px(np.array([x, z])).astype(int)[::-1], 0, np.array(im.shape[:2]) - 1))] = (255, 0, 255)
for x, y, z, *_ in mast: cv2.circle(im, px(np.array([x, z])).astype(int).tolist(), 4, (0, 0, 255), -1)
cv2.polylines(im, [px(lin).astype(np.int32)], True, (0, 255, 255), 1, cv2.LINE_AA)
for c in curvas: p = px(np.array([c["x"], c["z"]])); cv2.circle(im, p.astype(int).tolist(), 9, (0, 140, 255), -1); escreve(im, f"{c['nome']} {c['s']} m", p[0] + 14, p[1] + 6)
cv2.imwrite(str(CONF / "vista_de_cima.png"), im)
VX = 5; LW, LH = 2600, 1000; pf = np.full((LH, LW, 3), 255, np.uint8); ex = (LW - 160) / VOLTA; X = lambda s: 110 + s * ex; Y = lambda y: 640 - (y + 30) * ex * VX
for y in range(-40, 90, 20): cv2.line(pf, (110, int(Y(y))), (LW - 50, int(Y(y))), (225, 225, 225), 1); cv2.putText(pf, f"{y} m", (20, int(Y(y)) + 6), 0, .6, (110, 110, 110), 1, cv2.LINE_AA)
for s in range(0, 7000, 500): cv2.line(pf, (int(X(s)), int(Y(-40))), (int(X(s)), int(Y(-40)) + 8), (120, 120, 120), 1); cv2.putText(pf, str(s), (int(X(s)) - 20, int(Y(-40)) + 32), 0, .55, (110, 110, 110), 1, cv2.LINE_AA)
solo = np.stack([X(s1[sl]), Y(leito[:, MD])], 1).astype(np.int32); cv2.fillPoly(pf, [np.r_[solo, [[LW - 50, int(Y(-40))], [110, int(Y(-40))]]]], (150, 200, 140)); cv2.polylines(pf, [solo], False, (70, 60, 50), 3, cv2.LINE_AA)
ultimo = [-999] * 4
for c in curvas:
    x = X(c["s"]); fila = next((k for k in range(4) if x - ultimo[k] > 215), 3); ultimo[fila] = x; y = 40 + fila * 42
    cv2.line(pf, (int(x), y + 8), (int(x), int(Y(c["y"]))), (0, 120, 230), 1, cv2.LINE_AA); cv2.circle(pf, (int(x), int(Y(c["y"]))), 6, (0, 90, 230), -1); cv2.putText(pf, f"{c['nome']} {c['s']}m y{c['y']}", (min(int(x) - 8, LW - 235), y), 0, .55, (30, 30, 30), 1, cv2.LINE_AA)
real = np.stack([X(s1), 900 - (yid + 30) * ex], 1).astype(np.int32); cv2.polylines(pf, [real], False, (70, 60, 50), 2, cv2.LINE_AA)
cv2.putText(pf, f"altura x{VX} em cima; escala real (1:1) embaixo. Volta {VOLTA:.0f} m, desnivel {yid.max() - yid.min():.1f} m", (110, 960), 0, .7, (60, 60, 60), 1, cv2.LINE_AA)
cv2.imwrite(str(CONF / "perfil_de_altura.png"), pf)
