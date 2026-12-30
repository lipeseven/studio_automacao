"""Converte o circuito de Monza 2026 (mod fn_monza do Assetto Corsa, só leitura) para o vídeo, no estilo desenho.
Uso: python preparar_monza.py <pasta do mod> <pasta public>
Saída: circuito.bin + circuito.json, no formato que dados.ts lê (o mesmo de Suzuka e Singapura), e planta.png ao lado da pasta
public. O metro 0 é a linha de chegada; a volta corre no sentido horário. Os .kn5 (1 GB) são lidos sem carregar as texturas."""
import io, json, mmap, re, struct, sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter1d, distance_transform_edt
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))
from kn5_para_glb import L as Leitor

MOD, SAI = Path(sys.argv[1]), Path(sys.argv[2])
rng = np.random.default_rng(7)
X0, Z0, X1, Z1 = -660, -1420, 1300, 1290
h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)

# ---------------------------------------------------------------- linha ideal (volta fechada, 0 = chegada)
d = (MOD / "layout_f1/ai/fast_lane.ai").read_bytes()
n = np.frombuffer(d[:16], "<i4")[1]
L = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5)[:, :3].astype(float)
S = np.r_[0, np.cumsum(np.hypot(np.diff(L[:, 0]), np.diff(L[:, 2])))]
VOLTA = S[-1] + np.hypot(*(L[0] - L[-1])[[0, 2]])
nS = int(round(VOLTA / 0.5)); DS = VOLTA / nS; s1 = np.arange(nS) * DS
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

FORA = {"grass_border", "tarmac_border", "sand_brd", "groove.001", "skidmarks", "barbed_wire", "fence_cable_single", "fences_no_cables", "fences_square_box", "Fencewall", "Fencewall_b", "horizont_blend", "horizont_opaque",
        "antennas", "new_box_top", "box_lights", "metals_alpha", "roggia_graphic", "work_machine_cable", "truck2_alpha", "Flag_A", "podium_flags_TEMP", "monza_new_1955_poles_emissive", "heli_emissive"}
GRUPO = {  # material -> (grupo, cor); cor None = tirada da textura, no tom do desenho
    "apshalt_normal": ("pista", "#50545e"), "apshalt_normal_dark": ("pista", "#50545e"), "apsh2": ("pista", "#50545e"), "asph_dark": ("pista", "#50545e"), "asph-pitlane": ("piso", "#8d919c"),
    "curbs": ("zebra", "#ffffff"), "whiteline": ("linha", "#ffffff"), "whiteline_OLD": ("linha", "#ffffff"), "yellowline": ("linha", "#f0c43c"), "line_cyan": ("linha", "#3f7be0"),
    "sand": ("areia", "#d9c794"), "concrete_green": ("verde", "#2f9e6e"), "grass": ("chao", "#6a9f4a"), "newpark": ("chao", "#6a9f4a"), "terrain_external_2_Inst": ("chao", "#5c9144"), "top_new_B": ("chao", "#5c9144"),
    "tyres_cover": ("muro", "#ffffff"), "M_soft_barrier_grey": ("muro", "#ffffff"), "M_soft_barrier_red": ("muro", "#ffffff"), "walls": ("muro", "#ffffff"), "concrete_jersey": ("muro", "#ffffff"), "new_jersey": ("metal", "#f07a2a"),
    "grail_new_flat": ("metal", "#dfe5ee"), "grail_new": ("metal", "#dfe5ee"), "metals": ("metal", "#c4ccd8"), "galv": ("metal", "#c4ccd8"), "monza_new_1955_poles": ("metal", "#e4e8ef"), "antenna_new": ("metal", "#d8433a"),
    "Flag_pole": ("metal", "#f3f5fa"), "structure": ("metal", "#e4e8ef"), "digiflag": ("metal", "#1aa35a"), "MI_Tvstuff_metal": ("metal", "#c4ccd8"), "gstand": ("arquibancada", "#c9ced9"), "gstand-alpha": ("arquibancada", "#c9ced9"),
    "serraglio": ("ponte", None), "bridges": ("ponte", None), "UP1": ("ponte", "#c9c5bb"), "UP3": ("ponte", "#c9c5bb"), "overpass": ("ponte", "#d5dbe6"), "overpass_double": ("ponte", "#d5dbe6"),
    "global_logos": ("painel", "#1d3f9e"), "billboards": ("painel", "#1d3f9e")}
VIDRO = {"glass_blend", "glass_B_OPAQUE", "glass", "windshield", "heli_glass"}
SIMPLES = {"tanks": .16, "monza_new_1955_poles": .07, "pitwall": .09, "crew": .09, "monza_traffic_light_start_light": .1, "monza_traffic_light_start": .1}

G = {}
def poe(grupo, tri, cor):
    if len(tri): G.setdefault(grupo, []).append((tri, np.broadcast_to(np.asarray(cor, float), (len(tri), 3))))
longe_ = []; torc = []; copas = []; moitas = []; pneus = []; casas = []
for arq in ("fn_monza.kn5", "others.kn5", "tyres.kn5", "vegetation.kn5", "crowd.kn5", "markers_f1.kn5"):
    mats, ms, amostras = ler(arq)
    # várias versões da mesma peça (_lod1, _lod2...): fica a mais leve que ainda tem forma
    versao = {}
    for q, *_ in ms:
        g = re.match(r"(.*?)(?:_lod(\d))?$", q); versao.setdefault(g[1], set()).add(int(g[2] or 0))
    fica = lambda q: (lambda g: arq != "others.kn5" or int(g[2] or 0) == min(max(versao[g[1]]), 1 if g[1].startswith(("soft", "new_jersey", "gazebo", "Motorhome", "housepaint")) else 2 if g[1].startswith(("overpass", "ambulance", "service", "truck")) else 9))(re.match(r"(.*?)(?:_lod(\d))?$", q))
    for nome, m, v, ix, uv in ms:
        N, textura, alfa = mats[m]
        if arq == "crowd.kn5": torc.append((v[ix], nome)); continue
        if arq == "vegetation.kn5": (moitas if N == "shrub" else copas).append(pedacos(v, ix)); continue
        if arq == "tyres.kn5": lo, hi = pedacos(v, ix); pneus.append((lo, hi, N)); continue
        if N in FORA or not fica(nome): continue
        t = v[ix]
        if N == "top_new": longe_.append(t); continue
        if N == "parabolica_mural":   # a bandeira pintada na área de escape: malha fina com a cor da textura, por cima de um piso
            poe("pista", t, h("#50545e")); am = amostras[textura]; T, UVT = t, uv[ix]
            for _ in range(9):
                lado = np.linalg.norm(T - np.roll(T, -1, 1), axis=2); k = lado.argmax(1); g = lado.max(1) > 1.3
                if not g.any(): break
                a, b, c = (k[g]), (k[g] + 1) % 3, (k[g] + 2) % 3; j = np.flatnonzero(g); pm, um = (T[j, a] + T[j, b]) / 2, (UVT[j, a] + UVT[j, b]) / 2
                T = np.concatenate([T[~g], np.stack([T[j, a], pm, T[j, c]], 1), np.stack([pm, T[j, b], T[j, c]], 1)]); UVT = np.concatenate([UVT[~g], np.stack([UVT[j, a], um, UVT[j, c]], 1), np.stack([um, UVT[j, b], UVT[j, c]], 1)])
            c, _ = cor_da_textura(am, UVT); viva = np.ptp(c, axis=1) > 40; branca = c.min(1) > 170; poe("linha", T[viva | branca] + [0, .015, 0], desenho(c[viva | branca])); continue
        cor = None; am = amostras.get(textura)
        if am is not None: cor, al = cor_da_peca(am, uv[ix], t)
        if N in VIDRO: gr, cor = "predio", h("#33496b")
        else:
            gr, fixa = GRUPO.get(N, ("predio", None))
            if fixa: cor = h(fixa)
            elif cor is None: cor = h("#cdd2dc")
            else: cor = desenho(cor)
            if alfa and am is not None and gr != "linha": q = al > 128; t, ix = t[q], ix[q]; cor = cor if cor.ndim == 1 else cor[q]
        if N == "b5":   # casas do bairro: cada uma assenta no chão do terreno (feito depois da grade de altura)
            casas.append((t, cor)); continue
        if N in SIMPLES and len(ix): t, q = juntar_pontos(v, ix, SIMPLES[N]); cor = cor if cor.ndim == 1 else cor[q]
        poe(gr, t, cor)
    print(arq, "lido", flush=True)

# ---------------------------------------------------------------- pneus: cada pneu do mod (200 triângulos) vira um anel de 8 lados
an = np.arange(8) / 8 * 6.2832; roda = np.stack([np.cos(an), np.sin(an)], 1)
for lo, hi, N in pneus:
    c, r = (lo + hi) / 2, np.maximum(hi - lo, 0)[:, [0, 2]].max(1) / 2; q = (r > .15) & (r < .6); c, r, y0, y1 = c[q], r[q], lo[q, 1], hi[q, 1]
    if not q.all(): print("pneus fora do padrão", (~q).sum(), N)
    P = lambda f, y: np.stack([c[:, None, 0] + roda[None, :, 0] * r[:, None] * f, np.repeat(y[:, None], 8, 1), c[:, None, 2] + roda[None, :, 1] * r[:, None] * f], 2)
    a, b, e = P(.82, y0), P(1.0, (y0 + y1) / 2), P(.82, y1); f = P(.45, y1); R = lambda x: np.roll(x, -1, 1)
    tri = np.concatenate([np.stack(k, 2).reshape(-1, 3, 3) for k in ((a, b, R(a)), (R(a), b, R(b)), (b, e, R(b)), (R(b), e, R(e)), (e, f, R(e)), (R(e), f, R(f)))])
    poe("metal", tri, h("#2c8f5a" if N == "tyre_green" else "#2b303c"))
print("pneus", sum(len(p[0]) for p in pneus))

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
for t, cor in casas: v = t.reshape(-1, 3); vao = np.median(altura(v[:, 0], v[:, 2])) - .4 - v[:, 1].min(); poe("predio", t + [0, vao if abs(vao) > 1 else 0, 0], cor)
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
# telemetria real (OpenF1, volta da pole de 2026, baixada por openf1/baixar.py): troca a velocidade calculada pela medida e
# traz marcha, acelerador, freio e rpm no mesmo alinhamento
import datetime as dt, json as js, pathlib
tel = pathlib.Path(__file__).parent.parent / "dados/modelos3d/pistas/monza/openf1"; marchas, canais = [], None; COMP = nS * DS; sg = np.arange(nS) * DS
def melhor_volta(nome):
    """Amostras da volta mais rápida da sessão: tempo, km/h, marcha, rpm, acelerador e freio (0 a 100), e a duração."""
    voltas = [v for v in js.loads((tel / f"{nome}_voltas.json").read_text()) if v.get("lap_duration") and v.get("date_start") and not v.get("is_pit_out_lap")]
    m = min(voltas, key=lambda v: v["lap_duration"]); ini = dt.datetime.fromisoformat(m["date_start"])
    a = np.array([[(dt.datetime.fromisoformat(x["date"]) - ini).total_seconds(), x["speed"], x["n_gear"], x["rpm"], x["throttle"], x["brake"]] for x in js.loads((tel / f"{nome}_carro.json").read_text())], float)
    return a[(a[:, 0] >= 0) & (a[:, 0] <= m["lap_duration"])], m["lap_duration"]
anda_ = lambda a: np.r_[0, np.cumsum((a[1:, 1] + a[:-1, 1]) / 7.2 * np.diff(a[:, 0]))]
def acerta_zero(d, v, vale=None):
    """Quantos passos de DS a telemetria anda para casar com a velocidade calculada pela curva (no máximo 100 m)."""
    r = gaussian_filter1d(np.interp(sg, d, v), 12, mode="wrap"); w = np.ones(nS, bool) if vale is None else vale
    return max(range(-int(100 / DS), int(100 / DS) + 1), key=lambda k: np.corrcoef(np.roll(r, k)[np.roll(w, k)], vel[np.roll(w, k)])[0, 1])
def marcha_certa(a):
    """O canal n_gear chega atrasado (8a a 203 km/h com 11600 rpm); rpm / velocidade diz a marcha de verdade na hora. Só vale a que o canal
    confirma até 4 amostras depois. Devolve a marcha de cada amostra e o rpm por km/h de cada marcha daquele carro."""
    gc = a[:, 2].astype(int); rel = a[:, 3] / a[:, 1]; ref = {}
    for g in range(1, 9): q = (gc == g) & (np.r_[gc[1:], 0] == g) & (np.r_[0, gc[:-1]] == g) & (a[:, 5] == 0); ref[g] = float(np.median(rel[q])) if q.sum() > 2 else None
    tem = [g for g in ref if ref[g]]; ref = {g: float(np.exp(np.interp(g, tem, np.log([ref[x] for x in tem])))) for g in ref}; mar = []
    for i in range(len(gc)):
        g = min(ref, key=lambda g: abs(np.log(rel[i] / ref[g]))); jan = gc[i:i + 5]; mar.append(g if jan.min() <= g <= jan.max() else int(gc[i]))
    for i in range(1, len(mar) - 1):
        if mar[i - 1] == mar[i + 1] != mar[i]: mar[i] = mar[i - 1]
    return mar, ref
if (tel / "quali_carro.json").exists():
    am, tempo_pole = melhor_volta("quali"); d = anda_(am); ruim = am[:, 4] > 100   # 104 = sem sinal: a velocidade fica congelada
    mar, ref = marcha_certa(am[~ruim])
    if ruim.any():   # o buraco da pole (freada da 2a chicane) recebe o trecho da melhor volta da corrida, na mesma escala de distância
        co, _ = melhor_volta("corrida"); assert not (co[:, 4] > 100).any(); dc = anda_(co); esc = COMP / dc[-1]; dc *= esc; kc = acerta_zero(dc, co[:, 1])
        i0, i1 = np.flatnonzero(ruim)[[0, -1]] + [-1, 1]; assert ruim[i0 + 1:i1].all(), "mais de um buraco na telemetria"
        d = np.r_[d[:i0 + 1] * esc, COMP - (d[-1] - d[i1:]) * esc]; bom = am[~ruim]; k = acerta_zero(d, bom[:, 1], (sg < d[i0]) | (sg > d[i0 + 1]))
        sc = (dc + (kc - k) * DS) % COMP; q = np.flatnonzero((sc > d[i0] + 5) & (sc < d[i0 + 1] - 5)); q = q[np.argsort(sc[q])]
        meio = co[q].copy(); x = np.r_[d[i0], sc[q], d[i0 + 1]]; v_ = np.r_[bom[i0, 1], meio[:, 1], bom[i0 + 1, 1]] / 3.6; tq = np.cumsum(np.diff(x) * 2 / (v_[1:] + v_[:-1])); vao = bom[i0 + 1, 0] - bom[i0, 0]
        print("telemetria: buraco de", round(vao, 2), "s, do metro", round(d[i0] + k * DS), "ao", round(d[i0 + 1] + k * DS), "; a corrida leva", round(tq[-1], 2), "s nele")
        mc, _ = marcha_certa(co); mc = [mc[i] for i in q]; meio[:, 3] = meio[:, 1] * [ref[g] for g in mc]; mar = mar[:i0 + 1] + mc + mar[i0 + 1:]   # rpm com as relações do carro da pole
        meio[:, 0] = bom[i0, 0] + tq[:-1] * vao / tq[-1]; am = np.r_[bom[:i0 + 1], meio, bom[i0 + 1:]]; d = np.r_[d[:i0 + 1], sc[q], d[i0 + 1:]]
    # a volta lançada não termina na velocidade em que começou: a diferença se dilui nos 150 m de cada lado da linha
    am = am.copy(); dif = am[-1, 1] - am[0, 1]; dn = d * COMP / d[-1]; am[:, 1] += dif / 2 * (np.clip(1 - dn / 150, 0, 1) - np.clip(1 - (COMP - dn) / 150, 0, 1))
    d *= COMP / d[-1]; k = acerta_zero(d, am[:, 1]); vel = np.roll(gaussian_filter1d(np.interp(sg, d, am[:, 1] / 3.6), 12, mode="wrap"), k); vel *= (DS / vel).sum() / tempo_pole
    tt, kmh, rpm = am[:, 0], am[:, 1], am[:, 3]
    trocas = [[tt[i] + (tt[i + 1] - tt[i]) * (j + .5) / abs(mar[i + 1] - mar[i]), mar[i] + j * int(np.sign(mar[i + 1] - mar[i])), mar[i] + (j + 1) * int(np.sign(mar[i + 1] - mar[i]))] for i in range(len(mar) - 1) for j in range(abs(mar[i + 1] - mar[i]))]
    if mar[0] != mar[-1]: trocas.insert(0, [tt[0], mar[-1], mar[0]])   # a troca que cai na emenda da volta
    # (redução de várias marchas entre duas amostras: feita uma a uma, em partes iguais)
    # canais no tempo (5 ms): o pé leva 0,1 s para afundar o freio (ligado/desligado na OpenF1) e 0,2 s para soltar
    tf = np.arange(tt[0], tt[-1], .005); alvo = np.interp(tf, tt, am[:, 5]) > 50; pe = np.zeros(len(tf)); x = 0.
    for i, on in enumerate(alvo): x = min(1., x + .005 / .1) if on else max(0., x - .005 / .2); pe[i] = x
    pe = gaussian_filter1d(pe * pe * (3 - 2 * pe), 3); gb = np.clip(am[:, 4], 0, 100) / 100; gas = np.interp(tf, tt, gb)
    for i in range(len(tt) - 1):   # tirou o pé e freou entre duas amostras: solta em 0,12 s e só então o freio entra (sem isto o pé direito desceria devagar, junto do esquerdo)
        if am[i, 5] < 50 <= am[i + 1, 5] and gb[i] > .5: q = (tf >= tt[i]) & (tf < tt[i + 1]); m_ = (tt[i] + tt[i + 1]) / 2; gas[q] = np.interp(tf[q], [m_ - .12, m_], [gb[i], gb[i + 1]])
    gas = gaussian_filter1d(gas, 3)
    gf = np.full(len(tf), mar[0]); [gf.__setitem__(tf >= t, para) for t, _, para in trocas]; rf = np.array([ref[g] for g in range(1, 9)])
    cor = np.clip(rpm / (kmh * np.array([ref[g] for g in mar])), .85, 1.15); giro = np.interp(tf, tt, kmh) * rf[gf - 1] * np.interp(tf, tt, cor)   # dente de serra nas trocas, passando pelo rpm medido
    df = np.interp(tf, tt, d); m1 = np.arange(0, COMP, 1.0); na = lambda a, casas: [round(float(x), casas) for x in np.interp((m1 - k * DS) % COMP, df, a)]
    tr = sorted([round(float((np.interp(t, tt, d) + k * DS) % COMP), 2), de, para] for t, de, para in trocas)
    canais = {"passo": 1.0, "volta": COMP, "velocidade": [round(float(x), 3) for x in np.interp(m1, sg, vel)], "acelerador": na(gas, 3), "freio": na(pe, 3), "rpm": [int(x) for x in na(giro, 0)], "trocas": tr, "marcha0": tr[-1][2]}
    marchas = [([canais["marcha0"]] + [x[2] for x in tr])[sum(x[0] <= m for x in tr)] for m in np.arange(0, COMP, 5.0)]
    print("telemetria: desvio do metro 0", k * DS, "m;", len(tr), "trocas; rpm/kmh por marcha", {g: round(x, 1) for g, x in ref.items()})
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
# o parque: o mod só tem árvore perto da pista; onde ele não tem malha, a mata continua (de 9 em 9 m, até 420 m da pista)
c = np.stack(np.meshgrid(np.arange(X0 + 6, X1 - 6, 9.0), np.arange(Z0 + 6, Z1 - 6, 9.0)), 2).reshape(-1, 2); c += rng.uniform(-4, 4, c.shape); r = arv.query(c)[0]; i, j = (c[:, 0] - X0).astype(int), (c[:, 1] - Z0).astype(int)
mancha = cv2.resize(rng.random((H // 90, W // 90)).astype("f4"), (W, H), interpolation=cv2.INTER_CUBIC)[j, i]       # clareiras
q = vazio[j, i] & (livre[j, i] > 5) & (r > 22) & (rng.random(len(c)) < np.clip((mancha - .22) * 4, 0, 1) * np.clip((420 - r) / 160, .06, .9))
for x, z in c[q]: lista.append([x, float(altura(x, z)) - .5, z, rng.uniform(12, 21), int(rng.choice([0, 0, 2, 2, 3]))])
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
for g in ("agua", "luz"): G.setdefault(g, [(np.zeros((1, 3, 3)) + [0, -200, 0], np.zeros((1, 3)))])   # grupos que os vídeos de Suzuka e Singapura esperam; Monza não tem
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
SAI.mkdir(parents=True, exist_ok=True); (SAI / "circuito.bin").write_bytes(bytes(bin_)); (SAI / "circuito.json").write_text(json.dumps(man)); print("MB", len(bin_) / 1e6)
im = np.zeros((H, W, 3), np.uint8)
for k, c in enumerate([(40, 60, 40), (60, 140, 60), (150, 210, 230), (120, 120, 120), (100, 180, 60), (80, 80, 80), (220, 150, 40), (200, 200, 220)]): im[cls == k] = c
for q in lista: cv2.circle(im, (int(q[0] - X0), int(q[2] - Z0)), 2, (0, 90, 0), -1)
for q in mast: cv2.circle(im, (int(q[0] - X0), int(q[2] - Z0)), 2, (0, 0, 255), -1)
for q in pes[::7]: im[int(np.clip(q[2] - Z0, 0, H - 1)), int(np.clip(q[0] - X0, 0, W - 1))] = (255, 0, 255)
cv2.polylines(im, [(lin - [X0, Z0]).astype(np.int32)], True, (0, 255, 255), 2)
for s in range(0, int(VOLTA), 250): cv2.putText(im, str(s), tuple(int(w) for w in PT[s] - [X0 - 14, Z0]), 0, .7, (255, 255, 255), 2)
cv2.imwrite(str(SAI.parent / "planta.png"), im)
