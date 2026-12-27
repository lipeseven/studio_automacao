"""Trilha e mixagem do vídeo de Singapura. python som.py gerar  (Stable Audio local: os efeitos; a música é a do canal, uma vez só)
python som.py mixar <video mudo> <saida.mp4>   (voz na frente; whooshes, impactos e alertas nas palavras; sem motor)"""
import json, os, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
AQUI = Path(__file__).resolve().parent; V = Path(os.environ.get("OFICINA_VERTICAL") or AQUI.parents[2]); SAI = Path(os.environ.get("OFICINA_DADOS") or V / "dados/videos" / AQUI.name); AUD = SAI / "audio"; AUD.mkdir(parents=True, exist_ok=True)
KIT = V / "sfx/banco"; SR = 48000; DUR = json.loads((AQUI / "video.json").read_text(encoding="utf-8"))["duracao"]
if sys.argv[1] == "gerar":
    sys.path.insert(0, str(V / "ferramentas"))
    from gerador import Gerador
    g = Gerador(); neg = "vocals, voice, speech, singing, engine, car sounds, harsh treble, hiss, distorted, noise, low quality"
    try:
        for nome, prompt, seg, sem in (
            ("gelo", "person getting into a bathtub full of water and ice cubes, water splash, ice clinking, close, dry room", 5, 3), ("passos", "two people jogging on asphalt street, running shoes footsteps, steady pace, outdoors", 8, 6),
            ("fluido", "small quiet liquid pump, water flowing through thin tubes, soft bubbling, close up", 7, 9), ("tabuas", "wooden planks being stacked quickly, wood knocks and clatter, dry room", 3, 12)):
            if (AUD / f"{nome}.wav").exists(): continue
            a = g.pipe(prompt, negative_prompt=neg, num_inference_steps=100, audio_end_in_s=float(seg), generator=g.torch.Generator("cuda").manual_seed(sem)).audios[0].float().cpu().numpy().T
            sf.write(AUD / f"{nome}.wav", (a / max(1e-6, np.abs(a).max()) * 0.7).astype(np.float32), g.pipe.vae.sampling_rate); print(nome, a.shape, flush=True)
    finally: g.liberar()
    sys.exit()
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
    # passagens de janela (íris, faixa) e trocas de mundo: sopro grave com o ponto forte no corte
    graves = (648540, 648537, 706679, 648541, 234547, 877977)
    for i, (t, nv) in enumerate(((9.85, -36), (12.2, -37), (22.3, -37), (37.1, -39), (46.0, -37), (58.2, -37), (64.8, -38), (74.95, -36), (83.2, -39), (86.35, -38), (92.4, -39), (97.3, -35), (101.05, -38), (111.7, -37), (116.55, -38), (124.45, -38), (126.8, -39), (134.45, -38), (152.4, -37), (158.9, -36))):
        toca(wg(graves[i % 6]), t, nv, pico=True)
    # chicotes: sopro curto e leve, variando para não soar igual
    curtos = ("whoosh_sint_curto", "whoosh_hf_troca_cena", "whoosh_fs460475", "whoosh_fs855716", "whoosh_fs461014")
    for i, t in enumerate((4.08, 16.98, 25.72, 26.42, 27.02, 27.8, 31.22, 39.74, 42.36, 43.6, 48.6, 67.6, 70.48, 81.6, 94.54, 106.8, 122.16, 131.22, 141.62, 144.4, 145.22, 145.94, 146.88, 150.56)):
        toca(KIT / f"whoosh/{curtos[i % 5]}.wav", t, -42, dur=1.2, pico=True)
    # impactos suaves nos números e nas palavras fortes
    imp = lambda t, nv=-34: toca(KIT / "impacto/impacto_sub_seco.wav", t, nv, dur=1.0)
    for t in (0.1, 2.88, 20.32, 47.08, 97.84, 109.44, 115.3): imp(t)
    toca(KIT / "alerta/alerta_hf_notificacao.wav", 104.2, -38, dur=1.2)
    for t in (25.6, 26.55, 27.6, 14.55, 15.1, 41.0, 72.4): toca(KIT / "impacto/impacto_hf_grave_2.wav", t, -42, dur=0.35)
    for i in range(19): toca(KIT / "pop/pop_sint_bolha.wav", 46.17 + i * 0.075, -47 + 0.15 * i, dur=0.2, ent=0.002, sai=0.08)
    # o que se vê: tábuas, passos, gelo, bomba e fluido, torcida (bem ao fundo; nunca motor)
    toca(AUD / "tabuas.wav", 9.95, -41, dur=1.7); toca(AUD / "passos.wav", 74.95, -43, dur=6.6, ent=0.3, sai=0.4); toca(AUD / "gelo.wav", 94.75, -38, dur=2.3, sai=0.6)
    toca(AUD / "fluido.wav", 120.4, -42, dur=3.9, ent=0.4, sai=0.6); toca(AUD / "fluido.wav", 129.5, -44, dur=1.7, ent=0.2, sai=0.4)
    pub = laco(le(KIT / "multidao/multidao_fs494349.wav"), N, 1.2); efeitos += pub / rms(pub) * db(curva([(0, -52), (3.6, -46), (4.1, -42), (6.9, -44), (7.4, -58), (9.6, -80), (27.7, -80), (28, -48), (31, -48), (31.4, -80), (39.6, -80), (40, -48), (42.2, -50), (42.6, -80), (145.8, -80), (146, -46), (146.9, -80), (152.2, -80), (152.8, -43), (155, -44), (156.5, -52), (158.4, -46), (159.6, -39), (160.4, -40), (DUR, -70)]))
    # música do canal, a mesma em todos os vídeos: baixa e constante, para não brigar com a fala
    M = laco(le(V / "dados/comum/musica_do_canal.wav"), N, 4.0)
    mus = M / rms(M) * db(curva([(0, -60), (0.8, -37), (DUR - 2.5, -37), (DUR, -70)]))
    e = np.sqrt(np.convolve((voz ** 2).mean(1), np.ones(SR // 5) / (SR // 5), "same")); fala_ = np.clip(e / .05, 0, 1)
    duck = 1 - .35 * fala_; efeitos *= (1 - .15 * fala_)[:, None]
    ganho = db(-17.0) / rms(voz[e > .02])   # a voz gravada vai ao mesmo nível em qualquer arquivo
    mix = voz * ganho + efeitos * db(3.2) + mus * duck[:, None] * db(2.2); w = AUD / "mix.wav"; sf.write(w, mix.astype(np.float32), SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[2], "-i", str(w), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "alimiter=limit=0.84:level=false", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", sys.argv[3]], check=True)
    r = mus * duck[:, None] * db(2.2) + efeitos * db(3.2); ativo = e > .02; print("voz acima do resto (dB):", round(20 * np.log10(rms((voz * ganho)[ativo]) / rms(r[ativo])), 1))
