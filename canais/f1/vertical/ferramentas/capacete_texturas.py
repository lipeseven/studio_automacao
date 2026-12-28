# Rodar em canais/f1: python vertical/ferramentas/capacete_texturas.py <pasta temporária>
# Texturas leves do capacete: arte do casco 2048 (alfa = onde há pintura), recorte do letreiro na resolução original e faixa da viseira.
import sys,numpy as np
from PIL import Image
P='vertical/dados/modelos3d/capacete/pintura/'; S=sys.argv[1]
PEROLA=np.array([13,13,19.])
def sobre(im,fundo):
    a=np.array(im,float); k=a[...,3:]/255; return np.dstack([a[...,:3]*k+fundo*(1-k),a[...,3]]).round().astype(np.uint8)
art=Image.open(P+'Helmet_main_arte.png').convert('RGBA')
pre=Image.fromarray(sobre(art,PEROLA),'RGBA')
def reduz(im,t): # reduz cor já composta e alfa separados (sem franja)
    return Image.merge('RGBA',[c.resize(t,Image.LANCZOS) for c in im.split()])
reduz(pre,(2048,2048)).save(S+'/casco_arte.png',optimize=True)
at=Image.new('RGBA',(1024,1024)); at.paste(pre.crop((320,704,832,1728)),(0,0)); at.paste(pre.crop((3264,704,3776,1728)),(512,0)); at.save(S+'/casco_letreiro.png',optimize=True)
# faixa: rgb = preto + adesivo; alfa = formato da faixa. O degrau da borda (sobrava um fio vermelho à direita) é preenchido.
m=np.array(Image.open(P+'gerador/faixa_viseira_mascara.png').convert('L')).copy()
ult=np.array([np.nonzero(m[:,x]>127)[0].max() if (m[:,x]>127).any() else 0 for x in range(4096)])
for x in range(2605,3526):
    u=np.nonzero(m[:,x]>127)[0].max(); m[u:u+11,x]=255
print('degrau',[(x,int(ult[x-1]),int(ult[x])) for x in range(700,3400) if abs(int(ult[x])-int(ult[x-1]))>3])
ad=np.array(Image.open(P+'Helmet_glass_faixa.png').convert('RGBA'),float); k=ad[...,3:]/255
rgb=ad[...,:3]*k+np.array([12,12,15.])*(1-k); km=np.maximum(m,ad[...,3])[...,None]/255.; 
fx=Image.fromarray(np.dstack([rgb,km*255]).round().astype(np.uint8),'RGBA').crop((540,584,3556,840)); fx=reduz(fx,(2048,174)); fx.save(S+'/viseira_faixa.png',optimize=True); print(fx.size)
