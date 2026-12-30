import React from 'react'
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Três fatos sobre o vídeo',
  descricao: 'Vídeo real com até três fatos que entram um a um; o fato da vez fica aceso e os anteriores recuam. Para enumeração curta.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    velocidade: { tipo: 'numero', rotulo: 'Velocidade', padrao: 1 },
    lado: { tipo: 'opcao', rotulo: 'Lado da lista', padrao: 'esquerda', opcoes: ['esquerda', 'direita'] },
    item1: { tipo: 'texto', rotulo: 'Fato 1', padrao: '' },
    item2: { tipo: 'texto', rotulo: 'Fato 2', padrao: '' },
    item3: { tipo: 'texto', rotulo: 'Fato 3', padrao: '' },
    tempoItem1: { tipo: 'numero', rotulo: 'Fato 1 entra', padrao: 0.6 },
    tempoItem2: { tipo: 'numero', rotulo: 'Fato 2 entra', padrao: 1.8 },
    tempoItem3: { tipo: 'numero', rotulo: 'Fato 3 entra', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.08 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.4 })
  const dir = c.lado === 'direita'
  const itens = [1, 2, 3].map((n) => ({ t: c[`item${n}`], em: c[`tempoItem${n}`] ?? n })).filter((i) => i.t)
  const luz = p((itens[0]?.em ?? 0.6) - 0.2, 0.6)
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        <Video src={staticFile(c.video)} muted playbackRate={c.velocidade || 1} trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
      </div>
      <AbsoluteFill style={{ background: `linear-gradient(${dir ? 270 : 90}deg, rgba(10,11,13,.82), rgba(10,11,13,.45) 42%, rgba(10,11,13,0) 72%)`, opacity: luz }} />
      {itens.map((it, i) => {
        const k = p(it.em, 0.5)
        const passou = i < itens.length - 1 ? p(itens[i + 1].em, 0.5) : 0
        const y = 560 + (i - (itens.length - 1) / 2) * 170
        return (
          <div key={i} style={{ position: 'absolute', [dir ? 'right' : 'left']: 90, top: y - 60, display: 'flex', flexDirection: dir ? 'row-reverse' : 'row', alignItems: 'center', gap: 30, opacity: k * (1 - passou * 0.4), transform: `translateX(${(dir ? 1 : -1) * (1 - k) * 80}px)` }}>
            <div style={{ width: 12, height: 100 * k, background: identidade.paleta.destaque, opacity: 1 - passou * 0.8 }} />
            <div style={{ fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 92, lineHeight: 1.2, color: '#F4F1EA', whiteSpace: 'nowrap', textShadow: '0 4px 26px rgba(0,0,0,.6)' }}>{it.t}</div>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
