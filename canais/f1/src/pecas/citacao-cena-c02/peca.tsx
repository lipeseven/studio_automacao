import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Fala ao lado de quem falou',
  descricao: 'Foto ou vídeo de quem falou e a frase curta, palavra a palavra, ao lado. Aceita uma ideia descartada antes, riscada por um traço fino, para dizer "não é isto, é aquilo".',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo (no lugar da foto)', padrao: '' },
    videoInicio: N('Vídeo: começa no segundo', 0),
    velocidade: N('Vídeo: velocidade', 1),
    lado: { tipo: 'opcao', rotulo: 'Lugar da frase', padrao: 'direita', opcoes: ['direita', 'esquerda', 'embaixo'] },
    autor: T('Quem falou'),
    cargo: T('Cargo ou contexto'),
    descartada: T('Ideia descartada'),
    frase: T('Frase'),
    corpo: N('Tamanho da frase', 120),
    tempoAutor: N('Nome entra', 0.5),
    tempoDescartada: N('Ideia descartada entra', 1.5),
    tempoRisco: N('Risco passa', 2.5),
    tempoFrase: N('Frase entra', 3),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.08), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.4), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.08, focoY: 0.4 })
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const lado = c.lado ?? 'direita'
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.2 }
  const quadro: React.CSSProperties = { width: '100%', height: '100%', objectPosition: origem }
  const aut = p(c.tempoAutor ?? 0.5, 0.6)
  const des = p(c.tempoDescartada ?? 1.5, 0.5)
  const risco = p(c.tempoRisco ?? 2.5, 0.45, Easing.inOut(Easing.cubic))
  const palavras = String(c.frase ?? '').split(/\s+/).filter(Boolean)
  const veu = lado === 'embaixo' ? 'linear-gradient(rgba(10,11,13,0) 38%, rgba(10,11,13,.88) 84%)' : `linear-gradient(${lado === 'direita' ? 270 : 90}deg, rgba(10,11,13,.86) 18%, rgba(10,11,13,0) 66%)`
  const lugar: React.CSSProperties = lado === 'embaixo' ? { left: 90, right: 90, bottom: 80 } : { [lado === 'direita' ? 'right' : 'left']: 90, top: 0, width: 800, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center' }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
        {c.video
          ? <Video src={staticFile(c.video)} muted playbackRate={c.velocidade ?? 1} trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={quadro} />
          : <Img src={staticFile(c.imagem)} style={{ ...quadro, objectFit: 'cover' }} />}
      </div>
      <AbsoluteFill style={{ background: veu, opacity: aut }} />
      <div style={{ position: 'absolute', ...lugar }}>
        <div style={{ clipPath: `inset(0 ${(1 - aut) * 100}% 0 0)`, marginBottom: 30 }}>
          <div style={{ ...dado, display: 'inline-block', background: fundo, color: texto, fontSize: 60, padding: '8px 26px', whiteSpace: 'nowrap' }}>{c.autor}</div>
          {c.cargo ? <div><div style={{ ...dado, display: 'inline-block', background: apoio, color: '#fff', fontSize: 46, padding: '6px 26px', whiteSpace: 'nowrap' }}>{c.cargo}</div></div> : null}
        </div>
        {c.descartada ? (
          <div style={{ marginBottom: 20 }}>
            <div style={{ ...dado, position: 'relative', display: 'inline-block', fontSize: 92, color: fundo, whiteSpace: 'nowrap', opacity: des * (1 - risco * 0.45), transform: `translateY(${(1 - des) * 36}px)` }}>
              {c.descartada}
              <div style={{ position: 'absolute', left: -10, top: '52%', height: 9, width: `calc(${risco * 100}% + ${risco * 20}px)`, background: destaque }} />
            </div>
          </div>
        ) : null}
        <div style={{ ...dado, fontSize: c.corpo ?? 120, lineHeight: 1.15, color: '#fff', textShadow: '0 6px 34px rgba(0,0,0,.5)' }}>
          {palavras.map((w, i) => {
            const k = p((c.tempoFrase ?? 3) + i * 0.13, 0.4)
            return <span key={i} style={{ display: 'inline-block', marginRight: '0.24em', opacity: k, transform: `translateY(${(1 - k) * 34}px)` }}>{w}</span>
          })}
        </div>
      </div>
    </AbsoluteFill>
  )
}
