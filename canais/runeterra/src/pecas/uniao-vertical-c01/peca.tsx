import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'União vertical (Aspecto e mortal)',
  descricao: 'Página branca com título e esfera: o celestial desce num painel e flutua, o mortal sobe de baixo e encaixa nele com peso. No modo separar, os dois já estão unidos: o de cima vai embora para o alto e o de baixo perde a cor e tomba. Para união, posse e abandono.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    modo: { tipo: 'opcao', rotulo: 'O que acontece', opcoes: ['unir', 'separar'], padrao: 'unir' },
    imagem: { tipo: 'imagem', rotulo: 'Arte de cima (celestial)', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Arte de cima: zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Arte de cima: zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Arte de cima: foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Arte de cima: foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Arte de cima: foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Arte de cima: foco Y no fim', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte de baixo (mortal)', padrao: '' },
    zoomDe2: { tipo: 'numero', rotulo: 'Arte de baixo: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Arte de baixo: zoom final', padrao: 1.06 },
    focoX2: { tipo: 'numero', rotulo: 'Arte de baixo: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Arte de baixo: foco Y', padrao: 0.4 },
    focoXAte2: { tipo: 'numero', rotulo: 'Arte de baixo: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Arte de baixo: foco Y no fim', padrao: -1 },
    rotuloCima: { tipo: 'texto', rotulo: 'Rótulo do painel de cima', padrao: '' },
    tempoRotuloCima: { tipo: 'numero', rotulo: 'Rótulo de cima entra em (s)', padrao: 0 },
    rotuloBaixo: { tipo: 'texto', rotulo: 'Rótulo do painel de baixo', padrao: '' },
    tempoRotuloBaixo: { tipo: 'numero', rotulo: 'Rótulo de baixo entra em (s)', padrao: 0 },
    ideia1: { tipo: 'texto', rotulo: 'Palavra à esquerda', padrao: '' },
    tempoIdeia1: { tipo: 'numero', rotulo: 'Palavra à esquerda entra em (s)', padrao: 0 },
    ideia2: { tipo: 'texto', rotulo: 'Palavra à direita', padrao: '' },
    tempoIdeia2: { tipo: 'numero', rotulo: 'Palavra à direita entra em (s)', padrao: 0 },
    tempoUne: { tipo: 'numero', rotulo: 'O de baixo sobe e encaixa em (s)', padrao: 1 },
    legenda: { tipo: 'texto', rotulo: 'Legenda embaixo dos painéis', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 0 },
    tempoSepara: { tipo: 'numero', rotulo: 'Separar: o de cima vai embora em (s)', padrao: 1 },
    tempoTomba: { tipo: 'numero', rotulo: 'Separar: o de baixo tomba em (s)', padrao: 2 },
  },
}

type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; modo?: 'unir' | 'separar'; imagem?: string; imagem2?: string
  rotuloCima?: string; tempoRotuloCima?: number; rotuloBaixo?: string; tempoRotuloBaixo?: number
  ideia1?: string; tempoIdeia1?: number; ideia2?: string; tempoIdeia2?: number
  tempoUne?: number; legenda?: string; tempoLegenda?: number; tempoSepara?: number; tempoTomba?: number
}
type Enq = Parameters<typeof enquadre>[0]

const L = 500, W = 920, H = 385, Y1 = 150, Y2 = Y1 + H
const contorno = (r: number) =>
  Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const daArte = (c: Record<string, unknown>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Enq

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const cima = enquadre(campos as Enq, frame, quadros, { zoomAte: 1.06, focoY: 0.3 })
  const baixo = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const separar = campos.modo === 'separar'
  const une = campos.tempoUne ?? 1

  let yCima = 0, yBaixo = 0, giro = 0, cinza = 0, costura = 0
  if (separar) {
    const vai = p(campos.tempoSepara ?? 1, 1.3, Easing.inOut(Easing.cubic))
    const tomba = p(campos.tempoTomba ?? 2, 0.55, Easing.bounce)
    yCima = -vai * 700
    // Sem o de cima, o de baixo ainda fica de pé um instante, vacila e cai.
    const vacila = Math.sin(Math.max(0, T - (campos.tempoSepara ?? 1)) * 6) * 1.1 * vai * (1 - tomba)
    yBaixo = tomba * 105
    giro = vacila - tomba * 6
    cinza = p(campos.tempoTomba ?? 2, 0.9)
    costura = Math.max(0, 1 - vai * 4) * 0.6
  } else {
    const desce = p(0, 0.8, Easing.bezier(0.16, 1, 0.3, 1))
    const sobe = p(une, 0.5, Easing.out(Easing.back(0.8)))
    const solto = 1 - p(une, 0.4)
    yBaixo = (1 - sobe) * 640
    // Flutua sem peso até o encaixe; quando o de baixo passa do alvo, empurra o de cima.
    yCima = -(1 - desce) * 620 - (18 + Math.sin(T * 2.1) * 12) * solto + Math.min(0, yBaixo)
    const bate = une + 0.26
    costura = T >= bate ? Math.exp(-(T - bate) * 2.2) : 0
  }

  const painel = (src: string | undefined, a: { z: number; origem: string }, top: number, transform: string, filtro: string, rotulo: string | undefined, tRot: number, origemGiro: string) => {
    if (!src) return null
    const r = rotulo ? p(tRot, 0.3) : 0
    return (
      <div style={{ position: 'absolute', left: L, top, width: W, height: H, transform, transformOrigin: origemGiro }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: filtro }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}` }} />
        {rotulo ? <div style={{ position: 'absolute', left: 0, right: 0, bottom: 16, textAlign: 'center', fontSize: 72, fontWeight: 700, lineHeight: 1.1, color: '#fff', textShadow: contorno(5), opacity: r, transform: `translateY(${(1 - r) * 24}px)` }}>{rotulo}</div> : null}
      </div>
    )
  }
  const ideia = (t: string | undefined, ini: number, esq: boolean) => {
    if (!t) return null
    const e = p(ini, 0.6, Easing.bezier(0.16, 1, 0.3, 1))
    return <div style={{ position: 'absolute', left: esq ? 20 : L + W + 20, width: esq ? L - 40 : 1920 - L - W - 40, top: 300, textAlign: 'center', fontSize: 100, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: e, transform: `translateY(${-(1 - e) * 150}px)` }}>{t}</div>
  }
  const leg = campos.legenda ? p(campos.tempoLegenda ?? 0, 0.3) : 0

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {painel(campos.imagem, cima, Y1, `translateY(${yCima}px)`, 'none', campos.rotuloCima, campos.tempoRotuloCima ?? 0, '50% 50%')}
      {painel(campos.imagem2, baixo, Y2, `translateY(${yBaixo}px) rotate(${giro}deg)`, `grayscale(${cinza}) brightness(${1 - cinza * 0.3})`, campos.rotuloBaixo, campos.tempoRotuloBaixo ?? 0, '0% 100%')}
      {costura > 0.01 ? <div style={{ position: 'absolute', left: L - 60, width: W + 120, top: Y2 - 60, height: 120, opacity: Math.min(1, costura), background: 'radial-gradient(ellipse 50% 50%, rgba(255,244,200,1) 0%, rgba(255,200,90,0.65) 35%, rgba(255,190,60,0) 72%)' }} /> : null}
      {ideia(campos.ideia1, campos.tempoIdeia1 ?? 0, true)}
      {ideia(campos.ideia2, campos.tempoIdeia2 ?? 0, false)}
      {campos.legenda ? <div style={{ position: 'absolute', left: 0, right: 0, top: Y2 + H + 22, textAlign: 'center', fontSize: 84, fontWeight: 700, lineHeight: 1.15, color: cor, opacity: leg, transform: `translateY(${(1 - leg) * 40}px)` }}>{campos.legenda}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
