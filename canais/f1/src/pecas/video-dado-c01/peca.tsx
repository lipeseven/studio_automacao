import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { embaralhado } from '../../../../../motores/remotion/base/efeitos'

export const meta: MetaDaPeca = {
  nome: 'Vídeo com número ou palavra',
  descricao: 'Vídeo real em tela cheia com um número ou palavra gigante e uma linha de apoio, em cinco disposições. A palavra pode se embaralhar e virar outra.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' },
    imagem: { tipo: 'imagem', rotulo: 'Foto (quando não há vídeo)', padrao: '' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    velocidade: { tipo: 'numero', rotulo: 'Velocidade', padrao: 1 },
    disposicao: { tipo: 'opcao', rotulo: 'Disposição', padrao: 'canto', opcoes: ['canto', 'direita', 'centro', 'topo', 'tarja'] },
    palavra: { tipo: 'texto', rotulo: 'Número ou palavra', padrao: '' },
    palavra2: { tipo: 'texto', rotulo: 'Vira esta palavra', padrao: '' },
    apoio: { tipo: 'texto', rotulo: 'Linha de apoio', padrao: '' },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra', padrao: 0.5 },
    tempoPalavra2: { tipo: 'numero', rotulo: 'Começa a virar', padrao: 2 },
    tempoPalavra2Fim: { tipo: 'numero', rotulo: 'Termina de virar', padrao: 2.7 },
    tempoApoio: { tipo: 'numero', rotulo: 'Apoio entra', padrao: 1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CLARO = '#F4F1EA'

type Lugar = { bloco: React.CSSProperties; sombra: string; largura: number; teto: number; alinhar: 'flex-start' | 'center' | 'flex-end' }
const LUGARES: Record<string, Lugar> = {
  canto: { bloco: { left: 90, bottom: 80 }, sombra: 'linear-gradient(20deg, rgba(10,11,13,.82), rgba(10,11,13,.35) 38%, rgba(10,11,13,0) 62%)', largura: 1100, teto: 380, alinhar: 'flex-start' },
  direita: { bloco: { right: 90, top: 300 }, sombra: 'linear-gradient(270deg, rgba(10,11,13,.82), rgba(10,11,13,.4) 36%, rgba(10,11,13,0) 64%)', largura: 860, teto: 440, alinhar: 'flex-end' },
  centro: { bloco: { left: 0, right: 0, bottom: 90 }, sombra: 'linear-gradient(rgba(10,11,13,0) 35%, rgba(10,11,13,.8))', largura: 1640, teto: 460, alinhar: 'center' },
  topo: { bloco: { left: 90, top: 70 }, sombra: 'linear-gradient(160deg, rgba(10,11,13,.8), rgba(10,11,13,.35) 36%, rgba(10,11,13,0) 62%)', largura: 1300, teto: 360, alinhar: 'flex-start' },
  tarja: { bloco: { left: 90, bottom: 90 }, sombra: 'linear-gradient(rgba(10,11,13,0) 60%, rgba(10,11,13,.55))', largura: 700, teto: 200, alinhar: 'flex-start' },
}

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.06, focoY: 0.5 })
  const lugar = LUGARES[c.disposicao] ?? LUGARES.canto
  const a = String(c.palavra ?? '')
  const b = String(c.palavra2 ?? '')
  const pal = p(c.tempoPalavra ?? 0.5, 0.55)
  const apo = p(c.tempoApoio ?? 1, 0.5)
  const t2 = c.tempoPalavra2 ?? 2
  const vira = b ? interpolate(f, [t2 * fps, Math.max(t2 + 0.1, c.tempoPalavra2Fim ?? t2 + 0.7) * fps], [0, 1], K) : 0
  const letras = b ? embaralhado(a, b, vira, f) : a
  const corpo = Math.min(lugar.teto, lugar.largura / (0.56 * Math.max(1, a.length, b.length)))
  const deriva = interpolate(f, [0, quadros], [10, -10], K)
  const luz = Math.max(a ? pal : 0, c.apoio ? apo : 0)
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        {c.video
          ? <Video src={staticFile(c.video)} muted playbackRate={c.velocidade || 1} trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
          : <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />}
      </div>
      <AbsoluteFill style={{ background: lugar.sombra, opacity: luz }} />
      <div style={{ position: 'absolute', ...lugar.bloco, display: 'flex', flexDirection: 'column', alignItems: lugar.alinhar, gap: 14, transform: `translateX(${deriva}px)` }}>
        {a ? <div style={{ fontSize: corpo, lineHeight: 1.16, color: CLARO, whiteSpace: 'nowrap', textShadow: '0 10px 50px rgba(0,0,0,.5)', opacity: pal, transform: `translateY(${(1 - pal) * 90}px)`, fontVariantNumeric: 'tabular-nums' }}>{letras}</div> : null}
        {c.apoio ? <div style={{ fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 66, lineHeight: 1.2, padding: '8px 26px', background: identidade.paleta.fundo, color: identidade.paleta.texto, whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - apo) * 100}% 0 0)` }}>{c.apoio}</div> : null}
      </div>
    </AbsoluteFill>
  )
}
