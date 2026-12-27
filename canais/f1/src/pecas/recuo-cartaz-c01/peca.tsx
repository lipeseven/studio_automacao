import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Festa dos outros na parede',
  descricao: 'A foto em tela cheia recua e vira um quadro iluminado numa parede escura; no espaço que sobra entra uma opinião declarada como leitura do canal.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    aviso: { tipo: 'texto', rotulo: 'Aviso de opinião', padrao: '' },
    frase: { tipo: 'texto', rotulo: 'Frase gigante (use / para quebrar)', padrao: '' },
    tempoRecuo: { tipo: 'numero', rotulo: 'Câmera recua', padrao: 0.3 },
    tempoAviso: { tipo: 'numero', rotulo: 'Aviso entra', padrao: 0.7 },
    tempoFrase: { tipo: 'numero', rotulo: 'Frase entra', padrao: 1.6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.3 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.6 })
  const { fundo, texto } = identidade.paleta
  const r = p(c.tempoRecuo ?? 0.3, 1.3, Easing.inOut(Easing.cubic))
  const resto = interpolate(f, [0, quadros], [0, 1], K)
  const aviso = p(c.tempoAviso ?? 0.7, 0.6)
  const linhas = String(c.frase ?? '').split('/')
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 50% 70% at 73% 40%, rgba(255,255,255,.2), rgba(0,0,0,.35))' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0', transform: `translate(${r * (930 + resto * 16)}px, ${r * (262 + resto * 6)}px) scale(${1 - r * (0.52 + resto * 0.01)})`, boxShadow: '0 60px 160px rgba(0,0,0,.7)' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
          <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `22px solid ${fundo}`, opacity: r }} />
      </div>
      <div style={{ position: 'absolute', left: 100, top: 250, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 62, lineHeight: 1.1, background: fundo, color: texto, padding: '10px 26px', whiteSpace: 'nowrap', opacity: interpolate(r, [0.4, 0.8], [0, 1], K), clipPath: `inset(0 ${(1 - aviso) * 100}% 0 0)` }}>{c.aviso}</div>
      {linhas.map((l, i) => {
        const k = p((c.tempoFrase ?? 1.6) + i * 0.18, 0.55)
        return <div key={i} style={{ position: 'absolute', left: 96, top: 330 + i * 290, height: 390, paddingRight: 20, overflow: 'hidden' }}><div style={{ fontSize: 260, lineHeight: '390px', color: fundo, whiteSpace: 'nowrap', transform: `translateY(${(1 - k) * 105}%)` }}>{l}</div></div>
      })}
    </AbsoluteFill>
  )
}
