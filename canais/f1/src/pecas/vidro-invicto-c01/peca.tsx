import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const acaso = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x) }
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Vidro invicto que quebra',
  descricao: 'Um vidro com a marca invicta cobre a foto do vencedor, trinca na vitória e estilhaça na palavra; a segunda vitória empurra a cena e o contador histórico vira. Para fim de invencibilidade e marca redonda.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da primeira vitória' },
    zoomDe: num('Zoom inicial', 1.12), zoomAte: num('Zoom final', 1.3), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X final', 0.2), focoYAte: num('Foco Y final', 0.45),
    vidro: txt('Gravação no vidro', 'MERCEDES INVICTA'), corVidro: { tipo: 'cor', rotulo: 'Cor do vidro', padrao: '#19C9B8' },
    lugar1: txt('Lugar da primeira vitória', 'BARCELONA'), tempoLugar1: num('Lugar da primeira vitória em (s)', 2.38),
    tempoTrinca: num('Vidro trinca em (s)', 4.02), frase1: txt('Frase da vitória', '1ª vez de vermelho'), tempoFrase1: num('Frase da vitória em (s)', 4.68), tempoQuebra: num('Vidro estilhaça em (s)', 6.32),
    imagem2: { tipo: 'imagem', rotulo: 'Foto da segunda vitória' },
    zoomDe2: num('Segunda: zoom inicial', 1.3), zoomAte2: num('Segunda: zoom final', 1.05), focoX2: num('Segunda: foco X', 0.85), focoY2: num('Segunda: foco Y', 0.55), focoXAte2: num('Segunda: foco X final', 0.5), focoYAte2: num('Segunda: foco Y final', 0.6),
    tempoSegunda: num('Segunda vitória em (s)', 9.26), lugar2: txt('Lugar da segunda vitória', 'SILVERSTONE'), tempoLugar2: num('Lugar da segunda vitória em (s)', 11.64),
    marca: num('Marca redonda', 250), tempoMarca: num('Contador vira em (s)', 13.26), legenda: txt('Legenda do contador', 'vitórias da Ferrari'),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

// cacos: três anéis de doze pedaços em volta do ponto do golpe
const CX = 1020, CY = 500
const vertice = (anel: number, i: number) => {
  const k = ((i % 12) + 12) % 12
  if (anel === 0) return [CX, CY]
  const raio = [0, 230, 640, 1750][anel] * (anel === 3 ? 1 : 0.8 + acaso(anel * 20 + k) * 0.4)
  const a = (k / 12) * Math.PI * 2 + (acaso(anel * 31 + k) - 0.5) * 0.25
  return [CX + Math.cos(a) * raio, CY + Math.sin(a) * raio]
}
const CACOS = [0, 1, 2].flatMap((anel) => Array.from({ length: 12 }, (_, i) => {
  const p = anel === 0 ? [vertice(0, 0), vertice(1, i), vertice(1, i + 1)] : [vertice(anel, i), vertice(anel + 1, i), vertice(anel + 1, i + 1), vertice(anel, i + 1)]
  return { p, m: [p.reduce((s, v) => s + v[0], 0) / p.length, p.reduce((s, v) => s + v[1], 0) / p.length], n: anel * 12 + i }
}))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoSegunda * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.3, focoY: 0.4 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.05, focoY: 0.5 }, q2)
  const k = Math.max(0, t - c.tempoQuebra)
  const trinca = 0.35 * bate(t, c.tempoTrinca, 0.25) + 0.65 * r(t, c.tempoQuebra - 0.5, c.tempoQuebra)
  const tremor = (a: number, f: number) => (t > a ? Math.sin((t - a) * 70) * f * Math.exp(-(t - a) * 8) : 0)
  const abalo = tremor(c.tempoTrinca, 10) + tremor(c.tempoQuebra, 22)
  const empurra = freia(t, c.tempoSegunda, 0.65)
  const vira = bate(t, c.tempoMarca, 0.7)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  const gravura = { position: 'absolute' as const, left: 0, right: 0, top: 415, textAlign: 'center' as const, fontSize: 168, lineHeight: 1, fontWeight: 700, whiteSpace: 'nowrap' as const, ...borda(8) }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translateX(${-empurra * 1920}px)` }}>
        <AbsoluteFill style={{ transform: `translate(${abalo}px,${abalo * 0.5}px) scale(1.03)`, filter: `saturate(${0.45 + 0.7 * r(k, 0, 0.3)})` }}><Img src={staticFile(c.imagem)} style={est(e1)} /></AbsoluteFill>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          {CACOS.map(({ p, m, n }) => {
            const dx = (m[0] - CX) / 500, dy = (m[1] - CY) / 500
            return (
              <g key={n} transform={`translate(${dx * k * 620} ${dy * k * 420 - 180 * k + 1500 * k * k}) rotate(${(acaso(n) - 0.5) * 260 * k} ${m[0]} ${m[1]})`} opacity={1 - r(k, 1.1, 1.5)}>
                <polygon points={p.map((v) => v.join(',')).join(' ')} fill={c.corVidro} fillOpacity={0.26 + acaso(n + 5) * 0.1} />
                <polygon points={p.map((v) => v.join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={4} opacity={k > 0 ? 0.9 : 0} />
              </g>
            )
          })}
          {k === 0 ? Array.from({ length: 12 }, (_, i) => {
            const pts = [0, 1, 2, 3].map((a) => vertice(a, i).join(',')).join(' ')
            return <g key={i}>
              <polyline points={pts} fill="none" stroke="#fff" strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - trinca} opacity={r(trinca, 0, 0.05)} />
              <line x1={vertice(1, i)[0]} y1={vertice(1, i)[1]} x2={vertice(1, i + 1)[0]} y2={vertice(1, i + 1)[1]} stroke="#fff" strokeWidth={3} opacity={r(trinca, 0.25, 0.4)} />
            </g>
          }) : null}
          <polygon points="0,1080 420,0 620,0 200,1080" fill="#fff" opacity={0.12 * (1 - r(k, 0, 0.1))} transform={`translate(${t * 130} 0)`} />
        </svg>
        {[0, 1].map((m) => (
          <AbsoluteFill key={m} style={{ clipPath: k > 0 ? (m ? 'polygon(0 47%,100% 42%,100% 100%,0 100%)' : 'polygon(0 0,100% 0,100% 42%,0 47%)') : m ? 'inset(0 0 100% 0)' : 'none', transform: `translate(${(m ? 1 : -1) * k * 260}px, ${-120 * k + 1600 * k * k}px) rotate(${(m ? 1 : -1) * k * 30}deg)`, opacity: 1 - r(k, 0.8, 1.1) }}><div style={gravura}>{c.vidro}</div></AbsoluteFill>
        ))}
        <div style={{ position: 'absolute', left: 90, top: 80, transform: `rotate(-2deg) scale(${bate(t, c.tempoLugar1, 0.5)})`, transformOrigin: '0 50%', fontSize: 92, fontWeight: 700, ...borda(7) }}>{c.lugar1}</div>
        <div style={{ position: 'absolute', left: 90, top: 840, transform: `translateY(${(1 - bate(t, c.tempoFrase1, 0.6)) * 330}px)`, fontSize: 124, lineHeight: 1.1, fontWeight: 700, color: V, whiteSpace: 'nowrap', ...borda(9) }}>{c.frase1}</div>
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: `translateX(${(1 - empurra) * 1920}px)`, overflow: 'hidden' }}>
        <Img src={staticFile(c.imagem2)} style={est(e2)} />
        <AbsoluteFill style={{ background: 'linear-gradient(45deg, rgba(20,22,28,.75), rgba(20,22,28,0) 50%)', opacity: r(t, c.tempoMarca - 0.7, c.tempoMarca - 0.2) }} />
        <div style={{ position: 'absolute', right: 90, top: 70, transform: `rotate(2deg) scale(${bate(t, c.tempoLugar2, 0.5)})`, transformOrigin: '100% 50%', fontSize: 100, fontWeight: 700, ...borda(7) }}>{c.lugar2}</div>
        <div style={{ position: 'absolute', left: 80, top: 640, transform: `translateY(${(1 - bate(t, c.tempoMarca - 0.7, 0.6)) * 520}px) scale(${1 + 0.1 * Math.sin(Math.PI * r(t, c.tempoMarca + 0.3, c.tempoMarca + 0.75))})`, transformOrigin: '0 60%' }}>
          <div style={{ height: 270, width: 640, overflow: 'hidden' }}>
            <div style={{ transform: `translateY(${-270 * vira}px)`, fontSize: 250, lineHeight: '270px', fontWeight: 700, ...borda(14) }}><div>{c.marca - 1}</div><div style={{ color: V }}>{c.marca}</div><div style={{ color: V, height: 0 }} /></div>
          </div>
          <div style={{ fontSize: 72, fontWeight: 700, whiteSpace: 'nowrap', ...borda(5) }}>{c.legenda}</div>
        </div>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          {Array.from({ length: 14 }, (_, i) => {
            const a = -0.15 - (i / 13) * 1.5, p = suave(t, c.tempoMarca + 0.35, c.tempoMarca + 0.9)
            return <line key={i} x1={370 + Math.cos(a) * (340 + 230 * p)} y1={770 + Math.sin(a) * (220 + 230 * p)} x2={370 + Math.cos(a) * (350 + 330 * p)} y2={770 + Math.sin(a) * (230 + 330 * p)} stroke={A} strokeWidth={10} strokeLinecap="round" opacity={r(p, 0, 0.1) * (1 - r(p, 0.75, 1))} />
          })}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
