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
  nome: 'Lugar do motor vazio',
  descricao: 'A opinião se escreve sobre a foto; depois a peça é arrancada da própria imagem e no lugar fica um vão escuro com contorno tracejado. Para concluir que falta uma parte ao conjunto.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto (3:2)' },
    zoomDe: num('Zoom inicial', 1.35), zoomAte: num('Zoom final', 1.04), focoX: num('Foco X', 0.9), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X final', 0.5), focoYAte: num('Foco Y final', 0.35),
    recorte: txt('Contorno da peça que falta (pontos em 640x426)', '118,335 148,268 228,172 290,108 352,34 386,40 411,112 418,166 372,214 304,270 276,332 256,366 188,322'),
    nota: txt('Anotação', 'nossa leitura:'), tempoNota: num('Anotação em (s)', 0.74), frase1: txt('Frase forte', 'AINDA NÃO'), tempoFrase1: num('Frase forte em (s)', 1.68), frase2: txt('Complemento', 'pronto pro título'), tempoFrase2: num('Complemento em (s)', 2.52),
    tempoArranca: num('Peça é arrancada em (s)', 3.92), rotulo1: txt('Rótulo do que existe', 'BOM CHASSI'), tempoRotulo1: num('Rótulo do que existe em (s)', 4.22), rotulo2: txt('Rótulo do vão', 'motor?'), tempoRotulo2: num('Rótulo do vão em (s)', 5.3),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const e = enquadre(c, frame, quadros, { zoomAte: 1.05, focoY: 0.4 })
  const [fx, fy] = e.origem.split(' ').map((s) => parseFloat(s) / 100)
  const H = 1280, topo = (1080 - H) * fy
  const pts = String(c.recorte).trim().split(/\s+/).map((p) => p.split(',').map(Number))
  const poli = `polygon(${pts.map(([a, b]) => `${a * 3}px ${b * 3}px`).join(',')})`
  const mx = (pts.reduce((s, p) => s + p[0], 0) / pts.length) * 3, my = (pts.reduce((s, p) => s + p[1], 0) / pts.length) * 3
  const k = Math.max(0, t - c.tempoArranca)
  const sobe = 60 * k - 2600 * k * k * k
  const some = suave(t, c.tempoArranca - 0.45, c.tempoArranca - 0.02)
  const pulso = 0.75 + 0.25 * Math.sin(t * 7)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <div style={{ position: 'absolute', left: 0, top: topo, width: 1920, height: H, transform: `scale(${e.z})`, transformOrigin: `${fx * 1920}px ${fy * 1080 - topo}px` }}>
        <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: 1920, height: H, objectFit: 'cover' }} />
        <div style={{ position: 'absolute', width: 1920, height: H, background: 'radial-gradient(circle at 42% 45%, #262b36, #0d0e12 45%)', clipPath: poli, opacity: r(k, 0, 0.05) }} />
        <svg width={1920} height={H} viewBox={`0 0 640 ${H / 3}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <polygon points={c.recorte} fill="none" stroke="#000" strokeWidth={6} strokeDasharray="13 8" strokeLinejoin="round" opacity={r(k, 0, 0.2)} />
          <polygon points={c.recorte} fill="none" stroke={A} strokeWidth={3.4} strokeDasharray="13 8" strokeLinejoin="round" strokeDashoffset={-t * 9} opacity={r(k, 0, 0.2) * pulso} />
        </svg>
        <div style={{ position: 'absolute', width: 1920, height: H, transform: `translate(${-k * 260}px, ${sobe}px) rotate(${-k * 16}deg)`, transformOrigin: `${mx}px ${my}px`, filter: 'drop-shadow(0 24px 24px rgba(0,0,0,.7))', opacity: k > 0 ? 1 - r(k, 1.1, 1.3) : 0 }}>
          <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: 1920, height: H, objectFit: 'cover', clipPath: poli }} />
        </div>
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(20,22,28,.9) 12%, rgba(20,22,28,0) 60%)', opacity: r(t, 0.3, 0.8) * (1 - 0.35 * some) }} />
      <div style={{ opacity: 1 - some, transform: `translateY(${some * 70}px)`, fontWeight: 700, whiteSpace: 'nowrap', lineHeight: 1.1 }}>
        <div style={{ position: 'absolute', left: 100, top: 480, fontSize: 84, color: A, transform: `rotate(-3deg) scale(${bate(t, c.tempoNota, 0.5)})`, transformOrigin: '0 50%', ...borda(6) }}>{c.nota}</div>
        <div style={{ position: 'absolute', left: 100, top: 600, fontSize: 210, color: V, transform: `translateX(${(1 - bate(t, c.tempoFrase1, 0.6)) * -1500}px)`, ...borda(13) }}>{c.frase1}</div>
        <div style={{ position: 'absolute', left: 106, top: 850, fontSize: 116, transform: `translateY(${(1 - bate(t, c.tempoFrase2, 0.6)) * 300}px)`, ...borda(8) }}>{c.frase2}</div>
      </div>
      <div style={{ position: 'absolute', right: 90, top: 840, fontSize: 142, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', transform: `translateY(${(1 - bate(t, c.tempoRotulo1, 0.6)) * 380}px)`, ...borda(10) }}>{c.rotulo1}</div>
      <div style={{ position: 'absolute', left: fx * 1920 + (mx - fx * 1920) * e.z, top: fy * 1080 + (my + topo - fy * 1080) * e.z, transform: `translate(-50%,-50%) rotate(-6deg) scale(${bate(t, c.tempoRotulo2, 0.5)})`, fontSize: 136, fontWeight: 700, color: A, whiteSpace: 'nowrap', ...borda(9) }}>{c.rotulo2}</div>
    </AbsoluteFill>
  )
}
