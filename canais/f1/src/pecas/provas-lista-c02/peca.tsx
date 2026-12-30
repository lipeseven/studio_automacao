import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const N = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const T = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Lista de vistoria',
  descricao: 'Vídeo ou foto em painel e, na página ao lado, até cinco itens conferidos um a um com um visto que se desenha; no fim, a conclusão em destaque. O painel pode trocar de imagem no meio.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' },
    videoInicio: N('Vídeo: começa no segundo', 0),
    velocidade: N('Vídeo: velocidade', 1),
    imagem: { tipo: 'imagem', rotulo: 'Foto (se não houver vídeo)', padrao: '' },
    imagem2: { tipo: 'imagem', rotulo: 'Segunda foto', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado do painel', padrao: 'direita', opcoes: ['direita', 'esquerda'] },
    item1: T('Item 1'), item2: T('Item 2'), item3: T('Item 3'), item4: T('Item 4'), item5: T('Item 5'),
    conclusao: T('Conclusão'),
    tempoItem1: N('Item 1 entra', 0.5), tempoItem2: N('Item 2 entra', 2), tempoItem3: N('Item 3 entra', 3.5), tempoItem4: N('Item 4 entra', 5), tempoItem5: N('Item 5 entra', 6.5),
    tempoTroca: N('Segunda foto entra', 5),
    tempoConclusao: N('Conclusão entra', 8),
    zoomDe: N('Zoom no começo', 1), zoomAte: N('Zoom no fim', 1.08), focoX: N('Foco X', 0.5), focoY: N('Foco Y', 0.5), focoXAte: N('Foco X no fim', -1), focoYAte: N('Foco Y no fim', -1),
    zoomDe2: N('Segunda: zoom no começo', 1), zoomAte2: N('Segunda: zoom no fim', 1.1), focoX2: N('Segunda: foco X', 0.5), focoY2: N('Segunda: foco Y', 0.5), focoXAte2: N('Segunda: foco X no fim', -1), focoYAte2: N('Segunda: foco Y no fim', -1),
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const LP = 1020

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const tt = c.tempoTroca ?? 5
  const a = enquadre(c, f, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const b = enquadre({ zoomDe: c.zoomDe2, zoomAte: c.zoomAte2, focoX: c.focoX2, focoY: c.focoY2, focoXAte: c.focoXAte2, focoYAte: c.focoYAte2, temposEnquadre: c.temposEnquadre2, pontosEnquadre: c.pontosEnquadre2 }, f, quadros, { zoomAte: 1.1, focoY: 0.5 }, tt * fps)
  const { fundo, texto, destaque } = identidade.paleta
  const direita = c.lado !== 'esquerda'
  const troca = c.imagem2 ? p(tt, 0.8, Easing.inOut(Easing.cubic)) : 0
  const itens = [1, 2, 3, 4, 5].filter((n) => c[`item${n}`])
  const con = p(c.tempoConclusao ?? 8, 0.6)
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.18 }
  const cheia: React.CSSProperties = { width: '100%', height: '100%' }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 35%, rgba(255,255,255,.5), rgba(0,0,0,.1))' }} />
      <div style={{ position: 'absolute', left: direita ? 1920 - LP : 0, top: 0, width: LP, height: 1080, overflow: 'hidden', boxShadow: '0 0 90px rgba(0,0,0,.38)' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', transform: `translateY(${-troca * 100}%)` }}>
          <div style={{ ...cheia, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
            {c.video ? <Video src={staticFile(c.video)} muted playbackRate={c.velocidade ?? 1} trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ ...cheia, objectPosition: a.origem }} /> : <Img src={staticFile(c.imagem)} style={{ ...cheia, objectFit: 'cover', objectPosition: a.origem }} />}
          </div>
        </div>
        {c.imagem2 ? (
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', transform: `translateY(${(1 - troca) * 100}%)` }}>
            <Img src={staticFile(c.imagem2)} style={{ ...cheia, objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
          </div>
        ) : null}
      </div>
      <div style={{ position: 'absolute', left: direita ? 80 : LP + 70, width: 1920 - LP - 150, top: 0, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: itens.length > 3 ? 34 : 54 }}>
        {itens.map((n) => {
          const t = c[`tempoItem${n}`] ?? n
          const k = p(t, 0.5)
          const visto = p(t + 0.2, 0.45, Easing.inOut(Easing.cubic))
          return (
            <div key={n} style={{ display: 'flex', alignItems: 'flex-start', gap: 28 }}>
              <svg width={76} height={84} viewBox="0 0 76 84" style={{ flex: 'none', opacity: 0.25 + 0.75 * k }}>
                <rect x={5} y={11} width={66} height={66} fill="none" stroke={texto} strokeWidth={5} />
                <path d="M 18 45 L 33 61 L 62 24" fill="none" stroke={destaque} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - visto} opacity={visto > 0 ? 1 : 0} />
              </svg>
              <div style={{ ...dado, fontSize: 72, color: texto, opacity: k, transform: `translateX(${(1 - k) * -40}px)` }}>{c[`item${n}`]}</div>
            </div>
          )
        })}
        {c.conclusao ? <div><div style={{ ...dado, display: 'inline-block', background: destaque, color: '#fff', fontSize: 78, padding: '12px 32px', clipPath: `inset(0 ${(1 - con) * 100}% 0 0)` }}>{c.conclusao}</div></div> : null}
      </div>
    </AbsoluteFill>
  )
}
