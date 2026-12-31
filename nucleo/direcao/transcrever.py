# Transcrição com marcas de tempo por palavra (faster-whisper, na placa). Usa só modelo já baixado: nunca baixa nada.
# Uso: python transcrever.py trabalhos.json   (lista de { audio, saida }). Imprime "ok N" a cada áudio pronto.
import json
import os
import subprocess
import sys

import numpy as np

os.environ.setdefault("HF_HUB_OFFLINE", "1")
# As bibliotecas CUDA (cuBLAS, cuDNN) vêm junto do PyTorch da .venv: o ctranslate2 só precisa achá-las.
for pasta in (os.path.join(os.path.dirname(sys.executable), "..", "Lib", "site-packages", "torch", "lib"),):
    if os.path.isdir(pasta):
        os.add_dll_directory(os.path.abspath(pasta))
        os.environ["PATH"] = os.path.abspath(pasta) + os.pathsep + os.environ["PATH"]
from faster_whisper import WhisperModel


def ler_audio(caminho):
    # O leitor de áudio embutido não casa com a versão do PyAV desta máquina: o ffmpeg decodifica (16 kHz, mono).
    bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", caminho, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(bruto, dtype=np.float32)


trabalhos = json.load(open(sys.argv[1], encoding="utf-8"))
modelo = None
for nome, dispositivo, tipo in (("large-v3-turbo", "cuda", "float16"), ("medium", "cuda", "int8_float16"), ("small", "cpu", "int8")):
    try:
        modelo = WhisperModel(nome, device=dispositivo, compute_type=tipo)
        print("modelo", nome, dispositivo, flush=True)
        break
    except Exception as e:  # sem placa ou sem o modelo: tenta o próximo, menor
        print("sem", nome, str(e)[:120], flush=True)
if modelo is None:
    sys.exit("Nenhum modelo do Whisper disponível.")

TAXA = 16000
PASSO = 0.03  # s por medida de volume
PALAVRA_LONGA = 2.0  # palavra mais comprida que isto engoliu fala
VOZ_SEM_PALAVRA = 1.2  # s de voz num buraco sem palavra nenhuma


def voz_de(audio):
    n = int(TAXA * PASSO)
    rms = np.sqrt(np.mean(audio[: len(audio) // n * n].reshape(-1, n) ** 2, axis=1)) if len(audio) >= n else np.zeros(1)
    return rms > max(np.percentile(rms, 10) * 4, np.percentile(rms, 95) * 0.08)


IDIOMA = "pt"  # o trabalho pode pedir outro; "" deixa o Whisper descobrir (vídeo-modelo em outra língua)


def ouvir(audio, inicio=0.0):
    segmentos, _ = modelo.transcribe(audio, language=IDIOMA or None, word_timestamps=True, vad_filter=False, condition_on_previous_text=False, beam_size=5)
    return [{"p": p.word.strip(), "i": round(inicio + p.start, 3), "f": round(inicio + p.end, 3)} for s in segmentos for p in s.words or []]


def suspeitos(palavras, voz, duracao):
    """Intervalos (entre palavras boas) em que o Whisper pulou fala: buraco com voz, ou uma palavra esticada."""
    boas = [p for p in palavras if p["f"] - p["i"] <= PALAVRA_LONGA]
    limites = [0.0] + [x for p in boas for x in (p["i"], p["f"])] + [duracao]
    achados = []
    for a, b in zip(limites[::2], limites[1::2]):
        esticada = any(p["f"] - p["i"] > PALAVRA_LONGA and p["i"] < b and p["f"] > a for p in palavras)
        if b - a > 0.5 and (esticada or voz[int(a / PASSO) : int(b / PASSO)].sum() * PASSO >= VOZ_SEM_PALAVRA):
            achados.append((a, b))
    return achados


def completar(palavras, audio, voz, a, b, fundo=0):
    """Ouve só o intervalo, que sozinho o Whisper não pula. O que ainda ficar estranho é ouvido mais uma vez."""
    novas = ouvir(audio[int(a * TAXA) : int(b * TAXA)], a)
    if not novas:
        return palavras
    if fundo < 2:
        for x, y in suspeitos([{**p, "i": p["i"] - a, "f": p["f"] - a} for p in novas], voz[int(a / PASSO) :], b - a):
            if y - x < (b - a) * 0.9:
                novas = completar(novas, audio, voz, a + x, a + y, fundo + 1)
    fora = [p for p in palavras if not (p["i"] < b - 0.01 and p["f"] > a + 0.01)]
    return sorted(fora + novas, key=lambda p: p["i"])


for i, t in enumerate(trabalhos):
    IDIOMA = t.get("idioma", "pt")
    audio = ler_audio(t["audio"])
    duracao = len(audio) / TAXA
    palavras = ouvir(audio)
    voz = voz_de(audio)
    for a, b in suspeitos(palavras, voz, duracao):
        palavras = completar(palavras, audio, voz, a, b)
    json.dump({"duracao": round(duracao, 3), "palavras": palavras}, open(t["saida"], "w", encoding="utf-8"), ensure_ascii=False)
    print("ok", i + 1, flush=True)
