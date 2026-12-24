import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const acaso = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x) }
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Luzes da largada',
  descricao: 'Cinco luzes vermelhas acendem uma a uma sobre a foto escura; quando apagam, a cena clareia, a câmera dispara e o título é soprado para trás. Para abrir um bloco com arrancada.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da largada' },
    zoomDe: num('Zoom inicial', 1.5), zoomAte: num('Zoom final', 1.18), focoX: num('Foco X', 0.6), focoY: num('Foco Y', 1), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    titulo: txt('Título', 'FOGUETE DA LARGADA'), tempoTitulo: num('Título em (s)', 0.2), tempoApaga: num('Luzes apagam em (s)', 1.26),
    nota: txt('Anotação', 'deu MUITO certo'), tempoNota: num('Anotação em (s)', 2.22),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.2, focoY: 0.9 })
  const vai = r(t, c.tempoApaga, c.tempoApaga + 0.5)
  const solta = suave(t, c.tempoApaga, c.tempoApaga + 0.35)
  const motor = Math.sin(t * 95) * 2.5 * (1 - solta)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ filter: `brightness(${0.42 + 0.62 * solta})`, transform: `translate(${motor}px,${motor * 0.6}px) scale(${1.02 + 0.09 * bate(t, c.tempoApaga, 0.9)})`, transformOrigin: '58% 78%' }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {Array.from({ length: 44 }, (_, i) => {
          const a = (i / 44) * Math.PI * 2 + acaso(i) * 0.1
          const d = 520 + ((acaso(i + 9) * 900 + t * 2600) % 900)
          return <line key={i} x1={1060 + Math.cos(a) * d} y1={640 + Math.sin(a) * d} x2={1060 + Math.cos(a) * (d + 260)} y2={640 + Math.sin(a) * (d + 260)} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.6 * solta * (1 - r(t, c.tempoApaga + 0.5, c.tempoApaga + 1.3))} />
        })}
      </svg>
      <div style={{ position: 'absolute', left: 460, top: 50, width: 1000, height: 230, transform: `translateY(${-(vai * vai) * 420}px)` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: -90, height: 100, background: '#0c0d10' }} />
        {[0, 1, 2, 3, 4].map((i) => {
          const aceso = r(t, i * 0.2, i * 0.2 + 0.05) * (1 - r(t, c.tempoApaga - 0.03, c.tempoApaga + 0.04))
          return (
            <div key={i} style={{ position: 'absolute', left: i * 205, top: 0, width: 180, height: 220, borderRadius: 26, background: '#101216', border: '5px solid #31353f', boxSizing: 'border-box' }}>
              <div style={{ position: 'absolute', left: 20, top: 35, width: 130, height: 130, borderRadius: '50%', background: '#2b1113' }} />
              <div style={{ position: 'absolute', left: 20, top: 35, width: 130, height: 130, borderRadius: '50%', background: V, opacity: aceso, boxShadow: `0 0 70px 16px ${V}` }} />
            </div>
          )
        })}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', fontSize: 148, lineHeight: 1, fontWeight: 700, whiteSpace: 'nowrap', ...borda(10), transform: `translateX(${-vai * vai * 2300}px) skewX(${vai * 28}deg) scale(${bate(t, c.tempoTitulo, 0.5)})` }}>{c.titulo}</div>
      <div style={{ position: 'absolute', left: 90, top: 90, transform: `rotate(-4deg) scale(${bate(t, c.tempoNota, 0.5)})`, transformOrigin: '0 50%', fontSize: 96, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(7) }}>{c.nota}</div>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {[['#000', 20], [A, 10]].map(([cor, w]) => <path key={String(w)} d="M420 215 C380 330 420 430 560 500 M560 500 L486 492 M560 500 L532 432" fill="none" stroke={String(cor)} strokeWidth={Number(w)} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - suave(t, c.tempoNota + 0.25, c.tempoNota + 0.7)} opacity={r(t, c.tempoNota + 0.25, c.tempoNota + 0.3)} />)}
      </svg>
    </AbsoluteFill>
  )
}
