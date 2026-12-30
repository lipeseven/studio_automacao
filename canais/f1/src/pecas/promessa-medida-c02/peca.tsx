import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Promessa que vira medida',
  descricao: 'Retrato em painel e, na página ao lado, uma pergunta gigante que cede lugar a uma porcentagem: o número conta e a barra enche até ela, deixando à vista o que sobra.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Retrato' },
    pergunta: T('Pergunta gigante'),
    quem: T('Quem prometeu'),
    quando: T('Quando'),
    porcentagem: N('Porcentagem', 80),
    rotulo: T('O que a porcentagem mede'),
    apoio: T('Para onde vai'),
    tempoQuem: N('Nome entra', 3.1),
    tempoNumero: N('Número entra', 4.8),
    tempoApoio: N('Destino entra', 8),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.12), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.3), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.12, focoY: 0.3 })
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  const tn = c.tempoNumero ?? 4.8
  const sobe = p(tn - 0.45, 0.9, Easing.inOut(Easing.cubic))
  const num = p(tn - 0.1, 0.55)
  const enche = p(tn, 1.3, Easing.inOut(Easing.cubic))
  const total = Math.max(0, Math.min(100, c.porcentagem ?? 80))
  const quem = p(c.tempoQuem ?? 3.1, 0.6)
  const ap = p(c.tempoApoio ?? 8, 0.6)
  const deriva = interpolate(f, [0, quadros], [14, -14])
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 60% 90% at 18% 35%, rgba(255,255,255,.55), rgba(0,0,0,.08))' }} />
      <div style={{ position: 'absolute', left: 80, top: 390 - sobe * 320, transform: `translateY(${deriva}px)`, fontSize: 215 - sobe * 85, lineHeight: 1.2, color: texto, whiteSpace: 'nowrap' }}>{c.pergunta}</div>
      <div style={{ position: 'absolute', left: 72, top: 260, opacity: num, transform: `translateY(${(1 - num) * 130}px)`, fontSize: 370, lineHeight: 1.15, color: texto, whiteSpace: 'nowrap' }}>{Math.round(total * enche)}%</div>
      <div style={{ position: 'absolute', left: 80, top: 715, width: 640, height: 34, opacity: num, background: 'rgba(94,107,115,.28)' }}>
        <div style={{ width: `${total * enche}%`, height: '100%', background: destaque }} />
      </div>
      <div style={{ ...dado, position: 'absolute', left: 80, top: 772, fontSize: 60, color: texto, opacity: num }}>{c.rotulo}</div>
      <div style={{ ...dado, position: 'absolute', left: 80, top: 850, fontSize: 60, color: apoio, opacity: ap, transform: `translateY(${(1 - ap) * 30}px)` }}>{c.apoio}</div>
      <div style={{ position: 'absolute', left: 800, top: 0, width: 1120, height: 1080, overflow: 'hidden', boxShadow: '-30px 0 80px rgba(0,0,0,.35)' }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
      <div style={{ position: 'absolute', right: 70, bottom: 70, clipPath: `inset(0 0 0 ${(1 - quem) * 100}%)` }}>
        <div style={{ ...dado, background: texto, color: fundo, fontSize: 64, padding: '8px 28px', textAlign: 'right' }}>{c.quem}</div>
        {c.quando ? <div style={{ ...dado, background: apoio, color: '#fff', fontSize: 48, padding: '6px 28px', textAlign: 'right' }}>{c.quando}</div> : null}
      </div>
    </AbsoluteFill>
  )
}
