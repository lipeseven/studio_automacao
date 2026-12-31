"""Confere uma pista preparada (circuito.bin, circuito.json, contorno.json) e completa o que as pistas antigas não tinham.
Uso: python conferir_pista.py <pasta da pista> <comprimento oficial em metros, 0 = não sei> [--completar]
--completar (antes do contorno.py): acrescenta telemetria e marchas calculadas pela velocidade da linha, o metro/lado das malhas de chão
e os grupos vazios que o vídeo-base espera. Sem ele: confere tudo e faz planta.png se não houver. Cada problema sai numa linha "ERRO ..."; a última linha é um JSON com o resumo."""
import json, sys
from pathlib import Path
import cv2, numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
P, OFICIAL = Path(sys.argv[1]), float(sys.argv[2]); erros = []
GRUPOS = ("predio", "metal", "pista", "piso", "painel", "ponte", "verde", "zebra", "chao", "arquibancada", "linha", "areia", "muro", "terra", "agua", "luz")
CHAO = ("pista", "zebra", "verde", "linha", "piso", "chao", "areia", "muro", "arquibancada"); ESSENCIAIS = ("pista", "zebra", "linha", "chao")
def fim():
    for e in erros: print("ERRO", e)
    sys.exit(1 if erros else 0)
for n in ("circuito.bin", "circuito.json"):
    if not (P / n).is_file() or not (P / n).stat().st_size: erros.append(f"faltou {n} na pasta de saída")
if erros: fim()
m = json.loads((P / "circuito.json").read_text(encoding="utf-8")); buf = bytearray((P / "circuito.bin").read_bytes())
for k in ("malhas", "volta", "ds", "md", "grade", "carro", "torcida", "arvores", "mastros", "tufos", "alt", "leito", "vazio"):
    if k not in m: erros.append(f"circuito.json sem o campo {k}")
if erros: fim()
le = lambda r, t: np.frombuffer(bytes(buf[r[0]:r[0] + r[1] * np.dtype(t).itemsize]), t)
refs = [(k, m[k], 4) for k in ("carro", "torcida", "arvores", "mastros", "tufos", "alt", "leito", "vazio")] + [(f"{g}.{c}", e[c], 1 if c == "cor" else 4) for g, e in m["malhas"].items() for c in ("pos", "cor", "ind", "sd") if c in e]
for nome, (o, n), b in refs:
    if o < 0 or o % b or o + n * b > len(buf): erros.append(f"{nome} aponta para fora do circuito.bin")
if erros: fim()
VOLTA, DS, MD = float(m["volta"]), float(m["ds"]), int(m["md"]); C = le(m["carro"], "<f4")
if len(C) % 7 or len(C) < 700: erros.append("carro precisa de 7 números por ponto da volta (x, y, z, tx, tz, curva, velocidade)"); fim()
C = C.reshape(-1, 7).astype(float); n = len(C); lin = C[:, [0, 2]]

if "--completar" in sys.argv:
    def grava(a): o = len(buf); buf.extend(a.tobytes()); buf.extend(b"\0" * (-len(buf) % 4)); return [o, int(a.size)]
    novo = []; arv = cKDTree(lin); tg = C[:, 3:5] / np.linalg.norm(C[:, 3:5], axis=1)[:, None]
    for g in CHAO:
        e = m["malhas"].get(g)
        if not e or "sd" in e: continue
        v = le(e["pos"], "<f4").reshape(-1, 3); i = arv.query(v[:, [0, 2]])[1]; q = v[:, [0, 2]] - lin[i]
        e["sd"] = grava(np.stack([i * DS + (q * tg[i]).sum(1), q[:, 1] * tg[i][:, 0] - q[:, 0] * tg[i][:, 1]], 1).astype("<f4")); novo.append(f"{g}.sd")
    for g in GRUPOS:
        if g in m["malhas"] or g in ESSENCIAIS: continue
        e = {"pos": grava((np.zeros((3, 3)) + [0, -200, 0]).astype("<f4")), "cor": grava(np.zeros(9, "u1")), "ind": grava(np.arange(3, dtype="<u4")), "partes": [[0, 3, 0.0, -200.0, 0.0, 0.5]]}
        if g in CHAO: e["sd"] = grava(np.zeros(6, "<f4"))
        m["malhas"][g] = e; novo.append(g)
    if "telemetria" not in m or "marchas" not in m:
        # como em preparar_hungaroring.py: acelerador e freio pela aceleração, marcha e rpm pelas relações do carro de Monza
        vel = C[:, 6]; R = np.array([110.4, 89.7, 73.4, 59.0, 50.5, 44.7, 38.8, 34.5]); acel = gaussian_filter1d((np.roll(vel, -1) ** 2 - np.roll(vel, 1) ** 2) / (4 * DS), 6, mode="wrap") + vel ** 2 * .0011
        gas = gaussian_filter1d(np.clip(.35 + acel / 8, 0, 1) * (acel > -2.5), 5, mode="wrap"); pe = gaussian_filter1d(np.clip((-acel - 2.5) / 9, 0, 1), 5, mode="wrap"); g = 8; mar = np.zeros(n, int)
        for _ in range(2):
            for i in range(n):
                x = vel[i] * 3.6
                if g < 8 and x * R[g - 1] > 11600: g += 1
                elif g > 1 and x * R[g - 2] < 10700: g -= 1
                mar[i] = g
        rpm = vel * 3.6 * R[mar - 1]; COMP = n * DS; sg = np.arange(n) * DS; m1 = np.arange(0, COMP, 1.0); na = lambda a, c: [round(float(x), c) for x in np.interp(m1, np.r_[sg, COMP], np.r_[a, a[:1]])]
        m["telemetria"] = {"passo": 1.0, "volta": COMP, "origem": "calculada pela velocidade da linha", "velocidade": na(vel, 3), "acelerador": na(gas, 3), "freio": na(pe, 3), "rpm": [int(x) for x in na(rpm, 0)], "trocas": [[round(float(sg[i]), 2), int(mar[i - 1]), int(mar[i])] for i in range(n) if mar[i] != mar[i - 1]], "marcha0": int(mar[-1])}
        m["marchas"] = [int(mar[min(n - 1, int(x / DS))]) for x in np.arange(0, COMP, 5.0)]; m["passo_marcha"] = 5.0; novo.append("telemetria")
    if novo: (P / "circuito.bin").write_bytes(bytes(buf)); (P / "circuito.json").write_text(json.dumps(m), encoding="utf-8")
    print("completado:", ", ".join(novo) or "nada"); sys.exit(0)

# ---------------------------------------------------------------- volta
seg = np.hypot(*(np.roll(lin, -1, 0) - lin).T); medida = seg.sum()
if not np.isfinite(C).all(): erros.append("a linha do carro tem número inválido")
if abs(medida - VOLTA) > .02 * VOLTA: erros.append(f"volta diz {VOLTA:.0f} m, mas a linha do carro mede {medida:.0f} m")
if seg.max() > 4 * DS + .5: erros.append(f"a volta não fecha: há um salto de {seg.max():.1f} m na linha do carro, no metro {seg.argmax() * DS:.0f}")
if OFICIAL and abs(medida - OFICIAL) > .05 * OFICIAL: erros.append(f"a volta tem {medida:.0f} m e a oficial tem {OFICIAL:.0f} m: confira se a linha é a do traçado da Fórmula 1")
if not OFICIAL and not 2500 < medida < 8000: erros.append(f"volta de {medida:.0f} m: comprimento implausível")
v = C[:, 6] * 3.6
if not (25 < v.min() < 200 and 200 < v.max() < 400): erros.append(f"velocidade de {v.min():.0f} a {v.max():.0f} km/h: implausível (o campo é em m/s)")
if len(m.get("telemetria", {}).get("velocidade", [])) < medida * .9 or not m.get("marchas"): erros.append("falta a telemetria ou as marchas")
# ---------------------------------------------------------------- malhas
for g in GRUPOS:
    e = m["malhas"].get(g)
    if not e: erros.append(f"falta o grupo de malha {g} (vazio, se a pista não tiver)"); continue
    pos, ind = le(e["pos"], "<f4"), le(e["ind"], "<u4")
    if not np.isfinite(pos).all(): erros.append(f"{g} tem vértice inválido")
    if len(ind) % 3 or len(ind) and ind.max() >= len(pos) // 3: erros.append(f"{g} tem triângulo sem vértice")
    if e["cor"][1] != e["pos"][1]: erros.append(f"{g}: uma cor por vértice (3 bytes)")
    if g in CHAO and "sd" not in e: erros.append(f"{g} sem sd (metro da volta e lado)")
    if g in ESSENCIAIS and len(ind) < 300: erros.append(f"{g} quase vazio ({len(ind) // 3} triângulos): confira os nomes de material dele")
    if sum(p[1] for p in e.get("partes", [])) != len(ind): erros.append(f"{g}: as partes não somam a malha inteira")
nd = 2 * MD + 1; T = le(m["leito"], "<f4")
if len(T) % nd or abs(len(T) / nd - n / 2) > 1.5: erros.append(f"leito precisa de uma fileira de {nd} alturas a cada {2 * DS:.2f} m")
else:
    d = np.abs(T.reshape(-1, nd)[:, MD] - C[::2, 1][:len(T) // nd])
    if not np.isfinite(T).all() or np.median(d) > 1 or (d > 3).mean() > .02: erros.append(f"o piso está longe da linha do carro (mediana {np.median(d):.2f} m): a pista não foi achada embaixo dela")
if len(m["grade"]) != 5 or m["grade"][3] * m["grade"][4] != m["alt"][1] or m["alt"][1] != m["vazio"][1]: erros.append("grade, alt e vazio não combinam")
for k, c in (("torcida", 5), ("arvores", 5), ("mastros", 5), ("tufos", 3)):
    if m[k][1] % c: erros.append(f"{k} precisa de {c} números por item")
# ---------------------------------------------------------------- contorno
largura = 0.0
try: B = json.loads((P / "contorno.json").read_text(encoding="utf-8")); E = np.array(B["bordas"], float)
except (OSError, ValueError, KeyError): erros.append("faltou o contorno do asfalto (contorno.json)")
else:
    larg = E[:, 1] - E[:, 0]; largura = float(np.median(larg)); pulo = np.abs(np.roll(E, -1, 0) - E).max(1)
    if abs(len(E) * B["passo"] - VOLTA) > B["passo"] or pulo[-1] > 4: erros.append("o contorno do asfalto não fecha a volta")
    if not 7 < largura < 25 or larg.min() < 3 or (E[:, 0] > 0).mean() > .03 or (E[:, 1] < 0).mean() > .03: erros.append(f"contorno do asfalto implausível (largura típica {largura:.1f} m, mínima {larg.min():.1f} m)")
# ---------------------------------------------------------------- planta
if not erros and not (P / "planta.png").is_file():
    lo = lin.min(0) - 200; W, H = (np.ptp(lin, 0) + 400).astype(int); im = np.zeros((H, W, 3), np.uint8)
    for g in ("terra", "chao", "areia", "piso", "verde", "pista", "zebra", "linha", "arquibancada", "predio"):
        e = m["malhas"][g]; p, c = le(e["pos"], "<f4").reshape(-1, 3), le(e["cor"], "u1").reshape(-1, 3); i = le(e["ind"], "<u4").reshape(-1, 3); t = ((p[i][..., [0, 2]] - lo) * 16).astype(np.int32)
        for a, k in zip(t, c[i[:, 0]]): cv2.fillConvexPoly(im, a, tuple(int(x) for x in k[::-1]), cv2.LINE_8, 4)
    cv2.polylines(im, [(lin - lo).astype(np.int32)], True, (0, 255, 255), 2)
    for s in range(0, int(VOLTA), 250): cv2.putText(im, str(s), tuple(int(w) for w in lin[min(n - 1, int(s / DS))] - lo + [14, 0]), 0, .7, (255, 255, 255), 2)
    cv2.imwrite(str(P / "planta.png"), im)
print(json.dumps({"volta": round(medida), "largura": round(largura, 1), "kmh": [round(v.min()), round(v.max())]})); fim()
