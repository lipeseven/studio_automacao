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

for i, t in enumerate(trabalhos):
    segmentos, info = modelo.transcribe(ler_audio(t["audio"]), language="pt", word_timestamps=True, vad_filter=False, condition_on_previous_text=False, beam_size=5)
    palavras = []
    for s in segmentos:
        for p in s.words or []:
            palavras.append({"p": p.word.strip(), "i": round(p.start, 3), "f": round(p.end, 3)})
    json.dump({"duracao": round(info.duration, 3), "palavras": palavras}, open(t["saida"], "w", encoding="utf-8"), ensure_ascii=False)
    print("ok", i + 1, flush=True)
