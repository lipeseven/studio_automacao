import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Segura a placa do chefe',
  descricao: 'A placa do cargo pende sobre um contorno vazio de pessoa; uma corda arrebenta, e a corda presa ao retrato de quem assume estica e segura a queda. Para interino que cobre um lugar vago.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Retrato de quem segura' },
    zoomDe: num('Zoom inicial', 1.05), zoomAte: num('Zoom final', 1.2), focoX: num('Foco X', 0.45), focoY: num('Foco Y', 0.25), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    nome: txt('Nome', 'BENEDETTO VIGNA'), cargo: txt('Cargo', 'CEO da Ferrari'), tempoCargo: num('Cargo em (s)', 0.52), tempoNome: num('Nome em (s)', 1.66),
    placa: txt('Placa', 'CHEFE'), tempoCai: num('Corda arrebenta em (s)', 2.55), tempoSegura: num('Queda é segurada em (s)', 2.9),
    contorno: txt('Contorno da pessoa (caminho em 640x360)', 'M190,362 L200,305 Q214,265 262,236 Q262,215 262,206 Q240,196 238,165 Q229,130 236,88 Q250,40 312,31 Q362,34 381,86 Q388,140 378,164 Q408,176 408,190 Q470,210 502,244 Q530,290 548,362 Z'),
    novo: txt('Texto dentro do contorno', 'novo chefe'), tempoNovo: num('Texto do contorno em (s)', 4.32),
    prazo: txt('Prazo', 'antes da próxima temporada'), tempoPrazo: num('Prazo em (s)', 5.26),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A, fundo: F } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.2, focoY: 0.25 })
  const queda = r(t, c.tempoCai, c.tempoSegura)
  const ks = Math.max(0, t - c.tempoSegura)
  const mola = Math.cos(ks * 13) * Math.exp(-ks * 3.6)
  const y = 150 + 190 * queda * queda * (t < c.tempoSegura ? 1 : 1 + 0) + (ks > 0 ? 34 * (1 - mola) - 0 : 0)
  const incl = 13 * queda * queda * (ks > 0 ? 0.35 + 0.65 * mola : 1) + Math.sin(t * 1.7) * 0.8
  const puxa = ks > 0 ? Math.sin(ks * 13) * 14 * Math.exp(-ks * 3.6) : 0
  const K = 2.15
  const px = 560, larg = 700
  const canto = (s: number) => { const a = (incl * Math.PI) / 180; return [px + Math.cos(a) * s * (larg / 2 - 40) - Math.sin(a) * -90, y + 95 + Math.sin(a) * s * (larg / 2 - 40) + Math.cos(a) * -90] }
  const [ex, ey] = canto(-1), [dx, dy] = canto(1)
  const mao = [1150 - puxa, 330]
  const frouxa = 130 * (1 - suave(t, c.tempoSegura - 0.12, c.tempoSegura))
  const some = r(t, c.tempoCai, c.tempoCai + 0.5)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: `radial-gradient(circle at 30% 40%, #343b4a, ${F} 70%)` }}>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>{Array.from({ length: 16 }, (_, i) => { const x = ((i * 140 + t * 22) % 2240) - 160; return <line key={i} x1={x} x2={x + 260} y1={1080} y2={0} stroke="#fff" strokeWidth={34} opacity={0.025} /> })}</svg>
      <div style={{ position: 'absolute', left: px - 370 * K, top: 1090 - 360 * K, width: 640, height: 364, transform: `translateX(${Math.sin(t * 0.8) * 9}px) scale(${K})`, transformOrigin: '0 0' }}>
        <svg width={640} height={364} viewBox="0 0 640 364" style={{ overflow: 'visible' }}>
          <path d={c.contorno} fill="rgba(10,11,14,.55)" />
          <path d={c.contorno} fill={A} opacity={0.14 * suave(t, c.tempoNovo, c.tempoNovo + 0.4) * (0.7 + 0.3 * Math.sin(t * 5))} />
          <path d={c.contorno} fill="none" stroke={A} strokeWidth={4} strokeDasharray="14 9" strokeDashoffset={-t * 9} />
        </svg>
      </div>

      <div style={{ position: 'absolute', left: 1110, top: -40, width: 790, height: 1180, transform: `translateX(${-puxa}px) rotate(${1.6 + puxa * 0.06}deg)`, background: '#F1ECDF', boxShadow: '0 0 60px rgba(0,0,0,.7)' }}>
        <div style={{ position: 'absolute', inset: 20, overflow: 'hidden' }}><Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} /></div>
        <div style={{ position: 'absolute', inset: 20, background: 'linear-gradient(0deg, rgba(20,22,28,.85) 15%, rgba(20,22,28,0) 42%)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 890, textAlign: 'center', fontSize: 60, fontWeight: 700, whiteSpace: 'nowrap', transform: `scale(${bate(t, c.tempoCargo, 0.5)})`, ...borda(4) }}>{c.cargo}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 960, textAlign: 'center', fontSize: 74, fontWeight: 700, whiteSpace: 'nowrap', transform: `scale(${bate(t, c.tempoNome, 0.5)})`, ...borda(5) }}>{c.nome}</div>
      </div>

      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {[['#1c130a', 20], ['#C9A46A', 12]].map(([cor, w]) => (
          <g key={String(w)} fill="none" stroke={String(cor)} strokeWidth={Number(w)} strokeLinecap="round">
            <path d={`M${px - 300} -30 L${ex} ${ey}`} />
            <path d={some > 0 ? `M${px + 300} -30 Q${px + 340 + Math.sin(t * 14) * 50 * (1 - some)} ${40 - some * 30} ${px + 330} ${110 - some * 60}` : `M${px + 300} -30 L${dx} ${dy}`} />
            <path d={`M${dx} ${dy} Q${(dx + mao[0]) / 2} ${(dy + mao[1]) / 2 + frouxa} ${mao[0]} ${mao[1]}`} />
          </g>
        ))}
        <circle cx={mao[0]} cy={mao[1]} r={26} fill={V} stroke="#000" strokeWidth={6} />
      </svg>
      <div style={{ position: 'absolute', left: px - larg / 2, top: y, width: larg, height: 190, background: '#B3171B', border: '10px solid #fff', boxSizing: 'border-box', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 142, fontWeight: 700, transform: `rotate(${incl}deg)`, boxShadow: '0 20px 40px rgba(0,0,0,.6)', ...borda(8) }}>{c.placa}</div>

      <div style={{ position: 'absolute', left: px - 10, top: 760, transform: `translate(-50%,-50%) scale(${bate(t, c.tempoNovo, 0.55)})`, fontSize: 98, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(7) }}>{c.novo}</div>
      <div style={{ position: 'absolute', left: px - 10, top: 890, transform: `translate(-50%,-50%) rotate(-2deg) scale(${bate(t, c.tempoPrazo, 0.55)})`, fontSize: 66, fontWeight: 700, whiteSpace: 'nowrap', ...borda(5) }}>{c.prazo}</div>
    </AbsoluteFill>
  )
}
