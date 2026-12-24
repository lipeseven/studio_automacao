"""Foto de estúdio de um modelo .glb com fundo transparente e sombra de contato. Sem nada de assunto.
Uso: blender --background --factory-startup --python render3d.py -- pedido.json
Pedido: {modelo, saida, vista: lado|cima|tres_quartos|frente, virar, escuro, largura, altura, amostras}
Grava a imagem em `saida` (por troca de nome, nunca pela metade) ou o motivo da falha em `saida`.erro."""
import json, math, os, sys, traceback
from pathlib import Path

import bpy
from mathutils import Vector

VISTAS = {"lado": (90, 5), "cima": (90, 90), "tres_quartos": (38, 9), "frente": (0, 7)}  # (azimute a partir do bico, elevação)
ESCONDER = ("BLUR", "DAMAGE", "DIRT")  # peças de efeito que os modelos de jogo trazem ligadas


def placa(cena):
    """Liga a placa de vídeo quando houver; sem ela, o processador."""
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for tipo in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = tipo
            prefs.get_devices()
            usados = [d for d in prefs.devices if d.type == tipo]
            if not usados:
                continue
            for d in prefs.devices:
                d.use = d.type == tipo
            cena.cycles.device = "GPU"
            return
        except Exception:
            continue
    cena.cycles.device = "CPU"


def luz(cena, nome, tipo, energia, local, alvo, tamanho=None, cor=(1, 1, 1), sombra=True):
    dado = bpy.data.lights.new(nome, tipo)
    dado.energy, dado.color, dado.use_shadow = energia, cor, sombra
    if tamanho:
        dado.size = tamanho
    obj = bpy.data.objects.new(nome, dado)
    obj.location = local
    obj.rotation_euler = (Vector(alvo) - Vector(local)).to_track_quat("-Z", "Y").to_euler()
    cena.collection.objects.link(obj)


def main(pedido):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=pedido["modelo"])
    malhas = []
    for o in cena.objects:
        if o.type != "MESH":
            continue
        nomes, pai = [], o
        while pai:
            nomes.append(pai.name.upper())
            pai = pai.parent
        if any(p in n for n in nomes for p in ESCONDER):
            o.hide_render = True
        else:
            malhas.append(o)
    if not malhas:
        raise RuntimeError("O modelo não tem peça visível.")

    def caixa():
        bpy.context.view_layer.update()
        pontos = [o.matrix_world @ Vector(c) for o in malhas for c in o.bound_box]
        return pontos, Vector([min(p[i] for p in pontos) for i in range(3)]), Vector([max(p[i] for p in pontos) for i in range(3)])

    _, menor, maior = caixa()
    medida = maior - menor
    # Põe o comprimento no eixo Y (bico em -Y, como o glTF entrega), do tamanho de 5,6 unidades e apoiado no chão.
    raiz = bpy.data.objects.new("raiz", None)
    cena.collection.objects.link(raiz)
    for o in [o for o in cena.objects if o.parent is None and o != raiz]:
        o.parent = raiz
    giro = (90 if medida.x > medida.y else 0) + (180 if pedido.get("virar") else 0)
    raiz.rotation_euler.z = math.radians(giro)
    raiz.scale = (5.6 / max(medida.x, medida.y),) * 3
    _, menor, maior = caixa()
    raiz.location = (-(menor.x + maior.x) / 2, -(menor.y + maior.y) / 2, -menor.z)
    pontos, menor, maior = caixa()
    meio = (menor + maior) / 2

    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.002))
    bpy.context.object.is_shadow_catcher = True

    escuro = bool(pedido.get("escuro"))
    mundo = bpy.data.worlds.new("estudio")
    cena.world = mundo
    mundo.use_nodes = True
    fundo = mundo.node_tree.nodes["Background"]
    fundo.inputs["Color"].default_value = (0.8, 0.82, 0.86, 1)
    fundo.inputs["Strength"].default_value = 0.22 if escuro else 0.7
    luz(cena, "teto", "AREA", 260 if escuro else 320, (0, 0, 6), (0, 0, 0), 7)
    luz(cena, "chave", "AREA", 420, (6, -4, 3.5), meio, 3, sombra=False)  # só o teto faz sombra: as de lado riscavam um retângulo no fundo vazado
    luz(cena, "recorte", "AREA", 500 if escuro else 250, (-5, 4, 2.5), meio, 2, sombra=False)

    azimute, elevacao = VISTAS.get(pedido.get("vista"), VISTAS["lado"])
    a, e = math.radians(azimute), math.radians(elevacao)
    direcao = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))  # do carro para a câmera
    camera = bpy.data.cameras.new("camera")
    camera.lens = 110 if pedido.get("vista") != "tres_quartos" else 75
    olho = bpy.data.objects.new("camera", camera)
    cena.collection.objects.link(olho)
    cena.camera = olho
    if pedido.get("vista") == "cima":
        olho.rotation_euler = (0, 0, math.radians(90))  # deitado: comprimento na horizontal, bico à esquerda
    else:
        olho.rotation_euler = (-direcao).to_track_quat("-Z", "Y").to_euler()

    cena.render.engine = "CYCLES"
    cena.render.resolution_x, cena.render.resolution_y = pedido["largura"], pedido["altura"]
    cena.render.film_transparent = True
    cena.render.image_settings.file_format = "PNG"
    cena.render.image_settings.color_mode = "RGBA"
    cena.cycles.samples = pedido.get("amostras", 96)
    cena.cycles.use_denoising = True
    cena.view_settings.view_transform = "AgX"
    cena.view_settings.look = "AgX - Medium High Contrast"
    placa(cena)

    bpy.context.view_layer.update()
    onde, _ = olho.camera_fit_coords(bpy.context.evaluated_depsgraph_get(), [v for p in pontos for v in p])
    olho.location = meio + (Vector(onde) - meio) * 1.04

    provisorio = pedido["saida"] + ".tmp.png"
    cena.render.filepath = provisorio
    try:
        bpy.ops.render.render(write_still=True)
    except Exception:
        cena.cycles.device = "CPU"  # sem memória na placa: termina no processador
        bpy.ops.render.render(write_still=True)
    os.replace(provisorio, pedido["saida"])


pedido = json.loads(Path(sys.argv[sys.argv.index("--") + 1]).read_text(encoding="utf-8"))
try:
    main(pedido)
except Exception:
    Path(pedido["saida"] + ".erro").write_text(traceback.format_exc()[-600:], encoding="utf-8")
