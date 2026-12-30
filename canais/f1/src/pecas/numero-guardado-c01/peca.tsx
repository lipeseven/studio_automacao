import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Número guardado no canto',
  descricao: 'Um número gigante encolhe e fica guardado numa etiqueta no canto; no modo "abrir", sai da etiqueta e volta a ocupar a tela. Para plantar um dado e cobrar depois.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo (no lugar da foto)', padrao: '' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    numero: { tipo: 'texto', rotulo: 'Número', padrao: '' },
    modo: { tipo: 'opcao', rotulo: 'Movimento', padrao: 'guardar', opcoes: ['guardar', 'abrir'] },
    tempoNumero: { tipo: 'numero', rotulo: 'Número entra', padrao: 0.4 },
    tempoMuda: { tipo: 'numero', rotulo: 'Número muda de lugar', padrao: 1.6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.3 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.3, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const entra = p(c.tempoNumero ?? 0.4, 0.5)
  const muda = p(c.tempoMuda ?? 1.6, 0.85, Easing.inOut(Easing.cubic))
  const grande = c.modo === 'abrir' ? muda : 1 - muda // 1 = tela cheia, 0 = etiqueta no canto
  const n = Math.max(3, String(c.numero ?? '').length)
  const corpo = Math.min(460, 1560 / (0.52 * n))
  const escala = 0.27 + 0.73 * grande
  const x = 1560 + (960 - 1560) * grande
  const y = 160 + (540 - 160) * grande
  const arte: React.CSSProperties = { width: '100%', height: '100%', objectPosition: origem }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        {c.video ? <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={arte} /> : <Img src={staticFile(c.imagem)} style={{ ...arte, objectFit: 'cover' }} />}
      </div>
      <AbsoluteFill style={{ background: '#0c0d0f', opacity: 0.66 * grande * entra }} />
      <div style={{ position: 'absolute', left: x, top: y, opacity: entra, transform: `translate(-50%, -50%) scale(${escala * (0.92 + entra * 0.08)})` }}>
        <div style={{ position: 'relative', padding: '10px 70px', fontSize: corpo, lineHeight: 1.18, whiteSpace: 'nowrap' }}>
          <div style={{ position: 'absolute', inset: 0, background: fundo, opacity: 1 - grande, boxShadow: '0 40px 90px rgba(0,0,0,.5)' }} />
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 26, background: destaque, opacity: 1 - grande }} />
          <span style={{ position: 'relative', color: `color-mix(in srgb, #F4F1EA ${grande * 100}%, ${texto})` }}>{c.numero}</span>
        </div>
      </div>
    </AbsoluteFill>
  )
}
