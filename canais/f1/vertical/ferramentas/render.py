"""Vertical do F1: quadros de conferência, prévias e render em blocos. Um vídeo por pasta em src/videos/<video>.
  python render.py <video> quadros 1.5 7 12.3 [--am 6] [--escala 0.35] [--nome x]   folha de contato em dados/videos/<video>/conferencia/
  python render.py <video> trecho 12.9 17.2 [--am 4]                                 prévia em movimento (sem áudio)
  python render.py <video> filme [--am 10] [--de 0 --ate 999]                        blocos que faltam -> blocos/
  python render.py <video> final                                                     junta os blocos e mixa -> <video>_final.mp4
"""
import argparse, json, math, os, subprocess, sys, tempfile
from pathlib import Path
AQUI = Path(__file__).resolve().parent; V = AQUI.parent
if len(sys.argv) < 3: sys.exit(__doc__)
# A Oficina guarda o vídeo na pasta do card e diz onde por estas variáveis.
VIDEO = sys.argv.pop(1); SRC = Path(os.environ.get("OFICINA_CODIGO") or V / "src/videos" / VIDEO); SAI = Path(os.environ.get("OFICINA_DADOS") or V / "dados/videos" / VIDEO)
CFG = json.loads((SRC / "video.json").read_text(encoding="utf-8")); FPS, DUR, BLOCO = 60, CFG["duracao"], CFG.get("bloco", 5.0)
a = argparse.ArgumentParser(); a.add_argument("modo"); a.add_argument("t", nargs="*", type=float); a.add_argument("--am", type=int, default=None); a.add_argument("--escala", type=float, default=0.35)
a.add_argument("--nome", default="folha"); a.add_argument("--col", type=int, default=6); a.add_argument("--medir", action="store_true"); a.add_argument("--auditar", action="store_true"); a.add_argument("--provas", action="store_true"); a.add_argument("--de", type=float, default=0); a.add_argument("--ate", type=float, default=999); o = a.parse_args()
def node(script, pedido):
    with tempfile.TemporaryDirectory() as t:
        p = Path(t); (p / "props.json").write_text(json.dumps({"amostras": o.am or {"quadros": 6, "trecho": 4}.get(o.modo, 10), "medir": o.medir, "auditar": o.auditar, "provas": o.provas}))
        pedido |= {"composicao": CFG.get("composicao", "Filme"), "props": str(p / "props.json"), "publicDir": str(SAI / "public"), "entrada": str(SRC / "index.ts")}
        (p / "pedido.json").write_text(json.dumps(pedido)); return subprocess.run(["node", str(AQUI / script), str(p / "pedido.json")], cwd=V).returncode
if o.modo == "final":
    d = SAI / "blocos"; n = math.ceil(round(DUR * FPS) / round(BLOCO * FPS)); partes = [d / f"b{k:02d}.mp4" for k in range(n)]
    falta = [x.name for x in partes if not x.exists()]
    if falta: sys.exit(f"faltam blocos (rode 'filme'): {', '.join(falta)}")
    lista = d / "lista.txt"; lista.write_text("".join(f"file '{x.name}'\n" for x in partes), encoding="utf-8")
    mudo = SAI / "mudo.mp4"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista), "-c", "copy", str(mudo)], check=True)
    c = subprocess.run([sys.executable, str(SRC / "som.py"), "mixar", str(mudo), str(SAI / f"{VIDEO}_final.mp4")]).returncode; mudo.unlink(missing_ok=True); sys.exit(c)
if o.modo == "quadros":
    from PIL import Image, ImageDraw
    d = SAI / "conferencia"; d.mkdir(parents=True, exist_ok=True); arqs = [d / f"{o.nome}_{x:07.2f}.jpg" for x in o.t]
    c = node("folha.mjs" if CFG.get("lista") else "quadros.mjs", {"escala": o.escala, "quadros": [{"q": round(x * FPS), "saida": str(f)} for x, f in zip(o.t, arqs)]})
    ims = [(x, Image.open(f)) for x, f in zip(o.t, arqs) if f.exists()]
    if ims:
        w, h = ims[0][1].size; col = min(o.col, len(ims)); folha = Image.new("RGB", (w * col, h * math.ceil(len(ims) / col)))
        for i, (x, im) in enumerate(ims): ImageDraw.Draw(im).text((8, 8), f"{x:.2f}", fill="yellow", stroke_width=2, stroke_fill="black", font_size=22); folha.paste(im, (i % col * w, i // col * h))
        folha.save(d / f"{o.nome}.jpg", quality=88)
    for f in arqs: f.unlink(missing_ok=True)
    sys.exit(c)
if o.modo == "trecho":
    s = SAI / "conferencia" / f"{o.nome}.mp4"; s.parent.mkdir(parents=True, exist_ok=True); i, f = round(o.t[0] * FPS), round(o.t[1] * FPS)
    sys.exit(node("render_blocos.mjs", {"concorrencia": 1, "blocos": [{"inicio": i, "fim": f, "saida": str(s)}]}))
if o.modo == "filme":
    d = SAI / "blocos"; d.mkdir(parents=True, exist_ok=True); n = round(DUR * FPS); b = []
    for k, i in enumerate(range(0, n, round(BLOCO * FPS))):
        s = d / f"b{k:02d}.mp4"
        if not s.exists() and i / FPS + BLOCO > o.de and i / FPS < o.ate: b.append({"inicio": i, "fim": min(n, i + round(BLOCO * FPS)) - 1, "saida": str(s.with_suffix(".tmp.mp4"))})
    for x in b:  # um pedido por vez: bloco pronto fica pronto mesmo se parar no meio
        if node("render_blocos.mjs", {"concorrencia": 1, "blocos": [x]}): sys.exit(1)
        Path(x["saida"]).replace(x["saida"].replace(".tmp.mp4", ".mp4"))
