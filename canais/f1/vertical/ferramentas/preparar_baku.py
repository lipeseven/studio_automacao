"""Converte o circuito de Baku (mod do Assetto Corsa, só leitura) para o vídeo, no estilo desenho animado.
Uso: python preparar_baku.py <…/modelos3d/pistas/baku/pista> <pasta public>
Saída em <public>: circuito.bin + circuito.json (o formato que dados.ts de Spa lê) e fachadas/NN.png (as fachadas em desenho).
Em <public>/../conferencia: vista_de_cima.png, corredor_curvas_8_a_10.png e perfil_de_altura.png. As medidas e os metros de cada trecho estão no PISTA.md dela.

O QUE MUDA EM RELAÇÃO A SPA (o leitor de Spa abre o arquivo sem alteração; o que é novo ele ignora)
- "uv" nas malhas predio, muralha, recorte, cidade: 3 números por vértice (u, v, camada). A camada é o número do PNG em man["fachadas"].
  Em predio e muralha o alfa do PNG diz onde é janela (para acender à noite); em recorte o alfa é o recorte (grade, balaústre).
  Sem ler uv, a cor do vértice já serve: é a cor média do desenho naquele triângulo.
- grupos novos: muralha (Icherisheher), recorte, bandeirinhas, torres (Torres de Chama), torre_tv, mar, cidade (casario feito aqui).
- "folga": da linha do carro até o muro, por metro da volta: esquerda, direita (40 = aberto). "eixo": centro da pista (x, z, y).
- extras: curvas, largada, estreito, torres, mar, bandeiras, postes, carros parados. Não há roda-gigante, relógio nem telões com imagem.

ESCALA: tudo é multiplicado por um fator único (6003 m / comprimento medido do centro da pista), e só o corredor das curvas 8 a 10
é apertado para 7,6 m entre barreiras; o que está à volta acompanha e o efeito some 30 m para fora."""
import colorsys, gc, io, json, math, mmap, struct, sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter1d, distance_transform_edt, maximum_filter1d
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.interpolate import RBFInterpolator
from scipy.cluster.vq import kmeans2
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))
import kn5_para_glb as kn5

MOD, SAI = Path(sys.argv[1]) / "base", Path(sys.argv[2])                # a pasta f1_2026 traz a mesma linha e os mesmos .kn5: só muda DRS, tela e pintura
CONF = SAI.parent / "conferencia"
OFICIAL, ESTREITO, FOLGA = 6003.0, 7.6, 1.65                            # volta, largura mínima entre barreiras, distância mínima da linha ao muro
rng = np.random.default_rng(7)
h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


class Mapeado:
    """O leitor pede o arquivo inteiro na memória; mapeado, ele não ocupa a RAM duas vezes."""
    def __init__(self, arq, _): self.f = open(arq, "rb")
    def read(self): return mmap.mmap(self.f.fileno(), 0, access=mmap.ACCESS_READ)
kn5.open = Mapeado


def abre(b):
    if b[:4] == b"DDS " and b[84:88] == b"DX10" and (f := struct.unpack_from("<I", b, 128)[0]) in (72, 75, 78): b = b[:128] + struct.pack("<I", f - 1) + b[132:]
    return Image.open(io.BytesIO(b)).convert("RGBA")


def carrega(arq):
    """[(nome, material em minúsculas, textura, triângulos no mundo, uv por canto)] e as texturas do arquivo."""
    _, tex, mats, raiz, _ = kn5.ler(str(MOD / f"{arq}.kn5")); itens = []
    def no(q, M):
        if q["tipo"] == 1: M = np.array(q["m"]).reshape(4, 4) @ M
        elif len(q["i"]) and q["ativo"] and q["visivel"] and q["render"]:
            v = (np.c_[q["v"][:, :3], np.ones(len(q["v"]))] @ M)[:, :3]; ix = q["i"].reshape(-1, 3).astype(int); m = mats[q["mat"]]
            itens.append((q["nome"].lower(), m["nome"].lower(), (m["t"].get("txDiffuse") or "").lower(), v[ix], q["v"][:, 6:8].astype(float)[ix]))
        for c in q["filhos"]: no(c, M)
    no(raiz, np.eye(4)); return itens, {k.lower(): bytes(b) for k, b in tex.items()}


# ---------------------------------------------------------------- linha do carro, muros e centro da pista (medidos no mod, antes da escala)
def quadro(c):
    t = np.roll(c, -1, 0) - np.roll(c, 1, 0); t = t / np.linalg.norm(t, axis=1)[:, None]; return t, np.stack([-t[:, 1], t[:, 0]], 1)
compr = lambda c: float(np.hypot(*(np.roll(c, -1, 0) - c).T).sum())
def reparte(c, passo, *outros):
    """Redivide a curva fechada em passos iguais, levando junto o que é medido ao longo dela."""
    s = np.r_[0, np.cumsum(np.hypot(*(np.roll(c, -1, 0) - c).T))]; n = int(round(s[-1] / passo)); q = np.arange(n) * s[-1] / n
    f = lambda a: np.stack([np.interp(q, s, np.r_[a[:, k], a[:1, k]]) for k in range(a.shape[1])], 1); return [f(c)] + [f(a) for a in outros]

d = (MOD / "ai/fast_lane.ai").read_bytes(); n = struct.unpack("<4i", d[:16])[1]
L = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5).astype(float); V = np.frombuffer(d[20 + n * 20:20 + n * 20 + n * 72], "<f4").reshape(n, 18)[:, :1].astype(float)
linha, resto = reparte(L[:, [0, 2]], 1.0, np.c_[L[:, 1], V]); LINHA_MOD = compr(L[:, [0, 2]])

EH_MURO = lambda arq, m: (arq == "muretti_LITE" and not m.startswith("rete")) or m.startswith(("twall", "conc_bollard", "armco", "fence_concrete", "muretto_box"))
def mede(c, y, tri, alturas=(.3, .6, .9), alcance=24):
    """Distância da curva ao muro mais próximo de cada lado, na transversal: (esquerda, direita), infinito onde está aberto."""
    t, r = quadro(c); a = cKDTree(c); out = np.full((len(c), 2), np.inf); ce = tri.mean(1); ra = np.linalg.norm(tri - ce[:, None], axis=2).max(1); dist, i0 = a.query(ce[:, [0, 2]]); k = dist - ra < alcance; tri, i0 = tri[k], i0[k]
    for hh in alturas:
        w = tri[:, :, 1] - (y[i0] + hh)[:, None]; k = (w.min(1) < 0) & (w.max(1) >= 0); T, w = tri[k][:, :, [0, 2]], w[k]; pts = []
        for i, j in ((0, 1), (1, 2), (2, 0)):
            with np.errstate(all="ignore"): f = np.where((w[:, i] < 0) != (w[:, j] < 0), w[:, i] / (w[:, i] - w[:, j]), np.nan)
            pts.append(T[:, i] + (T[:, j] - T[:, i]) * f[:, None])
        P = np.stack(pts, 1); ok = ~np.isnan(P[..., 0]); k = ok.sum(1) == 2; P = P[k][ok[k]].reshape(-1, 2, 2)
        for (p0, p1), viz in zip(P, a.query_ball_point(P.mean(1), np.linalg.norm(P[:, 1] - P[:, 0], axis=1) / 2 + alcance)):
            v = np.array(viz)
            if not len(v): continue
            u0, u1 = ((p0 - c[v]) * t[v]).sum(1), ((p1 - c[v]) * t[v]).sum(1); k = (u0 < 0) != (u1 < 0); v, u0, u1 = v[k], u0[k], u1[k]
            if not len(v): continue
            o = ((p0 + (p1 - p0) * (u0 / (u0 - u1))[:, None] - c[v]) * r[v]).sum(1); l = (o > 0).astype(int); np.minimum.at(out, (v, l), np.abs(o))
    return out

pistas, muros = [], []
for arq in ("baku_2022", "muretti_LITE", "assets"):
    itens, _ = carrega(arq)
    for nome, m, _t, t, _u in itens:
        if m.startswith("rdstreetmain"): pistas.append(t)
        if EH_MURO(arq, m): muros.append(t)
    del itens; gc.collect()
pistas, muros = np.concatenate(pistas), np.concatenate(muros)
# faixa de corrida do mod (a malha "main"): a borda de cada lado, numa imagem de 12,5 cm
PX, ox, oz = 8, linha[:, 0].min() - 40, linha[:, 1].min() - 40; tam = ((linha.max(0) + 40 - [ox, oz]) * PX).astype(int); chapa = np.zeros((tam[1], tam[0]), np.uint8)
for q in ((pistas[:, :, [0, 2]] - [ox, oz]) * PX * 16).round().astype(np.int32): cv2.fillConvexPoly(chapa, q, 1, cv2.LINE_8, 4)
def bordas(c, livre):
    _, r = quadro(c); passo = np.arange(0, 14, .1); out = np.zeros((len(c), 2))
    for l, s in ((0, -1), (1, 1)):
        p = c[:, None] + s * r[:, None] * passo[None, :, None]; q = ((p - [ox, oz]) * PX).astype(int); m = chapa[np.clip(q[..., 1], 0, tam[1] - 1), np.clip(q[..., 0], 0, tam[0] - 1)] == 0
        m[:, :8] = False; m[:, -1] = True; out[:, l] = passo[m.argmax(1)]
    return np.minimum(out, livre)
def centro(c, y):
    """Meio entre muros onde há muro dos dois lados perto; senão, meio da faixa de corrida."""
    for _ in range(3):
        a = np.minimum(mede(c, y, muros), 40); b = bordas(c, a); e = (b[:, 1] - b[:, 0]) / 2; _, r = quadro(c); m = c + r * gaussian_filter1d(np.clip(e, -5, 5), 5, mode="wrap")[:, None]; m = np.stack([gaussian_filter1d(m[:, k], 4, mode="wrap") for k in (0, 1)], 1)
        i = cKDTree(linha).query(m)[1]; c, ys = reparte(m, 1.0, resto[i, :1]); y = ys[:, 0]
    return c, y
eixo, yeixo = centro(linha.copy(), resto[:, 0]); EIXO_MOD = compr(eixo); F = OFICIAL / EIXO_MOD
print("no mod: linha", round(LINHA_MOD, 1), "m | centro da pista", round(EIXO_MOD, 1), "m | fator", round(F, 5))
linha, eixo, yeixo, muros, resto = linha * F, eixo * F, yeixo * F, muros * F, resto * [F, 1]
del chapa, pistas

# ---------------------------------------------------------------- o ponto mais estreito: 7,6 m entre barreiras
rumo = cKDTree(linha); s_de = lambda p: rumo.query(p)[1].astype(float)
fe = mede(eixo, yeixo, muros); largura = fe.sum(1); se = s_de(eixo); LARG_MOD = largura.copy(); SE_MOD = se
trecho = np.flatnonzero((se > 2600) & (se < 2900) & np.isfinite(largura)); i0 = trecho[largura[trecho].argmin()]; MENOR_MOD, S_ESTREITO = largura[i0], se[i0]
APERTO = MENOR_MOD - ESTREITO; print("entre barreiras, no mod já na escala:", round(MENOR_MOD, 2), "m no metro", S_ESTREITO, "| aperto", round(APERTO, 2), "m")
ii = np.arange(len(eixo)); te, re = quadro(eixo); jan = np.abs(ii - i0) < 80; idx = ii[jan]; arvE = cKDTree(eixo[jan])
suave = lambda x: (lambda q: q * q * (3 - 2 * q))(np.clip(x, 0, 1))
meio = np.where(np.isfinite(fe), fe, 8.0)
def aperta(p):
    """p (n, 3) no mundo -> o mesmo ponto com o corredor apertado. Dentro da pista encolhe por igual; fora, acompanha o muro e some até 30 m."""
    p = np.asarray(p, float).copy(); x = p[:, [0, 2]]; dist, k = arvE.query(x, distance_upper_bound=42); ok = np.flatnonzero(np.isfinite(dist)); i = idx[k[ok]]; q = x[ok] - eixo[i]
    u = i + (q * te[i]).sum(1); a = (q * re[i]).sum(1); lado = (a > 0).astype(int); m = np.minimum(meio[i, lado], 9.0); peso = 1 - suave((np.abs(u - i0) - 9) / 30)
    metade = np.array([.5, .5])[lado] * APERTO * peso; A_ = np.abs(a); novo = np.where(A_ < m, A_ * (1 - metade / m), A_ - metade * (1 - suave((A_ - m - 3) / 27)))
    p[np.ix_(ok, [0, 2])] += re[i] * (np.sign(a) * (novo - A_))[:, None]; return p
def livre(tri):
    """Menor distância em linha reta entre as barreiras dos dois lados, de 25 a 95 cm do chão, perto do ponto mais estreito: o vão que um carro tem."""
    m = tri.mean(1); d_, k = cKDTree(eixo).query(m[:, [0, 2]]); T = tri[(d_ < 9) & (np.abs(k - i0) < 45)]; q = np.einsum("kv,tvc->tkc", np.random.default_rng(1).dirichlet((.5, .5, .5), 120), T).reshape(-1, 3)
    k = cKDTree(eixo).query(q[:, [0, 2]])[1]; hh = q[:, 1] - yeixo[k] + .28; f_ = (hh > .25) & (hh < .95); q, k = q[f_][:, [0, 2]], k[f_]; l = ((q - eixo[k]) * re[k]).sum(1); f_ = np.abs(l) < 9; q, l = q[f_], l[f_]   # a linha do mod corre 28 cm acima do asfalto
    return float(cKDTree(q[l < 0]).query(q[l > 0])[0].min())
originais = muros; print("vão livre no mod, já na escala", round(livre(muros), 3), "| no mod sem escala", round(livre(muros) / F, 3))
for _ in range(6):                                                       # acerto fino até dar 7,6 m
    muros = aperta(originais.reshape(-1, 3)).reshape(-1, 3, 3); fe = mede(eixo, yeixo, muros); w = fe.sum(1); i1 = trecho[w[trecho].argmin()]; VAO = livre(muros); falta = VAO - ESTREITO
    print("  aperto", round(APERTO, 3), "-> vão livre", round(VAO, 3), "| na transversal", round(w[i1], 3), "no metro", se[i1])
    if abs(falta) < .005: break
    APERTO += falta

# a linha do carro passa pelo mesmo aperto e nunca chega a menos de FOLGA do muro
linha = aperta(np.c_[linha[:, 0], resto[:, 0], linha[:, 1]])[:, [0, 2]]
for _ in range(6):
    f = mede(linha, resto[:, 0], muros); _, r = quadro(linha); emp = np.maximum(FOLGA - f[:, 0], 0) - np.maximum(FOLGA - f[:, 1], 0)
    if np.abs(emp).max() < .02: break
    pico = np.where(emp > 0, 1, 0) * maximum_filter1d(np.maximum(emp, 0), 9, mode="wrap") - np.where(emp < 0, 1, 0) * maximum_filter1d(np.maximum(-emp, 0), 9, mode="wrap")
    linha = linha + r * (gaussian_filter1d(pico, 9, mode="wrap") * 1.6)[:, None]
print("folga mínima da linha ao muro", round(f.min(), 2), "m")

nS = int(round(compr(linha) / .5)); lin, resto2 = reparte(linha, .5, resto); lin = np.stack([gaussian_filter1d(lin[:, k], 4, mode="wrap") for k in (0, 1)], 1); lin, resto2 = reparte(lin, compr(lin) / (2 * round(compr(lin))), resto2)   # número par de pontos: o leito tem um a cada dois
nS = len(lin); VOLTA = compr(lin); DS = VOLTA / nS; s1 = np.arange(nS) * DS; yid = gaussian_filter1d(resto2[:, 0], 8, mode="wrap"); vel = gaussian_filter1d(resto2[:, 1], 40, mode="wrap")
PT = np.stack([np.interp(np.arange(0, VOLTA, 1.0), np.r_[s1, VOLTA], np.r_[lin[:, k], lin[:1, k]]) for k in (0, 1)], 1); sT = np.arange(len(PT)) * 1.0; TT, _ = quadro(PT); arv = cKDTree(PT)
def sd(p):
    _, i = arv.query(p[:, [0, 2]]); q = p[:, [0, 2]] - PT[i]; return sT[i] + (q * TT[i]).sum(1), q[:, 0] * -TT[i][:, 1] + q[:, 1] * TT[i][:, 0]   # d > 0 = à direita do carro
print("volta pela linha do carro", round(VOLTA, 1), "m | desnível", round(yid.max() - yid.min(), 2), "m")
S_ESTREITO = float(sT[arv.query(eixo[i1])[1]])

# ---------------------------------------------------------------- material -> grupo e cor
FORA = ("fly_bett", "logo", "pirelli", "pzero", "f1_", "socar", "rolex", "dhl", "liqui", "ponte_pir", "sponsor", "soc_sponsors", "lg_sponsor", "sin_track", "markings_c", "strp_markings_c", "road_markings_c", "digitalsc", "rdlt", "dispaly",
        "rdracepaint", "bak_grass_bridge", "bak_tree_lights", "display_pit", "telaio", "monitor", "dynamic", "retro", "29", "grpitlta", "rdpitlta", "ylopita", "bakufront", "strp_pitroad", "bak_dist_horizon", "bak_med_dist_strips", "palazzi_dist",
        "bak_kit", "bak_tree_base_b", "bak_signs_bus_stop_a_02", "bak_signs_bus_stop_a_03", "bldgpc2", "aluminio", "metal!", "bak_neon", "bak_building_dist_12_a_lights", "team", "schermo", "scboard", "jumbotron_med", "vehicle_lift")
CHAO = (  # começo do nome -> grupo, cor
    ("rdstreetmain", "pista", "#50545e"), ("rdstreetoff_roadb", "pista", "#50545e"), ("rdstreetoff_roadc", "piso", "#6b6e78"), ("road_offtrac", "pista", "#50545e"), ("rmbl", "zebra", "listra"), ("rmlb", "zebra", "listra"),
    ("strp_yellowline", "linha", "#ffc91c"), ("bak_yellowline", "linha", "#ffc91c"), ("strp_azer", "linha", "tex"), ("strp_", "linha", "#f4f5f8"), ("markings_", "linha", "#f4f5f8"), ("bak_road_markings", "linha", "#f4f5f8"), ("pit_line", "linha", "#ffffff"),
    ("bak_landscap", "chao", "#b9ad84"), ("bak_grass", "chao", "#6fa24a"), ("bak_feature_p_hedges", "predio", "#4f8f45"), ("mare", "agua", "#2f7fb8"), ("bak_water", "agua", "#46b4d6"), ("bak_fountain", "agua", "#46b4d6"),
    ("bak_pavement_b", "piso", "#cdb79a"), ("bak_pavement_c", "piso", "#8c8b93"), ("bak_pavement", "piso", "#d8cbb4"), ("bak_cobbles", "piso", "#cbb898"), ("bak_concrete", "piso", "#c9c4bb"), ("bak_buildings_a", "piso", "#b6a78f"), ("bak_kerb", "piso", "#e9e2d3"), ("marciapiede", "piso", "#e9e2d3"),
    ("bak_tree_base_a", "piso", "#8a6a48"))
OBJETO = (
    ("twall_red", "muro", "gomos"), ("twall", "muro", "#c9ced9"), ("conc_bollard", "muro", "#c9ced9"), ("fence_concrete", "muro", "#c9ced9"), ("armco", "metal", "#d3dae5"), ("muretto_box", "muro", "#eef1f6"),
    ("muro_wite", "muro", "#eef1f6"), ("muro_", "muro", "#17307c"), ("term_fluo", "muro", "#ffcf1c"), ("rete", "cerca", "#c2cad6"), ("bak_barrier_pitwall", "cerca", "#c2cad6"),
    ("silver", "metal", "#d5dbe6"), ("mtr_bridge", "metal", "#17307c"), ("bak_startfinish", "metal", "#d5dbe6"), ("soc_gantry", "metal", "#d5dbe6"), ("electroflag", "luz", "#35d36b"), ("marshalflag", "luz", "#35d36b"), ("metal", "metal", "#5b6272"),
    ("jumbotron", "metal", "#4a5060"), ("start_sides", "metal", "#3a3f4d"), ("start_lights", "metal", "#3a3f4d"), ("brakeside", "painel", "#f6f6f4"), ("ringhiere", "metal", "#c9d1de"), ("sedute", "arquibancada", "assento"),
    ("bandierine", "bandeirinhas", "tex"), ("bak_buntin", "bandeirinhas", "tex"), ("bak_street_light_e_02", "luz", "#ffe2a0"), ("bak_street_light", "metal", "#59627a"), ("bak_street_camera", "metal", "#59627a"), ("bak_post_", "metal", "#8a93a8"),
    ("bak_marhsall", "predio", "#ff8a1e"), ("portacabin", "predio", "#eef1f6"), ("core_camscaffold", "metal", "#8a93a8"), ("bak_signs_bus_stop_a_01", "metal", "#59627a"), ("pole_flag", "metal", "#e9edf5"))
ASSETS = ("conc_bollard", "bak_street_light_e_0", "bak_street_camera_a_01", "bak_post_b", "bak_post_d", "bak_post_e", "bak_marhsall", "portacabin", "core_camscaffold")
FACHADA = ("bak_building", "bak_med_dist", "bak_feature", "bak_windows", "bak_wall_09", "bak_electrical")
ALFA = ("alpha", "kit_dressing", "windows_a")                                # texturas com recorte
fachadas, camada, desenhos = {}, {}, []                                     # textura -> bytes; textura -> número; imagens prontas
FL, FA = 512, 1024
APAGA = {"bak_building_high_02_c_d.dds": [(.0, .20, 1, .50), (.06, .55, .27, .71), (.38, .60, .59, .71)], "baku_building_high_17_d_d.dds": [(.60, .28, .77, .38)], "bak_building_high_03_h_03_d.dds": [(.36, .66, .74, .78)], "bak_building_high_09_f_01_d.dds": [(0, 0, 1, .035)], "bak_building_high_11_b_d.dds": [(.45, .35, 1, .43)], "bak_building_high_11_c_d.dds": [(0, .24, .36, .34)],
         "bak_kit_dressing_03_d.dds": [(.44, 0, .83, .24), (0, .74, .95, 1)], "bak_building_high_12_a_02_d.dds": [(.24, .22, .45, .37), (.55, .38, .72, .46)]}   # letreiros: viram a cor da parede em volta


def vivo(c):
    """Cor da foto -> cor de desenho: mais clara, mais viva, com a pedra puxada para o mel de Baku."""
    c = np.clip(np.asarray(c, float), 0, 255); u, inv = np.unique(np.round(c / 6), axis=0, return_inverse=True); o = np.empty_like(u)
    for i, q in enumerate(u * 6 / 255):
        a, s, v = colorsys.rgb_to_hsv(*np.minimum(q, 1))
        if .03 < a < .17 and s > .07: a = a * .75 + .095 * .25; s = s * 1.5 + .06
        elif s > .12: s = s * 1.55
        o[i] = colorsys.hsv_to_rgb(a, min(.82, s), min(1, .16 + .90 * v ** .74))
    return (np.clip(o, 0, 1) * 255)[inv.ravel()]


def desenha(nome, b):
    """Foto da fachada -> desenho: manchas chapadas, poucas cores, contorno limpo. Alfa: janela (vidro escuro ou azul) ou, nas vazadas, o recorte."""
    im = abre(b); a0 = np.asarray(im.getchannel("A").resize((FL, FA), Image.BOX)); rgb = np.asarray(im.convert("RGB").resize((FL * 2, FA * 2) if im.width > 700 else (FL, FA), Image.LANCZOS))[:, :, ::-1].copy()
    for x0, y0, x1, y1 in APAGA.get(nome, []):
        H, W = rgb.shape[:2]; k = np.s_[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]; rgb[k] = np.median(rgb[k].reshape(-1, 3), 0)
    g = cv2.pyrMeanShiftFiltering(cv2.bilateralFilter(rgb, 9, 40, 7), 7, 16, maxLevel=1); g = cv2.resize(g, (FL, FA), interpolation=cv2.INTER_AREA)
    p = g.reshape(-1, 3).astype(np.float32); am = p[rng.choice(len(p), 24000, replace=False)]; cv2.setRNGSeed(3)
    _, _, ce = cv2.kmeans(cv2.cvtColor((am[None] / 255), cv2.COLOR_BGR2LAB)[0], 14, None, (3, 30, .5), 2, cv2.KMEANS_PP_CENTERS); lab = cv2.cvtColor(g.astype(np.float32) / 255, cv2.COLOR_BGR2LAB).reshape(-1, 3)
    q = cKDTree(ce).query(lab)[1].astype(np.uint8).reshape(FA, FL); q = cv2.medianBlur(q, 3) ; cor = cv2.cvtColor(ce[None], cv2.COLOR_LAB2RGB)[0] * 255; pal = vivo(cor)
    vaz = any(k in nome for k in ALFA)
    if vaz: jan = np.where(a0 > 110, 255, 0).astype(np.uint8)
    else:
        L_, A_, B_ = lab.reshape(FA, FL, 3).transpose(2, 0, 1); parede = np.percentile(L_, 72); m = ((L_ < parede - 24) | ((B_ < min(-9, np.median(B_) - 8)) & (L_ < parede + 4))).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); _, rot, est, _ = cv2.connectedComponentsWithStats(m); jan = np.where((est[:, cv2.CC_STAT_AREA] > 220)[rot] & (m > 0), 255, 0).astype(np.uint8)
    im = pal[q]
    if not vaz: im = np.where(jan[..., None] > 0, im * [.62, .74, 1.0] * .8 + np.array([22, 40, 78]) * .35, im)   # vidro: azulado
    return np.dstack([np.clip(im, 0, 255).round().astype(np.uint8), jan])


B3 = rng.dirichlet((1, 1, 1), 14)
def amostra(im, uv):
    H, W = im.shape[:2]; p = np.einsum("kv,tvc->tkc", B3, uv); return im[(np.floor((p[..., 1] % 1) * H)).astype(int) % H, (np.floor((p[..., 0] % 1) * W)).astype(int) % W].astype(float)


def corta(t, uv, eixo_, passo):
    """Corta os triângulos nas linhas uv[eixo] = k * passo: cada pedaço fica dentro de uma listra só."""
    for _ in range(40):
        w = uv[..., eixo_] / passo; lo, hi = w.min(1), w.max(1); k = np.floor(lo + 1e-4) + 1; m = k < hi - 1e-4
        if not m.any(): break
        a, b, c, cw = t[m], uv[m], k[m], w[m]; abaixo = cw < c[:, None]; so = abaixo.sum(1) == 1
        i = np.where(so, abaixo.argmax(1), (~abaixo).argmax(1)); r = (i[:, None] + np.arange(3)) % 3; l = np.arange(len(a))[:, None]; a, b, cw = a[l, r], b[l, r], cw[l, r]
        f1, f2 = ((c - cw[:, 0]) / (cw[:, j] - cw[:, 0]) for j in (1, 2)); mix = lambda z, f, j: z[:, 0] + (z[:, j] - z[:, 0]) * f[:, None]
        novo = [np.concatenate([np.stack([z[:, 0], mix(z, f1, 1), mix(z, f2, 2)], 1), np.stack([mix(z, f1, 1), z[:, 1], z[:, 2]], 1), np.stack([mix(z, f1, 1), z[:, 2], mix(z, f2, 2)], 1)]) for z in (a, b)]
        t, uv = np.concatenate([t[~m], novo[0]]), np.concatenate([uv[~m], novo[1]])
    return t, uv


def pedacos(t):
    """Rótulo da ilha ligada de cada triângulo: uma árvore, uma bandeira, um poste."""
    _, inv = np.unique(np.round(t.reshape(-1, 3), 2), axis=0, return_inverse=True); e = inv.ravel().reshape(-1, 3); nn = e.max() + 1
    return connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (nn, nn)), False)[1][e[:, 0]]
def ilhas(t):
    l = pedacos(t); o = np.argsort(l, kind="stable"); return np.split(o, np.flatnonzero(np.diff(l[o])) + 1)


G, folhas, assentos, bandeiras, postes, carros, vistos = {}, [], [], [], [], [], set()
def poe(grupo, tri, cor, uv=None, cam=0):
    if not len(tri): return
    c = np.broadcast_to(np.asarray(cor, float), (len(tri), 3)).round().astype("u1"); G.setdefault(grupo, []).append((tri.astype("f4"), c, None if uv is None else np.dstack([uv, np.full(uv.shape[:2], cam)]).astype("f4")))
def cx(t): p = t.reshape(-1, 3); return p.min(0), p.max(0)

TORRES = ("bak_building_dist_12_a_01", "bak_building_dist_12_a_02"); TV = ("bak_building_dist_12_d_01", "bak_building_dist_12_d_02")
for arq in ("baku_2022", "muretti_LITE", "palazzi_int", "palazzi_est", "flags", "extras", "alberi", "assets"):
    itens, tex = carrega(arq); fotos = {}; conta = 0
    def foto(k):
        if k not in fotos: im = abre(tex[k]); r = max(1, max(im.size) // 512); fotos[k] = np.dstack([np.asarray(im.convert("RGB").reduce(r)), np.asarray(im.getchannel("A").reduce(r))])
        return fotos[k]
    for nome, m, tx, t, uv in itens:
        t = aperta((t * F).reshape(-1, 3)).reshape(-1, 3, 3)
        if arq == "alberi": folhas.append((m, t)); continue
        if (arq == "flags" and m.startswith("bak_flag")) or (arq == "assets" and (m.startswith("flag_") and m != "flag_pole" and "_01" not in m)):
            pais = {"france": "França", "germany": "Alemanha", "italy": "Itália", "finland": "Finlândia", "united_kingdom": "Reino Unido", "united_states": "Estados Unidos", "mexico": "México", "spain": "Espanha", "brazil": "Brasil", "unitedkingdom": "Reino Unido"}
            for q in ilhas(t): lo, hi = cx(t[q]); bandeiras.append([*((lo + hi) / 2), float(np.hypot(*(hi - lo)[[0, 2]])), float(hi[1] - lo[1]), next((v for k, v in pais.items() if k in tx), "Azerbaijão")])
            continue
        if arq == "assets":
            if m.startswith("parked_cars"):
                for q in ilhas(t):
                    lo, hi = cx(t[q])
                    if 3.2 < np.hypot(*(hi - lo)[[0, 2]]) < 7 and hi[1] - lo[1] > .7: carros.append([*((lo + hi) / 2 * [1, 0, 1] + lo * [0, 1, 0]), np.linalg.svd(t[q].reshape(-1, 3)[:, [0, 2]] - ((lo + hi) / 2)[[0, 2]], full_matrices=False)[2][0]])
            if m.startswith("bak_street_light_e_01"):
                for q in ilhas(t):
                    lo, hi = cx(t[q])
                    if hi[1] - lo[1] > 6: postes.append([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2, hi[1] - lo[1]])
            if not m.startswith(ASSETS): continue
        if m in TORRES or m in TV:
            if m in TORRES: poe("torres", t, h("#4f8fc4") if m.endswith("01") else h("#d8dee8"))
            else: poe("torre_tv", t, h("#f2f3f6") if m.endswith("01") else h("#d8222a"))
            continue
        if any(m.startswith(k) for k in FORA) or (arq == "baku_2022" and nome.startswith("ac_") and "pobject" not in nome): continue
        r = next(((g, c) for k, g, c in CHAO + OBJETO if m.startswith(k)), None)
        if r is None and m.startswith(FACHADA) and tx in tex:
            ch = np.round(t.mean(1) * 20).astype(np.int64); novo = np.array([(x := (a, b, c_, tx)) not in vistos and not vistos.add(x) for a, b, c_ in ch.tolist()])   # os dois .kn5 de prédios repetem blocos
            t, uv = t[novo], uv[novo]
            if not len(t): continue
            longe = arv.query(t.mean(1)[:, [0, 2]])[0]
            if longe.min() > 45:                                             # peça miúda (peitoril, antena) longe da pista não aparece: sai
                l = pedacos(t); k = l.max() + 1; lo, hi = np.full((k, 3), 1e9), np.full((k, 3), -1e9); p = t.reshape(-1, 3); q = np.repeat(l, 3); np.minimum.at(lo, q, p); np.maximum.at(hi, q, p); perto = np.full(k, 1e9); np.minimum.at(perto, l, longe)
                fica = (np.linalg.norm(hi - lo, axis=1) > np.clip((perto - 45) / 60, .6, 5))[l]; t, uv = t[fica], uv[fica]
            if not len(t): continue
            if tx not in camada:
                camada[tx] = len(desenhos); desenhos.append(desenha(tx, tex[tx]))
            im = desenhos[camada[tx]]; q = amostra(im, uv); vaz = any(k in tx for k in ALFA)
            if vaz: k = (q[..., 3] > 0).mean(1) > .08; t, uv, q = t[k], uv[k], q[k]
            gr = "muralha" if "wall_09" in m else "recorte" if vaz and "windows" not in tx else "predio"; poe(gr, t, np.median(q[..., :3], 1), uv, camada[tx]); conta += len(t); continue
        if r is None: print("  sem regra:", arq, m, tx, len(t)); continue
        gr, cor = r
        if cor == "listra":
            q = sd(t.reshape(-1, 3))[0].reshape(-1, 3); q -= np.round((q - q[:, :1]) / VOLTA) * VOLTA; t, k = corta(t, np.stack([q, q], -1), 0, 1.0); c = np.where((np.floor(k[..., 0].mean(1)) % 2 == 0)[:, None], h("#d8222a"), h("#f6f6f4"))
        elif cor == "gomos": q = np.floor(sd(t.mean(1))[0] / 2.0) % 2; c = np.where(q[:, None] == 0, h("#d8222a"), h("#f6f6f4"))
        elif cor == "assento":
            nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); a = np.linalg.norm(nn, axis=1) + 1e-9; cima = np.abs(nn[:, 1]) / a > .85; assentos.append(t[cima]); q = np.floor(sd(t.mean(1))[0] / 9).astype(int) % 3; c = np.array([h("#17307c"), h("#eef1f6"), h("#ffcf1c")])[q]
        elif cor == "tex":
            q = amostra(foto(tx), uv); k = (q[..., 3] > 60).mean(1) > .3; t = t[k]; c = np.median(q[k][..., :3], 1); c = np.clip(255 * (c / 255) ** .7, 0, 255)
        else: c = h(cor)
        if m.startswith("muro_"):                                            # mureta embaixo, postes do alambrado em cima (no mod é uma malha só)
            ce = t.mean(1); alto = ce[:, 1] > yid[(arv.query(ce[:, [0, 2]])[1] / DS).astype(int) % len(yid)] - .28 + 1.2; poe("metal", t[alto], h("#aab4c8")); t = t[~alto]
        poe(gr, t, c); conta += len(t)
    print(arq, len(itens), "malhas |", conta, "triângulos", flush=True); del itens, tex, fotos; gc.collect()

extras_torres = []                                                       # Torres de Chama: as três existem no mod
T_ = np.concatenate([x[0] for x in G["torres"]]).reshape(-1, 3); alto = T_[T_[:, 1] > np.percentile(T_[:, 1], 45)][:, [0, 2]].astype(float); ce, _ = kmeans2(alto, 3, seed=5, minit="++"); quem = cKDTree(ce).query(T_[:, [0, 2]])[1]
for k in range(3): p = T_[quem == k]; extras_torres.append({"x": round(float(ce[k, 0]), 1), "z": round(float(ce[k, 1]), 1), "base": round(float(p[:, 1].min()), 1), "topo": round(float(p[:, 1].max()), 1)})
print("Torres de Chama", extras_torres)

# ---------------------------------------------------------------- grade de altura e classe do chão (1 m)
X0, Z0, X1, Z1 = -1544, -1544, 1544, 1544
W, H = X1 - X0, Z1 - Z0; alt = np.full((H, W), np.nan, "f4"); cls = np.zeros((H, W), np.uint8)
def rasteriza(tri, k, so_marca=False):
    for t in tri.astype(float):
        x0, x1 = int(max(0, np.floor(t[:, 0].min() - X0))), int(min(W - 1, np.ceil(t[:, 0].max() - X0))); z0, z1 = int(max(0, np.floor(t[:, 2].min() - Z0))), int(min(H - 1, np.ceil(t[:, 2].max() - Z0)))
        if x1 < x0 or z1 < z0: continue
        if so_marca and x1 - x0 < 3 and z1 - z0 < 3: cls[z0:z1 + 1, x0:x1 + 1] = k; continue
        gx, gz = np.meshgrid(np.arange(x0, x1 + 1) + X0, np.arange(z0, z1 + 1) + Z0); a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9: continue
        u = ((b[2] - c[2]) * (gx - c[0]) + (c[0] - b[0]) * (gz - c[2])) / den; w = ((c[2] - a[2]) * (gx - c[0]) + (a[0] - c[0]) * (gz - c[2])) / den; q = (u >= -.02) & (w >= -.02) & (u + w <= 1.02)
        if so_marca: cls[z0:z1 + 1, x0:x1 + 1][q] = k; continue
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; A = alt[z0:z1 + 1, x0:x1 + 1]; Cc = cls[z0:z1 + 1, x0:x1 + 1]; q &= ~(A > y); A[q] = y[q]; Cc[q] = k
def junta(g): return np.concatenate([p[0] for p in G[g]])
VERDE, QUADRA = h("#6fa24a"), h("#b6a78f")                                # gramado de praça; miolo de quadra (no mod, só um chão)
for g, k in (("chao", 1), ("piso", 3), ("pista", 5), ("linha", 5), ("zebra", 5)):
    for p in G[g]: kk = 4 if g == "chao" and (p[1][0] == VERDE).all() else 2 if g == "piso" and (p[1][0] == QUADRA).all() else k; rasteriza(p[0], kk)
NIVEL = float(np.median(np.concatenate([t.reshape(-1, 3)[:, 1] for t, c, _ in G["agua"] if (c[0] == h("#2f7fb8")).all()]))); print("nível do mar", round(NIVEL, 2))
agua_mar = np.concatenate([t for t, c, _ in G["agua"] if (c[0] == h("#2f7fb8")).all()])
velha = cls.copy(); rasteriza(agua_mar, 6, True); mar = (cls == 6) & ((velha <= 1) | (alt < NIVEL)); cls = np.where(mar, 6, velha).astype(np.uint8)
for g in ("predio", "arquibancada", "muralha", "recorte", "muro", "metal"): rasteriza(junta(g), 7, True)
vazio = np.isnan(alt); ij = distance_transform_edt(vazio, return_distances=False, return_indices=True); alt = alt[tuple(ij)]; print("grade sem chão", round(vazio.mean() * 100, 2), "% | mar", round(mar.mean() * 100, 1), "%")
alt[mar] = NIVEL; perto_mar = mar[tuple(ij)]; alt[vazio & perto_mar] = NIVEL; cls[vazio & perto_mar] = 6
altura = lambda x, z: alt[np.clip(np.round(np.asarray(z) - Z0).astype(int), 0, H - 1), np.clip(np.round(np.asarray(x) - X0).astype(int), 0, W - 1)]

# ---------------------------------------------------------------- leito: altura do piso de verdade em (metro da volta, lado), 1 x 1 m
tg = np.stack([gaussian_filter1d(k, 4, mode="wrap") for k in quadro(lin)[0].T], 1); tg /= np.linalg.norm(tg, axis=1)[:, None]; dr = np.stack([-tg[:, 1], tg[:, 0]], 1)
ang_ = np.unwrap(np.arctan2(tg[:, 1], tg[:, 0])); curv = np.gradient(ang_, DS); curv[[0, -1]] = curv[[1, -2]]; curv = gaussian_filter1d(curv, 6, mode="wrap")   # > 0 = direita
carro = np.round(np.stack([lin[:, 0], yid, lin[:, 1], tg[:, 0], tg[:, 1], curv, vel], 1), 5)
MD = 30; ds_ = np.arange(-MD, MD + 1.0); nS -= nS % 2; sl = np.arange(0, nS, 2); Q = (lin[sl][:, None] + dr[sl][:, None] * ds_[None, :, None]).reshape(-1, 2); arq_ = cKDTree(Q)
TETO = np.repeat(yid[sl], len(ds_)) + 2.0 + .25 * np.abs(np.tile(ds_, len(sl))); leito = np.full(len(Q), -1e9)
for g in ("pista", "zebra", "piso", "chao"):
    tri = junta(g).astype(float); lo, hi = tri.min(1), tri.max(1); ce = (lo + hi)[:, [0, 2]] / 2; ra = np.linalg.norm((hi - lo)[:, [0, 2]], axis=1) / 2 + .02; q = arv.query(ce)[0] - ra < 45; tri, ce, ra = tri[q], ce[q], ra[q]
    for t, viz in zip(tri, arq_.query_ball_point(ce, ra)):
        if not viz: continue
        viz = np.array(viz); q = Q[viz]; a, b, c = t; den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
        if abs(den) < 1e-9: continue
        u = ((b[2] - c[2]) * (q[:, 0] - c[0]) + (c[0] - b[0]) * (q[:, 1] - c[2])) / den; w = ((c[2] - a[2]) * (q[:, 0] - c[0]) + (a[0] - c[0]) * (q[:, 1] - c[2])) / den
        y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; k = (u >= -1e-3) & (w >= -1e-3) & (u + w <= 1.001) & (y < TETO[viz]); leito[viz[k]] = np.maximum(leito[viz[k]], y[k])
leito = leito.reshape(len(sl), -1); furo = leito < -1e8; print("leito: furos", furo.mean().round(4), "| na faixa do carro", furo[:, MD - 5:MD + 6].mean().round(5))
ij = distance_transform_edt(furo, return_distances=False, return_indices=True); leito = leito[tuple(ij)]; leito = gaussian_filter1d(leito, 1.2, axis=0, mode="wrap")
print("leito - linha do mod", np.percentile(leito[:, MD] - yid[sl], [0, 1, 50, 99, 100]).round(3), "| desnível do leito", round(float(np.ptp(leito[:, MD])), 2))
folga = np.minimum(mede(PT, np.interp(sT, s1, yid), muros), 40.0); LARG_FINAL = mede(eixo, yeixo, muros).sum(1)

# ---------------------------------------------------------------- público, árvores, mastros, tufos
def semeia(t, dens):
    a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; q = np.repeat(np.arange(len(t)), rng.poisson(a * dens)); r = rng.random((len(q), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; return t[q, 0] + r[:, :1] * (t[q, 1] - t[q, 0]) + r[:, 1:] * (t[q, 2] - t[q, 0])
pes = semeia(np.concatenate(assentos).astype(float), 2.2); _, u = np.unique(np.round(pes / [.6, .4, .6]), axis=0, return_index=True); pes = pes[u]; pes = pes[arv.query(pes[:, [0, 2]])[0] > 7]
alvo = PT[arv.query(pes[:, [0, 2]])[1]]; torcida = np.round(np.c_[pes, np.arctan2(alvo[:, 0] - pes[:, 0], alvo[:, 1] - pes[:, 2]), sd(pes)[0]], 2)
A = []
for m, t in folhas:
    for q in ilhas(t):
        lo, hi = cx(t[q]); a = hi[1] - lo[1]
        if a > 2: A.append([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2, a, 2 if "spogli" in m else int(rng.random() < .35) * 2])
A = np.array(A); _, u = np.unique(np.round(A[:, [0, 2]] / 2), axis=0, return_index=True); A = A[u]; do_mod = len(A)
ch = cls[np.clip((A[:, 2] - Z0).round().astype(int), 0, H - 1), np.clip((A[:, 0] - X0).round().astype(int), 0, W - 1)]; A = A[(arv.query(A[:, [0, 2]])[0] > 6) & ~np.isin(ch, (5, 6))]
A[:, 3] = np.minimum(A[:, 3], 14); print("público", len(torcida), "| árvores", len(A), "de", do_mod, "| carros parados", len(carros), "| postes", len(postes), "| bandeiras", len(bandeiras))
gramado = np.argwhere(cls == 4); a, b = gramado[:, 0], gramado[:, 1]; perto = arv.query(np.c_[b + X0, a + Z0])[0]; f = np.c_[b + X0, a + Z0][(perto > 7) & (perto < 45)].astype(float); f = f[rng.permutation(len(f))[:9000]] + rng.random((min(9000, len(f)), 2)) - .5
tufos = np.c_[f[:, 0], altura(f[:, 0], f[:, 1]), f[:, 1]]
B = np.array([b[:5] for b in bandeiras], float); mast, bl = [], []
for i, b in enumerate(bandeiras):
    if any((b[0] - m[0]) ** 2 + (b[2] - m[2]) ** 2 < 4 for m in mast): continue
    p = np.array([[b[0], altura(b[0], b[2]), b[2]]]); s, l = sd(p); mast.append([*p[0], s[0], np.sign(l[0]) or 1])
bl = [{"x": round(float(b[0]), 2), "y": round(float(b[1]), 2), "z": round(float(b[2]), 2), "larg": round(b[3], 2), "alt": round(b[4], 2), "pais": b[5]} for b in bandeiras]

# ---------------------------------------------------------------- fora do modelo: colinas, mar aberto e casario (feitos aqui)
def caixa(x, z, y, lx, lz, a, giro, cor, uvm=None):
    """Caixa sem fundo: 4 paredes e o teto; uv em metros para a fachada genérica."""
    c, s = math.cos(giro), math.sin(giro); q = [(x + c * u * lx / 2 - s * v * lz / 2, z + s * u * lx / 2 + c * v * lz / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; t, uv = [], []
    for i in range(4):
        p, r = q[i], q[(i + 1) % 4]; n = max(1, round((lx if i % 2 == 0 else lz) / 3.2)) / 4; v = max(1, round(a / 3.4)) / 4; A_, B_, C_, D_ = (p[0], y, p[1]), (r[0], y, r[1]), (r[0], y + a, r[1]), (p[0], y + a, p[1])
        t += [(A_, C_, B_), (A_, D_, C_)]; uv += [((0, v), (n, 0), (n, v)), ((0, v), (0, 0), (n, 0))]
    k = [(p[0], y + a, p[1]) for p in q]; t += [(k[0], k[2], k[1]), (k[0], k[3], k[2])]; uv += [((.01, .01),) * 3] * 2
    return t, uv, [cor] * 8 + [cor * .86] * 2
generica = np.full((FA, FL, 4), 255, np.uint8); generica[..., 3] = 0                     # parede branca (leva a cor do vértice) com 4 x 4 janelas
for i in range(4):
    for j in range(4):
        x, y = int((i + .5) * FL / 4), int((j + .5) * FA / 4); generica[y - 70:y + 62, x - 30:x + 30] = (96, 122, 168, 255); generica[y + 62:y + 76, x - 38:x + 38, :3] = 226; generica[y - 8:y + 2, x - 30:x + 30, :3] = 236; generica[y - 8:y + 2, x - 30:x + 30, 3] = 0
CAM_G = len(desenhos); desenhos.append(generica); camada["casario"] = CAM_G
antiga = np.full((FA, FL, 4), 255, np.uint8); antiga[..., 3] = 0; antiga[::64, :, :3] = 238   # casa da Cidade Velha: parede de pedra, janelas pequenas em arco, uma sacada de madeira
for i, j in ((0, 0), (2, 0), (1, 1), (3, 1), (0, 2), (2, 2), (1, 3), (3, 3)):
    x, y = int((i + .5) * FL / 4), int((j + .5) * FA / 4); sac = (i, j) in ((1, 1), (2, 2)); vao = np.zeros((FA, FL), np.uint8); cv2.rectangle(vao, (x - 20, y - 26), (x + 20, y + 40), 1, -1); cv2.circle(vao, (x, y - 26), 20, 1, -1)
    if sac: antiga[y - 78:y + 74, x - 50:x + 50] = (186, 132, 92, 0); antiga[y + 40:y + 52, x - 56:x + 56, :3] = (142, 92, 62)
    antiga[cv2.dilate(vao, np.ones((9, 9), np.uint8)) > 0] = (226, 214, 190, 0) if not sac else (150, 98, 66, 0); antiga[vao > 0] = (84, 92, 120, 255)
CAM_V = len(desenhos); desenhos.append(antiga); camada["casa antiga"] = CAM_V

# colinas em volta (o anfiteatro de Baku: sobe para oeste, onde ficam as Torres de Chama e a torre de TV) e o fundo do mar
bases = [(t["x"], t["z"], t["base"]) for t in extras_torres]
for m in ("torre_tv",): p = junta(m).reshape(-1, 3); bases.append((float(p[:, 0].mean()), float(p[:, 2].mean()), float(p[:, 1].min())))
P_ = junta("predio").reshape(-1, 3); fora = (np.abs(P_[:, 0]) > 1530) | (np.abs(P_[:, 2]) > 1530); Pf = P_[fora]
if len(Pf):
    cel = np.unique(np.round(Pf[:, [0, 2]] / 120), axis=0)
    for a, b in cel: q = Pf[(np.round(Pf[:, [0, 2]] / 120) == [a, b]).all(1)]; bases.append((a * 120, b * 120, float(q[:, 1].min())))
bases = np.array(bases); ruido = lambda x, z, e: np.sin(x / e + 1.7) * np.cos(z / e * 1.13 + .4) * .6 + np.sin(x / e * 2.3 + z / e * 1.7) * .4
def terra(x, z): return (z < np.maximum(-164 + .12 * (x - 1544), -164) + 60 * np.sin(x / 700)) | (x < np.minimum(-584 - .22 * (z - 1544), -584) + 50 * np.sin(z / 600)) | ((x < 1544) & (z < -1544)) | ((x < -1544) & (z < 1544))
def relevo(x, z):
    """Altura fora do modelo: continua a beira dele e sobe devagar para as colinas do oeste."""
    x, z = np.asarray(x, float), np.asarray(z, float); bx, bz = np.clip(x, X0 + 6, X1 - 6), np.clip(z, Z0 + 6, Z1 - 6); r = np.hypot(x - bx, z - bz); w = np.exp(-r / 500); beira = altura(bx, bz)
    oeste = np.clip((-x - .25 * np.abs(z - 700) + 900) / 2200, 0, 1.6); col = 6 + 95 * oeste + 45 * np.clip((r - 1500) / 3500, 0, 1) * (1 + .5 * ruido(x, z, 900)) + 14 * ruido(x, z, 420) * np.clip(r / 600, 0, 1)
    y = beira * w + col * (1 - w); k = np.exp(-((x[..., None] - bases[:, 0]) ** 2 + (z[..., None] - bases[:, 1]) ** 2) / 260 ** 2); s = k.sum(-1); y = y * (1 - np.minimum(s, 1)) + (k * bases[:, 2]).sum(-1) / np.maximum(s, 1e-9) * np.minimum(s, 1)
    return np.where(terra(x, z), np.maximum(y, NIVEL + 1.5), NIVEL - 9)
eixo_g = np.r_[np.arange(-9000, -3000, 300), np.arange(-3000, -1544, 104), np.arange(-1544, 1545, 96.5), np.arange(1648, 3001, 104), np.arange(3300, 9001, 300)]; gx, gz = np.meshgrid(eixo_g, eixo_g); gy = relevo(gx, gz)
dentro = (np.abs(gx) <= 1545) & (np.abs(gz) <= 1545); gy[dentro] = altura(gx[dentro], gz[dentro]); gp = np.stack([gx, gy, gz], -1); q0, q1, q2, q3 = gp[:-1, :-1], gp[:-1, 1:], gp[1:, 1:], gp[1:, :-1]
meio_g = (q0 + q2) / 2; k = (np.abs(meio_g[..., 0]) > 1545) | (np.abs(meio_g[..., 2]) > 1545); t = np.concatenate([np.stack([q0[k], q2[k], q1[k]], 1), np.stack([q0[k], q3[k], q2[k]], 1)]); k = t[:, :, 1].max(1) > NIVEL - 5; t = t[k]
cor = np.where(t[:, :, 1].mean(1)[:, None] > 70, h("#a9a06f"), h("#b9ad84")) * (1 + .05 * ruido(t[:, 0, 0], t[:, 0, 2], 160))[:, None]; poe("longe", t, np.clip(cor, 0, 255))
# mar aberto: um plano só no lugar da malha do mod (que acaba a 1,6 km)
G["agua"] = [p for p in G["agua"] if not (p[1][0] == h("#2f7fb8")).all()]; e = np.arange(-12000, 12001, 1500.0); gx, gz = np.meshgrid(e, e); gp = np.stack([gx, np.full_like(gx, NIVEL), gz], -1)
q0, q1, q2, q3 = (q.reshape(-1, 3) for q in (gp[:-1, :-1], gp[:-1, 1:], gp[1:, 1:], gp[1:, :-1])); poe("mar", np.concatenate([np.stack([q0, q2, q1], 1), np.stack([q0, q3, q2], 1)]), h("#2f7fb8"))

# casario: miolo das quadras, encostas e o interior da Cidade Velha (no mod, terreno vazio)
ocupado = (cls == 7) | (cls == 5) | (cls == 6) | (cls == 4); arvs = cKDTree(A[:, [0, 2]]); T_, U_, C_, K_ = [], [], [], []
MUR = cv2.convexHull(junta("muralha")[:, :, [0, 2]].reshape(-1, 2).astype(np.float32)); laco = PT[2430:4560].astype(np.float32)
def cabe(x, z, a, b, giro, folga_):
    c, s = math.cos(giro), math.sin(giro); u, v = np.meshgrid(np.linspace(-.5, .5, max(3, int(a / 2) + 1)) * (a + folga_), np.linspace(-.5, .5, max(3, int(b / 2) + 1)) * (b + folga_)); px = np.round(x + c * u - s * v - X0).astype(int); pz = np.round(z + s * u + c * v - Z0).astype(int)
    if px.min() < 1 or pz.min() < 1 or px.max() >= W - 1 or pz.max() >= H - 1: return None
    return None if ocupado[pz, px].any() else (px, pz)
PEDRA = [h(c) for c in ("#f0d9ab", "#e8cb96", "#f4e2bf", "#dcbf8c", "#ecd2a0", "#f2dcc0")]; CIDADE = [h(c) for c in ("#f3e6cb", "#ecd7b0", "#f6efe0", "#e3c79a", "#dfd6c8", "#efcfae", "#d9e0e6")]
RUA = math.radians(-23); feitos = {"velha": 0, "quadra": 0, "encosta": 0, "longe": 0}
def casa(x, z, y, a, b, alt_, giro, cor, cam=None):
    t, u, c = caixa(x, z, y - 2.5, a, b, alt_ + 2.5, giro, cor); T_.extend(t); U_.extend(u); C_.extend(c); K_.extend([CAM_G if cam is None else cam] * len(t))
for tipo, passo in (("velha", 11.0), ("quadra", 25.0), ("encosta", 30.0)):
    lim = 1540; e = np.arange(-lim * 1.5, lim * 1.5, passo); c, s = math.cos(RUA), math.sin(RUA)
    for u in e:
        for v in e:
            ru = u + (0 if tipo == "velha" else (abs(v // (passo * 5)) % 2) * passo / 2); x, z = c * ru - s * v, s * ru + c * v
            if abs(x) > lim or abs(z) > lim: continue
            k = cls[int(z - Z0), int(x - X0)]; vel_ = x < -600 and cv2.pointPolygonTest(MUR, (float(x), float(z)), False) > 0 and cv2.pointPolygonTest(laco, (float(x), float(z)), False) > 0
            if (tipo == "velha") != vel_ or (tipo == "quadra" and k != 2) or (tipo == "encosta" and k != 1) or k in (4, 5, 6, 7): continue
            if arv.query((x, z))[0] < (26 if tipo == "velha" else 34): continue
            if tipo != "velha" and (int(u // passo) % 6 == 0 or int(v // passo) % 5 == 0): continue                        # ruas
            if tipo == "velha": a, b, al, gi = rng.uniform(6, 11), rng.uniform(6, 11), rng.choice([4.2, 6.5, 7.5, 9.5]), RUA + .5 * float(ruido(x, z, 90)) + rng.normal(0, .06)
            else: a, b, al, gi = passo * rng.uniform(.6, .92), passo * rng.uniform(.6, .92), rng.choice([10, 13.5, 17, 20.5, 27]) * (1 if tipo == "quadra" else .8), RUA
            x += rng.uniform(-.8, .8); z += rng.uniform(-.8, .8); q = cabe(x, z, a, b, gi, 1.2 if tipo == "velha" else 4)
            if q is None: continue
            ocupado[q[1], q[0]] = True; y = float(alt[q[1], q[0]].min()); cor = (PEDRA if tipo == "velha" else CIDADE)[rng.integers(6)] * rng.uniform(.92, 1.03); casa(x, z, y, a, b, al, gi, np.clip(cor, 0, 255), CAM_V if tipo == "velha" else CAM_G); feitos[tipo] += 1
            if tipo == "velha" and rng.random() < .45: casa(x + rng.uniform(-1, 1), z + rng.uniform(-1, 1), y + al, a * .45, b * .5, 2.6, gi, np.clip(cor * .97, 0, 255), CAM_V)   # puxadinho no terraço
for _ in range(9000):
    r, an = 1500 + 3600 * rng.random() ** 1.5, rng.uniform(0, 2 * math.pi); x, z = r * math.cos(an), r * math.sin(an)
    if (abs(x) < 1560 and abs(z) < 1560) or not terra(x, z) or not terra(x + 60, z + 60): continue
    c, s = math.cos(-RUA), math.sin(-RUA); u, v = c * x - s * z, s * x + c * z; u, v = round(u / 38) * 38, round(v / 38) * 38
    if int(u // 38) % 5 == 0 or int(v // 38) % 4 == 0 or (u, v) in feitos: continue
    feitos[(u, v)] = 1; x, z = c * u + s * v, -s * u + c * v; y = float(relevo(x, z))
    if min(np.hypot(bases[:4, 0] - x, bases[:4, 1] - z)) < 95 or y < NIVEL: continue
    casa(x, z, y - 3, rng.uniform(20, 32), rng.uniform(20, 32), rng.choice([10, 14, 18, 24, 34], p=[.3, .3, .2, .13, .07]) + 3, RUA, CIDADE[rng.integers(6)] * rng.uniform(.9, 1.0)); feitos["longe"] += 1
print("casario feito aqui", {k: v for k, v in feitos.items() if isinstance(k, str)}); T_, U_, C_, K_ = np.array(T_), np.array(U_, float), np.clip(np.array(C_), 0, 255), np.array(K_)
for cam in (CAM_G, CAM_V): poe("cidade", T_[K_ == cam], C_[K_ == cam], U_[K_ == cam], cam)

# ---------------------------------------------------------------- largada: linha quadriculada e as vagas do grid do mod
def faixa(s, d, ls, ld, cor, y=.02):
    """Retângulo pintado no asfalto, no metro s e d metros à direita da linha do carro."""
    i = (np.array([s - ls / 2, s + ls / 2]) / DS) % len(lin); c = [np.array([np.interp(k, np.arange(len(lin) + 1), np.r_[lin[:, j], lin[:1, j]]) for j in (0, 1)]) for k in i]; n_ = dr[int(i.mean() if abs(i[1] - i[0]) < 100 else i[0]) % len(lin)]
    q = np.array([[p[0], 0, p[1]] for p in (c[0] + n_ * (d - ld / 2), c[1] + n_ * (d - ld / 2), c[1] + n_ * (d + ld / 2), c[0] + n_ * (d + ld / 2))]); q[:, 1] = [leito[int(k / 2) % len(leito), int(np.clip(round(dd + MD), 0, 2 * MD))] + y for k, dd in ((i[0], d - ld / 2), (i[1], d - ld / 2), (i[1], d + ld / 2), (i[0], d + ld / 2))]
    poe("linha", np.array([[q[0], q[1], q[2]], [q[0], q[2], q[3]]]), h(cor))
def posicoes(prefixo):
    _, _, _, raiz, _ = kn5.ler(str(MOD / "blocchi.kn5")); out = {}
    def no(q, M):
        if q["tipo"] == 1: M = np.array(q["m"]).reshape(4, 4) @ M
        nm = q["nome"].upper()
        if nm.startswith(prefixo):
            p = M[3, :3] if q["tipo"] == 1 else (np.c_[q["v"][:, :3], np.ones(len(q["v"]))] @ M)[:, :3].mean(0)
            if np.abs(p[[0, 2]]).sum() > 1: out[int("".join(c for c in nm[len(prefixo):] if c.isdigit()) or 0)] = p * F
        for c in q["filhos"]: no(c, M)
    no(raiz, np.eye(4)); return out
vagas = posicoes("AC_START_"); vs = np.array([vagas[k] for k in sorted(vagas)]); vS, vD = sd(vs); print("vagas do grid:", len(vs), "da pole", round(vS[0], 1), "lado", round(vD[0], 1), "à última", round(vS[-1], 1))
S_LARGADA = (vS[0] + 8.0 + 2.8) % VOLTA                                  # a linha fica uma vaga à frente da pole (o nariz do carro para 2,8 m à frente do centro)
for s, d in zip(vS[:22], vD[:22]): faixa(s + 2.9, d, .2, 2.6, "#f6f6f4"); faixa(s + 2.1, d - 1.3, 1.6, .15, "#f6f6f4"); faixa(s + 2.1, d + 1.3, 1.6, .15, "#f6f6f4")
i = int(round(S_LARGADA)) % len(folga); e_, d_ = folga[i]
for a in range(2):
    for k, d in enumerate(np.arange(-e_ + .9, d_ - .9, .5)): faixa(S_LARGADA + (a - .5) * .5, d, .5, .5, "#f6f6f4" if (a + k) % 2 else "#1f2129")

# ---------------------------------------------------------------- curvas e trechos do roteiro (metros da linha gravada)
no_metro = lambda x, z: float(sT[arv.query([x * F, z * F])[1]])
CURVAS = {n_: no_metro(x, z) for n_, x, z in ((1, 880.8, -573.0), (2, 758.1, -885.5), (3, -40.7, -563.8), (4, 23.5, -348.5), (5, -258.3, -191.0), (6, -254, -136), (7, -558.3, 97.5), (8, -636.6, -87.4), (9, -724.0, -115.5), (10, -757.9, -160.4), (11, -808.9, -159.2), (12, -1092.9, -19.7),
          (13, -1112.3, 1.8), (14, -1132.2, 35.3), (15, -1173.3, 426.0), (16, -856.9, 582.8), (17, -762.0, 425.0), (18, -595.5, 259.0), (19, -563.4, 163.8), (20, -535.0, 108.0))}
curvas = [{"nome": f"Curva {k}", "s": round(s, 1), **{a: round(float(np.interp(s, s1, b)), 1) for a, b in (("x", lin[:, 0]), ("y", yid), ("z", lin[:, 1]))}} for k, s in CURVAS.items()]

# ---------------------------------------------------------------- grava
extras = {"curvas": curvas, "largada": {"linha": round(float(S_LARGADA), 1), "pole": round(float(vS[0]), 1)}, "estreito": {"s": round(S_ESTREITO, 1), "largura": round(VAO, 2)}, "torres": extras_torres, "mar": round(NIVEL, 2),
          "bandeiras": bl, "postes": np.round(postes, 2).tolist(), "carros": np.round([[*p[:3], *p[3]] for p in carros], 2).tolist()}
bin_ = bytearray(); man = {"malhas": {}, "volta": float(VOLTA), "ds": float(DS), "md": MD, "fachadas": [f"fachadas/{k:02d}.png" for k in range(len(desenhos))]}; total = 0
def grava(a):
    o = len(bin_); bin_.extend(a.tobytes()); bin_.extend(b"\0" * (-len(bin_) % 4)); return [o, int(a.size)]
for g in ("areia", "verde", "painel", "vidro", "telao", "ponte"): G.setdefault(g, [])          # grupos que os mundos anteriores pedem pelo nome
for g, partes in G.items():
    if not partes: man["malhas"][g] = {"pos": [0, 0], "cor": [0, 0], "ind": [0, 0], "partes": []}; continue
    t = np.concatenate([p[0] for p in partes]).astype(float); c = np.concatenate([p[1] for p in partes]); com_uv = partes[0][2] is not None; uv = np.concatenate([p[2] for p in partes]) if com_uv and all(p[2] is not None for p in partes) else None
    if g == "predio": uv = np.concatenate([p[2] if p[2] is not None else np.full((len(p[0]), 3, 3), -1, "f4") for p in partes])     # camada -1: sem fachada, vale a cor
    a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); k = a > 1e-6; t, c = t[k], c[k]; uv = uv[k] if uv is not None else None; v = t.reshape(-1, 3); cv = np.repeat(c, 3, 0)
    if uv is None: chave = np.c_[np.round(v, 2), cv]
    else: uvv = uv.reshape(-1, 3).astype(float); chave = np.c_[np.round(v, 2), np.round(uvv, 3)] if g in ("predio", "muralha", "recorte", "torres") else np.c_[np.round(v, 2), np.round(uvv, 3), cv]
    _, i0_, inv = np.unique(np.ascontiguousarray(chave.astype("<f4")).view(np.dtype((np.void, chave.shape[1] * 4))).ravel(), return_index=True, return_inverse=True); inv = inv.ravel(); v, cv, ix = v[i0_], np.stack([np.bincount(inv, cv[:, k]) / np.bincount(inv) for k in range(3)], 1).round(), inv.astype("<u4")
    cel = np.floor(t.mean(1)[:, [0, 2]] / (4000 if g in ("longe", "mar") else 260)).astype(int); _, qual = np.unique(cel, axis=0, return_inverse=True); o = np.argsort(qual.ravel(), kind="stable"); ix = ix.reshape(-1, 3)[o]; qo = qual.ravel()[o]; cortes = []
    for k in range(qo.max() + 1):
        a, b = np.searchsorted(qo, [k, k + 1]); pv = v[ix[a:b].ravel()]; ce = (pv.min(0) + pv.max(0)) / 2; cortes.append([int(a * 3), int((b - a) * 3), *[round(float(x), 1) for x in ce], round(float(np.linalg.norm(pv - ce, axis=1).max()) + .5, 1)])
    e = {"pos": grava(v.astype("<f4")), "cor": grava(cv.astype("u1")), "ind": grava(ix.ravel()), "partes": cortes}
    if uv is not None: e["uv"] = grava(uvv[i0_].astype("<f4"))
    if g in ("pista", "zebra", "verde", "linha", "chao", "areia", "muro", "arquibancada", "piso", "muralha"): e["sd"] = grava(np.stack(sd(v), 1).astype("<f4"))
    man["malhas"][g] = e; total += len(ix); print(f"{g:14} {len(ix):8} tri {len(v):8} vért")
for nome, a in (("carro", carro), ("torcida", torcida), ("arvores", A), ("mastros", np.array(mast)), ("tufos", tufos), ("alt", alt[::2, ::2]), ("leito", leito), ("vazio", vazio[::2, ::2]), ("folga", folga), ("eixo", np.c_[eixo, yeixo])): man[nome] = grava(np.asarray(a, "<f4"))
man["grade"] = [X0, Z0, 2, alt[::2, ::2].shape[1], alt[::2, ::2].shape[0]]; man["extras"] = extras
(SAI / "fachadas").mkdir(parents=True, exist_ok=True); CONF.mkdir(parents=True, exist_ok=True)
for k, im in enumerate(desenhos): cv2.imwrite(str(SAI / f"fachadas/{k:02d}.png"), cv2.cvtColor(im, cv2.COLOR_RGBA2BGRA))
(SAI / "circuito.bin").write_bytes(bin_); (SAI / "circuito.json").write_text(json.dumps(man, ensure_ascii=False), encoding="utf-8"); print("triângulos", total, "| MB", round(len(bin_) / 1e6, 1), "| fachadas", len(desenhos))

# ---------------------------------------------------------------- conferência: vista de cima, corredor estreito e perfil de altura
def escreve(im, txt, x, y, tam=.7, cor=(255, 255, 255)): cv2.putText(im, txt, (int(x), int(y)), 0, tam, (0, 0, 0), 5, cv2.LINE_AA); cv2.putText(im, txt, (int(x), int(y)), 0, tam, cor, 2, cv2.LINE_AA)
def planta(x0, z0, x1, z1, E, ordem):
    im = np.full((int((z1 - z0) * E), int((x1 - x0) * E), 3), (84, 173, 185), np.uint8); px = lambda p: (p - [x0, z0]) * E
    for g in ordem:
        for t, c, _ in G.get(g, []):
            m = t.mean(1); k = (m[:, 0] > x0 - 800) & (m[:, 0] < x1 + 800) & (m[:, 2] > z0 - 800) & (m[:, 2] < z1 + 800); t, c = t[k], c[k]; o = np.argsort(t[:, :, 1].max(1)) if g in ("predio", "cidade", "chao", "piso") else np.arange(len(t))
            for q, cor in zip((px(t[o][:, :, [0, 2]]) * 16).astype(np.int32), c[o][:, ::-1].tolist()): cv2.fillConvexPoly(im, q, cor, cv2.LINE_8, 4)
    return im, px
im, px = planta(-1420, -1180, 1220, 760, 1.1, ("chao", "piso", "agua", "pista", "zebra", "linha", "cidade", "predio", "arquibancada", "muralha", "muro", "bandeirinhas")); fundo = np.median(im[-40:, -40:].reshape(-1, 3), 0)
gz, gx = np.mgrid[0:im.shape[0], 0:im.shape[1]]; ag = cls[np.clip((gz / 1.1 - 1180 - Z0).astype(int), 0, H - 1), np.clip((gx / 1.1 - 1420 - X0).astype(int), 0, W - 1)] == 6; im[ag] = (184, 127, 47)
for x, y, z, a, e in A: cv2.circle(im, px(np.array([x, z])).astype(int).tolist(), 5, (70, 145, 80), -1)
cv2.polylines(im, [px(lin).astype(np.int32)], True, (0, 255, 255), 2, cv2.LINE_AA)
for c in curvas: p = px(np.array([c["x"], c["z"]])); cv2.circle(im, p.astype(int).tolist(), 7, (0, 90, 255), -1); escreve(im, f"{c['nome'].split()[1]} ({c['s']:.0f} m)", p[0] + 10, p[1] - 6, .62)
p = px(np.array([np.interp(S_LARGADA, s1, lin[:, 0]), np.interp(S_LARGADA, s1, lin[:, 1])])); escreve(im, f"largada ({S_LARGADA:.0f} m)", p[0] - 60, p[1] + 34); cv2.imwrite(str(CONF / "vista_de_cima.png"), im)
im, px = planta(-800, -210, -590, -40, 9, ("piso", "chao", "pista", "zebra", "linha", "muralha", "muro", "metal")); cv2.polylines(im, [px(lin).astype(np.int32)], True, (0, 255, 255), 2, cv2.LINE_AA)
for s in range(2600, 2860, 20): p = px(np.array([np.interp(s, s1, lin[:, 0]), np.interp(s, s1, lin[:, 1])])); escreve(im, f"{s} m: {folga[s].sum():.1f}" if folga[s].max() < 39 else f"{s} m", *p, .55)
cv2.imwrite(str(CONF / "corredor_curvas_8_a_10.png"), im)
VX = 8; LW, LH = 2600, 900; pf = np.full((LH, LW, 3), 255, np.uint8); ex = (LW - 160) / VOLTA; X = lambda s: 110 + s * ex; Y = lambda y: 620 - y * ex * VX
for y in range(0, 41, 10): cv2.line(pf, (110, int(Y(y))), (LW - 50, int(Y(y))), (225, 225, 225), 1); cv2.putText(pf, f"{y} m", (20, int(Y(y)) + 6), 0, .6, (110, 110, 110), 1, cv2.LINE_AA)
for s in range(0, 6000, 500): cv2.putText(pf, str(s), (int(X(s)) - 20, int(Y(0)) + 34), 0, .55, (110, 110, 110), 1, cv2.LINE_AA)
solo = np.stack([X(s1[sl]), Y(leito[:, MD])], 1).astype(np.int32); cv2.fillPoly(pf, [np.r_[solo, [[LW - 50, int(Y(0))], [110, int(Y(0))]]]], (150, 200, 140)); cv2.polylines(pf, [solo], False, (70, 60, 50), 3, cv2.LINE_AA); ultimo = [-999] * 6
for c in curvas:
    x = X(c["s"]); fila = next((k for k in range(6) if x - ultimo[k] > 120), 5); ultimo[fila] = x; y = 36 + fila * 34; cv2.line(pf, (int(x), y + 6), (int(x), int(Y(c["y"]))), (0, 120, 230), 1, cv2.LINE_AA); cv2.putText(pf, f"C{c['nome'].split()[1]} {c['s']:.0f}m", (int(x) - 8, y), 0, .5, (30, 30, 30), 1, cv2.LINE_AA)
cv2.polylines(pf, [np.stack([X(s1), 790 - yid * ex], 1).astype(np.int32)], False, (70, 60, 50), 2, cv2.LINE_AA); cv2.putText(pf, f"altura x{VX} em cima; escala real (1:1) embaixo. Linha {VOLTA:.0f} m, desnivel {np.ptp(leito[:, MD]):.1f} m", (110, 860), 0, .7, (60, 60, 60), 1, cv2.LINE_AA); cv2.imwrite(str(CONF / "perfil_de_altura.png"), pf)

# medidas para o PISTA.md
print("\nMEDIDAS | largada", round(S_LARGADA, 1), "| estreito", round(S_ESTREITO, 1)); print("curvas", {c["nome"][6:]: (c["s"], c["y"]) for c in curvas})
ls = s_de_final = arv.query(eixo)[1]; ds_c = compr(eixo) / len(eixo); print("eixo final", round(compr(eixo), 1), "m")
for a, b in ((0, 220), (230, 550), (600, 1400), (1450, 1640), (1700, 1960), (2060, 2400), (2470, 2620), (2640, 2720), (2720, 2800), (2820, 3150), (3250, 3600), (3680, 3900), (4050, 5400), (5500, 5940)): k = (ls >= a) & (ls < b); w = LARG_FINAL[k]; w = w[np.isfinite(w)]; print(f"  {a}-{b} m: largura entre muros mín {w.min():.1f} mediana {np.median(w):.1f} | altura {np.interp(a, s1, yid):.1f} a {np.interp(b, s1, yid):.1f}")
k = (ls > 2640) & (ls < 2720); print("  corredor de menos de 9 m:", int((LARG_FINAL[k] < 9).sum()), "m"); print("  linha a menos de 1,6 m do muro:", int((folga.min(1) < 1.6).sum()), "m; menor", round(float(folga.min()), 2))
