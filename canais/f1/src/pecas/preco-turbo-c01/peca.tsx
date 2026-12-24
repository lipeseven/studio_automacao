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
  nome: 'Etiqueta de preço e linhas que se cruzam',
  descricao: 'A câmera mergulha na peça do desenho e uma etiqueta de preço cai balançando; depois, sobre a foto dos rivais, duas linhas de velocidade se desenham: a do assunto sai na frente e perde no fim. O gráfico é ilustrativo, sem valores.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Desenho da peça' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.55), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    temposEnquadre: txt('Câmera: instantes', '1.4'), pontosEnquadre: txt('Câmera: pontos', '2.1,0.9,0.62'),
    titulo: txt('Título', 'FALTOU CAVALO'), etiqueta: txt('Texto da etiqueta', 'PREÇO'), tempoEtiqueta: num('Etiqueta cai em (s)', 3.22),
    imagem2: { tipo: 'imagem', rotulo: 'Foto dos rivais' },
    zoomDe2: num('Rivais: zoom inicial', 1.32), zoomAte2: num('Rivais: zoom final', 1.32), focoX2: num('Rivais: foco X', 1), focoY2: num('Rivais: foco Y', 0.8), focoXAte2: num('Rivais: foco X final', 0.05), focoYAte2: num('Rivais: foco Y final', 0.8),
    tempoRivais: num('Rivais em (s)', 4.2), inicio: txt('Rótulo do começo', 'arrancada'), tempoArrancada: num('Rótulo do começo em (s)', 5.28),
    final: txt('Rótulo do fim', 'velocidade final'), tempoFinal: num('Rótulo do fim em (s)', 7.36), corRival: { tipo: 'cor', rotulo: 'Cor da linha rival', padrao: '#19C9B8' },
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoRivais * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1, focoY: 0.5 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.3, focoY: 0.8 }, q2)
  const sobe = freia(t, c.tempoRivais, 0.65)
  const some = suave(t, 1.15, 1.6)
  const te = Math.max(0, t - c.tempoEtiqueta)
  const balanco = Math.sin(te * 7) * 24 * Math.exp(-te * 1.6)
  const traco = suave(t, c.tempoRivais + 0.45, c.tempoFinal + 0.35)
  const linha = (d: string, cor: string) => [['#000', 26], [cor, 15]].map(([k, w]) => <path key={String(w) + cor} d={d} fill="none" stroke={String(k)} strokeWidth={Number(w)} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - traco} opacity={r(traco, 0, 0.01)} />)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#fff' }}>
      <AbsoluteFill style={{ transform: `translateY(${-sobe * 1080}px)` }}>
        <Img src={staticFile(c.imagem)} style={est(e1)} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 90, textAlign: 'center', fontSize: 190, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', opacity: 1 - some, transform: `translateY(${-some * 120}px)`, ...borda(12) }}>{c.titulo}</div>
        <div style={{ position: 'absolute', left: 560, top: -30, width: 0, height: 0, transform: `translateY(${(1 - bate(t, c.tempoEtiqueta, 0.7)) * -900}px) rotate(${balanco + Math.sin(t * 2) * 2}deg)`, transformOrigin: '0 0' }}>
          <div style={{ position: 'absolute', left: -4, top: 0, width: 8, height: 440, background: '#14161C' }} />
          <svg width={720} height={330} viewBox="0 0 720 330" style={{ position: 'absolute', left: -360, top: 400, filter: 'drop-shadow(0 18px 22px rgba(0,0,0,.35))' }}>
            <path d="M360 8 L470 86 H700 V318 H20 V86 H250 Z" fill={V} stroke="#14161C" strokeWidth={10} strokeLinejoin="round" />
            <circle cx={360} cy={58} r={20} fill="#fff" stroke="#14161C" strokeWidth={8} />
          </svg>
          <div style={{ position: 'absolute', left: 0, top: 604, transform: 'translate(-50%,-50%)', fontSize: 160, fontWeight: 700, whiteSpace: 'nowrap', ...borda(9) }}>{c.etiqueta}</div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${(1 - sobe) * 1080}px)`, overflow: 'hidden' }}>
        <Img src={staticFile(c.imagem2)} style={est(e2)} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,22,28,.93) 34%, rgba(20,22,28,0) 60%)' }} />
        <svg width={1920} height={560} style={{ position: 'absolute', top: 0 }}>
          <path d="M90 60 Q86 260 92 452 Q900 458 1830 449" fill="none" stroke="#fff" strokeWidth={7} opacity={0.55} strokeLinecap="round" />
          {linha('M100 440 C420 428 760 330 1060 205 S1520 85 1810 78', c.corRival)}
          {linha('M100 440 C230 250 420 196 720 180 S1420 172 1810 170', V)}
        </svg>
        <div style={{ position: 'absolute', left: 330, top: 60, fontSize: 80, fontWeight: 700, color: A, whiteSpace: 'nowrap', transform: `rotate(-3deg) scale(${bate(t, c.tempoArrancada, 0.5)})`, ...borda(6) }}>{c.inicio}</div>
        <div style={{ position: 'absolute', right: 110, top: 240, fontSize: 92, fontWeight: 700, color: A, whiteSpace: 'nowrap', transform: `rotate(-2deg) scale(${bate(t, c.tempoFinal, 0.5)})`, ...borda(6) }}>{c.final}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
