"""Trilha e mixagem do vídeo de Baku. python som.py mixar <video mudo> <saida.mp4>
Voz na frente; passagens, vento, pássaros, pneu e torcida, só do banco gratuito (autores em sfx/catalogo.json). Sem motor.
A música é a do canal, a mesma em todos os vídeos."""
import json, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
AQUI = Path(__file__).resolve().parent; V = AQUI.parents[2]; SAI = V / "dados/videos" / AQUI.name; AUD = SAI / "audio"; AUD.mkdir(parents=True, exist_ok=True)
KIT = V / "sfx/banco"; SR = 48000; DUR = json.loads((AQUI / "video.json").read_text(encoding="utf-8"))["duracao"]
if sys.argv[1] == "gerar": sys.exit()   # nada a gerar: todo som vem do banco
def le(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
rms = lambda a: np.sqrt((a ** 2).mean() + 1e-12)
db = lambda x: 10 ** (x / 20)
N = int(DUR * SR); T = np.arange(N) / SR; voz = le(SAI / "public/voz.wav"); voz = np.pad(voz, ((0, max(0, N - len(voz))), (0, 0)))[:N]; efeitos = np.zeros((N, 2), np.float32)
curva = lambda pts: np.interp(T, *zip(*pts))[:, None].astype(np.float32)
def laco(a, n, cf=3.0):
    c = int(cf * SR); k = np.linspace(0, np.pi / 2, c)[:, None]; s = a.copy()
    while len(s) < n: s = np.concatenate([s[:-c], s[-c:] * np.cos(k) + a[:c] * np.sin(k), a[c:]])
    return s[:n]
def toca(arq, t, nivel, dur=None, ent=0.02, sai=0.3, pico=False):
    """`nivel` = RMS em dBFS; com `pico`, o ponto mais forte do som cai em `t`."""
    a = le(arq); a = a[: int(dur * SR)] if dur else a
    if pico: e = np.convolve((a ** 2).mean(1), np.ones(SR // 10) / (SR // 10), "same"); t -= e.argmax() / SR
    a = a * (db(nivel) / rms(a)); n = len(a); a[: int(ent * SR)] *= np.linspace(0, 1, int(ent * SR))[:, None]; q = min(n, int(sai * SR)); a[n - q:] *= np.linspace(1, 0, q)[:, None]
    i = int(t * SR)
    if i < 0: a = a[-i:]; i = 0
    m = min(len(a), N - i); efeitos[i:i + m] += a[:m]
if __name__ == "__main__":
    wg = lambda n: KIT / f"whoosh_grave/whoosh_grave_fs{n}.wav"
    # aberturas de mundo (fusão e faixa) e o mergulho da abertura: sopro grave com o ponto forte no corte
    graves = (648540, 648537, 706679, 648541, 234547, 877977)
    for i, (t, nv) in enumerate(((2.3, -36), *((t, -37) for t in [3.3, 14.4, 35.92, 44.16, 113.94, 140.46]))): toca(wg(graves[i % 6]), t, nv, pico=True)
    # chicotes: sopro curto e leve, variando para não soar igual
    curtos = (460475, 855716, 461014, 460471, 855709)
    for i, t in enumerate([6.96, 10.46, 25.96, 29.9, 32.42, 40.54, 45.34, 61.6, 62.48, 63.14, 65.12, 71.4, 75.72, 80.26, 84.5, 88.08, 90.56, 93.44, 95.28, 96.86, 99.52, 102.52, 105.7, 110.2, 112.8, 116.02, 119.74, 122.68, 125.22, 129.32, 130.74, 131.5, 133.22, 136.06, 138.52]):
        toca(KIT / f"whoosh/whoosh_fs{curtos[i % 5]}.wav", t, -42, dur=1.2, pico=True)
    # carro passando pela câmera: só o ar
    for i, t in enumerate((5.1, 29.5, 50.4, 98.0, 117.9)): toca(wg(graves[(i + 2) % 6]), t, -40, dur=2.0, pico=True)
    # impactos suaves no título e nos números
    for i, t in enumerate((0.05, 28.62, 32.44, 36.84, 39.44, 77.74)): toca(KIT / f"boom/boom_fs{(116676, 263893, 195790, 263894, 263895, 263893)[i]}.wav", t, -37, dur=1.2)
    amb = lambda n: KIT / f"ambiente/ambiente_fs{n}.wav"
    def cama(n, pts, cf=2.0):
        global efeitos
        x = laco(le(amb(n)), N, cf); efeitos += x / rms(x) * db(curva(pts))
    # vento: forte na reta e no alto, some entre as muralhas
    cama(459981, [(0, -45), (3.1, -46), (3.4, -42), (6.8, -42), (7.2, -52), (14.2, -55), (15, -46), (25.6, -47), (26.2, -52), (32, -52), (35.6, -49), (36.4, -46), (40.4, -47), (41, -43), (43.9, -43), (44.3, -55), (45.2, -54), (46, -45), (54.5, -41), (56.4, -42), (58.5, -52), (69, -54), (71, -48), (75.5, -50), (76, -58), (90.4, -58), (91, -50), (96.8, -48), (99.4, -46), (102.4, -50), (106, -48), (108.4, -42), (110, -49), (112.4, -45), (113.8, -43), (114.4, -50), (116.1, -42), (119.6, -42), (120, -52), (125.2, -52), (126.3, -47), (129, -56), (131.4, -54), (136, -52), (136.3, -45), (138.4, -45), (138.7, -54), (140.6, -47), (DUR, -47)])
    # pássaros do calçadão quando o carro está longe
    cama(456123, [(0, -90), (14.2, -90), (15.5, -52), (25, -53), (26, -90), (128.8, -90), (129.6, -50), (131.2, -50), (131.8, -90), (142.5, -90), (144.5, -54), (DUR, -60)])
    # pneus: freadas e travadas, bem ao fundo
    for arq, t, nv, d in ((271337, 56.3, -47, 1.3), (675287, 100.05, -47, 1.0), (178889, 109.0, -49, 1.0), (675287, 126.4, -43, 1.7)): toca(KIT / f"pneu/pneu_fs{arq}.wav", t, nv, dur=d, ent=0.08, sai=0.5)
    pub = laco(le(KIT / "multidao/multidao_fs494349.wav"), N, 1.2); efeitos += pub / rms(pub) * db(curva([(0, -80), (25.9, -80), (26.6, -52), (29.8, -50), (32.3, -56), (33, -80), (45.2, -80), (45.8, -47), (48, -52), (52.5, -54), (55, -48), (58.5, -46), (61.4, -48), (61.9, -80), (111, -80), (112.4, -51), (113.8, -54), (114.2, -80), (116, -52), (117.5, -80), (DUR, -80)]))
    # música do canal, a mesma em todos os vídeos: baixa e constante, para não brigar com a fala
    M = laco(le(V / "dados/comum/musica_do_canal.wav"), N, 4.0)
    mus = M / rms(M) * db(curva([(0, -60), (0.8, -37), (DUR - 2.5, -37), (DUR, -70)]))
    e = np.sqrt(np.convolve((voz ** 2).mean(1), np.ones(SR // 5) / (SR // 5), "same")); fala_ = np.clip(e / .05, 0, 1)
    duck = 1 - .35 * fala_; efeitos *= (1 - .15 * fala_)[:, None]
    ganho = db(-17.0) / rms(voz[e > .02])   # a voz gravada vai ao mesmo nível em qualquer arquivo
    mix = voz * ganho + efeitos * db(3.2) + mus * duck[:, None] * db(2.2); w = AUD / "mix.wav"; sf.write(w, mix.astype(np.float32), SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[2], "-i", str(w), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "alimiter=limit=0.84:level=false", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", sys.argv[3]], check=True)
    r = mus * duck[:, None] * db(2.2) + efeitos * db(3.2); ativo = e > .02; print("voz acima do resto (dB):", round(20 * np.log10(rms((voz * ganho)[ativo]) / rms(r[ativo])), 1))
