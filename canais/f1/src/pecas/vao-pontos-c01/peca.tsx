import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Foto que se parte e abre o vão',
  descricao: 'Uma foto com dois rivais lado a lado se parte ao meio; as metades se afastam e o número da diferença conta no espaço entre elas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto dos dois rivais' },
    corteTopo: { tipo: 'numero', rotulo: 'Corte no topo (%)', padrao: 51 },
    corteBase: { tipo: 'numero', rotulo: 'Corte na base (%)', padrao: 48 },
    tarja1: { tipo: 'texto', rotulo: 'Tarja 1', padrao: '' },
    tarja2: { tipo: 'texto', rotulo: 'Tarja 2', padrao: '' },
    numero: { tipo: 'numero', rotulo: 'Número', padrao: 191 },
    unidade: { tipo: 'texto', rotulo: 'Unidade', padrao: 'PONTOS' },
    apoio: { tipo: 'texto', rotulo: 'Linha de apoio', padrao: '' },
    tempoTarja1: { tipo: 'numero', rotulo: 'Tarja 1 entra', padrao: 1 },
    tempoTarja2: { tipo: 'numero', rotulo: 'Tarja 2 entra', padrao: 2 },
    tempoAbre: { tipo: 'numero', rotulo: 'Foto se parte', padrao: 3 },
    tempoFimConta: { tipo: 'numero', rotulo: 'Número completo', padrao: 4.2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.06 },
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
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.06, focoY: 0.6 })
  const { fundo, texto, destaque } = identidade.paleta
  const abre = p(c.tempoAbre ?? 3, 0.9, Easing.inOut(Easing.cubic))
  const segue = interpolate(f, [(c.tempoAbre ?? 3) * fps, quadros], [0, 1], K) // as metades continuam se afastando devagar
  const conta = Math.round((c.numero ?? 0) * interpolate(f, [((c.tempoAbre ?? 3) + 0.2) * fps, (c.tempoFimConta ?? 4.2) * fps], [0, 1], { ...K, easing: Easing.inOut(Easing.quad) }))
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%' }
  const foto = <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
  const ct = c.corteTopo ?? 51
  const cb = c.corteBase ?? 48
  const escala = 1 - abre * 0.36
  const metade = (lado: 'e' | 'd') => {
    const e = lado === 'e'
    const dx = (e ? -8 : 8) * abre + (e ? -26 : 26) * segue
    const dy = (e ? 85 : -85) * abre
    return (
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px) scale(${escala})`, transformOrigin: e ? '6% 50%' : '94% 50%', filter: `drop-shadow(0 ${30 * abre}px ${50 * abre}px rgba(0,0,0,${0.4 * abre}))` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', clipPath: e ? `polygon(0 0, ${ct}% 0, ${cb}% 100%, 0 100%)` : `polygon(${ct}% 0, 100% 0, 100% 100%, ${cb}% 100%)` }}>{foto}</div>
        {e ? [c.tarja1, c.tarja2].map((t: string, i: number) => {
          const q = p(i ? c.tempoTarja2 ?? 2 : c.tempoTarja1 ?? 1, 0.5)
          return t ? <div key={i} style={{ ...dado, position: 'absolute', left: 170, top: 90 + i * 122, background: i ? destaque : texto, color: '#fff', fontSize: 74, lineHeight: 1.1, padding: '12px 30px', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - q) * 100}% 0 0)` }}>{t}</div> : null
        }) : null}
      </div>
    )
  }
  const un = p((c.tempoFimConta ?? 4.2), 0.5)
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', opacity: interpolate(abre, [0.3, 0.8], [0, 1], K), transform: `scale(${0.75 + abre * 0.25})` }}>
          <div style={{ fontSize: 370, lineHeight: 0.95, color: destaque, fontVariantNumeric: 'tabular-nums' }}>{conta}</div>
          <div style={{ ...dado, fontSize: 92, lineHeight: 1.1, color: texto, opacity: un }}>{c.unidade}</div>
          <div style={{ ...dado, fontSize: 50, lineHeight: 1.2, color: texto, opacity: un }}>{c.apoio}</div>
        </div>
      </AbsoluteFill>
      {metade('e')}
      {metade('d')}
    </AbsoluteFill>
  )
}
