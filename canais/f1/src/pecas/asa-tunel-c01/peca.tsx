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
  nome: 'Asa na reta e túnel de vento',
  descricao: 'A lâmina da asa desenhada vira dentro do próprio desenho enquanto a reta corre; depois, no túnel de vento, setas prendem o carro ao chão e parte delas se solta. Para explicar pressão aerodinâmica sacrificada.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Desenho da asa (4:3)' },
    zoomDe: num('Zoom inicial', 1.22), zoomAte: num('Zoom final', 1.4), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    recorte: txt('Lâmina que vira (pontos em 640x480)', '110,210 172,190 235,180 410,180 468,190 533,206 528,212 112,212'),
    tempoVira: num('Lâmina vira em (s)', 1.04), titulo: txt('Texto da reta', 'NA RETA'), tempoReta: num('Reta em (s)', 1.34), nota: txt('Anotação', 'cada ajuda conta'), tempoNota: num('Anotação em (s)', 3.2),
    imagem2: { tipo: 'imagem', rotulo: 'Foto do túnel de vento' },
    zoomDe2: num('Túnel: zoom inicial', 1.05), zoomAte2: num('Túnel: zoom final', 1.3), focoX2: num('Túnel: foco X', 0.5), focoY2: num('Túnel: foco Y', 0.65), focoXAte2: num('Túnel: foco X final', -1), focoYAte2: num('Túnel: foco Y final', -1),
    tempoTunel: num('Túnel em (s)', 4.62), rotulo: txt('Rótulo das setas', 'pressão que gruda'), tempoSetas: num('Setas prendem em (s)', 6.06), tempoSolta: num('Setas se soltam em (s)', 7.64), tempoRotulo: num('Rótulo em (s)', 8.8),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoTunel * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.4, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.3, focoY: 0.6 }, q2)
  const [fx, fy] = e1.origem.split(' ').map((s) => parseFloat(s) / 100)
  const topo = -360 * fy
  const pts = String(c.recorte).trim().split(/\s+/).map((p) => p.split(',').map(Number))
  const poli = pts.map(([a, b]) => `${a * 3}px ${b * 3}px`).join(',')
  const meio = (Math.min(...pts.map((p) => p[1])) + Math.max(...pts.map((p) => p[1]))) * 1.5
  const giro = bate(t, c.tempoVira, 0.9)
  const lamina = Math.cos(giro * Math.PI)
  const reta = suave(t, c.tempoReta, c.tempoReta + 0.4)
  const sobe = freia(t, c.tempoTunel, 0.65)
  const solto = suave(t, c.tempoSolta, c.tempoSolta + 0.8)
  const treme = Math.sin(t * 34) * 5 * solto
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#fff' }}>
      <AbsoluteFill style={{ transform: `translateY(${-sobe * 1080}px)` }}>
        <div style={{ position: 'absolute', left: 0, top: topo, width: 1920, height: 1440, transform: `translate(${Math.sin(t * 47) * 3 * reta}px, ${Math.sin(t * 39) * 2 * reta}px) scale(${e1.z})`, transformOrigin: `${fx * 1920}px ${fy * 1080 - topo}px` }}>
          <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: 1920, height: 1440, objectFit: 'cover' }} />
          <div style={{ position: 'absolute', width: 1920, height: 1440, background: '#fff', clipPath: `polygon(${poli})` }} />
          <div style={{ position: 'absolute', width: 1920, height: 1440, transform: `scaleY(${Math.abs(lamina) < 0.06 ? 0.06 * (lamina < 0 ? -1 : 1) : lamina})`, transformOrigin: `50% ${meio}px` }}>
            <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: 1920, height: 1440, objectFit: 'cover', clipPath: `polygon(${poli})` }} />
          </div>
        </div>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          {Array.from({ length: 40 }, (_, i) => {
            const a = (i / 40) * Math.PI * 2 + acaso(i) * 0.12, d = 560 + ((acaso(i + 9) * 800 + t * 1900) % 800)
            return <line key={i} x1={960 + Math.cos(a) * d} y1={540 + Math.sin(a) * d} x2={960 + Math.cos(a) * (d + 190)} y2={540 + Math.sin(a) * (d + 190)} stroke={i % 5 ? '#5b6272' : V} strokeWidth={8} strokeLinecap="round" opacity={0.75 * reta} />
          })}
        </svg>
        <div style={{ position: 'absolute', left: 90, top: 70, fontSize: 150, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', transform: `translateX(${(1 - bate(t, c.tempoReta, 0.55)) * -900}px)`, ...borda(10) }}>{c.titulo}</div>
        <div style={{ position: 'absolute', right: 100, top: 890, fontSize: 104, fontWeight: 700, color: A, whiteSpace: 'nowrap', transform: `rotate(-3deg) scale(${bate(t, c.tempoNota, 0.5)})`, ...borda(7) }}>{c.nota}</div>
      </AbsoluteFill>

      <AbsoluteFill style={{ transform: `translateY(${(1 - sobe) * 1080}px)`, overflow: 'hidden', background: '#000' }}>
        <AbsoluteFill style={{ transform: `translate(${treme * 0.6}px, ${treme - 8 * solto}px) scale(1.03)` }}><Img src={staticFile(c.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e2.origem, transform: `scale(${e2.z})`, transformOrigin: e2.origem }} /></AbsoluteFill>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          {Array.from({ length: 9 }, (_, i) => {
            const l = (i - 4) / 4, h = 560 - (1 - l * l) * (330 - 60 * solto)
            return <path key={i} d={`M${960 + l * 1250} 1100 C${960 + l * 800} 900 ${960 + l * 540} ${h + 60} ${960 + l * 440} ${h} S${960 + l * 190} ${h - 110} ${960 + l * 120} ${h - 330}`} fill="none" stroke="#EAF2FF" strokeWidth={9} strokeLinecap="round" opacity={0.42} strokeDasharray="260 90" strokeDashoffset={-t * 760 - i * 61} style={{ filter: 'blur(2px)' }} />
          })}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const x = 535 + i * 170, foge = i % 2 ? suave(t, c.tempoSolta + i * 0.09, c.tempoSolta + i * 0.09 + 0.9) : 0
            const entra = bate(t, c.tempoSetas + i * 0.07, 0.5)
            const y = 250 + Math.sin(t * 9 + i) * 10 - (1 - entra) * 620 - foge * 760
            return <g key={i} transform={`translate(${x + foge * (i - 2.5) * 60} ${y}) rotate(${foge * (i - 2.5) * 22})`}><path d="M-26 0 L-22 118 H-58 L2 190 L60 116 H24 L27 2 Z" fill={A} stroke="#000" strokeWidth={9} strokeLinejoin="round" /></g>
          })}
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 890, textAlign: 'center', fontSize: 122, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', transform: `translateY(${(1 - bate(t, c.tempoRotulo, 0.6)) * 330 + treme}px)`, ...borda(9) }}>{c.rotulo}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
