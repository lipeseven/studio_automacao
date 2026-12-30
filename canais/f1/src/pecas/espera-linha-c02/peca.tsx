import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Espera entre a promessa e o resultado',
  descricao: 'Foto real que cede a base da tela para uma página; nela, um fio corre devagar da promessa até o resultado, e o tamanho do vão mostra a demora.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    ano: T('Ano gigante'),
    comeco: T('Começo'), notaComeco: T('Nota do começo'),
    meio: T('Marco do meio'),
    fim: T('Fim'), notaFim: T('Nota do fim'),
    lugarDoMeio: N('Lugar do marco do meio', 0.75),
    tempoAno: N('Ano entra', 1), tempoComeco: N('Começo entra', 2), tempoCorre: N('Fio começa a correr', 3), tempoFim: N('Fio chega', 5), tempoMeio: N('Marco do meio entra', 6),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.15), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.6), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const suave = Easing.inOut(Easing.cubic)
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + Math.max(0.05, d)) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.15, focoY: 0.6 })
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const tc = c.tempoComeco ?? 2
  const abre = p(tc - 0.9, 0.9, suave)
  const ano = p(c.tempoAno ?? 1, 0.6)
  const com = p(tc, 0.5)
  const corre = p(c.tempoCorre ?? 3, (c.tempoFim ?? 5) - (c.tempoCorre ?? 3), suave)
  const fim = p((c.tempoFim ?? 5) - 0.1, 0.5)
  const meio = p(c.tempoMeio ?? 6, 0.6)
  const X1 = 110
  const X2 = 1430
  const xm = X1 + (X2 - X1) * (c.lugarDoMeio ?? 0.75)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  const alto = 1080 - 390 * abre
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: alto, overflow: 'hidden' }}>
        <Img src={staticFile(c.imagem)} style={{ position: 'absolute', left: 0, top: -195 * abre, width: 1920, height: 1080, objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(10,11,13,.6), rgba(10,11,13,0) 50%)', opacity: ano }} />
        <div style={{ position: 'absolute', left: 90, top: 70, fontSize: 330, lineHeight: 1.15, color: fundo, opacity: ano, transform: `translateY(${(1 - ano) * 90}px)`, textShadow: '0 12px 50px rgba(0,0,0,.4)' }}>{c.ano}</div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: alto, width: 1920, height: 390 }}>
        <div style={{ position: 'absolute', left: X1, width: X2 - X1, top: 88, height: 6, background: apoio, opacity: 0.35 * com }} />
        <div style={{ position: 'absolute', left: X1, width: (X2 - X1) * corre, top: 85, height: 12, background: destaque }} />
        <div style={{ position: 'absolute', left: X1 - 6, top: 74, width: 34, height: 34, borderRadius: 17, background: texto, transform: `scale(${com})` }} />
        <div style={{ position: 'absolute', left: X1 + (X2 - X1) * corre - 17, top: 74, width: 34, height: 34, borderRadius: 17, background: destaque, opacity: corre > 0 ? 1 : 0 }} />
        <div style={{ position: 'absolute', left: xm - 3, top: 62, width: 6, height: 58, background: apoio, transform: `scaleY(${meio})` }} />
        <div style={{ position: 'absolute', left: X1, top: 136, opacity: com, transform: `translateY(${(1 - com) * 24}px)` }}>
          <div style={{ ...dado, fontSize: 84, color: texto }}>{c.comeco}</div>
          <div style={{ ...dado, fontSize: 54, color: apoio }}>{c.notaComeco}</div>
        </div>
        <div style={{ ...dado, position: 'absolute', left: xm, top: 146, fontSize: 54, color: apoio, opacity: meio, transform: 'translateX(-50%)' }}>{c.meio}</div>
        <div style={{ position: 'absolute', left: X2 - 20, top: 136, opacity: fim, transform: `translateY(${(1 - fim) * 24}px)` }}>
          <div style={{ ...dado, fontSize: 84, color: destaque }}>{c.fim}</div>
          <div style={{ ...dado, fontSize: 54, color: texto }}>{c.notaFim}</div>
        </div>
      </div>
    </AbsoluteFill>
  )
}
