"""Trilha e mixagem do Suzuka. python som.py gerar  (Stable Audio local: duas músicas e três efeitos, uma vez só)
python som.py mixar <video mudo> <saida.mp4>   (voz na frente; efeitos discretos nas palavras; música com desenho por trecho)"""
import subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
AQUI = Path(__file__).resolve().parent; F1 = AQUI.parents[2]; RAIZ = F1.parents[1]; SAI = F1 / "dados/testes_arte/suzuka"; AUD = SAI / "audio"; AUD.mkdir(exist_ok=True)
SFX = RAIZ / "dados/comum/sfx"; KIT = F1 / "horizontal/kit/sfx/banco"; SR = 48000; DUR = 138.6
if sys.argv[1] == "gerar":
    sys.path[:0] = [str(RAIZ / "Sistema/ferramentas/audio"), str(RAIZ / "Sistema/ferramentas")]
    from sfx import Gerador
    g = Gerador(); neg = "vocals, voice, speech, singing, harsh treble, hiss, distorted, noise, low quality"
    try:
        for nome, prompt, seg, sem in (
            ("presente", "uplifting cinematic motorsport documentary score, driving soft percussion, warm strings, plucked synth ostinato, 120 BPM, D major, instrumental, high quality", 44, 11),
            ("historia", "nostalgic cinematic documentary score, piano and warm strings, gentle pulse, emotional, 120 BPM, D minor, instrumental, high quality", 44, 23),
            ("chuva", "steady light rain falling on asphalt, outdoor ambience, no thunder", 10, 5), ("lapis", "pencil drawing long lines on paper, close up, quiet room", 6, 3),
            ("brita", "car sliding into a gravel trap and stopping, stones, no engine", 5, 9)):
            if (AUD / f"{nome}.wav").exists(): continue
            a = g.pipe(prompt, negative_prompt=neg, num_inference_steps=100, audio_end_in_s=float(seg), generator=g.torch.Generator("cuda").manual_seed(sem)).audios[0].float().cpu().numpy().T
            sf.write(AUD / f"{nome}.wav", (a / max(1e-6, np.abs(a).max()) * 0.7).astype(np.float32), g.pipe.vae.sampling_rate); print(nome, a.shape, flush=True)
    finally: g.liberar()
    sys.exit()
def le(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
rms = lambda a: np.sqrt((a ** 2).mean() + 1e-12)
N = int(DUR * SR); T = np.arange(N) / SR; voz = le(SAI / "public/voz.wav"); voz = np.pad(voz, ((0, max(0, N - len(voz))), (0, 0)))[:N]; efeitos = np.zeros((N, 2), np.float32)
def laco(a, n, cf=3.0):
    c = int(cf * SR); k = np.linspace(0, np.pi / 2, c)[:, None]; s = a.copy()
    while len(s) < n: s = np.concatenate([s[:-c], s[-c:] * np.cos(k) + a[:c] * np.sin(k), a[c:]])
    return s[:n]
def compasso(a, seg):
    """Repete a música no compasso (2 s exatos a 120 BPM), com emenda de 60 ms."""
    L, c = int(seg * SR), int(.06 * SR); k = np.linspace(0, 1, c)[:, None]; v = a[:L].copy(); w = v.copy(); w[:c] = a[L:L + c] * (1 - k) + v[:c] * k
    return np.concatenate([v] + [w] * int(np.ceil(N / L)))[:N]
curva = lambda pts: np.interp(T, *zip(*pts))[:, None].astype(np.float32)
db = lambda x: 10 ** (x / 20)
def toca(arq, t, nivel, dur=None, ini=0.0, ent=0.03, sai=0.35, pan=0.0, pico=None):
    """`nivel` = RMS em dBFS; `pico` = segundo do vídeo em que o ponto mais forte do som cai (passagem de carro)."""
    a = le(arq)[int(ini * SR):]; a = a[: int(dur * SR)] if dur else a
    if pico is not None: e = np.convolve((a ** 2).mean(1), np.ones(SR // 10) / (SR // 10), "same"); t = pico - e.argmax() / SR
    a = a * (db(nivel) / rms(a)); n = len(a); a[: int(ent * SR)] *= np.linspace(0, 1, int(ent * SR))[:, None]; q = min(n, int(sai * SR)); a[n - q:] *= np.linspace(1, 0, q)[:, None]
    a *= np.array([1 - max(0, pan), 1 + min(0, pan)], np.float32); i = int(t * SR)
    if i < 0: a = a[-i:]; i = 0
    m = min(len(a), N - i); efeitos[i:i + m] += a[:m]
if __name__ == "__main__":
    wg = lambda n: KIT / f"whoosh_grave/whoosh_grave_fs{n}.wav"
    for t, n, nv in ((20.6, 648537, -34), (32.6, 648541, -36), (43.2, 706679, -34), (89.05, 234547, -35), (91.5, 648540, -38), (102.9, 234547, -34), (105.8, 877977, -34), (108.3, 234547, -35), (133.9, 648540, -34)): toca(wg(n), t, nv)
    toca(AUD / "lapis.wav", 28.0, -38, dur=4.3, sai=.4); toca(KIT / "pneu/pneu_fs675287.wav", 13.75, -40, dur=1.1); toca(AUD / "brita.wav", 14.0, -41, dur=1.2)
    toca(KIT / "impacto/impacto_hf_grave.wav", 73.17, -34, dur=.7); toca(KIT / "pneu/pneu_fs675287.wav", 73.1, -36, dur=1.4)
    toca(KIT / "impacto/impacto_hf_grave.wav", 84.93, -34, dur=.7); toca(AUD / "brita.wav", 85.3, -35, dur=2.8, sai=1.0)
    juntos = [le(KIT / f"multidao/multidao_fs{n}.wav") for n in (494349, 274516, 494357)]; juntos = [x / rms(x) for x in juntos]; c = int(1.2 * SR); k = np.linspace(0, np.pi / 2, c)[:, None]; pub = juntos[0]
    for x in juntos[1:]: pub = np.concatenate([pub[:-c], pub[-c:] * np.cos(k) + x[:c] * np.sin(k), x[c:]])
    pub = laco(pub, N, 1.2); pub /= rms(pub)
    c = [(0, -52), (3.6, -46), (9.4, -50), (17.2, -48), (18.5, -41), (20.8, -41), (21.8, -80), (43.6, -80), (45.7, -37), (50.8, -42), (51.2, -60), (54.4, -42), (59.1, -39), (59.8, -34), (61.5, -40), (64.9, -42), (65.9, -33), (68.7, -36), (69, -47), (74.6, -44), (75.5, -36), (76.4, -38), (76.85, -90), (79.6, -90), (79.9, -38), (82.5, -44), (84.9, -40), (86, -46), (89, -44), (89.4, -50), (97, -50), (112.8, -48), (113.5, -36), (117.6, -33), (118, -42), (120, -38), (122.3, -48), (131.8, -44), (133.2, -35), (135, -46), (138.6, -60)]
    efeitos += pub * db(curva(c))
    ch = laco(le(AUD / "chuva.wav"), N, 1.5); ch /= rms(ch); efeitos += ch * db(curva([(0, -100), (63.6, -100), (63.9, -39), (68.5, -41), (68.95, -100), (138, -100)]))
    # duas músicas no mesmo andamento: presente e história, trocadas em fusão; o desenho segue o tópico 9 do roteiro
    A, B = (compasso(le(AUD / f"{n}.wav"), 32.0) for n in ("presente", "historia")); A /= rms(A); B /= rms(B)
    a = curva([(0, 1), (20.4, 1), (22, 0), (59, 0), (61.5, 1), (68.6, 1), (69.4, 0), (89, 0), (90.5, 1), (138.6, 1)]); mus = A * np.sin(a * np.pi / 2) + B * np.cos(a * np.pi / 2)
    mus *= db(curva([(0, -90), (.8, -34), (3.5, -34), (17, -34), (21, -36), (45, -35), (54, -34), (60, -34), (62.9, -31), (66, -29.5), (68.6, -31), (69.5, -38), (76.5, -38), (76.9, -44), (78, -40), (84.9, -40), (89, -36), (92, -34), (100, -33), (113, -32), (122, -32.5), (131, -30), (134.5, -29), (136.4, -25), (137.2, -26), (138.55, -80)]))
    e = np.sqrt(np.convolve((voz ** 2).mean(1), np.ones(SR // 5) / (SR // 5), "same")); duck = 1 - .28 * np.clip(e / .05, 0, 1); efeitos *= (1 - .15 * np.clip(e / .05, 0, 1))[:, None]
    mix = voz * db(5.2) + efeitos * db(3.2) + mus * duck[:, None] * db(2.2); w = SAI / "audio/mix.wav"; sf.write(w, mix.astype(np.float32), SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[2], "-i", str(w), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "alimiter=limit=0.84:level=false", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str(DUR), "-movflags", "+faststart", sys.argv[3]], check=True)
    fala = voz[:int(136 * SR)] * db(5.2); r = (mus * duck[:, None] * db(2.2) + efeitos * db(3.2))[:int(136 * SR)]; ativo = e[:len(r)] > .02; print("voz acima do resto (dB):", round(20 * np.log10(rms(fala[ativo]) / rms(r[ativo])), 1))
