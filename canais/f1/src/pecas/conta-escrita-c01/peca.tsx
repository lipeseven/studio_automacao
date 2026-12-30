import React from 'react'
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Conta que se monta na fala',
  descricao: 'Vídeo real escurecido embaixo, com uma conta simples que ganha cada termo na palavra em que é dito e o resultado em destaque. Uma anotação à mão avisa de quem é a conta.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    termo1: { tipo: 'texto', rotulo: 'Primeiro termo', padrao: '' },
    sinal: { tipo: 'texto', rotulo: 'Sinal', padrao: '×' },
    termo2: { tipo: 'texto', rotulo: 'Segundo termo', padrao: '' },
    igual: { tipo: 'texto', rotulo: 'Sinal do resultado', padrao: '=' },
    resultado: { tipo: 'texto', rotulo: 'Resultado', padrao: '' },
    nota: { tipo: 'texto', rotulo: 'Anotação à mão', padrao: '' },
    tempoNota: { tipo: 'numero', rotulo: 'Anotação entra', padrao: 0.4 },
    tempoTermo1: { tipo: 'numero', rotulo: 'Primeiro termo entra', padrao: 1 },
    tempoTermo2: { tipo: 'numero', rotulo: 'Segundo termo entra', padrao: 2 },
    tempoResultado: { tipo: 'numero', rotulo: 'Resultado entra', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.1 },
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
  const nota = p(c.tempoNota ?? 0.4, 0.8)
  const t1 = c.tempoTermo1 ?? 1
  const t2 = c.tempoTermo2 ?? 2
  const t3 = c.tempoResultado ?? 3
  const res = p(t3, 0.5)
  const termo = (t: string, k: number, chave: string) => <span key={chave} style={{ display: 'inline-block', opacity: k, transform: `translateY(${(1 - k) * 60}px)` }}>{t}</span>
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,.1) 25%, rgba(10,11,13,.9) 80%)', opacity: nota }} />
      <div style={{ position: 'absolute', left: 90, right: 90, bottom: 90, display: 'flex', alignItems: 'center', gap: 44, fontSize: 200, lineHeight: 1.18, color: '#F4F1EA', whiteSpace: 'nowrap' }}>
        {termo(c.termo1, p(t1, 0.45), 'a')}
        {termo(c.sinal, p(t2 - 0.2, 0.4), 'b')}
        {termo(c.termo2, p(t2, 0.45), 'c')}
        {termo(c.igual, p(t3 - 0.25, 0.4), 'd')}
        <span style={{ display: 'inline-block', opacity: res, transform: `translateY(${(1 - res) * 60}px)`, background: identidade.paleta.destaque, color: '#fff', padding: '0 34px' }}>{c.resultado}</span>
      </div>
      <div style={{ position: 'absolute', left: 96, bottom: 360, fontFamily: identidade.fontes?.anotacao?.familia ?? "'Segoe Print', cursive", fontSize: 66, lineHeight: 1.5, color: '#F4F1EA', whiteSpace: 'nowrap', textShadow: '0 4px 20px rgba(0,0,0,.8)', clipPath: `inset(0 ${(1 - nota) * 100}% 0 0)` }}>{c.nota}</div>
    </AbsoluteFill>
  )
}
