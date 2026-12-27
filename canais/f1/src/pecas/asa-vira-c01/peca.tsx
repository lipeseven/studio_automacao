import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Recorte da peça que vira',
  descricao: 'A câmera chega à peça na foto real, um recorte dela se solta para a frente e gira de cabeça para baixo, com o ar passando por linhas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    video: { tipo: 'video', rotulo: 'Vídeo da peça virando (no lugar do recorte)' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    video2: { tipo: 'video', rotulo: 'Vídeo de antes (o carro de fora)' },
    tempoCorte: { tipo: 'numero', rotulo: 'Corte para a peça', padrao: 2.7 },
    recorteX: { tipo: 'numero', rotulo: 'Recorte: começo X', padrao: 0.03 },
    recorteY: { tipo: 'numero', rotulo: 'Recorte: começo Y', padrao: 0.21 },
    recorteL: { tipo: 'numero', rotulo: 'Recorte: largura', padrao: 0.43 },
    recorteA: { tipo: 'numero', rotulo: 'Recorte: altura', padrao: 0.25 },
    rotulo1: { tipo: 'texto', rotulo: 'Rótulo antes de virar', padrao: '' },
    rotulo2: { tipo: 'texto', rotulo: 'Rótulo depois de virar', padrao: '' },
    tempoMoldura: { tipo: 'numero', rotulo: 'Moldura entra', padrao: 2 },
    tempoSolta: { tipo: 'numero', rotulo: 'Recorte se solta', padrao: 3.2 },
    tempoVira: { tipo: 'numero', rotulo: 'Recorte vira', padrao: 4.2 },
    tempoAr: { tipo: 'numero', rotulo: 'Ar passa', padrao: 5.5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.5 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// A foto é 16:9, como a tela: a fração da foto é a fração da tela antes do zoom.
export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.inOut(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.5, focoY: 0.5 })
  const [fx, fy] = origem.split(' ').map((x) => parseFloat(x) / 100)
  const { fundo, texto, destaque } = identidade.paleta
  const [rx, ry, rl, ra] = [c.recorteX ?? 0.03, c.recorteY ?? 0.21, c.recorteL ?? 0.43, c.recorteA ?? 0.25]
  // moldura na foto → cartão no centro
  const x0 = (rx * 1920 - 1920 * fx) * z + 1920 * fx
  const y0 = (ry * 1080 - 1080 * fy) * z + 1080 * fy
  const l0 = rl * 1920 * z
  const a0 = ra * 1080 * z
  const s = p(c.tempoSolta ?? 3.2, 0.8)
  const l1 = 1260
  const a1 = (l1 * ra * 1080) / (rl * 1920)
  const l = l0 + (l1 - l0) * s
  const a = a0 + (a1 - a0) * s
  const x = x0 + ((1920 - l1) / 2 - x0) * s
  const y = y0 + ((1080 - a1) / 2 - y0) * s
  const m = p(c.tempoMoldura ?? 2, 0.45, Easing.out(Easing.cubic))
  const vira = p(c.tempoVira ?? 4.2, 1.15)
  const ar = p(c.tempoAr ?? 5.5, 0.6)
  const rot = vira >= 0.5
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%' }
  if (c.video) {
    const corte = c.video2 ? Math.round((c.tempoCorte ?? 2.7) * fps) : 0
    const r1 = p(c.tempoSolta ?? 3.2, 0.45, Easing.out(Easing.cubic))
    const r2 = p((c.tempoVira ?? 4.2) + 0.55, 0.5, Easing.out(Easing.cubic))
    const tarja: React.CSSProperties = { ...dado, position: 'absolute', left: 90, bottom: 90, fontSize: 88, lineHeight: 1.1, padding: '12px 34px', whiteSpace: 'nowrap' }
    const cheio: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' }
    const antes = interpolate(f, [0, Math.max(1, corte)], [1.12, 1], K)
    const perto = enquadre(c, f, quadros, { zoomAte: 1.5, focoY: 0.5 }, corte)
    return (
      <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
        {corte ? <Sequence durationInFrames={corte} layout="none"><Video src={staticFile(c.video2)} muted objectFit="cover" style={{ ...cheio, transform: `scale(${antes})`, transformOrigin: '60% 45%' }} /></Sequence> : null}
        <Sequence from={corte} layout="none"><Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ ...cheio, transform: `scale(${perto.z})`, transformOrigin: perto.origem }} /></Sequence>
        <AbsoluteFill style={{ background: 'linear-gradient(rgba(0,0,0,0) 70%, rgba(0,0,0,.5))', opacity: r1 }} />
        <div style={{ ...tarja, background: fundo, color: texto, clipPath: `inset(0 ${(1 - r1) * 100}% 0 0)`, opacity: 1 - r2 }}>{c.rotulo1}</div>
        <div style={{ ...tarja, background: destaque, color: '#fff', clipPath: `inset(0 ${(1 - r2) * 100}% 0 0)` }}>{c.rotulo2}</div>
      </AbsoluteFill>
    )
  }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `blur(${s * 14}px) brightness(${1 - s * 0.62}) saturate(${1 - s * 0.5})` }} />
      <div style={{ position: 'absolute', inset: 0, perspective: 1700 }}>
        <div style={{ position: 'absolute', left: x, top: y, width: l, height: a, opacity: m, transform: `rotateX(${vira * 180}deg)`, boxShadow: `0 0 ${80 * s}px rgba(0,0,0,${0.6 * s})` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: l / rl, height: a / ra, left: (-rx * l) / rl, top: (-ry * a) / ra, filter: `brightness(${1 + s * 0.18})` }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `9px solid ${destaque}` }} />
        </div>
      </div>
      {/* ar em volta do recorte */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: ar }}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const cima = i < 3
          const yy = cima ? 540 - a1 / 2 - 40 - i * 36 : 540 + a1 / 2 + 40 + (i - 3) * 36
          return <line key={i} x1={-100} x2={2020} y1={yy} y2={yy} stroke={fundo} strokeWidth={6} strokeLinecap="round" strokeDasharray="210 130" strokeDashoffset={-f * (16 + i * 1.5) - i * 90} opacity={0.75 - (i % 3) * 0.2} />
        })}
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 846, height: 120, display: 'flex', justifyContent: 'center', opacity: s }}>
        <div style={{ ...dado, height: 100, lineHeight: '100px', background: fundo, color: rot ? destaque : texto, fontSize: 72, padding: '0 36px', transform: `rotateX(${(rot ? vira - 1 : vira) * 180}deg)` }}>{rot ? c.rotulo2 : c.rotulo1}</div>
      </div>
    </AbsoluteFill>
  )
}
