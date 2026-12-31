# Tira o fundo de uma imagem com o BiRefNet (ONNX, no processador). Uso: recorte.py <modelo> <entrada> <saida.png>
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

modelo, entrada, saida = sys.argv[1:4]
imagem = ImageOps.exif_transpose(Image.open(entrada)).convert('RGB')
x = np.asarray(imagem.resize((1024, 1024), Image.LANCZOS), dtype=np.float32) / 255
x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)

opcoes = ort.SessionOptions()
opcoes.enable_cpu_mem_arena = False  # 16 GB de máquina: a memória volta assim que a conta termina
sessao = ort.InferenceSession(modelo, opcoes, providers=['CPUExecutionProvider'])
y = sessao.run(None, {sessao.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[-1][0, 0]
mascara = 1 / (1 + np.exp(-y))
mascara = Image.fromarray((mascara * 255).astype(np.uint8)).resize(imagem.size, Image.LANCZOS)
imagem.putalpha(mascara)
imagem.save(saida)
