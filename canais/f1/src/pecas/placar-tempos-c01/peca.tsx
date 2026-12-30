import React from 'react'
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Duas voltas e a diferença',
  descricao: 'Vídeo real com duas linhas de cronometragem que entram uma a uma e a diferença entre elas em número gigante. Aceita um segundo vídeo, que entra por fusão.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    velocidade: { tipo: 'numero', rotulo: 'Velocidade', padrao: 1 },
    video2: { tipo: 'video', rotulo: 'Segundo vídeo (opcional)', padrao: '' },
    videoInicio2: { tipo: 'numero', rotulo: 'Segundo vídeo: começa no segundo', padrao: 0 },
    tempoTroca: { tipo: 'numero', rotulo: 'Segundo vídeo entra', padrao: 4 },
    nome1: { tipo: 'texto', rotulo: 'Primeiro nome', padrao: '' },
    marca1: { tipo: 'texto', rotulo: 'Primeira volta', padrao: '' },
    nome2: { tipo: 'texto', rotulo: 'Segundo nome', padrao: '' },
    marca2: { tipo: 'texto', rotulo: 'Segunda volta', padrao: '' },
    diferenca: { tipo: 'texto', rotulo: 'Diferença', padrao: '' },
    fonte: { tipo: 'texto', rotulo: 'Fonte', padrao: 'Fonte: OpenF1' },
    lado: { tipo: 'opcao', rotulo: 'Lado do placar', padrao: 'esquerda', opcoes: ['esquerda', 'direita'] },
    tempoLinha1: { tipo: 'numero', rotulo: 'Primeira linha entra', padrao: 0.5 },
    tempoLinha2: { tipo: 'numero', rotulo: 'Segunda linha entra', padrao: 2 },
    tempoDiferenca: { tipo: 'numero', rotulo: 'Diferença entra', padrao: 3 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.08 },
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
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const troca = Math.round((c.tempoTroca ?? 4) * fps)
  const l1 = p(c.tempoLinha1 ?? 0.5, 0.5)
  const l2 = p(c.tempoLinha2 ?? 2, 0.5)
  const dif = p(c.tempoDiferenca ?? 3, 0.55)
  const dir = c.lado === 'direita'
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }
  const tela: React.CSSProperties = { width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }
  const filme = (src: string, ini: number, vel: number) => <Video src={staticFile(src)} muted playbackRate={vel} trimBefore={Math.round(ini * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
  const linha = (nome: string, marca: string, k: number, viva: boolean) => (
    <div style={{ ...dado, display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: 800, height: 118, padding: '0 34px', boxSizing: 'border-box', background: viva ? fundo : 'rgba(23,25,28,.9)', color: viva ? texto : fundo, fontSize: 70, clipPath: `inset(0 ${dir ? 0 : (1 - k) * 100}% 0 ${dir ? (1 - k) * 100 : 0}%)` }}>
      <span>{nome}</span><span>{marca}</span>
    </div>
  )
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={tela}>{filme(c.video, c.videoInicio ?? 0, c.velocidade || 1)}</div>
      {c.video2 ? (
        <Sequence from={troca} layout="none">
          <AbsoluteFill style={{ opacity: interpolate(f, [troca, troca + 0.35 * fps], [0, 1], K) }}><div style={tela}>{filme(c.video2, c.videoInicio2 ?? 0, 1)}</div></AbsoluteFill>
        </Sequence>
      ) : null}
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,0) 38%, rgba(10,11,13,.82))', opacity: l1 }} />
      <div style={{ position: 'absolute', [dir ? 'right' : 'left']: 90, bottom: 110, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {linha(c.nome1, c.marca1, l1, true)}
        {linha(c.nome2, c.marca2, l2, false)}
      </div>
      <div style={{ position: 'absolute', [dir ? 'left' : 'right']: 90, bottom: 92, fontSize: 250, lineHeight: 1.16, color: '#fff', whiteSpace: 'nowrap', textShadow: `0 10px 50px rgba(0,0,0,.6)`, opacity: dif, transform: `translateY(${(1 - dif) * 80}px)` }}>{c.diferenca}</div>
      <div style={{ position: 'absolute', [dir ? 'left' : 'right']: 90, bottom: 92, width: 640 * dif, height: 10, background: destaque }} />
      <div style={{ ...dado, position: 'absolute', [dir ? 'right' : 'left']: 90, bottom: 60, fontSize: 28, color: fundo, opacity: l1 * 0.85 }}>{c.fonte}</div>
    </AbsoluteFill>
  )
}
