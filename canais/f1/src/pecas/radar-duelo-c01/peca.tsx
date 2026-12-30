import React from 'react'
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Duelo no radar',
  descricao: 'O vídeo do primeiro carro ocupa a tela com a velocidade dele; o do segundo entra e divide a tela. Aceita uma segunda medição, em que os números mudam no lugar.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo da esquerda' },
    videoInicio: { tipo: 'numero', rotulo: 'Esquerda: começa no segundo', padrao: 0 },
    velocidade: { tipo: 'numero', rotulo: 'Esquerda: velocidade do vídeo', padrao: 1 },
    video2: { tipo: 'video', rotulo: 'Vídeo da direita' },
    videoInicio2: { tipo: 'numero', rotulo: 'Direita: começa no segundo', padrao: 0 },
    velocidade2: { tipo: 'numero', rotulo: 'Direita: velocidade do vídeo', padrao: 1 },
    nome1: { tipo: 'texto', rotulo: 'Nome da esquerda', padrao: '' },
    nome2: { tipo: 'texto', rotulo: 'Nome da direita', padrao: '' },
    radar: { tipo: 'texto', rotulo: 'Nome da medição', padrao: '' },
    radarB: { tipo: 'texto', rotulo: 'Nome da segunda medição', padrao: '' },
    valor1: { tipo: 'numero', rotulo: 'Esquerda (km/h)', padrao: 0 },
    valor2: { tipo: 'numero', rotulo: 'Direita (km/h)', padrao: 0 },
    valor1B: { tipo: 'numero', rotulo: 'Esquerda, segunda medição', padrao: 0 },
    valor2B: { tipo: 'numero', rotulo: 'Direita, segunda medição', padrao: 0 },
    diferenca: { tipo: 'texto', rotulo: 'Diferença', padrao: '' },
    tempoDivide: { tipo: 'numero', rotulo: 'Tela se divide', padrao: 0 },
    tempoValor1: { tipo: 'numero', rotulo: 'Número da esquerda', padrao: 1 },
    tempoValor2: { tipo: 'numero', rotulo: 'Número da direita', padrao: 2 },
    tempoSegunda: { tipo: 'numero', rotulo: 'Segunda medição começa', padrao: 5 },
    tempoValor1B: { tipo: 'numero', rotulo: 'Esquerda muda', padrao: 6 },
    tempoValor2B: { tipo: 'numero', rotulo: 'Direita muda', padrao: 7 },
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
const CLARO = '#F4F1EA'

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const td = c.tempoDivide ?? 0
  const div = td <= 0 ? 1 : p(td, 0.7, Easing.inOut(Easing.cubic))
  const L = 1920 - 966 * div
  const temB = !!c.radarB
  const seg = temB ? p(c.tempoSegunda ?? 5, 0.5, Easing.inOut(Easing.cubic)) : 0
  const dif = c.diferenca ? p(c.tempoDiferenca ?? 3, 0.5) : 0
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.2 }
  const lente: React.CSSProperties = { position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }
  const filme = (src: string, ini: number, vel: number) => <Video src={staticFile(src)} muted playbackRate={vel} trimBefore={Math.round(ini * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
  const numero = (a: number, b: number, ta: number, tb: number) => {
    const entra = p(ta, 0.7)
    const muda = temB ? p(tb, 0.6, Easing.inOut(Easing.cubic)) : 0
    // Entre uma medição e outra o número antigo fica apagado, para não parecer da nova.
    const luz = p(ta, 0.4) * (1 - seg * 0.65 * (1 - muda))
    return { v: Math.round(a - 40 * (1 - entra) + (b - a) * muda), luz }
  }
  const lado = (nome: string, n: { v: number; luz: number }, cor: string) => (
    <>
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,0) 40%, rgba(10,11,13,.85))' }} />
      <div style={{ position: 'absolute', left: 60, bottom: 70 }}>
        <div style={{ ...dado, width: 'max-content', fontSize: 58, padding: '6px 24px', background: cor, color: cor === fundo ? texto : '#fff' }}>{nome}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 22, color: CLARO, opacity: n.luz }}>
          <span style={{ fontSize: 320, lineHeight: 1.16, fontVariantNumeric: 'tabular-nums' }}>{n.v}</span><span style={{ ...dado, fontSize: 64 }}>km/h</span>
        </div>
      </div>
    </>
  )
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: L, height: 1080, overflow: 'hidden' }}>
        <div style={lente}>{filme(c.video, c.videoInicio ?? 0, c.velocidade || 1)}</div>
        {lado(c.nome1, numero(c.valor1 ?? 0, c.valor1B ?? 0, c.tempoValor1 ?? 1, c.tempoValor1B ?? 6), fundo)}
      </div>
      <Sequence from={Math.max(0, Math.round(td * fps))} layout="none">
        <div style={{ position: 'absolute', left: L + 12, top: 0, width: 954, height: 1080, overflow: 'hidden' }}>
          <div style={lente}>{filme(c.video2, c.videoInicio2 ?? 0, c.velocidade2 || 1)}</div>
          {lado(c.nome2, numero(c.valor2 ?? 0, c.valor2B ?? 0, c.tempoValor2 ?? 2, c.tempoValor2B ?? 7), destaque)}
        </div>
      </Sequence>
      {c.radar ? (
        <div style={{ ...dado, position: 'absolute', left: 60, top: 60, height: 92, overflow: 'hidden', background: texto, color: CLARO, fontSize: 62 }}>
          <div style={{ transform: `translateY(${-seg * 92}px)` }}>
            <div style={{ height: 92, lineHeight: '92px', padding: '0 28px' }}>{c.radar}</div>
            <div style={{ height: 92, lineHeight: '92px', padding: '0 28px' }}>{c.radarB || c.radar}</div>
          </div>
        </div>
      ) : null}
      {dif > 0 ? <div style={{ position: 'absolute', left: 960, top: 330, transform: `translate(-50%, -50%) scale(${0.85 + dif * 0.15})`, opacity: dif, background: fundo, color: texto, fontSize: 190, lineHeight: 1.18, padding: '6px 50px', whiteSpace: 'nowrap', boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>{c.diferenca}</div> : null}
    </AbsoluteFill>
  )
}
