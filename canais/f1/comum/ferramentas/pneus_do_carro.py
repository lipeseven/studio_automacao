# Recorta a roda dianteira de um carro .glb (pneu + aro) e gera um .glb por composto, trocando a textura do pneu.
# Uso: python pneus_do_carro.py <carro.glb> <pasta_saida> macio=<tex> medio=<tex> duro=<tex>
import io, json, struct, sys
from pathlib import Path
from PIL import Image

PNEU = ("TIRE_SIDES", "TIRE_TREAD")


def ler(arq):
    b = Path(arq).read_bytes()
    n = struct.unpack_from("<I", b, 12)[0]
    return json.loads(b[20:20 + n]), b[20 + n + 8:]


def abrir_textura(arq):
    raw = bytearray(Path(arq).read_bytes())
    if raw[84:88] == b"DX10":   # o Pillow não lê as variantes sRGB: marca como UNORM
        f = struct.unpack_from("<I", raw, 128)[0]
        if f in (72, 75, 78, 99):
            struct.pack_into("<I", raw, 128, f - 1)
    return Image.open(io.BytesIO(bytes(raw))).convert("RGB")


def recortar(g, bin_, textura, saida, raiz="WHEEL_LF", fora=("RIM_BLUR",)):
    nos = g["nodes"]
    pai = {c: i for i, n in enumerate(nos) for c in n.get("children", [])}
    r = next(i for i, n in enumerate(nos) if n.get("name") == raiz)
    novos, ordem = {}, []

    def copiar(i, so=None):
        k = len(ordem)
        n = {x: v for x, v in nos[i].items() if x != "children"}
        ordem.append(n)
        filhos = [so] if so is not None else [c for c in nos[i].get("children", [])
                                              if not nos[c].get("name", "").startswith(fora)]
        if filhos:
            n["children"] = [copiar(c) if so is None else c for c in filhos]
        return k

    # os pais da roda ficam (a posição e a escala vêm deles), só com o caminho até ela
    cadeia = [r]
    while cadeia[0] in pai:
        cadeia.insert(0, pai[cadeia[0]])
    anteriores = []
    for i in cadeia[:-1]:
        anteriores.append({x: v for x, v in nos[i].items() if x != "children"})
        ordem.append(anteriores[-1])
    topo = copiar(r)
    for k, n in enumerate(anteriores):
        n["children"] = [k + 1 if k + 1 < len(anteriores) else topo]

    saidas = {"bufferViews": [], "accessors": [], "materials": [], "textures": [], "images": [], "meshes": []}
    dados = bytearray()

    def vista(bytes_, extra=None):
        while len(dados) % 4:
            dados.append(0)
        v = {"buffer": 0, "byteOffset": len(dados), "byteLength": len(bytes_), **(extra or {})}
        dados.extend(bytes_)
        saidas["bufferViews"].append(v)
        return len(saidas["bufferViews"]) - 1

    def fatia(i):
        v = g["bufferViews"][i]
        a = v.get("byteOffset", 0)
        return bin_[a:a + v["byteLength"]], {x: v[x] for x in ("byteStride", "target") if x in v}

    def uma_vez(tipo, i, fazer):
        if (tipo, i) not in novos:
            item = fazer()
            saidas[tipo].append(item)
            novos[tipo, i] = len(saidas[tipo]) - 1
        return novos[tipo, i]

    def acessor(i):
        def fazer():
            a = dict(g["accessors"][i])
            if ("v", a["bufferView"]) not in novos:
                novos["v", a["bufferView"]] = vista(*fatia(a["bufferView"]))
            a["bufferView"] = novos["v", a["bufferView"]]
            return a
        return uma_vez("accessors", i, fazer)

    def imagem(i, troca):
        def fazer():
            if troca:
                buf = io.BytesIO()
                abrir_textura(textura).save(buf, "JPEG", quality=93)
                return {"bufferView": vista(buf.getvalue()), "mimeType": "image/jpeg"}
            im = dict(g["images"][i])
            im["bufferView"] = vista(fatia(im["bufferView"])[0])
            return im
        return uma_vez("images", (i, troca), fazer)

    def texturas(obj, troca):
        if isinstance(obj, dict):
            o = {}
            for k, v in obj.items():
                if k.endswith("Texture") and isinstance(v, dict) and "index" in v:
                    i, t = v["index"], troca and k == "baseColorTexture"
                    o[k] = {**v, "index": uma_vez("textures", (i, t), lambda: {**g["textures"][i], "source": imagem(g["textures"][i]["source"], t)})}
                else:
                    o[k] = texturas(v, troca)
            return o
        return obj

    for n in ordem:
        if "mesh" in n:
            m = g["meshes"][n["mesh"]]
            prims = []
            for p in m["primitives"]:
                q = dict(p)
                q["attributes"] = {k: acessor(v) for k, v in p["attributes"].items()}
                if "indices" in p:
                    q["indices"] = acessor(p["indices"])
                mat = g["materials"][p["material"]]
                if "WHEEL_HUB" in mat.get("name", ""):   # calota com patrocinador da equipe: o pneu serve a qualquer carro
                    mat = {"name": mat["name"], "doubleSided": True,
                           "pbrMetallicRoughness": {"baseColorFactor": [0.03, 0.03, 0.035, 1], "metallicFactor": 0.85, "roughnessFactor": 0.35}}
                q["material"] = uma_vez("materials", p["material"], lambda: texturas(mat, mat.get("name") in PNEU))
                prims.append(q)
            n["mesh"] = uma_vez("meshes", n["mesh"], lambda: {**m, "primitives": prims})

    j = {"asset": g["asset"], "scene": 0, "scenes": [{"nodes": [0]}], "nodes": ordem,
         **{k: v for k, v in saidas.items() if v}, "buffers": [{"byteLength": len(dados)}]}
    for k in ("samplers", "extensionsUsed"):
        if k in g:
            j[k] = g[k]
    t = json.dumps(j).encode()
    t += b" " * (-len(t) % 4)
    dados.extend(b"\0" * (-len(dados) % 4))
    Path(saida).write_bytes(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(t) + 8 + len(dados))
                            + struct.pack("<II", len(t), 0x4E4F534A) + t + struct.pack("<II", len(dados), 0x004E4942) + bytes(dados))


if __name__ == "__main__":
    carro, saida, pares = sys.argv[1], Path(sys.argv[2]), sys.argv[3:]
    saida.mkdir(parents=True, exist_ok=True)
    g, b = ler(carro)
    for par in pares:
        nome, tex = par.split("=", 1)
        recortar(json.loads(json.dumps(g)), b, tex, saida / f"pneu_{nome}.glb")
        print(saida / f"pneu_{nome}.glb", (saida / f"pneu_{nome}.glb").stat().st_size)
