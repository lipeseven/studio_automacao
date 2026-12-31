"""Ficha de um mod de pista do Assetto Corsa, para quem escreve o preparar_<pista>.py sem poder abrir os .kn5.
Uso: python ficha_do_mod.py <pasta do mod> <pasta de saída>
Saída: ficha.md (arquivos, linha ideal, pontos AC_, materiais com textura, cor, tamanho e distância da pista), texturas_NN.jpg (as
texturas dos materiais, com o nome) e vista.jpg (o mod visto de cima, com a linha ideal). Textura só é lida quando usada."""
import io, mmap, struct, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))
from kn5_para_glb import L as Leitor

MOD, SAI = Path(sys.argv[1]), Path(sys.argv[2]); SAI.mkdir(parents=True, exist_ok=True)
md = ["# Ficha do mod", "", "Caminhos relativos à pasta do mod. Metros; x e z no chão, y para cima.", ""]
arqs = sorted(p for p in MOD.rglob("*") if p.is_file())
md += ["## Arquivos", *[f"- {p.relative_to(MOD).as_posix()} ({p.stat().st_size / 1e6:.2f} MB)" for p in arqs if p.suffix.lower() in (".kn5", ".ai", ".ini", ".json", ".csv", ".pkl")][:120], ""]

def linha(p):
    d = p.read_bytes(); n = struct.unpack("<4i", d[:16])[1]; L = np.frombuffer(d[16:16 + n * 20], "<f4").reshape(n, 5)[:, :3].astype(float)
    v = np.frombuffer(d[20 + n * 20:20 + n * 20 + n * 72], "<f4").reshape(-1, 18)[:, 0] if len(d) >= 20 + n * 92 else np.zeros(1)
    return L, v
linhas = []
md.append("## Linhas do carro (.ai)")
for p in [p for p in arqs if p.name.lower() in ("fast_lane.ai", "ideal_line.ai")]:
    try:
        L, v = linha(p); x, z = L[:, 0], L[:, 2]; fecha = np.hypot(x[0] - x[-1], z[0] - z[-1]); volta = np.hypot(np.diff(x), np.diff(z)).sum() + fecha
        area = (x * np.roll(z, -1) - np.roll(x, -1) * z).sum() / 2; linhas.append((volta, L))
        md.append(f"- {p.relative_to(MOD).as_posix()}: {len(L)} pontos, volta {volta:.0f} m, vão entre o fim e o começo {fecha:.1f} m, sentido {'horário' if area > 0 else 'anti-horário'}, x {x.min():.0f} a {x.max():.0f}, y {L[:, 1].min():.1f} a {L[:, 1].max():.1f}, z {z.min():.0f} a {z.max():.0f}, começa em ({x[0]:.1f}, {z[0]:.1f}), velocidade no arquivo {v.min():.1f} a {v.max():.1f} m/s{' (constante: calcular pela curva)' if np.ptp(v) < 1 else ''}")
    except Exception as e: md.append(f"- {p.relative_to(MOD).as_posix()}: não deu para ler ({e})")
if not linhas: sys.exit("o mod não tem uma linha do carro que se consiga ler (ai/fast_lane.ai)")
PT = max(linhas, key=lambda a: a[0])[1][:, [0, 2]]; arv = cKDTree(PT)

def imagem(b):
    if b[:4] == b"DDS " and b[84:88] == b"DX10" and (f := struct.unpack_from("<I", b, 128)[0]) in (72, 75, 78, 99): b = b[:128] + struct.pack("<I", f - 1) + b[132:]
    return Image.open(io.BytesIO(b)).convert("RGBA")
def ler(p):
    """Materiais, malhas e texturas, sem carregar o arquivo inteiro."""
    with open(p, "rb") as fh:
        r = Leitor(mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ))
        if r.raw(6) != b"sc6969": raise ValueError("não é um .kn5 aberto (o mod pode estar protegido)")
        v = r.u(); tex, mats, ms, pontos = {}, [], [], []
        if v > 5: r.u()
        for _ in range(r.u()): r.u(); q = r.s_(); k = r.u(); tex[q] = (r.p, k); r.p += k
        for _ in range(r.u()):
            q, sh = r.s_(), r.s_(); mistura, teste = r.by(), r.by()
            if v > 4: r.u()
            for _ in range(r.u()): r.s_(); r.f(10)
            t = {}
            for _ in range(r.u()): a = r.s_(); r.u(); t[a] = r.s_()
            mats.append((q, sh, t.get("txDiffuse"), bool(mistura or teste)))
        def no(M):
            t = r.u(); q = r.s_(); nf = r.u(); r.by()
            if t == 1: M = np.array(r.f(16)).reshape(4, 4) @ M
            else:
                r.raw(3)
                if t == 3: [(r.s_(), r.f(16)) for _ in range(r.u())]
                passo = 44 if t == 2 else 76; nv = r.u(); V = np.frombuffer(r.raw(nv * passo), "<f4").reshape(nv, passo // 4); ni = r.u(); I = np.frombuffer(r.raw(ni * 2), "<u2").reshape(-1, 3).astype(int); m = r.u(); r.u()
                if t == 2: r.f(6); r.by()
                else: r.f(2)
                if len(I): ms.append((q, m, (np.c_[V[:, :3], np.ones(nv)] @ M)[:, :3], I))
            if q.startswith("AC_"): pontos.append((q, M[3, :3]))
            for _ in range(nf): no(M)
        no(np.eye(4)); amostra = {}
        for t in {mats[m][2] for _, m, *_ in ms if mats[m][2] in tex}:
            a, k = tex[t]
            try: amostra[t] = imagem(r.b[a:a + k]).resize((128, 128), Image.BOX)
            except Exception: pass
    return mats, ms, amostra, pontos

lo, hi = PT.min(0) - 250, PT.max(0) + 250; esc = min(1.0, 2200 / max(hi - lo)); vista = np.zeros((int((hi - lo)[1] * esc) + 1, int((hi - lo)[0] * esc) + 1, 3), np.uint8)
folha, lidos, desenho = [], 0, []
for p in [p for p in arqs if p.suffix.lower() == ".kn5"]:
    nome = p.relative_to(MOD).as_posix()
    try: mats, ms, amostra, pontos = ler(p)
    except Exception as e: md += [f"## {nome}", f"Não deu para ler: {e}", ""]; continue
    lidos += 1; md += [f"## {nome}", f"{len(ms)} malhas, {sum(len(i) for *_, i in ms)} triângulos."]
    pontos = sorted({q: (q, c) for q, c in pontos if not q.startswith(("AC_CREW", "AC_POBJECT"))}.values(), key=lambda a: not a[0].startswith("AC_TIME"))
    if pontos: md.append("Pontos: " + "; ".join(f"{q} ({c[0]:.1f}, {c[1]:.1f}, {c[2]:.1f})" for q, c in pontos[:40]))
    md += ["", "| material | shader | textura | cor média | alfa | triângulos | área m² | virado p/ cima | y | distância da linha (mín/mediana) | malhas (exemplos) |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    porMat = {}
    for q, m, v, i in ms: porMat.setdefault(m, []).append((q, v[i]))
    for m, partes in sorted(porMat.items(), key=lambda a: -sum(len(t) for _, t in a[1])):
        q, sh, tx, alfa = mats[m]; t = np.concatenate([t for _, t in partes]); nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); a = np.linalg.norm(nn, axis=1) / 2; cima = np.abs(nn[:, 1]) / 2 > .7 * a
        am = amostra.get(tx); cor, mal = "", ""
        rgb = np.array([150, 150, 150])
        if am is not None:
            A = np.asarray(am, float); peso = A[..., 3:] + 1e-3; rgb = (A[..., :3] * peso).sum((0, 1)) / peso.sum(); cor = "#%02x%02x%02x" % tuple(int(x) for x in rgb); mal = f"{A[..., 3].mean() / 255:.2f}"; folha.append((f"{q} | {tx}", am))
        c = t.mean(1)[:, [0, 2]]; d = arv.query(c[:: max(1, len(c) // 4000)])[0]; nomes = list(dict.fromkeys(n for n, _ in partes))
        md.append(f"| {q} | {sh} | {tx or ''} | {cor} | {'recorte' if alfa else 'não'} {mal} | {len(t)} | {a.sum():.0f} | {a[cima].sum() / (a.sum() + 1e-9):.0%} | {t[..., 1].min():.1f} a {t[..., 1].max():.1f} | {d.min():.0f} / {np.median(d):.0f} | {', '.join(nomes[:4])}{f' (+{len(nomes) - 4})' if len(nomes) > 4 else ''} |")
        k = cima & (a > .05); desenho.append((float(np.median(t[..., 1])), ((t[k][..., [0, 2]] - lo) * esc * 16).astype(np.int32), tuple(int(x) for x in rgb[::-1])))
    md.append("")
if not lidos: sys.exit("nenhum .kn5 do mod pôde ser lido: o mod parece protegido. É preciso outro mod desta pista")
for _, tri, cor in sorted(desenho, key=lambda a: a[0]):
    for t in tri: cv2.fillConvexPoly(vista, t, cor, cv2.LINE_8, 4)
cv2.polylines(vista, [((PT - lo) * esc).astype(np.int32)], True, (0, 255, 255), 2)
cv2.imwrite(str(SAI / "vista.jpg"), vista)
unicos = list(dict(folha).items())
for k in range(0, min(len(unicos), 240), 40):
    im = Image.new("RGB", (8 * 200, 5 * 190), "#202020"); dr = ImageDraw.Draw(im)
    for j, (n, a) in enumerate(unicos[k:k + 40]):
        x, y = j % 8 * 200, j // 8 * 190; im.paste(a.resize((150, 150)).convert("RGB"), (x + 4, y + 4)); dr.text((x + 4, y + 156), n.split(" | ")[0][:30], fill="white"); dr.text((x + 4, y + 170), n.split(" | ")[1][:30], fill="#aaaaaa")
    im.save(SAI / f"texturas_{k // 40 + 1:02d}.jpg", quality=85)
(SAI / "ficha.md").write_text("\n".join(md), encoding="utf-8"); print(lidos, "arquivos .kn5 lidos,", len(unicos), "texturas")
