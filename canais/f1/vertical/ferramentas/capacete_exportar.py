# blender-launcher -b vertical/dados/modelos3d/capacete/capacete.blend -P capacete_exportar.py -- <pasta das texturas> <saida.glb> (caminhos completos)
# Versão leve do capacete para o vídeo. Roda num Blender em segundo plano: o .blend original só é lido, nunca salvo.
import bpy,sys,json,os
import numpy as np
S,SAI=sys.argv[-2:]
ESC=0.122
cena=bpy.data.scenes['capacete']; bpy.context.window.scene=cena
O={k:cena.objects[n] for k,n in dict(casco='Helmet_main_Helmet_main_0',comp='Helmet_Component_Helmet_Component_0',forro='Helmet_inside_Helmet_inside_0',vidro='Helmet_glass_Helmet_glass_0').items()}
def so(o):
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
partes=[]
for k,o in O.items():
    c=o.copy(); c.data=o.data.copy(); cena.collection.objects.link(c); M=o.matrix_world.copy(); c.parent=None; c.matrix_world=M
    so(c); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    fonte=c.copy(); fonte.data=c.data.copy(); cena.collection.objects.link(fonte)   # normais originais
    so(c)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.customdata_custom_splitnormals_clear() if c.data.has_custom_normals else None
    bpy.ops.mesh.remove_doubles(threshold=0.0002); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    for p in list(bpy.context.selected_objects):
        us=sorted({q.material_index for q in p.data.polygons}); nome=[p.data.materials[i].name for i in us]; partes.append((k,nome,p,fonte))
def alvo(k,nome,n,p):
    b=max(p.dimensions)
    if k=='casco': return 12200 if n>1000 else n
    if k=='forro': return 900
    if 'viseira_vermelha' in nome: return 5600
    if 'friso_preto' in nome: return 1700
    if k=='vidro' and 'plastico_transparente' in nome: return 330
    if k=='comp' and 'plastico_transparente' in nome: return 900
    if 'botao_vermelho' in nome: return 330 if n<1600 and b>0.12 else 120
    if n>1500: return 160
    if n>300: return 140
    return n
rel=[]
for k,nome,p,fonte in partes:
    n=tris(p); a=alvo(k,nome,n,p); so(p)
    if a<n:
        m=p.modifiers.new('d','DECIMATE'); m.ratio=a/n; m.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='d')
    for q in p.data.polygons: q.use_smooth=True
    m=p.modifiers.new('n','DATA_TRANSFER'); m.object=fonte; m.use_loop_data=True; m.data_types_loops={'CUSTOM_NORMAL'}; m.loop_mapping='POLYINTERP_LNORPROJ' if k=='vidro' else 'NEAREST_POLYNOR'; bpy.ops.object.modifier_apply(modifier='n')
    # canto com normal trocada (pega do outro lado de uma quina): fica com a da própria face
    d=p.data; N=[d.corner_normals[i].vector.copy() for i in range(len(d.loops))]; troca=0
    for q in d.polygons:
        for l in q.loop_indices:
            if N[l].dot(q.normal)<0.55: N[l]=q.normal.copy(); troca+=1
    d.normals_split_custom_set(N); rel.append(('normais corrigidas',nome[0],troca))
    rel.append((k,nome,n,tris(p)))
# materiais simples, com as texturas dentro do arquivo
def mat(nome,cor,img=None,met=0,rug=.3,alfa=1):
    m=bpy.data.materials.new('ef1_'+nome); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(*cor,1); b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=rug; b.inputs['Alpha'].default_value=alfa
    if img:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(S+'/'+img); t.extension='EXTEND'; m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
    if alfa<1: m.surface_render_method='BLENDED'
    return m
MT={'casco':mat('casco',(1,1,1),'casco_arte.png',rug=.25),'letreiro':mat('casco_letreiro',(1,1,1),'casco_letreiro.png',rug=.25),'viseira':mat('viseira',(1,1,1),'viseira_faixa.png',rug=.08),'transparente':mat('transparente',(.75,.85,1),alfa=.22,rug=.08),'friso':mat('friso',(.006,.006,.008)),'botao':mat('botao',(.62,.01,.01),met=.6,rug=.2),'neutro':mat('neutro',(.03,.03,.035),rug=.5),'forro':mat('forro',(.012,.012,.016),rug=.9)}
DE={'casco_riscos':'casco','plastico_transparente':'transparente','botao_vermelho':'botao','viseira_vermelha':'viseira','friso_preto':'friso','borda_viseira':'friso','neutro':'neutro'}
grupos={}
for k,nome,p,_ in partes:
    d=p.data; vel=[m.name for m in d.materials]; g='forro' if k=='forro' else DE[nome[0]]; idx=[q.material_index for q in d.polygons]; uv=d.uv_layers[0].data
    if g=='casco':
        d.materials.clear(); d.materials.append(MT['casco']); d.materials.append(MT['letreiro']); nl=0
        for q in d.polygons:
            P=[(uv[l].uv[0]*4096,(1-uv[l].uv[1])*4096) for l in q.loop_indices]; q.material_index=0
            for j,x0 in enumerate((320,3264)):
                if len(d.polygons)>1000 and all(x0+3<x<x0+509 and 707<y<1725 for x,y in P):
                    q.material_index=1; nl+=1
                    for l,(x,y) in zip(q.loop_indices,P): uv[l].uv=((x-x0+512*j)/1024,1-(y-704)/1024)
        if len(d.polygons)>1000: rel.append(('letreiro',nl))
    else:
        d.materials.clear(); d.materials.append(MT[g])
        for q in d.polygons: q.material_index=0
        if g=='viseira':
            for l in uv: x,y=l.uv[0]*4096,(1-l.uv[1])*4096; l.uv=((x-540)/3016,1-(y-584)/256)
        elif d.uv_layers: d.uv_layers.remove(d.uv_layers[0])
    grupos.setdefault(g,[]).append(p)
fim=[]
for g,ps in grupos.items():
    so(ps[0]); [x.select_set(True) for x in ps]
    if len(ps)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; o.name='ef1_'+g; o.data.name='ef1_'+g
    for a in [a.name for a in o.data.attributes if a.name in('alt',)]: o.data.attributes.remove(o.data.attributes[a])
    V=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); fim.append((g,tris(o),V.min(0).round(3).tolist(),V.max(0).round(3).tolist()))
    o.scale=(ESC,)*3; o.location=(0,-0.004,0.068+0.878*ESC); so(o); bpy.ops.object.transform_apply(location=True,rotation=False,scale=True)
for x in bpy.context.selected_objects: x.select_set(False)
for ob in cena.objects:
    if ob.name.startswith('ef1_'): ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=SAI,export_format='GLB',use_selection=True,use_active_scene=True,export_yup=True,export_apply=False,export_animations=False,export_image_format='AUTO',export_tangents=False,export_attributes=False,export_vertex_color='NONE')
json.dump(dict(partes=rel,fim=fim,total=sum(f[1] for f in fim),bytes=os.path.getsize(SAI)),open(S+'/rel.json','w'),indent=0)
