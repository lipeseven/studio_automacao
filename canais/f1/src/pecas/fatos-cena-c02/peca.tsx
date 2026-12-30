import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Fatos que se somam sobre a cena',
  descricao: 'Foto ou vídeo em tela cheia e até três fatos curtos que entram na palavra certa: em coluna de um dos lados ou num trilho embaixo.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo (no lugar da foto)', padrao: '' },
    videoInicio: N('Vídeo: começa no segundo', 0),
    velocidade: N('Vídeo: velocidade', 1),
    disposicao: { tipo: 'opcao', rotulo: 'Onde ficam os fatos', padrao: 'esquerda', opcoes: ['esquerda', 'direita', 'trilho'] },
    topo: N('Altura da coluna', 330),
    fato1: T('Fato 1'), fato2: T('Fato 2'), fato3: T('Fato 3'),
    destacado: N('Fato em destaque', 0),
    tempoFato1: N('Fato 1 entra', 0.5), tempoFato2: N('Fato 2 entra', 2), tempoFato3: N('Fato 3 entra', 3.5),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.08), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.5), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const fatos = [1, 2, 3].map((n) => ({ n, t: String(c[`fato${n}`] ?? ''), k: p(c[`tempoFato${n}`] ?? n, 0.6) })).filter((x) => x.t)
  const sombra = fatos.length ? p((c.tempoFato1 ?? 0.5) - 0.2, 0.8) : 0
  const lado = c.disposicao ?? 'esquerda'
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2 }
  const veu = lado === 'trilho' ? 'linear-gradient(rgba(10,11,13,0) 50%, rgba(10,11,13,.88) 88%)' : `linear-gradient(${lado === 'direita' ? 270 : 90}deg, rgba(10,11,13,.72), rgba(10,11,13,0) 58%)`
  const quadro: React.CSSProperties = { width: '100%', height: '100%', objectPosition: origem }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        {c.video
          ? <Video src={staticFile(c.video)} muted playbackRate={c.velocidade ?? 1} trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={quadro} />
          : <Img src={staticFile(c.imagem)} style={{ ...quadro, objectFit: 'cover' }} />}
      </div>
      <AbsoluteFill style={{ background: veu, opacity: sombra }} />
      {lado === 'trilho' ? (
        <div style={{ position: 'absolute', left: 80, right: 80, top: 800, display: 'flex', gap: 40 }}>
          {fatos.map(({ n, t, k }) => (
            <div key={n} style={{ flex: 1 }}>
              <div style={{ height: 8, width: `${k * 100}%`, background: n === c.destacado ? destaque : fundo }} />
              <div style={{ ...dado, fontSize: 70, color: fundo, marginTop: 18, opacity: k, transform: `translateY(${(1 - k) * 34}px)` }}>{t}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ position: 'absolute', [lado === 'direita' ? 'right' : 'left']: 80, top: c.topo ?? 330, display: 'flex', flexDirection: 'column', gap: 26, alignItems: lado === 'direita' ? 'flex-end' : 'flex-start' }}>
          {fatos.map(({ n, t, k }) => (
            <div key={n} style={{ ...dado, fontSize: 78, whiteSpace: 'nowrap', padding: '12px 32px', background: n === c.destacado ? destaque : fundo, color: n === c.destacado ? '#fff' : texto, clipPath: lado === 'direita' ? `inset(0 0 0 ${(1 - k) * 100}%)` : `inset(0 ${(1 - k) * 100}% 0 0)` }}>{t}</div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  )
}
