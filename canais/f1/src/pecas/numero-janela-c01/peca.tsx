import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Número que vira janela',
  descricao: 'A foto ocupa a tela; a página se fecha em volta dela até sobrar só o recorte de um número gigante, com a foto viva dentro dos algarismos.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    legenda: { tipo: 'texto', rotulo: 'Tarja sobre a foto', padrao: '' },
    numero: { tipo: 'texto', rotulo: 'Número', padrao: '' },
    apoio: { tipo: 'texto', rotulo: 'Linha embaixo do número', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Tarja entra', padrao: 1.5 },
    tempoNumero: { tipo: 'numero', rotulo: 'Número se fecha', padrao: 3.4 },
    tempoApoio: { tipo: 'numero', rotulo: 'Linha entra', padrao: 5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.2 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.6 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const t = c.tempoNumero ?? 3.4
  const fecha = p(t, 1)
  const pagina = p(t, 0.45)
  const leg = p(c.tempoLegenda ?? 1.5, 0.5) * (1 - p(t - 0.1, 0.4))
  const apoio = p(c.tempoApoio ?? 5, 0.55)
  const escala = 3.4 - fecha * 2.4 + interpolate(f, [t * fps, quadros], [0, 0.05], K)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `brightness(${1 - fecha * 0.22}) contrast(${1 + fecha * 0.12})` }} />
      <div style={{ ...dado, position: 'absolute', left: 90, bottom: 90, background: destaque, color: '#fff', fontSize: 78, padding: '12px 32px', clipPath: `inset(0 ${(1 - leg) * 100}% 0 0)` }}>{c.legenda}</div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: pagina }}>
        <defs>
          <mask id="janela-nj" maskUnits="userSpaceOnUse" x={0} y={0} width={1920} height={1080}>
            <rect width={1920} height={1080} fill="#fff" />
            <g transform={`translate(960 470) scale(${escala})`}><text x={0} y={0} dy="0.37em" textAnchor="middle" fontSize={860} fill="#000" style={{ fontFamily: `'${identidade.fonte.familia}', sans-serif` }}>{c.numero}</text></g>
          </mask>
        </defs>
        <rect width={1920} height={1080} fill={fundo} mask="url(#janela-nj)" />
      </svg>
      <div style={{ ...dado, position: 'absolute', left: 0, right: 0, top: 920, textAlign: 'center', color: texto, fontSize: 84, opacity: apoio, transform: `translateY(${(1 - apoio) * 40}px)` }}>{c.apoio}</div>
    </AbsoluteFill>
  )
}
