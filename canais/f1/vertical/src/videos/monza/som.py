"""Trilha e mixagem do vídeo de Monza: python som.py mixar <video mudo> <saida.mp4>
Só gravações do banco (sfx/banco) e a música do canal; nada é gerado aqui, e não há som de motor. A voz fica na frente e o
resultado sai em -14 LUFS, com pico real de até -1 dBTP. `python som.py gerar` existe só para o roteiro de comandos: não faz nada."""
import json, os, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
if len(sys.argv) < 2 or sys.argv[1] != "mixar": print("nada a gerar: os sons vêm do banco"); sys.exit()
AQUI = Path(__file__).resolve().parent; V = Path(os.environ.get("OFICINA_VERTICAL") or AQUI.parents[2]); SAI = Path(os.environ.get("OFICINA_DADOS") or V / "dados/videos" / AQUI.name); AUD = SAI / "audio"; AUD.mkdir(parents=True, exist_ok=True)
KIT = V / "sfx/banco"; SR = 48000; DUR = json.loads((AQUI / "video.json").read_text(encoding="utf-8"))["duracao"]
def le(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
rms = lambda a: np.sqrt((a ** 2).mean() + 1e-12)
db = lambda x: 10 ** (x / 20)
N = int(DUR * SR); T = np.arange(N) / SR; voz = le(SAI / "public/voz.wav"); voz = np.pad(voz, ((0, max(0, N - len(voz))), (0, 0)))[:N]; efeitos = np.zeros((N, 2), np.float32)
curva = lambda pts: np.interp(T, *zip(*pts))[:, None].astype(np.float32)
def laco(a, n, cf=1.2):
    c = int(cf * SR); k = np.linspace(0, np.pi / 2, c)[:, None]; s = a.copy()
    while len(s) < n: s = np.concatenate([s[:-c], s[-c:] * np.cos(k) + a[:c] * np.sin(k), a[c:]])
    return s[:n]
def toca(nome, t, nivel, dur=None, ent=0.02, sai=0.3, pico=False, de=0.0, ritmo=1.0):
    """`nivel` = RMS em dBFS; com `pico`, o ponto mais forte do som cai em `t`; `ritmo` < 1 = mais lento e grave (câmera lenta)."""
    a = le(KIT / f"{re.sub(r'_fs.*', '', nome)}/{nome}.wav")[int(de * SR):]
    if ritmo != 1: x = np.arange(0, len(a) - 1, ritmo); a = np.stack([np.interp(x, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1).astype(np.float32)
    a = a[: int(dur * SR)] if dur else a
    if pico: e = np.convolve((a ** 2).mean(1), np.ones(SR // 10) / (SR // 10), "same"); t -= e.argmax() / SR
    a = a * (db(nivel) / rms(a)); n = len(a); a[: int(ent * SR)] *= np.linspace(0, 1, int(ent * SR))[:, None]; q = min(n, int(sai * SR)); a[n - q:] *= np.linspace(1, 0, q)[:, None]
    i = int(t * SR)
    if i < 0: a = a[-i:]; i = 0
    m = min(len(a), N - i); efeitos[i:i + m] += a[:m]
def cama(nome, pts):
    """Ambiente contínuo com o nível (RMS em dBFS) desenhado por pontos."""
    global efeitos; a = laco(le(KIT / f"{re.sub(r'_fs.*', '', nome)}/{nome}.wav"), N); efeitos += a / rms(a) * db(curva([(0, -90), *pts, (DUR, -90)]))
liga = lambda a, b, nv, e=0.25: [(a - e, -90), (a, nv), (b, nv), (b + e, -90)]

# cortes para outro mundo: sopro grave com o ponto forte no corte
G = ("whoosh_grave_fs648540", "whoosh_grave_fs648537", "whoosh_grave_fs706679", "whoosh_grave_fs648541", "whoosh_grave_fs234547", "whoosh_grave_fs877977")
for i, (t, nv) in enumerate(((3.66, -37), (10.48, -37), (53.56, -38), (22.92, -36), (33.98, -37), (43.92, -38), (48.68, -36), (62.88, -38), (103.74, -36), (114.04, -36), (118.70, -39), (143.04, -36), (158.16, -37), (166.2, -36))): toca(G[i % 6], t, nv, pico=True)
# carros que passam pela câmera e cortes curtos: sopro leve, nunca motor
C = ("whoosh_fs460475", "whoosh_fs855716", "whoosh_fs461014", "whoosh_fs460471", "whoosh_fs812685", "whoosh_fs460476")
for i, t in enumerate((5.30, 8.10, 14.00, 16.68, 25.4, 32.94, 37.60, 39.96, 55.78, 58.24, 60.14, 64.18, 67.32, 71.72, 74.44, 77.02, 78.50, 79.96, 82.22, 100.18, 101.9, 106.48, 112.42, 122.50, 125.24, 128.78, 132.08, 134.34, 136.64, 139.20, 144.9, 152.9, 155.22, 156.72, 161.12)): toca(C[i % 6], t, -41, dur=1.2, pico=True)
# freadas: pneu cantando de leve, no instante em que o carro freia
for n, t, nv, d in (("pneu_fs82321", 15.64, -42, 1.2), ("pneu_fs481668", 60.95, -44, 1.2), ("pneu_fs104026", 67.35, -42, 1.3), ("pneu_fs82321", 141.02, -42, 1.0)): toca(n, t, nv, dur=d, ent=0.08, sai=0.5)
# a volta a 1922 e o fecho das datas
toca("whoosh_grave_fs796938", 21.9, -38, pico=True); toca("riser_fs148930", 21.25, -44, pico=True)
for t, nv in ((1.06, -36), (21.32, -34), (36.22, -35), (45.66, -36), (50.26, -36)): toca("boom_fs449696", t, nv, dur=1.6, sai=0.8)
for i in range(11): toca("pop_fs708605", 52.18 + i * 0.085, -47 + 0.2 * i, ent=0.002, sai=0.04)
# a batida: o pneu escapa, a brita, o baque em câmera lenta
toca("pneu_fs178889", 91.40, -35, ent=0.05, sai=0.6, ritmo=0.72); toca("pneu_fs675287", 91.9, -41, ent=0.1, sai=0.8, ritmo=0.6)
toca("ambiente_fs251662", 95.0, -35, dur=3.7, ent=0.4, sai=0.3, ritmo=0.7)
toca("riser_fs383902", 98.50, -39, pico=True); toca("impacto_fs564880", 98.52, -27, pico=True); toca("pneu_fs810174", 98.52, -27, pico=True, sai=0.8); toca("boom_fs443483", 98.52, -28, dur=2.2, sai=1.4)
toca("whoosh_grave_fs833371", 99.62, -36, pico=True)
# máquina parada no tempo: vento no concreto do anel (sem pássaros)
cama("ambiente_fs173841", [*liga(103.8, 113.9, -45), *liga(118.7, 122.4, -44), *liga(167, 171.6, -42)])
# torcida
cama("multidao_fs494349", [*liga(5.4, 8, -50), *liga(11, 13.9, -51), *liga(16.7, 20, -50), *liga(25.2, 28.2, -50), *liga(34, 37.5, -50), *liga(40, 43.8, -47), *liga(64.2, 74.3, -52), *liga(143.1, 146.4, -40), *liga(147.5, 149.5, -38), *liga(152.2, 155.1, -38), *liga(164, 166.5, -46)])
toca("multidao_fs654085", 146.46, -33, dur=1.25, ent=0.03, sai=0.2); toca("multidao_fs764041", 149.58, -34, dur=2.8, ent=0.05, sai=0.3); toca("multidao_fs649156", 157.22, -34, dur=1.1, ent=0.03, sai=0.2)
# música do canal, a mesma em todos os vídeos: baixa e constante; recua na revelação do anel e cresce com os tifosi
M = laco(le(V / "dados/comum/musica_do_canal.wav"), N, 4.0); mus = M / rms(M) * db(curva([(0, -60), (0.8, -37), (98.4, -37), (98.9, -44), (100.3, -38), (103.2, -38), (104, -43), (106.5, -39), (143, -37), (146.4, -35), (155, -35), (158, -37), (DUR - 2.5, -37), (DUR, -70)]))
e = np.sqrt(np.convolve((voz ** 2).mean(1), np.ones(SR // 5) / (SR // 5), "same")); fala = np.clip(e / .05, 0, 1); efeitos *= (1 - .15 * fala)[:, None]
ganho = db(-17.0) / rms(voz[e > .02]); resto = mus * (1 - .35 * fala)[:, None] * db(2.2) + efeitos * db(3.2); mix = voz * ganho + resto
fim = np.clip((DUR - T) / 0.25, 0, 1)[:, None]; w = AUD / "mix.wav"; sf.write(w, (mix * fim).astype(np.float32), SR, subtype="FLOAT")
def mede(p, filtro="anull"):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p), "-map", "0:a", "-af", f"{filtro},ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr.rsplit("Summary", 1)[1]
    return float(re.search(r"I:\s+(-?[\d.]+)", r)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", r)[1])
# -14 LUFS com teto: o limitador trabalha em 192 kHz para o pico real caber
g = -14 - mede(w)[0]; filtro = lambda g: f"volume={g:.2f}dB,aresample=192000,alimiter=limit=0.83:level=false:attack=3:release=60,aresample=48000"
for _ in range(3): g += -14 - mede(w, filtro(g))[0]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[2], "-i", str(w), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", filtro(g), "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", sys.argv[3]], check=True)
ativo = e > .02; print("LUFS e pico real:", mede(sys.argv[3]), "| voz acima do resto (dB):", round(20 * np.log10(rms((voz * ganho)[ativo]) / rms(resto[ativo])), 1))
