r"""Medição profunda de um vídeo de referência. Método em METODO.md; a leitura visual e a análise vêm depois.

Uso: .venv\Scripts\python.exe nucleo\referencias\medir.py <pasta do vídeo> [etapa...]
     a pasta é <referencias>/<id>/, com o video.mp4 dentro
Etapas (padrão: todas, com cache): transcrever separar diferencas sons batida alinhar quadros ocr folhas
     ou: seq <nome>...   folha de uma sequência de corte
Saída na pasta: transcricao.json/.txt, som/*.flac, diferencas.npz, cortes.json, eventos.json, batida.json,
cenas.json, tabela.txt, quadros/, seq/ (12 quadros por transição), folhas/ (12 por folha), ocr.json
Sons próprios do assunto: sons.json ({"eventos": {nome: descrição em inglês}, "leito": {...}}) em
referencias/ ou numa das duas pastas acima.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import numpy as np

SR = 44100
PROCESSOS_OCR = 4  # 4 cabem na memória junto com o resto
# "cpu" quando a placa não tem memória livre.
DISPOSITIVO = os.environ.get("MEDIR_DISPOSITIVO", "cuda")


def t2s(s: float) -> str:
    m, x = divmod(s, 60)
    return f"{int(m):02d}:{x:05.2f}"


def fps_de(pasta: Path) -> float:
    o = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate",
                        "-of", "csv=p=0", str(pasta / "video.mp4")], capture_output=True, text=True, check=True).stdout
    a, b = o.strip().strip(",").split("/")
    return float(a) / float(b)


# ---------------------------------------------------------------- transcrição
def transcrever(pasta: Path) -> None:
    if (pasta / "transcricao.json").exists():
        return
    for p in (Path(sys.prefix) / "Lib" / "site-packages" / "nvidia").glob("*/bin"):
        os.add_dll_directory(str(p))
        os.environ["PATH"] = f"{p}{os.pathsep}{os.environ['PATH']}"
    from faster_whisper import WhisperModel
    bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", str(pasta / "video.mp4"), "-vn", "-ac", "1", "-ar", "16000",
                            "-f", "s16le", "-"], capture_output=True, check=True).stdout
    audio = np.frombuffer(bruto, np.int16).astype(np.float32) / 32768.0
    m = WhisperModel("large-v3-turbo", device=DISPOSITIVO, compute_type="float16" if DISPOSITIVO == "cuda" else "int8")
    # Anti-alucinação: sem texto anterior como contexto (evita laço de repetição), descarta trecho
    # sem fala/comprimido demais e pula silêncio longo onde o modelo inventa frase.
    segs, _ = m.transcribe(audio, word_timestamps=True, vad_filter=True, language=os.environ.get("MEDIR_LANG") or None,
                           condition_on_previous_text=False, no_speech_threshold=0.5, log_prob_threshold=-1.0,
                           compression_ratio_threshold=2.2, hallucination_silence_threshold=1.0,
                           temperature=(0.0, 0.2, 0.4))
    dados, linhas = [], []
    ultimo = ""
    for s in segs:
        norm = re.sub(r"\W+", " ", s.text.lower()).strip()
        if not norm or norm == ultimo:      # vazio ou igual ao anterior: repetição inventada
            continue
        ultimo = norm
        dados.append({"inicio": round(s.start, 3), "fim": round(s.end, 3), "texto": s.text.strip(),
                      "palavras": [{"p": w.word.strip(), "i": round(w.start, 3), "f": round(w.end, 3)} for w in (s.words or [])]})
        linhas.append(f"[{t2s(s.start)}] {s.text.strip()}")
    (pasta / "transcricao.json").write_text(json.dumps({"segmentos": dados}, ensure_ascii=False, indent=1), encoding="utf-8")
    (pasta / "transcricao.txt").write_text("\n".join(linhas), encoding="utf-8")
    del m


# ---------------------------------------------------------------- Demucs
def separar(pasta: Path) -> None:
    som = pasta / "som"
    if (som / "vocals.flac").exists():
        return
    import soundfile as sf
    import torch
    from demucs.apply import apply_model
    from demucs.pretrained import get_model
    som.mkdir(exist_ok=True)
    bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", str(pasta / "video.mp4"), "-vn", "-ac", "2", "-ar", str(SR),
                            "-f", "f32le", "-"], capture_output=True, check=True).stdout
    audio = np.frombuffer(bruto, dtype=np.float32).reshape(-1, 2).T.copy()
    modelo = get_model("htdemucs").to(DISPOSITIVO).eval()
    saidas = {n: [] for n in modelo.sources}
    for ini in range(0, audio.shape[1], 300 * SR):
        x = torch.from_numpy(audio[:, ini:ini + 300 * SR])
        ref = x.mean(0)
        me, dp = ref.mean(), ref.std() + 1e-8
        with torch.no_grad():
            y = apply_model(modelo, ((x - me) / dp)[None], device=DISPOSITIVO, shifts=0, overlap=0.25, progress=False)[0]
        y = y * dp + me
        for k, n in enumerate(modelo.sources):
            saidas[n].append(y[k].mean(0).cpu().numpy())
    for n, partes in saidas.items():
        sf.write(som / f"{n}.flac", np.concatenate(partes), SR)


# ---------------------------------------------------------------- diferença quadro a quadro
def diferencas(pasta: Path) -> None:
    if (pasta / "cortes.json").exists():
        return
    fps = fps_de(pasta)
    W, H = 160, 90
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(pasta / "video.mp4"), "-an",
                          "-vf", f"scale={W}:{H}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    dif, brilho, cor, hist_d = [], [], [], []
    ant = None
    ant_h = None
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            break
        f = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32)
        g = f.mean(2)
        h = np.histogram(g, bins=32, range=(0, 256))[0] / g.size
        dif.append(0.0 if ant is None else float(np.abs(g - ant).mean()))
        hist_d.append(0.0 if ant_h is None else float(np.abs(h - ant_h).sum() / 2))
        brilho.append(float(g.mean()))
        cor.append(f.reshape(-1, 3).mean(0))
        ant, ant_h = g, h
    p.wait()
    dif, hist_d, brilho = np.array(dif), np.array(hist_d), np.array(brilho)
    np.savez_compressed(pasta / "diferencas.npz", dif=dif, hist=hist_d, brilho=brilho, cor=np.array(cor), fps=fps)
    n = len(dif)
    # corte seco: pico isolado de diferença (histograma OU pixel) bem acima da vizinhança
    from scipy.ndimage import median_filter
    viz = median_filter(dif, size=int(fps) | 1)
    cortes = []
    for i in range(1, n - 1):
        forte = (dif[i] > max(18, 3.0 * viz[i] + 6) and dif[i] >= dif[i - 1] and dif[i] >= dif[i + 1]) or \
                (hist_d[i] > 0.35 and dif[i] > 10 and hist_d[i] >= hist_d[i - 1] and hist_d[i] >= hist_d[i + 1])
        if forte and (not cortes or i - cortes[-1] > fps * 0.25):
            cortes.append(i)
    # mudança suave: janela >= 0.2 s com diferença média alta sem pico seco dentro (transição animada / câmera rápida)
    suaves = []
    k = 0
    lim = max(4.0, float(np.percentile(dif, 80)))
    while k < n:
        if dif[k] > lim:
            j = k
            while j < n and dif[j] > lim * 0.6:
                j += 1
            if (j - k) >= fps * 0.2 and not any(k - 2 <= c <= j + 2 for c in cortes):
                soma = float(dif[k:j].sum())
                suaves.append({"ini": round(k / fps, 3), "fim": round(j / fps, 3), "dur": round((j - k) / fps, 2),
                               "energia": round(soma, 1), "brilho_ini": round(float(brilho[k]), 1),
                               "brilho_fim": round(float(brilho[min(j, n - 1)]), 1)})
            k = j + 1
        else:
            k += 1
    total = n / fps
    ini = [0] + cortes
    cenas = []
    for a, b in zip(ini, cortes + [n]):
        mov = float(np.median(dif[a + 1:b])) if b - a > 2 else 0.0
        cenas.append({"n": len(cenas) + 1, "inicio": round(a / fps, 3), "fim": round(b / fps, 3),
                      "dur": round((b - a) / fps, 2), "movimento": round(mov, 2),
                      "brilho": round(float(brilho[a:b].mean()), 1)})
    (pasta / "cortes.json").write_text(json.dumps({"fps": fps, "duracao": round(total, 2), "cenas": cenas,
                                                   "suaves": suaves}, ensure_ascii=False, indent=1), encoding="utf-8")


# ---------------------------------------------------------------- SFX / música (CLAP)
EVENTOS = {
    "whoosh": "a fast whoosh swoosh transition sound effect",
    "impacto": "a deep cinematic boom impact hit",
    "pop_clique": "a short soft pop or click user interface sound",
    "riser": "a rising tension riser build-up sound effect",
    "glitch": "a digital glitch distortion stutter sound effect",
    "camera": "a camera shutter click",
    "digitar": "keyboard typing or mechanical ticking",
    "beep_ui": "an electronic beep or notification ding",
    "multidao": "crowd cheering",
    "bass_drop": "a deep bass drop sub boom",
    "reverso": "a reverse cymbal swell",
    "dinheiro": "a cash register cha-ching coin sound",
    "musica": "a musical beat from background music",
    "fala": "a person speaking",
}
LEITO = {
    "musica_eletronica": "upbeat electronic background music with beat",
    "musica_tensa": "dark tense cinematic background music",
    "musica_calma": "calm soft piano or ambient background music",
    "hiphop": "hip hop lo-fi beat",
    "silencio": "silence or very quiet room tone",
}


def sons_do_canal(pasta: Path) -> tuple[dict, dict]:
    """Junta os sons gerais aos do assunto (sons.json), sem o núcleo saber qual é o assunto."""
    eventos, leito = dict(EVENTOS), dict(LEITO)
    for acima in pasta.parents[:3]:
        arq = acima / "sons.json"
        if arq.exists():
            extra = json.loads(arq.read_text(encoding="utf-8"))
            eventos.update(extra.get("eventos", {}))
            leito.update(extra.get("leito", {}))
    return eventos, leito


def envelope_db(a: np.ndarray, passo=0.01) -> np.ndarray:
    j = int(SR * passo)
    n = len(a) // j
    q = a[: n * j].reshape(n, j) ** 2
    return 10 * np.log10(q.mean(1) + 1e-12)


def palavras(pasta: Path) -> list[dict]:
    return [p for s in json.loads((pasta / "transcricao.json").read_text(encoding="utf-8"))["segmentos"] for p in s["palavras"]]


def sons(pasta: Path) -> None:
    if (pasta / "eventos.json").exists():
        return
    import soundfile as sf
    import torch
    from scipy.ndimage import median_filter
    from scipy.signal import resample_poly
    from transformers import ClapModel, ClapProcessor
    eventos, camas = sons_do_canal(pasta)
    som = pasta / "som"
    st = {n: sf.read(som / f"{n}.flac", dtype="float32")[0] for n in ("drums", "bass", "other", "vocals")}
    nv = st["drums"] + st["bass"] + st["other"]
    db, dbv = envelope_db(nv), envelope_db(st["vocals"])
    fundo = median_filter(db, size=400, mode="nearest")
    ativo = (db > fundo + 8) & (db > -50)
    brutos, k, n = [], 0, len(db)
    while k < n:
        if not ativo[k]:
            k += 1
            continue
        i0 = k
        f = k
        while f < n and db[f] > fundo[f] + 3 and f - i0 < 600:
            f += 1
        if f - i0 >= 5:
            brutos.append((i0, i0 + int(np.argmax(db[i0:f])), f))
        k = f + 1
    proc = ClapProcessor.from_pretrained("laion/larger_clap_general")
    mod = ClapModel.from_pretrained("laion/larger_clap_general").to(DISPOSITIVO).eval()

    def emb_t(d):
        e = proc(text=list(d.values()), return_tensors="pt", padding=True).to(DISPOSITIVO)
        with torch.no_grad():
            t = mod.get_text_features(**e)
        t = t.pooler_output if hasattr(t, "pooler_output") else t
        return torch.nn.functional.normalize(t, dim=-1)

    def emb_a(tr):
        out = []
        for z in range(0, len(tr), 32):
            lote = [resample_poly(x, 48000, SR).astype(np.float32) for x in tr[z:z + 32]]
            e = proc(audio=lote, sampling_rate=48000, return_tensors="pt").to(DISPOSITIVO)
            with torch.no_grad():
                a = mod.get_audio_features(**e)
            a = a.pooler_output if hasattr(a, "pooler_output") else a
            out.append(torch.nn.functional.normalize(a, dim=-1))
        return torch.cat(out)

    tr = []
    for i0, _, f in brutos:
        a = max(0, int((i0 * 0.01 - 0.05) * SR))
        tr.append(nv[a:a + int(max(1.0, min(4.0, (f - i0) * 0.01 + 0.1)) * SR)])
    te = emb_t(eventos)
    pr = (emb_a(tr) @ te.T * 100).softmax(-1).cpu().numpy() if tr else np.zeros((0, len(eventos)))
    nomes = list(eventos)
    nivel_voz = float(np.median(dbv[dbv > np.percentile(dbv, 60) - 12]))
    ev = []
    for (i0, pk, f), linha in zip(brutos, pr):
        o = np.argsort(-linha)
        tipo = nomes[o[0]]
        voz_ali = float(np.max(dbv[max(0, i0 - 3):i0 + 8])) - nivel_voz
        if (f - i0) * 0.01 < 0.35 and voz_ali > -15 and tipo in ("pop_clique", "fala", "digitar", "camera"):
            tipo = "vazamento_voz"
        ev.append({"t": round(i0 * 0.01, 2), "dur": round((f - i0) * 0.01, 2), "tipo": tipo,
                   "conf": round(float(linha[o[0]]), 2), "2o": nomes[o[1]], "db": round(float(db[pk]) - nivel_voz, 1)})
    # leito: janelas de 10 s
    le = emb_t(camas)
    jan = [nv[i:i + 10 * SR] for i in range(0, len(nv) - 5 * SR, 10 * SR)]
    pl = (emb_a(jan) @ le.T * 100).softmax(-1).cpu().numpy()
    ln = list(camas)
    leito = []
    for j, linha in enumerate(pl):
        a, b = j * 1000, (j + 1) * 1000
        leito.append({"t": j * 10, "tipo": ln[int(linha.argmax())], "conf": round(float(linha.max()), 2),
                      "musica_db_vs_voz": round(float(np.median(db[a:b])) - nivel_voz, 1)})
    (pasta / "eventos.json").write_text(json.dumps({"eventos": ev, "leito": leito}, ensure_ascii=False, indent=1), encoding="utf-8")


# ---------------------------------------------------------------- batida
def batida(pasta: Path) -> None:
    if (pasta / "batida.json").exists():
        return
    import soundfile as sf
    from scipy.ndimage import median_filter
    from scipy.signal import find_peaks
    d = sf.read(pasta / "som" / "drums.flac", dtype="float32")[0]
    # fluxo espectral (100 Hz)
    hop, win = 441, 2048
    nfr = (len(d) - win) // hop
    idx = np.arange(win)[None, :] + hop * np.arange(nfr)[:, None]
    flux = np.zeros(nfr, np.float32)
    ant = None
    janela = np.hanning(win).astype(np.float32)
    for z in range(0, nfr, 4000):
        S = np.abs(np.fft.rfft(d[idx[z:z + 4000]] * janela, axis=1))
        S = np.log1p(100 * S)
        if ant is not None:
            S2 = np.vstack([ant[None], S])
        else:
            S2 = np.vstack([S[:1], S])
        flux[z:z + len(S)] = np.maximum(np.diff(S2, axis=0), 0).sum(1)
        ant = S[-1]
    flux = flux - median_filter(flux, size=50)
    flux = np.maximum(flux, 0)
    pk, _ = find_peaks(flux, distance=12, height=np.percentile(flux, 90))
    onsets = pk / 100.0
    # tempo por janela de 30 s (autocorrelação 60-180 BPM)
    tempos = []
    for a in range(0, nfr, 3000):
        x = flux[a:a + 3000]
        if len(x) < 1000 or x.std() < 1e-6:
            continue
        ac = np.correlate(x - x.mean(), x - x.mean(), "full")[len(x) - 1:]
        lags = np.arange(34, 101)  # 176..59 BPM
        l = lags[int(np.argmax(ac[lags]))]
        forca = float(ac[l] / (ac[0] + 1e-9))
        tempos.append({"t": a / 100, "bpm": round(6000 / l, 1), "forca": round(forca, 2)})
    json.dump({"onsets": [round(float(o), 2) for o in onsets], "tempos": tempos,
               "forca_onset": [round(float(flux[p]), 1) for p in pk]}, open(pasta / "batida.json", "w"))


# ---------------------------------------------------------------- alinhamento
def alinhar(pasta: Path) -> None:
    c = json.loads((pasta / "cortes.json").read_text(encoding="utf-8"))
    ev = json.loads((pasta / "eventos.json").read_text(encoding="utf-8"))["eventos"]
    bt = json.loads((pasta / "batida.json").read_text(encoding="utf-8"))
    pal = palavras(pasta)
    on = np.array(bt["onsets"])
    pi = np.array([p["i"] for p in pal])
    sfx = [e for e in ev if e["tipo"] not in ("vazamento_voz", "fala", "musica")]
    st = np.array([e["t"] for e in sfx])
    cortes = np.array([x["inicio"] for x in c["cenas"][1:]])

    def mais_prox(arr, t):
        if not len(arr):
            return None, None
        k = int(np.argmin(np.abs(arr - t)))
        return k, round(float(arr[k] - t), 2)

    for cena in c["cenas"]:
        t = cena["inicio"]
        k, d = mais_prox(pi, t)
        cena["palavra"] = pal[k]["p"] if k is not None and abs(d) < 1.0 else None
        cena["d_palavra"] = d
        # texto falado durante a cena
        cena["fala"] = " ".join(p["p"] for p in pal if t <= p["i"] < cena["fim"])[:300]
        _, cena["d_batida"] = mais_prox(on, t)
        k2, d2 = mais_prox(st, t)
        cena["sfx"] = f"{sfx[k2]['tipo']}({d2:+.2f})" if k2 is not None and abs(d2) < 0.4 else None
    for s in c["suaves"]:
        k2, d2 = mais_prox(st, s["ini"])
        s["sfx"] = f"{sfx[k2]['tipo']}({d2:+.2f})" if k2 is not None and abs(d2) < 0.4 else None
        k, d = mais_prox(pi, s["ini"])
        s["palavra"] = pal[k]["p"] if k is not None else None
        _, s["d_batida"] = mais_prox(on, s["ini"])
    # estatística: cortes mais perto da batida do que o acaso?
    rng = np.random.default_rng(0)
    real = np.array([abs(mais_prox(on, t)[1]) for t in cortes])
    acaso = np.array([abs(mais_prox(on, t)[1]) for t in rng.uniform(0, c["duracao"], 4000)])
    sfx_cortes = np.array([abs(mais_prox(st, t)[1]) for t in cortes]) if len(st) else np.array([9.0])
    sfx_acaso = np.array([abs(mais_prox(st, t)[1]) for t in rng.uniform(0, c["duracao"], 4000)]) if len(st) else np.array([9.0])
    pal_ini = [pal[k]["i"] for k in range(len(pal)) if k == 0 or pal[k - 1]["p"].endswith((".", "?", "!", ","))]
    pf = np.array(pal_ini)
    resumo = {
        "n_cortes": len(cortes), "n_suaves": len(c["suaves"]),
        "dur_media_cena": round(float(np.mean([x["dur"] for x in c["cenas"]])), 2),
        "dur_mediana_cena": round(float(np.median([x["dur"] for x in c["cenas"]])), 2),
        "corte_ate_batida_mediana": round(float(np.median(real)), 3),
        "acaso_ate_batida_mediana": round(float(np.median(acaso)), 3),
        "cortes_<=50ms_da_batida_%": round(100 * float(np.mean(real <= 0.05)), 1),
        "acaso_<=50ms_da_batida_%": round(100 * float(np.mean(acaso <= 0.05)), 1),
        "cortes_com_sfx_<=150ms_%": round(100 * float(np.mean(sfx_cortes <= 0.15)), 1),
        "acaso_com_sfx_<=150ms_%": round(100 * float(np.mean(sfx_acaso <= 0.15)), 1),
        "cortes_<=150ms_de_inicio_de_frase_%": round(100 * float(np.mean([abs(mais_prox(pf, t)[1]) <= 0.15 for t in cortes])), 1),
        "cortes_<=150ms_de_qualquer_palavra_%": round(100 * float(np.mean([abs(mais_prox(pi, t)[1]) <= 0.15 for t in cortes])), 1),
        "sfx_por_tipo": {},
        "tempos_bpm": bt["tempos"],
    }
    for e in ev:
        resumo["sfx_por_tipo"][e["tipo"]] = resumo["sfx_por_tipo"].get(e["tipo"], 0) + 1
    c["resumo"] = resumo
    (pasta / "cenas.json").write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
    # tabela compacta para leitura
    linhas = [json.dumps(resumo, ensure_ascii=False)]
    for x in c["cenas"]:
        linhas.append(f"{x['n']:3d} {t2s(x['inicio'])}-{t2s(x['fim'])} {x['dur']:5.2f}s mov{x['movimento']:5.1f} "
                      f"br{x['brilho']:5.0f} bat{x['d_batida']} sfx={x['sfx']} pal={x['palavra']}({x['d_palavra']}) | {x['fala'][:90]}")
    linhas.append("--- suaves")
    for s in c["suaves"]:
        linhas.append(f"{t2s(s['ini'])}-{t2s(s['fim'])} {s['dur']}s en{s['energia']} br{s['brilho_ini']}->{s['brilho_fim']} sfx={s['sfx']} bat{s['d_batida']} pal={s['palavra']}")
    (pasta / "tabela.txt").write_text("\n".join(linhas), encoding="utf-8")


# ---------------------------------------------------------------- quadros
def selecao(quadros_pedidos: list[int]) -> str:
    """Expressão do filtro select, em árvore para o ffmpeg não estourar com milhares de termos."""
    faixas = []
    for f in quadros_pedidos:
        if faixas and f - faixas[-1][1] == 1:
            faixas[-1][1] = f
        else:
            faixas.append([f, f])

    def arvore(t):
        meio = len(t) // 2
        return t[0] if len(t) == 1 else f"({arvore(t[:meio])}+{arvore(t[meio:])})"

    return arvore([f"eq(n,{a})" if a == b else f"between(n,{a},{b})" for a, b in faixas])


def quadros(pasta: Path) -> None:
    """1 quadro por cena (0,15 s após o início e no meio) a 960 px + 12 quadros seguidos nas transições suaves
    e em mudanças fortes dentro de cenas longas."""
    import cv2
    c = json.loads((pasta / "cenas.json").read_text(encoding="utf-8"))
    fps = c["fps"]
    q, sq = pasta / "quadros", pasta / "seq"
    q.mkdir(exist_ok=True)
    sq.mkdir(exist_ok=True)
    pedidos: dict[int, list[Path]] = {}

    def pedir(fr, destino):
        pedidos.setdefault(int(fr), []).append(destino)

    for x in c["cenas"]:
        a = int(x["inicio"] * fps)
        b = int(x["fim"] * fps)
        pedir(min(b - 1, a + int(0.15 * fps)), q / f"c{x['n']:03d}a.jpg")
        if x["dur"] > 1.5:
            pedir((a + b) // 2, q / f"c{x['n']:03d}m.jpg")
        if x["dur"] > 5:
            pedir(b - int(0.3 * fps), q / f"c{x['n']:03d}z.jpg")
    # sequências: cada transição suave (12 quadros espalhados na janela) e cada corte (12 quadros: 4 antes, 8 depois)
    seqs = []
    for k, s in enumerate(c["suaves"]):
        a, b = int(s["ini"] * fps) - 3, int(s["fim"] * fps) + 3
        seqs.append((f"s{k:03d}_{s['ini']:.2f}", np.linspace(a, b, 12).astype(int)))
    passo = 2 if fps > 30 else 1
    for x in c["cenas"][1:]:
        a = int(x["inicio"] * fps)
        seqs.append((f"k{x['n']:03d}_{x['inicio']:.2f}", np.arange(a - 4 * passo, a + 8 * passo, passo)))
    for nome, frs in seqs:
        for j, fr in enumerate(frs):
            pedir(max(0, fr), sq / nome / f"{j:02d}.jpg")
    json.dump([[n, [int(f) for f in frs]] for n, frs in seqs], open(pasta / "seqs.json", "w"))
    largura, altura = map(int, subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                               "-of", "csv=p=0", str(pasta / "video.mp4")],
                                              capture_output=True, text=True, check=True).stdout.strip().strip(",").split(","))
    escala = 960 / max(largura, altura)
    alvo = sorted(pedidos)

    def salvar(img, destinos):
        # redução feita aqui, e não no ffmpeg: mesmos pixels de antes, e o OCR lê melhor
        img = cv2.resize(img, None, fx=escala, fy=escala, interpolation=cv2.INTER_AREA)
        for d in destinos:
            d.parent.mkdir(exist_ok=True)
            cv2.imwrite(str(d), img, [cv2.IMWRITE_JPEG_QUALITY, 85])

    filtro = pasta / "filtro.txt"
    filtro.write_text(f"select='{selecao(alvo)}'", encoding="ascii")
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(pasta / "video.mp4"), "-an", "-/filter:v", str(filtro),
                          "-fps_mode", "passthrough", "-pix_fmt", "bgr24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    with ThreadPoolExecutor() as poucos:
        gravando = []
        for fr in alvo:
            bruto = p.stdout.read(largura * altura * 3)
            if len(bruto) < largura * altura * 3:  # o último trecho pedido pode passar do fim do vídeo
                break
            gravando.append(poucos.submit(salvar, np.frombuffer(bruto, np.uint8).reshape(altura, largura, 3), pedidos[fr]))
            if len(gravando) > 32:  # não acumula quadro na memória
                gravando.pop(0).result()
        for g in gravando:
            g.result()
    p.stdout.close()
    if p.wait() != 0:
        raise RuntimeError("o ffmpeg falhou ao tirar os quadros")
    filtro.unlink()


_leitor = None


def _abrir_leitor() -> None:
    global _leitor
    from rapidocr_onnxruntime import RapidOCR
    _leitor = RapidOCR(intra_op_num_threads=max(1, (os.cpu_count() or 4) // PROCESSOS_OCR), inter_op_num_threads=1)


def _ler(arquivo: str) -> tuple[str, list[str]]:
    res, _ = _leitor(arquivo)
    return Path(arquivo).stem, [t for _, t, conf in (res or []) if float(conf) > 0.6]


def ocr(pasta: Path) -> None:
    if (pasta / "ocr.json").exists():
        return
    arquivos = [str(f) for f in sorted((pasta / "quadros").glob("c*[am].jpg"))]
    with ProcessPoolExecutor(PROCESSOS_OCR, initializer=_abrir_leitor) as processos:
        out = dict(processos.map(_ler, arquivos))
    (pasta / "ocr.json").write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")


def folhas(pasta: Path) -> None:
    """Folhas de 12 (4x3, 480 px por quadro): cenas (quadro 'a' de cada cena, com tempo) e uma folha por sequência."""
    from PIL import Image, ImageDraw, ImageFont
    c = json.loads((pasta / "cenas.json").read_text(encoding="utf-8"))
    fl = pasta / "folhas"
    fl.mkdir(exist_ok=True)
    fonte = ImageFont.truetype("arial.ttf", 22)
    TW, TH = tamanho_na_folha(pasta)

    def montar(itens, destino):
        img = Image.new("RGB", (TW * 4, TH * 3), "black")
        d = ImageDraw.Draw(img)
        for j, (arq, rot) in enumerate(itens):
            if not arq.exists():
                continue
            im = Image.open(arq).resize((TW, TH))
            x, y = (j % 4) * TW, (j // 4) * TH
            img.paste(im, (x, y))
            d.rectangle([x, y, x + 200, y + 26], fill="black")
            d.text((x + 4, y + 2), rot, fill="yellow", font=fonte)
        img.save(destino, quality=85)

    itens = []
    for x in c["cenas"]:
        m = pasta / "quadros" / f"c{x['n']:03d}m.jpg"  # meio da cena: o início costuma estar vazio (elementos entrando)
        itens.append((m if m.exists() else pasta / "quadros" / f"c{x['n']:03d}a.jpg", f"#{x['n']} {t2s(x['inicio'])}"))
        if x["dur"] > 5:
            itens.append((pasta / "quadros" / f"c{x['n']:03d}z.jpg", f"#{x['n']} fim"))
    for k in range(0, len(itens), 12):
        montar(itens[k:k + 12], fl / f"cenas_{k // 12:03d}.jpg")
    fps = c["fps"]
    for nome, frs in json.load(open(pasta / "seqs.json")):
        if nome.startswith("s"):
            montar([(pasta / "seq" / nome / f"{j:02d}.jpg", f"{fr / fps:.2f}") for j, fr in enumerate(frs)], fl / f"seq_{nome}.jpg")
    with ThreadPoolExecutor() as poucos:
        list(poucos.map(lambda n: montar_seq(pasta, [n]), [n for n, _ in json.load(open(pasta / "seqs.json")) if n.startswith("k")]))


def tamanho_na_folha(pasta: Path) -> tuple[int, int]:
    """Meio quadro, na proporção do vídeo."""
    from PIL import Image
    with Image.open(next((pasta / "quadros").glob("*.jpg"))) as im:
        return im.width // 2, im.height // 2


def montar_seq(pasta: Path, nomes: list[str]) -> None:
    """Folha de uma sequência de corte (k...) sob pedido."""
    from PIL import Image, ImageDraw, ImageFont
    c = json.loads((pasta / "cenas.json").read_text(encoding="utf-8"))
    fps = c["fps"]
    seqs = dict((n, f) for n, f in json.load(open(pasta / "seqs.json")))
    fonte = ImageFont.truetype("arial.ttf", 22)
    TW, TH = tamanho_na_folha(pasta)
    for nome in nomes:
        frs = seqs[nome]
        img = Image.new("RGB", (TW * 4, TH * 3), "black")
        d = ImageDraw.Draw(img)
        for j, fr in enumerate(frs):
            im = Image.open(pasta / "seq" / nome / f"{j:02d}.jpg").resize((TW, TH))
            x, y = (j % 4) * TW, (j // 4) * TH
            img.paste(im, (x, y))
            d.text((x + 4, y + 2), f"{fr / fps:.2f}", fill="yellow", font=fonte)
        img.save(pasta / "folhas" / f"seq_{nome}.jpg", quality=85)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    pasta = Path(sys.argv[1]).resolve()
    etapas = sys.argv[2:] or ["transcrever", "separar", "diferencas", "sons", "batida", "alinhar", "quadros", "ocr", "folhas"]
    if etapas[0] == "seq":
        montar_seq(pasta, etapas[1:])
        sys.exit()
    with ThreadPoolExecutor(1) as ao_lado:
        cortes = ao_lado.submit(diferencas, pasta) if "diferencas" in etapas else None
        # o tempo que aparece em "diferencas" é só o que faltou quando a placa terminou
        ordem = [e for e in etapas if e != "diferencas"]
        if cortes:
            ordem.insert(ordem.index("alinhar") if "alinhar" in ordem else len(ordem), "diferencas")
        for e in ordem:
            print(e, flush=True)
            if e == "diferencas":
                cortes.result()
            else:
                globals()[e](pasta)
    print("ok")
