import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Diferença de tempo sobre a cena',
  descricao: 'Foto ou vídeo em tela cheia com uma diferença de tempo em letra gigante. Aceita uma segunda diferença para comparar e, no fim, uma palavra que toma o lugar das duas.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo (no lugar da foto)', padrao: '' },
    videoInicio: N('Vídeo: começa no segundo', 0),
    primeira: T('Primeira diferença'), rotulo: T('Rótulo da primeira'),
    segundo: T('Segunda diferença'), rotulo2: T('Rótulo da segunda'),
    final: T('Palavra final'),
    lado: { tipo: 'opcao', rotulo: 'Lado dos números', padrao: 'esquerda', opcoes: ['esquerda', 'direita'] },
    tempoPrimeira: N('Primeira entra', 1), tempoSegunda: N('Segunda entra', 3), tempoFinal: N('Palavra final entra', 6),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.1), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.5), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const suave = Easing.inOut(Easing.cubic)
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const { fundo, texto } = identidade.paleta
  const a = p((c.tempoPrimeira ?? 1) - 0.1, 0.55)
  const b = c.segundo ? p((c.tempoSegunda ?? 3) - 0.1, 0.55) : 0
  const fim = c.final ? p((c.tempoFinal ?? 6) - 0.45, 0.5, suave) : 0
  const pal = c.final ? p((c.tempoFinal ?? 6) - 0.1, 0.5) : 0
  const direita = c.lado === 'direita'
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2, whiteSpace: 'nowrap' }
  const quadro: React.CSSProperties = { width: '100%', height: '100%', objectPosition: origem }
  const linha = (valor: string, rotulo: string, k: number, corpo: number, cor: string) => (
    <div style={{ opacity: k, transform: `translateY(${(1 - k) * 70}px)` }}>
      <div style={{ fontSize: corpo, lineHeight: 1.12, color: cor, whiteSpace: 'nowrap', textShadow: '0 10px 46px rgba(0,0,0,.5)' }}>{valor}</div>
      <div style={{ ...dado, fontSize: 64, color: fundo, textShadow: '0 4px 22px rgba(0,0,0,.6)' }}>{rotulo}</div>
    </div>
  )
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        {c.video
          ? <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={quadro} />
          : <Img src={staticFile(c.imagem)} style={{ ...quadro, objectFit: 'cover' }} />}
      </div>
      <AbsoluteFill style={{ background: `linear-gradient(${direita ? 270 : 90}deg, rgba(10,11,13,.75), rgba(10,11,13,0) 62%)`, opacity: a * (1 - fim) }} />
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,0) 35%, rgba(10,11,13,.75))', opacity: pal }} />
      <div style={{ position: 'absolute', [direita ? 'right' : 'left']: 90, top: 0, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30, textAlign: direita ? 'right' : 'left', opacity: 1 - fim, transform: `translateY(${-fim * 80}px)` }}>
        {linha(c.primeira, c.rotulo, a, 300, fundo)}
        {c.segundo ? linha(c.segundo, c.rotulo2, b, 200, fundo) : null}
      </div>
      {pal > 0 ? <div style={{ position: 'absolute', left: 0, right: 0, bottom: 50, textAlign: 'center', fontSize: Math.min(480, 2900 / Math.max(4, String(c.final).length)), lineHeight: 1.2, whiteSpace: 'nowrap', color: '#fff', textShadow: '0 14px 60px rgba(0,0,0,.55)', opacity: pal, transform: `translateY(${(1 - pal) * 140}px)` }}>{c.final}</div> : null}
    </AbsoluteFill>
  )
}
