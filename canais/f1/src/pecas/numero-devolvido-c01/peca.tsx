import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Número devolvido',
  descricao: 'Uma pessoa lança um número; a outra empurra a tela e entra, recebe o papel e o devolve com um peteleco, ficando com um papel vazio. Para estimativa contestada ou resposta que não responde.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Quem deu o número' },
    zoomDe: num('Zoom inicial', 1.02), zoomAte: num('Zoom final', 1.14), focoX: num('Foco X', 0.53), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    numero: txt('Número no papel', '30 a 40'), unidade: txt('Unidade no papel', 'cavalos a menos'), tempoNumero: num('Papel surge em (s)', 1.58),
    imagem2: { tipo: 'imagem', rotulo: 'Quem respondeu' },
    zoomDe2: num('Resposta: zoom inicial', 1.12), zoomAte2: num('Resposta: zoom final', 1.02), focoX2: num('Resposta: foco X', 0.46), focoY2: num('Resposta: foco Y', 0.4), focoXAte2: num('Resposta: foco X final', -1), focoYAte2: num('Resposta: foco Y final', -1),
    tempoResposta: num('Segunda pessoa em (s)', 3.74), tempoRecebe: num('Papel vai até ela em (s)', 4.5), tempoDevolve: num('Papel é devolvido em (s)', 5.38),
    vazio: txt('Papel vazio', 'o dele: ?'), tempoVazio: num('Papel vazio em (s)', 6.3),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const e1 = enquadre(cam(c), frame, quadros, { zoomAte: 1.14, focoY: 0.4 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.02, focoY: 0.4 }, Math.round(c.tempoResposta * fps))
  const abre = freia(t, c.tempoResposta, 0.65)
  const vai = suave(t, c.tempoRecebe, c.tempoRecebe + 0.45)
  const volta = bate(t, c.tempoDevolve, 0.65)
  const X = 1480 - 1000 * abre + 960 * vai - 960 * volta
  const Y = 720 + 110 * abre - Math.sin(Math.PI * r(t, c.tempoRecebe, c.tempoRecebe + 0.45)) * 130 - Math.sin(Math.PI * r(t, c.tempoDevolve, c.tempoDevolve + 0.4)) * 190
  const tranco = t > c.tempoDevolve ? Math.sin((t - c.tempoDevolve) * 45) * 16 * Math.exp(-(t - c.tempoDevolve) * 7) : 0
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  const larg = 1920 - 960 * abre
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: larg, height: 1080, overflow: 'hidden' }}><Img src={staticFile(c.imagem)} style={est(e1)} /></div>
      <div style={{ position: 'absolute', left: larg, top: 0, width: 960, height: 1080, overflow: 'hidden' }}>
        <div style={{ width: 960, height: 1080, transform: `translateX(${tranco}px) scale(1.04)` }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></div>
      </div>
      <div style={{ position: 'absolute', left: larg - 9, top: -40, width: 18, height: 1160, background: '#fff', transform: `rotate(${Math.sin(t * 1.3) * 0.4}deg)`, boxShadow: '0 0 30px rgba(0,0,0,.6)' }} />
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        <g transform={`translate(1440 840) rotate(3) scale(${bate(t, c.tempoVazio, 0.55)})`}>
          <rect x={-300} y={-115} width={600} height={230} fill="rgba(20,22,28,.72)" stroke="#000" strokeWidth={17} strokeDasharray="36 22" />
          <rect x={-300} y={-115} width={600} height={230} fill="none" stroke={A} strokeWidth={9} strokeDasharray="36 22" />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 1440, top: 840, transform: `translate(-50%,-50%) rotate(3deg) scale(${bate(t, c.tempoVazio + 0.08, 0.55)})`, fontSize: 112, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(7) }}>{c.vazio}</div>
      <div style={{ position: 'absolute', left: X, top: Y, transform: `translate(-50%,-50%) rotate(${-3 + 12 * vai - 12 * volta + Math.sin(t * 2.2)}deg) scale(${bate(t, c.tempoNumero, 0.55)})`, background: '#F1ECDF', padding: '22px 44px 30px', textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 700, lineHeight: 1.05, boxShadow: '0 22px 46px rgba(0,0,0,.6)' }}>
        <div style={{ fontSize: 142, color: V, ...borda(6) }}>{c.numero}</div>
        <div style={{ fontSize: 64, color: '#14161C' }}>{c.unidade}</div>
      </div>
    </AbsoluteFill>
  )
}
