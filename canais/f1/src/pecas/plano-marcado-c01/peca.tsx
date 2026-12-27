import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Foto com marcas presas à cena',
  descricao: 'Foto real em tela cheia com câmera livre e até duas marcas (tarja com linha de chamada) presas a um ponto da foto, que andam junto com ela.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    proporcao: { tipo: 'numero', rotulo: 'Largura ÷ altura da foto', padrao: 1.778 },
    marca1: { tipo: 'texto', rotulo: 'Marca 1', padrao: '' },
    x1: { tipo: 'numero', rotulo: 'Marca 1: ponto X', padrao: 0.5 },
    y1: { tipo: 'numero', rotulo: 'Marca 1: ponto Y', padrao: 0.5 },
    altura1: { tipo: 'numero', rotulo: 'Marca 1: tamanho da linha', padrao: 150 },
    cor1: { tipo: 'cor', rotulo: 'Marca 1: cor', padrao: '#C8141E' },
    tempoMarca1: { tipo: 'numero', rotulo: 'Marca 1 entra', padrao: 1 },
    marca2: { tipo: 'texto', rotulo: 'Marca 2', padrao: '' },
    x2: { tipo: 'numero', rotulo: 'Marca 2: ponto X', padrao: 0.5 },
    y2: { tipo: 'numero', rotulo: 'Marca 2: ponto Y', padrao: 0.5 },
    altura2: { tipo: 'numero', rotulo: 'Marca 2: tamanho da linha', padrao: 150 },
    cor2: { tipo: 'cor', rotulo: 'Marca 2: cor', padrao: '#17191C' },
    tempoMarca2: { tipo: 'numero', rotulo: 'Marca 2 entra', padrao: 2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.4 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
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
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.5 })
  const [fx, fy] = origem.split(' ').map((x) => parseFloat(x) / 100)
  const prop = c.proporcao ?? 1.778
  const L = Math.max(1920, 1080 * prop)
  const A = L / prop
  // Ponto da foto (0 a 1) na tela, com o mesmo corte e zoom da imagem.
  const naTela = (u: number, v: number) => [((1920 - L) * fx + u * L - 1920 * fx) * z + 1920 * fx, ((1080 - A) * fy + v * A - 1080 * fy) * z + 1080 * fy]
  const marca = (n: 1 | 2) => {
    const texto = c[`marca${n}`]
    if (!texto) return null
    const [x, y] = naTela(c[`x${n}`] ?? 0.5, c[`y${n}`] ?? 0.5)
    // A tarja nunca passa da margem: se a câmera leva o ponto para a borda, ela para antes dela e a linha se ajusta.
    const meia = (String(texto).length * 33 + 64) / 2
    const tx = Math.min(1920 - 70 - meia, Math.max(70 + meia, x))
    const pedida = c[`altura${n}`] ?? 150
    const a = pedida < 0 ? y - Math.min(1080 - 60 - 99, y - pedida) : y - Math.max(60 + 99, Math.min(1080 - 60, y - pedida))
    const linha = p(c[`tempoMarca${n}`] ?? 1, 0.35)
    const tarja = p((c[`tempoMarca${n}`] ?? 1) + 0.15, 0.45)
    const cor = c[`cor${n}`] || identidade.paleta.destaque
    return (
      <React.Fragment key={n}>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <line x1={x} y1={y} x2={x} y2={y - a * linha} stroke="#fff" strokeWidth={5} />
          <circle cx={x} cy={y} r={13 * linha} fill={cor} stroke="#fff" strokeWidth={5} />
        </svg>
        <div style={{ position: 'absolute', left: tx, top: y - a, transform: `translate(-50%, ${pedida < 0 ? '0' : '-100%'})` }}>
          <div style={{ clipPath: `inset(0 ${(1 - tarja) * 50}% 0 ${(1 - tarja) * 50}%)`, background: cor, color: '#fff', fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 68, lineHeight: 1.1, padding: '12px 32px', whiteSpace: 'nowrap' }}>{texto}</div>
        </div>
      </React.Fragment>
    )
  }
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.4))' }} />
      {marca(1)}
      {marca(2)}
    </AbsoluteFill>
  )
}
