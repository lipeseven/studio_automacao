import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const daArte = (c: Record<string, any>, s: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + s]])) as CamposEnquadre

export const meta: MetaDaPeca = {
  nome: 'Palavra entre aspas',
  descricao: 'Meme de dois tempos ao lado de uma palavra: na ressalva, o meme desvia o olhar e aspas enormes caem na palavra, que entorta. Para elogios e amizades duvidosas.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Meme: primeiro tempo' }, imagem2: { tipo: 'imagem', rotulo: 'Meme: segundo tempo' },
    palavra: { tipo: 'texto', rotulo: 'Palavra', padrao: '' }, tempoPalavra: num('Palavra entra em (s)', 0.9),
    ressalva: { tipo: 'texto', rotulo: 'Ressalva', padrao: '' }, tempoRessalva: num('Desvia o olhar em (s)', 1.5),
    zoomDe: num('Tempo 1: zoom inicial', 1.63), zoomAte: num('Tempo 1: zoom final', 1.68), focoX: num('Tempo 1: foco X', 0.03), focoY: num('Tempo 1: foco Y', 0.95), focoXAte: num('Tempo 1: foco X no fim', -1), focoYAte: num('Tempo 1: foco Y no fim', -1),
    zoomDe2: num('Tempo 2: zoom inicial', 1.63), zoomAte2: num('Tempo 2: zoom final', 1.68), focoX2: num('Tempo 2: foco X', 0.94), focoY2: num('Tempo 2: foco Y', 0.95), focoXAte2: num('Tempo 2: foco X no fim', -1), focoYAte2: num('Tempo 2: foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const W = 640, H = 700

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.6))
  const cor = identidade.paleta.texto ?? '#111'
  const a = enquadre(daArte(campos, ''), frame, quadros, { zoomAte: 1.68, focoY: 0.95 })
  const b = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.68, focoY: 0.95 })
  const tw = campos.tempoPalavra ?? 0.9, tr = campos.tempoRessalva ?? 1.5
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const chega = P(0, 0.45, peso), pw = P(tw, 0.35, peso)
  const olha = P(tr + 0.1, 0.12)
  const asp = [P(tr, 0.3, Easing.out(Easing.bounce)), P(tr + 0.16, 0.3, Easing.out(Easing.bounce))]
  const torta = P(tr + 0.2, 0.5, Easing.out(Easing.back(2.6)))
  const res = P(tr + 0.12, 0.4, peso)
  const camada = (src: string, e: { z: number; origem: string }, op: number) => <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem, opacity: op }} />
  const aspas = (x: number, e: number, vira: boolean) => (
    <g transform={`translate(${x} ${430 - (1 - e) * 560}) rotate(${vira ? 180 : 0}) scale(1.25)`} fill={cor} opacity={e > 0 ? 1 : 0}>
      <path d="M -46 34 Q -58 -26 -8 -50 L -2 -34 Q -26 -20 -24 -2 Q 0 -2 0 20 Q -2 44 -24 44 Q -42 44 -46 34 Z" /><path d="M 16 34 Q 4 -26 54 -50 L 60 -34 Q 36 -20 38 -2 Q 62 -2 62 20 Q 60 44 38 44 Q 20 44 16 34 Z" />
    </g>
  )

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 190, top: 280, width: W, height: H, transform: `translateY(${(1 - chega) * 820}px) translateX(${-olha * 26}px) rotate(${-2 - olha * 3 + Math.sin(T * 2.6) * 0.8}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          {camada(campos.imagem, a, 1)}
          {olha > 0 ? camada(campos.imagem2 || campos.imagem, b, olha) : null}
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
      </div>
      <div style={{ position: 'absolute', left: 900, width: 960, top: 430, textAlign: 'center', fontSize: 200, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, pw * 1.5), transform: `translateX(${(1 - pw) * 420}px) translateY(${torta * 12}px) rotate(${torta * 5}deg)`, transformOrigin: '20% 80%' }}>{campos.palavra}</div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{aspas(1020, asp[0], false)}{aspas(1752, asp[1], true)}</svg>
      {campos.ressalva ? <div style={{ position: 'absolute', left: 900, width: 960, top: 740, textAlign: 'center', fontSize: 104, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, res), transform: `translateY(${(1 - res) * 130}px) rotate(-2deg)` }}>{campos.ressalva}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
