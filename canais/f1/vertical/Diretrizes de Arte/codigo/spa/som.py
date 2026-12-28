"""Trilha e mixagem do vídeo de Spa. python som.py mixar <video mudo> <saida.mp4>
Voz na frente; passagens, vento, mata, terra, asfalto molhado e chuva, só do banco gratuito (autores em sfx/catalogo.json). Sem motor.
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
    # trocas de mundo e de época: sopro grave com o ponto forte no corte
    graves = (648540, 648537, 706679, 648541, 234547, 877977)
    for i, (t, nv) in enumerate(((2.9, -37), (9.6, -38), (20.25, -35), (25.5, -38), (31.2, -38), (42.15, -39), (43.95, -36), (52.1, -37), (55.0, -39), (103.2, -39), (127.15, -38), (140.1, -36))):
        toca(wg(graves[i % 6]), t, nv, pico=True)
    # chicotes: sopro curto e leve, variando para não soar igual
    curtos = (460475, 855716, 461014, 460471, 855709)
    for i, t in enumerate((4.06, 6.64, 11.36, 12.18, 12.96, 14.0, 15.32, 23.5, 33.38, 36.26, 39.64, 46.38, 59.86, 70.42, 73.72, 80.28, 84.78, 90.7, 99.38, 108.14, 111.52, 117.22, 120.56, 122.36, 123.58, 133.92, 137.12, 137.92, 138.8)):
        toca(KIT / f"whoosh/whoosh_fs{curtos[i % 5]}.wav", t, -42, dur=1.2, pico=True)
    # carro passando pela câmera: só o ar
    for i, t in enumerate((38.75, 72.7, 75.05, 87.5, 95.4, 98.0)): toca(wg(graves[(i + 2) % 6]), t, -40, dur=2.0, pico=True)
    # impactos suaves nos números
    for i, t in enumerate((0.1, 21.95, 38.1, 56.1, 58.5)): toca(KIT / f"boom/boom_fs{(116676, 263893, 195790, 263894, 263895)[i]}.wav", t, -37, dur=1.2)
    for i in range(19): toca(KIT / "pop/pop_fs341868.wav", 58.45 + i * 0.05, -47 + 0.12 * i, dur=0.2, ent=0.002, sai=0.08)
    # ambientes contínuos, presos ao que aparece
    amb = lambda n: KIT / f"ambiente/ambiente_fs{n}.wav"
    def cama(n, pts, cf=2.0):
        global efeitos
        x = laco(le(amb(n)), N, cf); efeitos += x / rms(x) * db(curva(pts))
    cama(456123, [(0, -52), (3.8, -50), (4.2, -44), (9.4, -45), (9.8, -80), (21.4, -80), (22, -45), (25.2, -45), (25.8, -52), (33.2, -54), (33.6, -46), (36.2, -46), (42, -50), (43.8, -80), (126.8, -80), (128, -45), (133.7, -46), (134.2, -80), (139.4, -80), (140.6, -46), (DUR, -60)])
    cama(459981, [(0, -44), (3.6, -46), (4, -54), (9.4, -50), (11.2, -46), (15.2, -48), (20, -80), (25.2, -80), (25.8, -47), (33, -46), (33.6, -80), (49.8, -80), (50.4, -47), (59.6, -48), (60.2, -53), (64.6, -50), (70.4, -47), (73.6, -47), (80.2, -48), (80.6, -43), (84.6, -43), (86, -45), (88.6, -44), (90.6, -50), (94.6, -46), (99, -46), (102, -43), (108, -45), (114, -52), (117, -80), (125.4, -80), (126.2, -48), (127.4, -45), (133.7, -45), (137, -47), (139, -44), (DUR, -48)])
    cama(251662, [(0, -90), (20.6, -90), (21.2, -46), (21.6, -49), (22.6, -48), (23.4, -52), (23.6, -45), (25.2, -44), (25.7, -90), (33.3, -90), (33.6, -44), (34.8, -46), (36, -53), (36.3, -90), (DUR, -90)], 1.5)
    # chuva: longe quando a nuvem chega, forte dentro do setor, some quando o carro sai para o sol
    cama(243629, [(0, -90), (100, -90), (102.6, -52), (103.4, -49), (108, -48), (111.3, -47), (113.6, -52), (114.6, -40), (117, -39), (120.4, -40), (124.6, -39), (125.6, -44), (126.3, -60), (127, -90), (DUR, -90)])
    toca(amb(581124), 101.0, -40, dur=6.0, ent=0.3, sai=2.0)
    toca(amb(462862), 115.6, -40, pico=True); toca(amb(563021), 122.4, -41, dur=1.4, ent=0.1, sai=0.4); toca(amb(462862), 124.6, -41, pico=True)
    # a traseira escapa e volta: pneu bem ao fundo
    toca(KIT / "pneu/pneu_fs271337.wav", 124.2, -48, dur=0.9, ent=0.1, sai=0.4)
    pub = laco(le(KIT / "multidao/multidao_fs494349.wav"), N, 1.2); efeitos += pub / rms(pub) * db(curva([(0, -80), (4, -80), (4.6, -54), (6.5, -52), (7, -80), (15.4, -80), (17, -50), (19.6, -47), (20.4, -80), (59.8, -80), (60.2, -49), (61.6, -56), (64.4, -51), (66, -56), (68.8, -50), (70.4, -49), (73.6, -50), (77, -52), (80.4, -54), (82, -80), (85.4, -80), (87, -47), (88.6, -54), (90, -80), (134, -80), (136, -51), (137.8, -50), (139.6, -52), (140.4, -80), (DUR, -80)]))
    # música do canal, a mesma em todos os vídeos: baixa e constante, para não brigar com a fala
    M = laco(le(V / "dados/comum/musica_do_canal.wav"), N, 4.0)
    mus = M / rms(M) * db(curva([(0, -60), (0.8, -37), (DUR - 2.5, -37), (DUR, -70)]))
    e = np.sqrt(np.convolve((voz ** 2).mean(1), np.ones(SR // 5) / (SR // 5), "same")); fala_ = np.clip(e / .05, 0, 1)
    duck = 1 - .35 * fala_; efeitos *= (1 - .15 * fala_)[:, None]
    ganho = db(-17.0) / rms(voz[e > .02])   # a voz gravada vai ao mesmo nível em qualquer arquivo
    mix = voz * ganho + efeitos * db(3.2) + mus * duck[:, None] * db(2.2); w = AUD / "mix.wav"; sf.write(w, mix.astype(np.float32), SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[2], "-i", str(w), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "alimiter=limit=0.84:level=false", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", sys.argv[3]], check=True)
    r = mus * duck[:, None] * db(2.2) + efeitos * db(3.2); ativo = e > .02; print("voz acima do resto (dB):", round(20 * np.log10(rms((voz * ganho)[ativo]) / rms(r[ativo])), 1))
