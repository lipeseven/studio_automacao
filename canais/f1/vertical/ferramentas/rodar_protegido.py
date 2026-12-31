"""Roda um script de preparo preso à pasta de trabalho: ele só grava dentro dela e não abre nada de um acervo. Os originais do acervo
nunca são alterados: o script trabalha numa cópia do mod, e qualquer tentativa de sair da pasta para com o motivo.
Uso: python rodar_protegido.py <pasta de trabalho> <script.py> [argumentos do script]"""
import os, runpy, sys
from pathlib import Path
sys.dont_write_bytecode = True
import cv2, numpy as np  # antes da trava: os pacotes carregam as próprias bibliotecas
import scipy.ndimage, scipy.spatial, scipy.sparse.csgraph  # noqa: F401
from PIL import Image

OBRA, SCRIPT = os.path.normcase(os.path.realpath(sys.argv[1])), os.path.abspath(sys.argv[2])
Image.init()

def real(p):
    return os.path.normcase(os.path.realpath(os.fsdecode(p)))

def grava(p):
    if isinstance(p, int) or p is None: return
    if os.fsdecode(p).lower() in ("nul", os.devnull): return
    r = real(p)
    if r != OBRA and not r.startswith(OBRA + os.sep): raise PermissionError(f"o preparo só grava na pasta de trabalho dele, e tentou mexer em {p}")

def le(p):
    if not isinstance(p, int) and p is not None and "acervo" in real(p).split(os.sep): raise PermissionError(f"o preparo não abre o acervo (só a cópia do mod): {p}")

ESCREVE = os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC | os.O_APPEND
def vigia(evento, a):
    if evento == "open":
        le(a[0])
        if (isinstance(a[1], str) and set(a[1]) & set("wax+")) or (isinstance(a[2], int) and a[2] & ESCREVE): grava(a[0])
    elif evento in ("os.remove", "os.rmdir", "os.mkdir", "os.truncate", "os.chmod", "os.utime"): grava(a[0])
    elif evento in ("os.rename", "os.link", "os.symlink"): le(a[0]); grava(a[0]); grava(a[1])
    elif evento in ("subprocess.Popen", "os.system", "os.startfile", "os.exec", "os.spawn", "_winapi.CreateProcess", "socket.connect"): raise PermissionError(f"o preparo não abre outros programas nem a internet ({evento})")

def imwrite(arquivo, imagem, *resto):
    """O cv2 grava por fora do Python; assim passa pela trava (e aceita acento no caminho)."""
    ok, dados = cv2.imencode(os.path.splitext(str(arquivo))[1], imagem, *resto)
    with open(arquivo, "wb") as f: f.write(dados.tobytes())
    return ok
cv2.imwrite = imwrite

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "comum/ferramentas"))  # leitor do .kn5
sys.path.insert(0, os.path.dirname(SCRIPT))
sys.argv = sys.argv[2:]
sys.addaudithook(vigia)
runpy.run_path(SCRIPT, run_name="__main__")
