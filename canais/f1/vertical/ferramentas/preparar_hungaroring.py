"""Converte o Hungaroring (mod fn_hungaroring do Assetto Corsa, só leitura) para o vídeo, no estilo desenho.
Uso: python preparar_hungaroring.py <pasta do mod> <pasta de saída>
Saída: circuito.bin + circuito.json, no formato que dados.ts lê (o mesmo de Monza), contorno.json e planta.png. O contorno sai daqui, e
não de contorno.py: a largura varia de 10 a 20 m, e contorno.py parte de uma largura típica só. O metro 0 é a linha de chegada
(AC_TIME_0 do mod; a primeira posição do grid fica 42 m adiante dela); a volta corre no sentido horário. Os .kn5 (1 GB) são lidos sem
carregar as texturas. Adaptado de preparar_monza.py. A velocidade é CALCULADA pela curva da linha: não há telemetria medida desta pista."""
import io, json, mmap, struct, sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter1d, distance_transform_edt
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))
from kn5_para_glb import L as Leitor, ler as ler_nos

MOD, SAI = Path(sys.argv[1]), Path(sys.argv[2])
rng = np.random.default_rng(7)
X0, Z0, X1, Z1 = -960, -1000, 960, 950
h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)

# ---------------------------------------------------------------- linha ideal (volta fechada, 0 = chegada)
d = (MOD / "ai/fast_lane.ai").read_bytes()
n = np.frombuffer(d[:16], "<i4")[1]
L = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5)[:, :3].astype(float)
S = np.r_[0, np.cumsum(np.hypot(np.diff(L[:, 0]), np.diff(L[:, 2])))]
VOLTA = S[-1] + np.hypot(*(L[0] - L[-1])[[0, 2]])
nS = int(round(VOLTA / 0.5)); DS = VOLTA / nS; s1 = np.arange(nS) * DS
# a linha do mod começa alguns metros antes da chegada: o metro 0 vai para onde ela cruza o portão de cronometragem
def portao(d, M=np.eye(4), achados=None):
    achados = {} if achados is None else achados
    if "m" in d: M = np.array(d["m"]).reshape(4, 4) @ M
    if d["nome"].startswith("AC_TIME_0_"): achados[d["nome"][-1]] = M[3, [0, 2]]
    for f in d["filhos"]: portao(f, M, achados)
    return achados
P0 = portao(ler_nos(str(MOD / "spawns.kn5"))[3]); lado = lambda p: (P0["R"] - P0["L"])[0] * (p[:, 2] - P0["L"][1]) - (P0["R"] - P0["L"])[1] * (p[:, 0] - P0["L"][0])
perto = np.r_[np.arange(n - 40, n), np.arange(41)]; e = lado(L[perto]); i = int(np.flatnonzero(np.sign(e[1:]) != np.sign(e[:-1]))[0]); a, b = perto[i], perto[i + 1]
corte = L[a] + (L[b] - L[a]) * e[i] / (e[i] - e[i + 1]); L = np.r_[corte[None], np.roll(L, -b, 0)]; print("chegada a", round(float(np.hypot(*(corte - L[-1])[[0, 2]])), 2), "m do ponto anterior, no ponto", a, "da linha do mod")
S = np.r_[0, np.cumsum(np.hypot(np.diff(L[:, 0]), np.diff(L[:, 2])))]; VOLTA = S[-1] + np.hypot(*(L[0] - L[-1])[[0, 2]]); nS = int(round(VOLTA / 0.5)); DS = VOLTA / nS; s1 = np.arange(nS) * DS
L = np.r_[L, L[:1]]; S = np.r_[S, VOLTA]
lin = np.stack([gaussian_filter1d(np.interp(s1, S, L[:, k]), 8, mode="wrap") for k in (0, 2)], 1)
yid = gaussian_filter1d(np.interp(s1, S, L[:, 1]), 8, mode="wrap")
sT = np.arange(0, S[-1], 1.0); YT = np.interp(sT, S, L[:, 1])
PT = np.stack([np.interp(sT, S, L[:, 0]), np.interp(sT, S, L[:, 2])], 1)
TT = np.roll(PT, -1, 0) - np.roll(PT, 1, 0); TT /= np.linalg.norm(TT, axis=1)[:, None]
arv = cKDTree(PT)
def sd(p):
    _, i = arv.query(p[:, [0, 2]])
    q = p[:, [0, 2]] - PT[i]
    return sT[i] + (q * TT[i]).sum(1), q[:, 0] * -TT[i][:, 1] + q[:, 1] * TT[i][:, 0]   # d > 0 = à direita do carro
area = (lin[:, 0] * np.roll(lin[:, 1], -1) - np.roll(lin[:, 0], -1) * lin[:, 1]).sum() / 2
print("volta", round(VOLTA), "m", "sentido", "horário" if area > 0 else "ANTI-HORÁRIO")

# ---------------------------------------------------------------- leitura dos .kn5
def imagem(b):
    if b[:4] == b"DDS " and b[84:88] == b"DX10" and (f := struct.unpack_from("<I", b, 128)[0]) in (72, 75, 78, 99): b = b[:128] + struct.pack("<I", f - 1) + b[132:]
    return Image.open(io.BytesIO(b)).convert("RGBA")
def ler(nome):
    """Materiais (nome, textura, alfa?) e malhas (nome, material, vértices, triângulos, uv); textura só como posição no arquivo."""
    with open(MOD / nome, "rb") as fh:
        r = Leitor(mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ)); assert r.raw(6) == b"sc6969"
        v = r.u(); tex, mats, ms = {}, [], []
        if v > 5: r.u()
        for _ in range(r.u()): r.u(); q = r.s_(); k = r.u(); tex[q] = (r.p, k); r.p += k
        for _ in range(r.u()):
            q = r.s_(); r.s_(); mistura, teste = r.by(), r.by()
            if v > 4: r.u()
            for _ in range(r.u()): r.s_(); r.f(10)
            t = {}
            for _ in range(r.u()): a = r.s_(); r.u(); t[a] = r.s_()
            mats.append((q, t.get("txDiffuse"), bool(mistura or teste)))
        def no(M):
            t = r.u(); q = r.s_(); nf = r.u(); r.by()
            if t == 1: M = np.array(r.f(16)).reshape(4, 4) @ M
            else:
                r.raw(3)
                if t == 3: [(r.s_(), r.f(16)) for _ in range(r.u())]
                passo = 44 if t == 2 else 76; nv = r.u(); V = np.frombuffer(r.raw(nv * passo), "<f4").reshape(nv, passo // 4); ni = r.u(); I = np.frombuffer(r.raw(ni * 2), "<u2").reshape(-1, 3).astype(int); m = r.u(); r.u()
                if t == 2: r.f(6); r.by()
                else: r.f(2)
                if len(I): ms.append((q, m, (np.c_[V[:, :3], np.ones(nv)] @ M)[:, :3], I, V[:, 6:8].astype(float)))
            for _ in range(nf): no(M)
        no(np.eye(4))
        amostras = {}
        def amostra(t):
            if t not in amostras:
                amostras[t] = None
                if t in tex:
                    a, k = tex[t]; im = imagem(r.b[a:a + k]); amostras[t] = np.stack([np.asarray(c.resize((128, 128), Image.BOX), float) for c in im.split()], 2)
            return amostras[t]
        for m in sorted({m for _, m, *_ in ms}): amostra(mats[m][1])
    return mats, ms, amostras
def cor_da_textura(am, uv):
    """Cor e alfa da textura no meio de cada triângulo (versão de 128 px: a tinta, sem o ruído)."""
    c = uv.mean(1) % 1.0; q = am[np.minimum((c[:, 1] * 128).astype(int), 127), np.minimum((c[:, 0] * 128).astype(int), 127)]
    return q[:, :3], q[:, 3]
PESOS = np.array([(a, b, 7 - a - b) for a in range(1, 6) for b in range(1, 7 - a)], float) / 7
def cor_da_peca(am, uv, t):
    """Cor média da textura em cada face plana (os triângulos do mesmo plano que se tocam ficam com uma cor só, sem diagonal no meio)."""
    c = np.einsum("pk,nkj->npj", PESOS, uv) % 1.0; q = am[np.minimum((c[..., 1] * 128).astype(int), 127), np.minimum((c[..., 0] * 128).astype(int), 127)]
    cor, al = np.median(q[..., :3], 1), q[..., 3].mean(1); nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); a = np.linalg.norm(nn, axis=1) + 1e-9; nn /= a[:, None]
    # triângulos vizinhos = mesma aresta (posição) e mesma direção
    _, v = np.unique(np.round(t.reshape(-1, 3), 2), axis=0, return_inverse=True); v = v.reshape(-1, 3); e = np.sort(np.concatenate([v[:, [0, 1]], v[:, [1, 2]], v[:, [2, 0]]]), 1); dono = np.tile(np.arange(len(t)), 3)
    o = np.lexsort((e[:, 1], e[:, 0])); e, dono = e[o], dono[o]; k = np.flatnonzero((e[1:] == e[:-1]).all(1)); i, j = dono[k], dono[k + 1]; k = (nn[i] * nn[j]).sum(1) > .995; i, j = i[k], j[k]
    _, l = connected_components(coo_matrix((np.ones(len(i)), (i, j)), (len(t), len(t))), False); soma = np.bincount(l, a)
    return np.stack([np.bincount(l, a * cor[:, x]) / soma for x in range(3)], 1)[l], al
def desenho(c):
    """Cor de foto -> cor de desenho: mais clara, mais viva, em poucos tons."""
    c = c / 255; lum = c.mean(1, keepdims=True); c = lum + (c - lum) * 1.7; c = np.clip(c, 0, 1) ** 0.72
    return np.round(np.clip(c, 0.10, 0.88) * 14) / 14 * 255
def juntar_pontos(v, ix, passo):
    """Peça pesada -> peça simples: vértices presos a uma grade de `passo` metros; o que vira linha some."""
    c = np.round(v / passo).astype(int); _, i0, inv = np.unique(c, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    soma = np.zeros((len(i0), 3)); np.add.at(soma, inv, v); v2 = soma / np.bincount(inv)[:, None]; j = inv[ix]
    ok = (j[:, 0] != j[:, 1]) & (j[:, 1] != j[:, 2]) & (j[:, 0] != j[:, 2]); _, u = np.unique(np.sort(j, 1), axis=0, return_index=True); q = np.zeros(len(j), bool); q[u] = True
    return v2[j[ok & q]], ok & q
def pedacos(v, ix):
    """Ilhas de uma malha: devolve, por ilha, os menores e maiores x, y, z."""
    _, inv = np.unique(np.round(v, 2), axis=0, return_inverse=True); e = inv.ravel()[ix]; nn = e.max() + 1
    _, l = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (nn, nn)), False)
    l = np.repeat(np.unique(l[e[:, 0]], return_inverse=True)[1].ravel(), 3); p = v[ix].reshape(-1, 3); k = l.max() + 1; lo, hi = np.full((k, 3), 1e9), np.full((k, 3), -1e9)
    np.minimum.at(lo, l, p); np.maximum.at(hi, l, p); return lo, hi

FORA = {"brd", "sand_brd", "skidmarks", "groove", "cracks", "fence", "fences", "fences_ext", "FENCE_RECT", "Fencea_FIAFence", "horizont", "black_lines", "roadline", "hungaroring_text", "gsnew_railing", "Bleachers_scaffolding",
        "Pit_railing", "Pit_grate", "scriptable_display_a", "startlights_green", "startlights_red", "driver_suit", "driver_face"}   # telas de arame, manchas, letreiros e o pessoal do box (o vídeo usa os bonecos do canal)
GRUPO = {  # material -> (grupo, cor); cor None = tirada da textura, no tom do desenho
    **{m: ("pista", "#50545e") for m in ("asph", "asph_new")}, **{m: ("piso", "#8d919c") for m in ("asph_out", "runoff", "conc_black", "conc_plates", "conc_sponsor", "conc_flag", "road_Concrete_Soil", "ROADA.001", "runoffroad_roadWhite", "radiotowera_conc", "LGROAD_Pitfloor_Parking", "pitlane", "grille")},
    "whiteline": ("linha", "#ffffff"), "yellowline": ("linha", "#f0c43c"), "blue_lines": ("linha", "#3f7be0"), "gravel": ("areia", "#d9c794"), "greenconc": ("verde", "#2f9e6e"), "conc_plates_green": ("verde", "#2f9e6e"), "astroturf": ("verde", "#2f9e6e"),
    "grass": ("chao", "#6a9f4a"), "top": ("chao", "#5c9144"), "orange curb": ("metal", "#f07a2a"), "tyrewall": ("muro", "#ffffff"), "tyrewall_orange": ("metal", "#f07a2a"), "tyrewall_top": ("metal", "#2b303c"),
    "grail": ("metal", "#dfe5ee"), "galvanized": ("metal", "#c4ccd8"), "PolesFIA": ("metal", "#c4ccd8"), "cwall_Barrier_2h_painted": ("metal", "#dfe5ee"), "trackwalls": ("metal", None), "structure": ("metal", "#e4e8ef"), "digiflag": ("metal", "#1aa35a"), "gstand": ("arquibancada", "#c9ced9"),
    "bridges": ("ponte", None), "redconc": ("ponte", None), "sponsors": ("painel", "#1d3f9e"), "banneracc": ("painel", "#1d3f9e"), "box sign": ("painel", "#1d3f9e"), "hungaroring_adv": ("painel", "#1d3f9e"), "cwall_Paddock_graffity": ("predio", "#d5dbe6")}
VIDRO = {"glass", "glass.001", "Pit_windows", "windows", "railing_glass", "JUMBOTRON_B_05", "screen", "VideoWall"}
SIMPLES = {"GarageDetail": .16, "plast_red": .12, "Pitlane_Props_BASE": .14, "PARKED_CARS_01_01": .12, "CORE_CRANE_A_01": .1}

G = {}
def poe(grupo, tri, cor):
    if len(tri): G.setdefault(grupo, []).append((tri, np.broadcast_to(np.asarray(cor, float), (len(tri), 3))))
def retalha(T, UVT, am, passo):
    """Malha fina (lados de até `passo` metros) com a cor e o alfa da textura em cada pedaço: para o que é pintado no chão."""
    for _ in range(16):
        lado = np.linalg.norm(T - np.roll(T, -1, 1), axis=2); k = lado.argmax(1); g = lado.max(1) > passo
        if not g.any(): break
        a, b, c = (k[g]), (k[g] + 1) % 3, (k[g] + 2) % 3; j = np.flatnonzero(g); pm, um = (T[j, a] + T[j, b]) / 2, (UVT[j, a] + UVT[j, b]) / 2
        T = np.concatenate([T[~g], np.stack([T[j, a], pm, T[j, c]], 1), np.stack([pm, T[j, b], T[j, c]], 1)]); UVT = np.concatenate([UVT[~g], np.stack([UVT[j, a], um, UVT[j, c]], 1), np.stack([um, UVT[j, b], UVT[j, c]], 1)])
    return T, *cor_da_textura(am, UVT)
longe_ = []; torc = []; copas = []; moitas = []; brancas = []
for arq in ("fn_hungaroring.kn5", "others.kn5", "tyrewall.kn5", "vegetation.kn5", "crowd.kn5", "digiflags.kn5", "displays.kn5", "crew.kn5"):
    mats, ms, amostras = ler(arq)
    for nome, m, v, ix, uv in ms:
        N, textura, alfa = mats[m]
        if arq == "crowd.kn5": torc.append((v[ix], nome)); continue
        if arq == "vegetation.kn5":
            if N != "treeline": copas.append(pedacos(v, ix))   # a cortina de árvores do fundo é um painel de foto: o vídeo tem mata própria
            continue
        if N == "Hedge1": moitas.append(pedacos(v, ix)); continue
        if N in FORA: continue
        if N == "whiteline": brancas.append(v[ix])
        t = v[ix]
        if N == "top ext": longe_.append(t); continue
        if N in ("curb", "curb_fia"):   # a textura junta tudo: dentes verdes, blocos brancos e vermelhos e o concreto de trás
            y = uv[ix][..., 1].mean(1) % 1; poe("verde", t[y < .19], h("#2f9e6e")); poe("zebra", t[(y >= .19) & (y < .72)], h("#ffffff")); poe("piso", t[y >= .72], h("#8d919c")); continue
        if N in ("grid", "trackpaints", "conc_flag", "drivingcenter"):
            T, c, al = retalha(t, uv[ix], amostras[textura], {"drivingcenter": 2.5, "conc_flag": .8}.get(N, .22)); viva = np.ptp(c, axis=1) > 40
            if N == "drivingcenter": k = c[:, 1] > np.maximum(c[:, 0], c[:, 2]) + 6; poe("chao", T[k], h("#6a9f4a")); poe("piso", T[~k], h("#8d919c"))
            elif N == "conc_flag": poe("piso", t, h("#8d919c")); poe("linha", T[viva] + [0, .012, 0], h("#cf2b2b") * (c[viva, :1] > c[viva, 1:2]) + h("#1f8f4e") * (c[viva, :1] <= c[viva, 1:2]))
            elif N == "grid": m_ = sd(T.mean(1))[0]; k = (al > 128) & ((m_ < 60) | (m_ > VOLTA - 140)); poe("linha", T[k] + [0, .004, 0], np.where(viva[k, None], h("#f0c43c"), h("#ffffff")))   # o mod pinta 40 vagas, até dentro da última curva: ficam as 22 da F1
            else: poe("linha", T[al > 128] + [0, .004, 0], np.where(viva[al > 128, None], h("#f0c43c"), h("#ffffff")))
            continue
        cor = None; am = amostras.get(textura)
        if am is not None: cor, al = cor_da_peca(am, uv[ix], t)
        if N in VIDRO: gr, cor = "predio", h("#33496b")
        else:
            gr, fixa = GRUPO.get(N, ("predio", None))
            if fixa: cor = h(fixa)
            elif cor is None: cor = h("#cdd2dc")
            else: cor = desenho(cor)
            if alfa and am is not None and gr != "linha": q = al > 128; t, ix = t[q], ix[q]; cor = cor if cor.ndim == 1 else cor[q]
        if N in SIMPLES and len(ix): t, q = juntar_pontos(v, ix, SIMPLES[N]); cor = cor if cor.ndim == 1 else cor[q]
        poe(gr, t, cor)
    print(arq, "lido", flush=True)

# ---------------------------------------------------------------- grade de altura e classe do chão (1 m)
W, H = X1 - X0, Z1 - Z0
alt = np.full((H, W), np.nan); cls = np.zeros((H, W), np.uint8)
def rasteriza(tri, k, vago=False):
    for t in tri:
        x0, x1 = int(max(0, np.floor(t[:, 0].min() - X0))), int(min(W - 1, np.ceil(t[:, 0].max() - X0)))
        z0, z1 = int(max(0, np.floor(t[:, 2].min() - Z0))), int(min(H - 1, np.ceil(t[:, 2].max() - Z0)))
        if x1 < x0 or z1 < z0: continue
        a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9: continue
        gx, gz = np.meshgrid(np.arange(x0, x1 + 1) + X0, np.arange(z0, z1 + 1) + Z0)
        u = ((b[2] - c[2]) * (gx - c[0]) + (c[0] - b[0]) * (gz - c[2])) / den; w = ((c[2] - a[2]) * (gx - c[0]) + (a[0] - c[0]) * (gz - c[2])) / den
        q = (u >= -.02) & (w >= -.02) & (u + w <= 1.02); y = u * a[1] + w * b[1] + (1 - u - w) * c[1]
        A = alt[z0:z1 + 1, x0:x1 + 1]; q &= np.isnan(A) if vago else ~(A > y)
        A[q] = y[q]
        if not vago: cls[z0:z1 + 1, x0:x1 + 1][q] = k
for g, k in (("chao", 1), ("areia", 2), ("piso", 3), ("verde", 4), ("pista", 5)):
    for t, _ in G[g]: rasteriza(t, k)
vazio = np.isnan(alt)
for t in longe_: rasteriza(t, 0, True)
print("chão sem malha", vazio.mean().round(3), "sem altura nenhuma", np.isnan(alt).mean().round(4))
ii = distance_transform_edt(np.isnan(alt), return_distances=False, return_indices=True); alt = alt[tuple(ii)]
# degrau entre o terreno do mod e o de longe: alisa só o lado de fora
liso = cv2.GaussianBlur(alt, (0, 0), 9); k = np.clip(distance_transform_edt(vazio) / 25, 0, 1); alt = alt * (1 - k) + liso * k
altura = lambda x, z: alt[np.clip(np.round(z - Z0).astype(int), 0, H - 1), np.clip(np.round(x - X0).astype(int), 0, W - 1)]
for g in ("predio", "ponte", "painel", "arquibancada", "muro", "metal"):   # tudo que ocupa lugar
    for t, _ in G[g]:
        a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; l = np.linalg.norm(t - np.roll(t, 1, 1), axis=2).max(1); q = np.repeat(np.arange(len(t)), 1 + np.minimum(a * 4 + l * 3, 9000).astype(int))
        u = rng.random((len(q), 2)); u[u.sum(1) > 1] = 1 - u[u.sum(1) > 1]; p = t[q, 0] + u[:, :1] * (t[q, 1] - t[q, 0]) + u[:, 1:] * (t[q, 2] - t[q, 0])
        i, j = np.round(p[:, 0] - X0).astype(int), np.round(p[:, 2] - Z0).astype(int); q = (i >= 0) & (j >= 0) & (i < W) & (j < H); cls[j[q], i[q]] = 7
livre = distance_transform_edt(cls <= 1)
classe = lambda x, z: cls[np.clip(np.round(z - Z0).astype(int), 0, H - 1), np.clip(np.round(x - X0).astype(int), 0, W - 1)]

# ---------------------------------------------------------------- pés das arquibancadas: o andaime do mod é desenho com transparência (não entra); aqui ele vira coluna até o chão
def ate_o_chao(t):
    """Pontos espalhados na malha e o vão de cada um até o chão."""
    q = np.repeat(np.arange(len(t)), 1 + np.minimum(np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) * 2, 4000).astype(int)); u = rng.random((len(q), 2)); u[u.sum(1) > 1] = 1 - u[u.sum(1) > 1]
    p = np.r_[t[q, 0] + u[:, :1] * (t[q, 1] - t[q, 0]) + u[:, 1:] * (t[q, 2] - t[q, 0]), t.reshape(-1, 3)]; return p, p[:, 1] - altura(p[:, 0], p[:, 2])
p, _ = ate_o_chao(np.concatenate([t for t, _ in G["arquibancada"]])); c = np.floor(p[:, [0, 2]] / 3).astype(int); _, inv = np.unique(c, axis=0, return_inverse=True); o = np.lexsort((p[:, 1], inv.ravel())); p = p[o][np.r_[True, np.diff(inv.ravel()[o]) > 0]]
y0 = altura(p[:, 0], p[:, 2]) - .3; q = (p[:, 1] - y0 > .8) & (p[:, 1] - y0 < 8.5); p, y0 = p[q], y0[q]; an = np.arange(4) * np.pi / 2 + .8; pes_ = []
for k in range(4):
    a_, b_ = ([np.cos(x) * .13, 0, np.sin(x) * .13] for x in (an[k], an[(k + 1) % 4])); chao_, topo = np.c_[p[:, 0], y0, p[:, 2]], p + [0, .1, 0]; pes_ += [np.stack([chao_ + a_, topo + a_, chao_ + b_], 1), np.stack([chao_ + b_, topo + a_, topo + b_], 1)]
poe("metal", np.concatenate(pes_), h("#c4ccd8")); print("colunas de arquibancada", len(p))

# ---------------------------------------------------------------- terra: chão contínuo onde o mod não tem malha (o vídeo-base precisa deste grupo)
P2 = 8; jj, ii_ = np.nonzero(cv2.dilate(vazio.astype(np.uint8), np.ones((9, 9)))[:-P2:P2, :-P2:P2]); jj *= P2; ii_ *= P2
canto = lambda a, b: np.stack([X0 + ii_ + a * P2, alt[np.minimum(jj + b * P2, H - 1), np.minimum(ii_ + a * P2, W - 1)] - .35, Z0 + jj + b * P2], 1).astype(float)
for t in (((0, 0), (0, 1), (1, 0)), ((1, 0), (0, 1), (1, 1))): poe("terra", np.stack([canto(*c) for c in t], 1), h("#5c9144"))

# ---------------------------------------------------------------- leito: altura do piso de verdade em (metro da volta, lado), 1 x 1 m
tg = np.roll(lin, -1, 0) - np.roll(lin, 1, 0); tg /= np.linalg.norm(tg, axis=1)[:, None]
tg = gaussian_filter1d(tg, 6, axis=0, mode="wrap"); tg /= np.linalg.norm(tg, axis=1)[:, None]
dr = np.stack([-tg[:, 1], tg[:, 0]], 1)
dt_ = np.roll(tg, -1, 0) - np.roll(tg, 1, 0); curv = gaussian_filter1d((tg[:, 0] * dt_[:, 1] - tg[:, 1] * dt_[:, 0]) / (2 * DS), 8, mode="wrap")   # > 0 = direita
# velocidade pela curva (a do mod é constante): aderência lateral, freada e retomada; até 345 km/h na reta
vel = np.minimum(96.0, np.sqrt(27 / np.maximum(1e-4, np.abs(curv))))
for _ in range(2):
    for i in range(nS): j = (i + 1) % nS; vel[j] = min(vel[j], (vel[i] ** 2 + 2 * max(13 - .125 * vel[i], .6) * DS) ** .5)
    for i in range(nS - 1, -1, -1): j = (i + 1) % nS; vel[i] = min(vel[i], (vel[j] ** 2 + 2 * 34 * DS) ** .5)
vel = gaussian_filter1d(vel, 8, mode="wrap")
# canais do carro no formato de Monza, todos calculados a partir da velocidade: acelerador e freio pela aceleração (com o arrasto),
# marcha e rpm pela relação de cada marcha do carro de Monza
COMP = nS * DS; sg = np.arange(nS) * DS; RELACAO = np.array([110.4, 89.7, 73.4, 59.0, 50.5, 44.7, 38.8, 34.5]); acel = gaussian_filter1d((np.roll(vel, -1) ** 2 - np.roll(vel, 1) ** 2) / (4 * DS), 6, mode="wrap") + vel ** 2 * .0011
gas = gaussian_filter1d(np.clip(.35 + acel / 8, 0, 1) * (acel > -2.5), 5, mode="wrap"); pe = gaussian_filter1d(np.clip((-acel - 2.5) / 9, 0, 1), 5, mode="wrap")
g = 8; mar = np.zeros(nS, int)
for volta_ in range(2):   # duas voltas: a marcha da emenda sai certa
    for i in range(nS):
        x = vel[i] * 3.6
        if g < 8 and x * RELACAO[g - 1] > 11600: g += 1
        elif g > 1 and x * RELACAO[g - 2] < 10700: g -= 1
        mar[i] = g
rpm = vel * 3.6 * RELACAO[mar - 1]; m1 = np.arange(0, COMP, 1.0); na = lambda a, casas: [round(float(x), casas) for x in np.interp(m1, np.r_[sg, COMP], np.r_[a, a[:1]])]
trocas = [[round(float(sg[i]), 2), int(mar[i - 1]), int(mar[i])] for i in range(nS) if mar[i] != mar[i - 1]]
canais = {"passo": 1.0, "volta": COMP, "origem": "calculada pela curva da linha", "velocidade": na(vel, 3), "acelerador": na(gas, 3), "freio": na(pe, 3), "rpm": [int(x) for x in na(rpm, 0)], "trocas": trocas, "marcha0": int(mar[-1])}
marchas = [int(mar[int(m / DS)]) for m in np.arange(0, COMP, 5.0)]; print(len(trocas), "trocas de marcha")
print("velocidade km/h", (vel.min() * 3.6).round(), (vel.max() * 3.6).round(), "volta em", round((DS / vel).sum(), 1), "s")
carro = np.round(np.stack([lin[:, 0], yid, lin[:, 1], tg[:, 0], tg[:, 1], curv, vel], 1), 5)
MD = 30; ds_ = np.arange(-MD, MD + 1.0); sl = np.arange(0, nS, 2)
Q = (lin[sl][:, None] + dr[sl][:, None] * ds_[None, :, None]).reshape(-1, 2); YQ = np.repeat(yid[sl], len(ds_)); leito = np.full(len(Q), -1e9); arq_ = cKDTree(Q); asfalto = np.zeros(len(Q), bool)
for g in ("pista", "zebra", "verde", "chao", "areia", "piso"):
    tri = np.concatenate([t for t, _ in G[g]]); ce = (tri.min(1) + tri.max(1))[:, [0, 2]] / 2; ra = np.linalg.norm((tri.max(1) - tri.min(1))[:, [0, 2]], axis=1) / 2 + .02
    q = arv.query(ce)[0] < 45 + ra; tri, ce, ra = tri[q], ce[q], ra[q]
    for t, viz in zip(tri, arq_.query_ball_point(ce, ra)):
        if not viz: continue
        viz = np.array(viz); q = Q[viz]; a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9: continue
        u = ((b[2] - c[2]) * (q[:, 0] - c[0]) + (c[0] - b[0]) * (q[:, 1] - c[2])) / den; w = ((c[2] - a[2]) * (q[:, 0] - c[0]) + (a[0] - c[0]) * (q[:, 1] - c[2])) / den
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; k = (u >= -1e-3) & (w >= -1e-3) & (u + w <= 1.001) & (y < YQ[viz] + 2.5) & (y > YQ[viz] - 5)
        leito[viz[k]] = np.maximum(leito[viz[k]], y[k])
        if g in ("pista", "zebra"): asfalto[viz[k]] = True
leito = leito.reshape(len(sl), -1); furo = leito < -1e8; asfalto = asfalto.reshape(leito.shape)
print("leito: furos", furo.mean().round(4), "na faixa do carro", furo[:, MD - 5:MD + 6].mean().round(5), "| linha fora do asfalto", (~asfalto[:, MD - 1:MD + 2]).any(1).mean().round(4), "em", (sl[(~asfalto[:, MD - 1:MD + 2]).any(1)] * DS).round()[:12])
ii = distance_transform_edt(furo, return_distances=False, return_indices=True); leito = leito[tuple(ii)]
leito = gaussian_filter1d(leito, 1.2, axis=0, mode="wrap")
print("leito - linha", np.percentile(leito[:, MD] - yid[sl], [0, 1, 50, 99, 100]).round(3))

# ---------------------------------------------------------------- contorno: a linha branca mais perto do limite de pista do próprio mod (data/side_*.csv, z invertido)
nC = round(VOLTA / 4); arvL = cKDTree(lin); bordas = np.zeros((nC, 2)); xC = np.arange(nC) * VOLTA / nC
def no_eixo(q): _, i = arvL.query(q); return i * DS, ((q - lin[i]) * dr[i]).sum(1)
t = np.concatenate(brancas); a, b = np.concatenate([t[:, 0], t[:, 1], t[:, 2]]), np.concatenate([t[:, 1], t[:, 2], t[:, 0]]); q = np.repeat(np.arange(len(a)), k := np.maximum(1, np.linalg.norm(a - b, axis=1).astype(int)))
f = ((np.arange(len(q)) - np.repeat(np.cumsum(k) - k, k) + .5) / np.repeat(k, k))[:, None]; sB, dB = no_eixo((a[q] * (1 - f) + b[q] * f)[:, [0, 2]]); sB = np.round(sB / VOLTA * nC).astype(int) % nC
for j, nome in enumerate(("side_l", "side_r")):
    q = np.loadtxt(MOD / f"data/{nome}.csv", delimiter=","); s_, d_ = no_eixo(np.c_[q[:, 0], -q[:, 2]]); o = np.argsort(s_); ref = np.interp(xC, s_[o], d_[o], period=VOLTA)
    for i in range(nC): v = dB[sB == i]; e = np.abs(v - ref[i]); bordas[i, j] = v[e.argmin()] if len(v) and e.min() < 3 else ref[i]
bordas = np.stack([np.convolve(np.r_[b[-2:], b, b[:2]], np.array([1, 2, 3, 2, 1]) / 9, "valid") for b in bordas.T], 1); print("contorno: largura", np.percentile(bordas[:, 1] - bordas[:, 0], [0, 50, 100]).round(1))

# ---------------------------------------------------------------- torcida, árvores, moitas, mastros e tufos
pes = []
for t, nome in torc:
    a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2
    q = np.repeat(np.arange(len(t)), rng.poisson(a * 3.6)); r = rng.random((len(q), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]
    pes.append(t[q, 0] + r[:, :1] * (t[q, 1] - t[q, 0]) + r[:, 1:] * (t[q, 2] - t[q, 0]))
pes = np.concatenate(pes); _, u = np.unique(np.round(pes / [.55, .4, .55]), axis=0, return_index=True); pes = pes[u]
if len(pes) > 26000: pes = pes[rng.choice(len(pes), 26000, replace=False)]
alvo = PT[arv.query(pes[:, [0, 2]])[1]]
torcida = np.round(np.c_[pes, np.arctan2(alvo[:, 0] - pes[:, 0], alvo[:, 1] - pes[:, 2]), sd(pes)[0]], 2)
print("torcida", len(pes), "acima do chão", np.percentile(pes[:, 1] - altura(pes[:, 0], pes[:, 2]), [0, 5, 50, 95]).round(1))
lista = []
lo, hi = (np.concatenate([c[k] for c in copas]) for k in (0, 1)); q = hi[:, 1] - lo[:, 1] > 3; lo, hi = lo[q], hi[q]
A = np.c_[(lo + hi)[:, [0, 2]] / 2, hi[:, 1] - lo[:, 1]]; _, u = np.unique(np.round(A[:, :2] / 2), axis=0, return_index=True); A = A[u]
print("árvores no mod", len(A), "altura", np.percentile(A[:, 2], [5, 50, 95]).round(1))
for x, z, a in A:
    r = arv.query([x, z])[0]
    for k in range(3 if r < 150 else 2):
        an_, q = rng.random() * 6.283, (rng.random() * 9 if k else 0); px, pz = x + np.cos(an_) * q, z + np.sin(an_) * q; dentro = X0 + 2 < px < X1 - 2 and Z0 + 2 < pz < Z1 - 2
        if not dentro: continue
        if classe(px, pz) > 1 or livre[int(pz - Z0), int(px - X0)] < 1.5 or arv.query([px, pz])[0] < 15: continue
        lista.append([px, float(altura(px, pz)) - .3, pz, min(a, 24) * rng.uniform(.62, .95), int(rng.random() * 3 > 1.9) * 2])
lo, hi = (np.concatenate([c[k] for c in moitas]) for k in (0, 1)); c = (lo + hi) / 2; _, u = np.unique(np.round(c[:, [0, 2]] / 2.2), axis=0, return_index=True)
for x, _, z in c[u]:
    if classe(x, z) <= 1 and arv.query([x, z])[0] > 9: lista.append([x, float(altura(x, z)) - .35, z, rng.uniform(1.6, 2.6), int(rng.random() * 2) * 2])
print("árvores e moitas", len(lista))
mast = []
for s in np.arange(0, sT[-1], 18.0):
    i = int(s)
    for lado in (1, -1):
        for off in np.arange(12, 30, .5):
            p = PT[i] + np.array([-TT[i][1], TT[i][0]]) * lado * off; z, x = int(p[1] - Z0), int(p[0] - X0)
            if cls[z, x] == 1 and livre[z, x] >= 1.4 and arv.query(p)[0] > 11: mast.append([p[0], alt[z, x], p[1], s, lado]); break
f = rng.random((4000000, 2)) * [W - 4, H - 4] + 2; i, j = f[:, 0].astype(int), f[:, 1].astype(int); f = f[(cls[j, i] == 1) & (livre[j, i] >= 1.6)] + [X0, Z0]
dl = arv.query(f)[0]; f = f[(dl > 8) & (dl < 26)][:46000]; tufos = np.c_[f[:, 0], altura(f[:, 0], f[:, 1]), f[:, 1]]
print("mastros", len(mast), "tufos", len(tufos))

# ---------------------------------------------------------------- grava
bin_ = bytearray(); man = {"malhas": {}, "volta": float(VOLTA), "ds": float(DS), "md": MD, "marchas": marchas, "passo_marcha": 5.0, "telemetria": canais}
def grava(a):
    o = len(bin_); bin_.extend(a.tobytes()); bin_.extend(b"\0" * (-len(bin_) % 4)); return [o, int(a.size)]
for g in ("agua", "luz", "terra"): G.setdefault(g, [(np.zeros((1, 3, 3)) + [0, -200, 0], np.zeros((1, 3)))])   # grupos que os vídeos de Suzuka e Singapura esperam; esta pista não tem
for g, partes in G.items():
    t = np.concatenate([p[0] for p in partes]); c = np.concatenate([p[1] for p in partes])
    v = t.reshape(-1, 3); cv = np.repeat(c, 3, 0)
    chave = np.c_[np.round(v, 2), cv]; _, i0, inv = np.unique(chave, axis=0, return_index=True, return_inverse=True)
    v, cv, ix = v[i0], cv[i0], inv.ravel().astype("<u4").reshape(-1, 3); q = (ix[:, 0] != ix[:, 1]) & (ix[:, 1] != ix[:, 2]) & (ix[:, 0] != ix[:, 2])
    if g not in ("agua", "luz"): t, ix = t[q], ix[q]
    cel = np.floor(t.mean(1)[:, [0, 2]] / 260).astype(int); _, qual = np.unique(cel, axis=0, return_inverse=True); o = np.argsort(qual.ravel(), kind="stable"); ix = ix[o]; qo = qual.ravel()[o]
    cortes = []
    for k in range(qo.max() + 1):
        a, b = np.searchsorted(qo, [k, k + 1]); pv = v[ix[a:b].ravel()]; ce = (pv.min(0) + pv.max(0)) / 2; cortes.append([int(a * 3), int((b - a) * 3), *[round(float(x), 1) for x in ce], round(float(np.linalg.norm(pv - ce, axis=1).max()) + .5, 1)])
    ix = ix.ravel()
    e = {"pos": grava(v.astype("<f4")), "cor": grava(cv.round().astype("u1")), "ind": grava(ix), "partes": cortes}
    if g in ("pista", "zebra", "verde", "linha", "piso", "chao", "areia", "muro", "arquibancada"): e["sd"] = grava(np.stack(sd(v), 1).astype("<f4"))
    man["malhas"][g] = e; print(g, len(ix) // 3, len(v))
for nome, a in (("carro", carro), ("torcida", torcida), ("arvores", np.array(lista)), ("mastros", np.array(mast)), ("tufos", tufos), ("alt", alt[::2, ::2]), ("leito", leito), ("vazio", vazio[::2, ::2])): man[nome] = grava(np.asarray(a, "<f4"))
man["grade"] = [X0, Z0, 2, alt[::2, ::2].shape[1], alt[::2, ::2].shape[0]]
SAI.mkdir(parents=True, exist_ok=True); (SAI / "circuito.bin").write_bytes(bytes(bin_)); (SAI / "circuito.json").write_text(json.dumps(man)); (SAI / "contorno.json").write_text(json.dumps({"passo": VOLTA / nC, "bordas": bordas.round(2).tolist()}, separators=(",", ":"))); print("MB", len(bin_) / 1e6)
im = np.zeros((H, W, 3), np.uint8)
for k, c in enumerate([(40, 60, 40), (60, 140, 60), (150, 210, 230), (120, 120, 120), (100, 180, 60), (80, 80, 80), (220, 150, 40), (200, 200, 220)]): im[cls == k] = c
for q in lista: cv2.circle(im, (int(q[0] - X0), int(q[2] - Z0)), 2, (0, 90, 0), -1)
for q in mast: cv2.circle(im, (int(q[0] - X0), int(q[2] - Z0)), 2, (0, 0, 255), -1)
for q in pes[::7]: im[int(np.clip(q[2] - Z0, 0, H - 1)), int(np.clip(q[0] - X0, 0, W - 1))] = (255, 0, 255)
cv2.polylines(im, [(lin - [X0, Z0]).astype(np.int32)], True, (0, 255, 255), 2)
for s in range(0, int(VOLTA), 250): cv2.putText(im, str(s), tuple(int(w) for w in PT[s] - [X0 - 14, Z0]), 0, .7, (255, 255, 255), 2)
cv2.imwrite(str(SAI / "planta.png"), im)
