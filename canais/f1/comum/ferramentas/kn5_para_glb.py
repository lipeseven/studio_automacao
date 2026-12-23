"""Leitor do formato .kn5 do Assetto Corsa (versões 5 e 6)."""
import struct, numpy as np
class L:
    def __init__(s, b): s.b, s.p = b, 0
    def raw(s, n): v = s.b[s.p:s.p+n]; s.p += n; return v
    def u(s): return struct.unpack("<i", s.raw(4))[0]
    def f(s, n=1): return struct.unpack(f"<{n}f", s.raw(4*n))
    def s_(s): return s.raw(s.u()).decode("utf-8", "replace")
    def by(s): return s.raw(1)[0]
def ler(arq):
    r = L(open(arq, "rb").read()); assert r.raw(6) == b"sc6969"; v = r.u()
    if v > 5: r.u()
    tex = {}
    for _ in range(r.u()):
        r.u(); n = r.s_(); tex[n] = r.raw(r.u())
    mats = []
    for _ in range(r.u()):
        m = {"nome": r.s_(), "shader": r.s_(), "blend": r.by(), "teste": r.by(), "prof": r.u() if v > 4 else 0, "p": {}, "t": {}}
        for _ in range(r.u()):
            n = r.s_(); x = r.f(10); m["p"][n] = (x[0], x[3:6])
        for _ in range(r.u()):
            n = r.s_(); r.u(); m["t"][n] = r.s_()
        mats.append(m)
    def no():
        t = r.u(); d = {"tipo": t, "nome": r.s_()}; nf = r.u(); d["ativo"] = r.by()
        if t == 1: d["m"] = r.f(16)
        else:
            d["sombra"], d["visivel"], d["transp"] = r.by(), r.by(), r.by()
            if t == 3:
                d["ossos"] = [(r.s_(), r.f(16)) for _ in range(r.u())]
            passo = 44 if t == 2 else 76
            n = r.u(); d["v"] = np.frombuffer(r.raw(n*passo), "<f4").reshape(n, passo//4).copy()
            ni = r.u(); d["i"] = np.frombuffer(r.raw(ni*2), "<u2").copy()
            d["mat"] = r.u(); r.u()
            if t == 2: r.f(6); d["render"] = r.by()
            else: r.f(2); d["render"] = 1
        d["filhos"] = [no() for _ in range(nf)]
        return d
    raiz = no()
    return v, tex, mats, raiz, len(r.b) - r.p


# ---------------------------------------------------------------- GLB
import io, json, sys
from pathlib import Path
from PIL import Image

ASPEREZA = (("TIRE", 0.92, 0.0), ("CARBON", 0.48, 0.2), ("DECAL", 0.34, 0.05), ("PAINT", 0.3, 0.15), ("MIRROR", 0.08, 1.0),
            ("DISC", 0.45, 0.6), ("WHEEL_HUB", 0.4, 0.5), ("", 0.55, 0.1))
TETO = 2048


def redimensionar(im, tam):
    """RGB e alfa separados: o resize RGBA do Pillow zera a cor onde o alfa é 0 (na pintura o alfa é máscara, não vazio)."""
    rgb, a = im.convert("RGB").resize(tam, Image.LANCZOS), im.getchannel("A").resize(tam, Image.LANCZOS)
    rgb.putalpha(a)
    return rgb


def converter(arq_kn5: str, saida: str, skin: str | None = None, ignorar_da_skin: tuple = ()) -> dict:
    """Carro do Assetto Corsa (.kn5, sem criptografia) → .glb com as texturas da pintura `skin` por cima das do arquivo."""
    _, tex, mats, raiz, _ = ler(arq_kn5)
    por_cima = {}
    if skin:
        fora = {n.lower() for n in ignorar_da_skin}
        por_cima = {f.name.lower(): f for f in Path(skin).iterdir() if f.suffix.lower() in (".dds", ".png") and f.name.lower() not in fora}
    bruto = {n.lower(): b for n, b in tex.items()}

    def abrir(b: bytes):
        # DDS com cabeçalho DX10 em variante sRGB (BC1/2/3): os mesmos blocos da UNORM, que o Pillow sabe ler
        if b[:4] == b"DDS " and b[84:88] == b"DX10" and (f := struct.unpack_from("<I", b, 128)[0]) in (72, 75, 78):
            b = b[:128] + struct.pack("<I", f - 1) + b[132:]
        return Image.open(io.BytesIO(b))

    def imagem(nome):
        n = (nome or "").lower()
        if n in por_cima:
            im = abrir(por_cima[n].read_bytes())
        elif n in bruto:
            im = abrir(bruto[n])
        else:
            return None
        im = im.convert("RGBA")
        if max(im.size) > TETO:
            f = TETO / max(im.size)
            im = redimensionar(im, (max(1, int(im.width * f)), max(1, int(im.height * f))))
        return im

    bin_, g = bytearray(), {"asset": {"version": "2.0", "generator": "kn5_para_glb"}, "scene": 0, "scenes": [{"nodes": [0]}],
                           "nodes": [], "meshes": [], "materials": [], "textures": [], "images": [], "accessors": [], "bufferViews": [],
                           "samplers": [{"wrapS": 10497, "wrapT": 10497}]}

    def vista(dados: bytes, alvo=None):
        while len(bin_) % 4:
            bin_.append(0)
        v = {"buffer": 0, "byteOffset": len(bin_), "byteLength": len(dados)}
        if alvo:
            v["target"] = alvo
        bin_.extend(dados)
        g["bufferViews"].append(v)
        return len(g["bufferViews"]) - 1

    def acessor(a, tipo, comp, alvo, limites=False):
        x = {"bufferView": vista(a.tobytes(), alvo), "componentType": comp, "count": len(a), "type": tipo}
        if limites:
            x["min"], x["max"] = a.min(0).tolist(), a.max(0).tolist()
        g["accessors"].append(x)
        return len(g["accessors"]) - 1

    memo = {}
    for m in mats:
        nome = m["nome"]
        asp, met = next((a, b) for chave, a, b in ASPEREZA if chave in nome.upper())
        dif, det = m["t"].get("txDiffuse"), m["t"].get("txDetail")
        usa_det = m["p"].get("useDetail", (0,))[0] > 0.5 and det
        modo = "BLEND" if m["blend"] == 1 else "MASK" if m["teste"] else "OPAQUE"
        chave = (dif, det if usa_det else None, modo)
        if chave not in memo:
            im = imagem(dif)
            if im is not None and usa_det and (d := imagem(det)) is not None:
                mult = m["p"].get("detailUVMultiplier", (1,))[0]
                a = np.asarray(im, np.float32) / 255
                if mult > 2:      # trama repetida (fibra de carbono): a cor média dela sobre a sombra assada
                    cor = (np.asarray(d, np.float32)[..., :3] / 255).mean((0, 1))
                    rgb = a[..., :3] * cor
                else:             # fórmula do ksPerPixelMultiMap: o alfa da difusa diz onde a camada de detalhe pinta
                    t = max(d.size, im.size)
                    a = np.asarray(redimensionar(im, t), np.float32) / 255
                    c = np.asarray(d.resize(t, Image.LANCZOS), np.float32)[..., :3] / 255
                    rgb = a[..., :3] * (c + (1 - c) * a[..., 3:4])
                im = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).convert("RGBA")
            if im is None:
                memo[chave] = None
            else:
                b = io.BytesIO()
                if modo == "OPAQUE":
                    im.convert("RGB").save(b, "JPEG", quality=90)
                    mime = "image/jpeg"
                else:
                    im.save(b, "PNG", optimize=True)
                    mime = "image/png"
                g["images"].append({"bufferView": vista(b.getvalue()), "mimeType": mime})
                g["textures"].append({"source": len(g["images"]) - 1, "sampler": 0})
                memo[chave] = len(g["textures"]) - 1
        pbr = {"metallicFactor": met, "roughnessFactor": asp}
        if memo[chave] is not None:
            pbr["baseColorTexture"] = {"index": memo[chave]}
        mat = {"name": nome, "pbrMetallicRoughness": pbr, "alphaMode": modo}
        if modo == "MASK":
            mat["alphaCutoff"] = 0.5
        if modo == "BLEND":
            pbr["baseColorFactor"] = [1, 1, 1, 0.35]
        g["materials"].append(mat)

    tris = 0

    def no(d):
        nonlocal tris
        i = len(g["nodes"])
        n = {"name": d["nome"]}
        g["nodes"].append(n)
        if d["tipo"] == 1:
            n["matrix"] = [float(v) for v in d["m"]]   # linha-vetor do DirectX = coluna-vetor do glTF, mesma ordem na memória
        elif d["ativo"] and d["visivel"] and d["render"] and len(d["i"]) and "BLUR" not in d["nome"].upper():
            v = d["v"]
            pos, nor, uv = v[:, 0:3].copy(), v[:, 3:6].copy(), v[:, 6:8].copy()
            nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-8)
            if mats[d["mat"]]["teste"]:      # adesivo colado na peça: 0,6 mm para fora, senão pisca com a peça de baixo
                pos += nor * 0.0006
            prim = {"attributes": {"POSITION": acessor(pos.astype("<f4"), "VEC3", 5126, 34962, True),
                                   "NORMAL": acessor(nor.astype("<f4"), "VEC3", 5126, 34962),
                                   "TEXCOORD_0": acessor(uv.astype("<f4"), "VEC2", 5126, 34962)},
                    "indices": acessor(d["i"].astype("<u2"), "SCALAR", 5123, 34963), "material": d["mat"]}
            g["meshes"].append({"primitives": [prim]})
            n["mesh"] = len(g["meshes"]) - 1
            tris += len(d["i"]) // 3
        filhos = [no(f) for f in d["filhos"] if f["ativo"]]
        if filhos:
            n["children"] = filhos
        return i

    no(raiz)
    g["buffers"] = [{"byteLength": len(bin_)}]
    j = json.dumps(g, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    bin_ += b"\0" * (-len(bin_) % 4)
    with open(saida, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(bin_)))
        f.write(struct.pack("<II", len(j), 0x4E4F534A) + j)
        f.write(struct.pack("<II", len(bin_), 0x004E4942) + bytes(bin_))
    return {"triangulos": tris, "bytes": Path(saida).stat().st_size, "texturas": len(g["images"])}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("uso: python kn5_para_glb.py <carro.kn5> <saida.glb> [pasta_da_pintura] [textura_da_pintura_a_ignorar ...]")
    print(converter(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, tuple(sys.argv[4:])))
