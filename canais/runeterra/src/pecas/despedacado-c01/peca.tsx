import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Quadro despedaçado',
  descricao: 'Página branca com título e esfera: a câmera passeia pela arte num quadro largo e, na palavra, o quadro se parte em cacos que se afastam do ponto do impacto e ficam pairando. Para algo ou alguém quebrado, ruína e colapso.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    tempoQuebra: { tipo: 'numero', rotulo: 'O quadro se parte em (s)', padrao: 2 },
    impactoX: { tipo: 'numero', rotulo: 'Ponto do impacto, X (0 a 1)', padrao: 0.6 },
    impactoY: { tipo: 'numero', rotulo: 'Ponto do impacto, Y (0 a 1)', padrao: 0.45 },
    abertura: { tipo: 'numero', rotulo: 'Quanto os cacos se afastam (0 a 1)', padrao: 0.5 },
  },
}

type Campos = Parameters<typeof enquadre>[0] & { titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; tempoQuebra?: number; impactoX?: number; impactoY?: number; abertura?: number }
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 7.3) * 43758.5453
  return x - Math.floor(x)
}
const W = 1540, H = 780, COL = 5, LIN = 3

// Vértices de uma grade torta; cada célula vira dois cacos triangulares.
const vertice = (c: number, l: number): [number, number] => [
  (c / COL) * W + (c > 0 && c < COL ? (rnd(c * 7 + l * 31) - 0.5) * 190 : 0),
  (l / LIN) * H + (l > 0 && l < LIN ? (rnd(c * 13 + l * 17 + 50) - 0.5) * 150 : 0),
]
const CACOS = Array.from({ length: COL * LIN }, (_, i) => {
  const c = i % COL, l = Math.floor(i / COL)
  const [a, b, d, e] = [vertice(c, l), vertice(c + 1, l), vertice(c + 1, l + 1), vertice(c, l + 1)]
  return rnd(i + 90) > 0.5 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]]
}).flat()

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const entra = p(0, 0.45)
  const tq = campos.tempoQuebra ?? 2
  const quebra = p(tq, 0.4, Easing.out(Easing.back(1.6)))
  const abalo = T >= tq ? Math.exp(-(T - tq) * 7) : 0
  const ix = (campos.impactoX ?? 0.6) * W, iy = (campos.impactoY ?? 0.45) * H
  const forca = (campos.abertura ?? 0.5) * 0.16
  const arte = campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} /> : null

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 190, top: 180, width: W, height: H, transform: `translate(${(1 - entra) * 1900 + Math.sin(T * 75) * 14 * abalo}px, ${Math.cos(T * 60) * 12 * abalo}px)` }}>
        {quebra <= 0 ? (
          <>
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>{arte}</div>
            <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}` }} />
          </>
        ) : CACOS.map((pts, i) => {
          const mx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, my = (pts[0][1] + pts[1][1] + pts[2][1]) / 3
          const paira = Math.sin(T * 1.7 + i * 1.3) * 5 * quebra
          const dx = (mx - ix) * forca * quebra, dy = (my - iy) * forca * quebra + paira
          const g = (rnd(i + 200) - 0.5) * 9 * quebra
          return (
            <div key={i} style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px) rotate(${g}deg)`, transformOrigin: `${mx}px ${my}px` }}>
              <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', clipPath: `polygon(${pts.map(([x, y]) => `${x}px ${y}px`).join(', ')})` }}>{arte}</div>
              <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                <polygon points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={cor} strokeWidth={3} strokeLinejoin="round" />
              </svg>
            </div>
          )
        })}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
