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
  nome: 'Por um ponto e a fila',
  descricao: 'Uma placa sobe para a vaga de cima e para a um ponto dela. Depois a cena dá lugar à corrida, a segunda placa passa por ela e três placas entram em fila, freando uma atrás da outra. Para classificação final apertada.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto de quem ficou por pouco' },
    zoomDe: num('Zoom inicial', 1.2), zoomAte: num('Zoom final', 1.42), focoX: num('Foco X', 0.85), focoY: num('Foco Y', 0.35), focoXAte: num('Foco X final', 0.8), focoYAte: num('Foco Y final', 0.25),
    nome1: txt('Primeiro nome', 'HAMILTON'), pos1: txt('Posição do primeiro', '5º'), tempo1: num('Primeiro nome em (s)', 1.04), tempoPos1: num('Tenta a vaga em (s)', 1.9),
    vaga: txt('Vaga de cima', '4º'), medida: txt('Medida do que faltou', '1 ponto'), tempoMedida: num('Medida em (s)', 2.82),
    nome2: txt('Segundo nome', 'LECLERC'), pos2: txt('Posição do segundo', '6º'), tempo2: num('Segundo nome em (s)', 4.6), tempoSai2: num('Segundo nome sai em (s)', 5.98),
    imagem2: { tipo: 'imagem', rotulo: 'Foto da corrida' },
    zoomDe2: num('Corrida: zoom inicial', 1.75), zoomAte2: num('Corrida: zoom final', 1.2), focoX2: num('Corrida: foco X', 0.5), focoY2: num('Corrida: foco Y', 0.85), focoXAte2: num('Corrida: foco X final', 0.5), focoYAte2: num('Corrida: foco Y final', 0.5),
    tempoCorrida: num('Corrida em (s)', 4.5), titulo: txt('Título da fila', 'VICE DE VERDADE'), tempoTitulo: num('Título da fila em (s)', 7.32),
    fila: txt('Placas da fila (separadas por vírgula)', 'FERRARI, RED BULL, McLAREN'), temposFila: txt('Instantes das placas', '8.28 9.54 10.18'),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoCorrida * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.4, focoY: 0.3 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.2, focoY: 0.6 }, q2)
  const sobe = freia(t, c.tempoCorrida, 0.65)
  const tenta = suave(t, c.tempoPos1, c.tempoPos1 + 0.45) - 0.3 * suave(t, c.tempoPos1 + 0.45, c.tempoPos1 + 0.8)
  const y1 = 720 - 260 * tenta
  const med = suave(t, c.tempoMedida, c.tempoMedida + 0.4)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  const placa = (x: number, y: number, pos: string, nome: string, cor: string, p: number, g: number) => (
    <div style={{ position: 'absolute', left: x, top: y, width: 780, height: 160, transform: `translateX(${(1 - p) * 1000}px) rotate(${g}deg)`, background: cor, border: '8px solid #fff', borderRadius: 16, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 34, paddingLeft: 30, fontSize: 88, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 16px 36px rgba(0,0,0,.6)', ...borda(5) }}><span style={{ fontSize: 108 }}>{pos}</span>{nome}</div>
  )
  const nomes = String(c.fila).split(',').map((s) => s.trim())
  const tf = String(c.temposFila).trim().split(/\s+/).map(Number)
  const cores = ['#B3171B', '#26345F', '#D96A10']
  const pista = t * 1500
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translateY(${-sobe * 1080}px)` }}>
        <Img src={staticFile(c.imagem)} style={est(e1)} />
        <AbsoluteFill style={{ background: 'linear-gradient(270deg, rgba(20,22,28,.88) 30%, rgba(20,22,28,0) 62%)' }} />
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          <g opacity={suave(t, c.tempo1, c.tempo1 + 0.4)}>
            <rect x={1050} y={250} width={780} height={160} rx={16} fill="rgba(20,22,28,.55)" stroke={A} strokeWidth={9} strokeDasharray="36 22" strokeDashoffset={-t * 26} />
          </g>
          {[['#000', 20], [A, 10]].map(([cor, w]) => <path key={String(w)} d={`M1010 ${412} Q986 ${(412 + y1) / 2} 1012 ${y1} M984 416 L1036 408 M986 ${y1 - 3} L1038 ${y1 + 4}`} fill="none" stroke={String(cor)} strokeWidth={Number(w)} strokeLinecap="round" opacity={med} />)}
        </svg>
        <div style={{ position: 'absolute', left: 1086, top: 272, fontSize: 108, lineHeight: 1.1, fontWeight: 700, color: A, opacity: suave(t, c.tempo1, c.tempo1 + 0.4), ...borda(7) }}>{c.vaga}</div>
        {placa(1050, y1, c.pos1, c.nome1, '#B3171B', bate(t, c.tempo1, 0.65), Math.sin(t * 3) * 0.6)}
        <div style={{ position: 'absolute', left: 960, top: (412 + y1) / 2, transform: `translate(-100%,-50%) rotate(-4deg) scale(${bate(t, c.tempoMedida, 0.5) * (1 + 0.12 * Math.sin(Math.PI * r(t, c.tempoMedida + 0.75, c.tempoMedida + 1.15)))})`, transformOrigin: '100% 50%', fontSize: 120, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(8) }}>{c.medida}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${(1 - sobe) * 1080}px)`, overflow: 'hidden' }}>
        <Img src={staticFile(c.imagem2)} style={est(e2)} />
        <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(20,22,28,.95) 20%, rgba(20,22,28,0) 45%)', opacity: r(t, tf[0] - 0.4, tf[0]) }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontSize: 158, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', transform: `translateY(${(1 - bate(t, c.tempoTitulo, 0.65)) * -330}px)`, ...borda(11) }}>{c.titulo}</div>
        {placa(1050, 220, c.pos2, c.nome2, '#7d1518', bate(t, c.tempo2, 0.65) - 1.6 * Math.pow(r(t, c.tempoSai2, c.tempoSai2 + 0.6), 2), Math.sin(t * 2.6 + 1) * 0.6)}
        <svg width={1920} height={60} style={{ position: 'absolute', top: 1010, opacity: r(t, tf[0] - 0.4, tf[0]) }}>{Array.from({ length: 12 }, (_, i) => <rect key={i} x={(((i * 190 - pista) % 2280) + 2280) % 2280 - 180} y={20} width={110} height={10} fill="#fff" opacity={0.6} />)}</svg>
        {nomes.slice(0, 3).map((n, i) => {
          const p = bate(t, tf[i] ?? 0, 0.8)
          const inclina = Math.sin(Math.PI * r(t, tf[i] ?? 0, (tf[i] ?? 0) + 0.8)) * 7
          return <div key={i} style={{ position: 'absolute', left: [1240, 650, 70][i], top: i ? 850 : 800, width: i ? 540 : 610, height: i ? 140 : 190, transform: `translateX(${(1 - p) * -1950}px) skewX(${-inclina}deg) translateY(${Math.sin(t * 22 + i * 2) * 2.5}px)`, background: cores[i], border: '8px solid #fff', borderRadius: '18px 60px 18px 18px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: i ? 78 : 112, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 16px 36px rgba(0,0,0,.6)', ...borda(5) }}>{n}</div>
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
