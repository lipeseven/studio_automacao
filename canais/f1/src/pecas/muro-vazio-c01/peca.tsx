import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Posto vazio com palavra atrás',
  descricao: 'Foto real escurecida em cinza, com uma parte recortada em cor na frente. A palavra gigante passa entre os dois planos e troca uma vez. Para abrir assunto de ausência.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    proporcao: { tipo: 'numero', rotulo: 'Largura ÷ altura da foto', padrao: 1.333 },
    recorte: { tipo: 'texto', rotulo: 'Contorno da parte em cor', padrao: '' },
    palavra1: { tipo: 'texto', rotulo: 'Primeira palavra', padrao: '' },
    palavra2: { tipo: 'texto', rotulo: 'Segunda palavra (use / para quebrar)', padrao: '' },
    data: { tipo: 'texto', rotulo: 'Data', padrao: '' },
    tempoTroca: { tipo: 'numero', rotulo: 'Troca da palavra', padrao: 0.6 },
    tempoData: { tipo: 'numero', rotulo: 'Data entra', padrao: 1.3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const [fx, fy] = origem.split(' ').map((x) => parseFloat(x) / 100)
  const L = Math.max(1920, 1080 * (c.proporcao ?? 1.333))
  const A = L / (c.proporcao ?? 1.333)
  const caixa: React.CSSProperties = { position: 'absolute', width: L, height: A, left: (1920 - L) * fx, top: (1080 - A) * fy }
  const troca = p(c.tempoTroca ?? 0.6, 0.45)
  const data = p(c.tempoData ?? 1.3, 0.6)
  const claro = identidade.paleta.fundo
  const contorno = String(c.recorte ?? '').trim()
  const anda = interpolate(f, [0, quadros], [0, 1], K)
  const palavra = (texto: string, corpo: number, sobe: number, op: number) => (
    <div style={{ position: 'absolute', left: 90 - anda * 26, top: 110 + sobe, opacity: op, color: claro, fontSize: corpo, lineHeight: 0.98, textTransform: 'uppercase', whiteSpace: 'pre', textShadow: '0 10px 50px rgba(0,0,0,.5)' }}>{texto.split('/').join('\n')}</div>
  )
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(c.imagem)} style={{ ...caixa, filter: 'grayscale(1) brightness(.42) contrast(1.05)' }} />
      </AbsoluteFill>
      {c.palavra1 ? palavra(c.palavra1, 560, -troca * 240, p(-0.15, 0.4) * (1 - troca)) : null}
      {c.palavra2 ? palavra(c.palavra2, 410, (1 - troca) * 260, troca) : null}
      {contorno ? (
        <AbsoluteFill style={{ transform: `scale(${z * (1 + anda * 0.035)})`, transformOrigin: origem, filter: 'drop-shadow(-26px 10px 40px rgba(0,0,0,.65))' }}>
          <Img src={staticFile(c.imagem)} style={{ ...caixa, clipPath: `polygon(${contorno})` }} />
        </AbsoluteFill>
      ) : null}
      {c.data ? (
        <div style={{ position: 'absolute', left: 96, top: 950, overflow: 'hidden' }}>
          <div style={{ fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 58, letterSpacing: 2, color: claro, transform: `translateY(${(1 - data) * 110}%)`, lineHeight: 1.2 }}>{c.data}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
