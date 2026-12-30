import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Contagem ao lado do vídeo',
  descricao: 'Vídeo ou foto em painel de altura inteira, na largura que o material pede (serve a vídeo vertical), e na página ao lado um número gigante que conta até o valor, com unidade e conclusão.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' },
    videoInicio: N('Vídeo: começa no segundo', 0),
    imagem: { tipo: 'imagem', rotulo: 'Foto (se não houver vídeo)', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado do painel', padrao: 'direita', opcoes: ['direita', 'esquerda'] },
    larguraDoPainel: N('Largura do painel', 1100),
    numero: N('Número', 0),
    unidade: T('Unidade'),
    conclusao: T('Conclusão'),
    tempoNumero: N('Número entra', 0.8),
    tempoUnidade: N('Unidade entra', 1.2),
    tempoConclusao: N('Conclusão entra', 2.2),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.06), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.4), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const { fundo, texto, destaque } = identidade.paleta
  const l = c.larguraDoPainel ?? 1100
  const livre = 1920 - l
  const direita = c.lado !== 'esquerda'
  const num = p((c.tempoNumero ?? 0.8) - 0.1, 0.55)
  const conta = p((c.tempoNumero ?? 0.8) - 0.1, 0.9)
  const uni = p(c.tempoUnidade ?? 1.2, 0.55)
  const con = p(c.tempoConclusao ?? 2.2, 0.55)
  const valor = Math.round(c.numero ?? 0)
  const corpo = Math.min(600, (livre - 150) / (String(valor).length * 0.56))
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2 }
  const quadro: React.CSSProperties = { width: '100%', height: '100%', objectPosition: origem }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 35%, rgba(255,255,255,.5), rgba(0,0,0,.1))' }} />
      <div style={{ position: 'absolute', left: direita ? livre : 0, top: 0, width: l, height: 1080, overflow: 'hidden', boxShadow: '0 0 90px rgba(0,0,0,.4)' }}>
        <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
          {c.video ? <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={quadro} /> : <Img src={staticFile(c.imagem)} style={{ ...quadro, objectFit: 'cover' }} />}
        </div>
      </div>
      <div style={{ position: 'absolute', left: (direita ? 0 : l) + 70, width: livre - 140, top: 0, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', transform: `translateY(${interpolate(f, [0, quadros], [16, -16])}px)` }}>
        <div style={{ fontSize: corpo, lineHeight: 1.12, color: texto, whiteSpace: 'nowrap', opacity: num, transform: `translateY(${(1 - num) * 150}px)` }}>{Math.round(valor * conta)}</div>
        <div style={{ ...dado, fontSize: 80, color: texto, opacity: uni, transform: `translateY(${(1 - uni) * 40}px)` }}>{c.unidade}</div>
        {c.conclusao ? <div style={{ marginTop: 26 }}><div style={{ ...dado, display: 'inline-block', background: destaque, color: '#fff', fontSize: 70, padding: '10px 28px', clipPath: `inset(0 ${(1 - con) * 100}% 0 0)` }}>{c.conclusao}</div></div> : null}
      </div>
    </AbsoluteFill>
  )
}
