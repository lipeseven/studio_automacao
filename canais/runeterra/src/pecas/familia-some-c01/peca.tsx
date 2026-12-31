import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, rnd, suave, txt, useArte, useCena } from '../alinhamento-c08/base'
import { Vidente } from './base'

export const meta: MetaDaPeca = {
  nome: 'Família que some',
  descricao: 'Ao lado da arte, um casal idoso é consumido aos poucos e vira poeira; a criança que estava no meio fica sozinha e recebe moedas e pão numa tigela. Para perda da família e infância na rua.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), legenda: txt('Legenda embaixo da arte'), tempoSome: num('O casal começa a sumir em (s)', 1.7), duracaoSome: num('Tempo até sumir de vez (s)', 1.4), tempoSozinho: num('A criança fica sozinha em (s)', 3.9), tempoSorte: num('As pedras da sorte caem em (s)', 4.9), tempoMoedas: num('As moedas caem em (s)', 6.5), tempoPao: num('O pão cai em (s)', 7.8) },
}

const CHAO = 940

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const chega = P(0, 0.45, quica)
  const ts = campos.tempoSome ?? 1.7, ds = campos.duracaoSome ?? 1.4, tr = campos.tempoSorte ?? 4.9, tm = campos.tempoMoedas ?? 6.5, tp = campos.tempoPao ?? 7.8
  const so = P(campos.tempoSozinho, 0.7, suave), tigela = P(tr - 0.35, 0.4, quica)
  const respira = Math.sin(T * 2.4) * 0.012

  // Mordidas que crescem do alto para baixo e comem a figura; a poeira sobe de cada uma.
  const mordidas = Array.from({ length: 12 }, (_, i) => ({ x: (rnd(i + 2) - 0.5) * 130, y: -390 + (i / 11) * 390, t0: ts + (i / 11) * ds * 0.6 + rnd(i) * 0.12 }))
  const idoso = (x: number, k: number, filhos: React.ReactNode) => {
    if (T > ts + ds + 0.5) return null
    const id = `consome-${k}`
    return (
      <g key={k} transform={`translate(${x} ${CHAO + (1 - chega) * 500})`}>
        <mask id={id} maskUnits="userSpaceOnUse" x={-260} y={-520} width={520} height={580}>
          <rect x={-260} y={-520} width={520} height={580} fill="#fff" />
          {mordidas.map((m, i) => <circle key={i} cx={m.x * (k ? -1 : 1)} cy={m.y} r={150 * P(m.t0, ds * 0.5, suave)} fill="#000" />)}
        </mask>
        <g mask={`url(#${id})`}>
          <Boneco x={0} y={0} s={1.65} sy={1.65 * (1 + respira)} cor={k ? '#6A4B5E' : '#55606B'} giro={k ? -4 : 4}>{filhos}</Boneco>
        </g>
        {mordidas.map((m, i) => { const t = T - m.t0; return t > 0 && t < 1.1 ? [0, 1, 2].map((j) => <circle key={`${i}${j}`} cx={m.x * (k ? -1 : 1) + (rnd(i * 3 + j) - 0.5) * 120 * (0.4 + t)} cy={m.y - t * (60 + rnd(i + j) * 120)} r={(5 + rnd(i * 5 + j) * 8) * (1 - t / 1.1)} fill="#5B5563" />) : null })}
      </g>
    )
  }
  const queda = (t0: number, y: number) => {
    const t = T - t0
    if (t < 0) return null
    const q = Math.min(1, t / 0.32), depois = Math.max(0, t - 0.32)
    return mix(-120, y, q * q) - Math.abs(Math.sin(depois * 13)) * 46 * Math.exp(-depois * 7)
  }
  const cx = mix(560, 420, so)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={1230} y={150} w={510} h={800} transform={`translateX(${(1 - chega) * 900}px) rotate(${1.5 * chega}deg)`} />
      {campos.legenda ? <div style={{ position: 'absolute', left: 1130, width: 710, top: 975, textAlign: 'center', fontSize: 58, lineHeight: 1.25, fontWeight: 700, opacity: chega }}>{campos.legenda}</div> : null}
      <Desenho>
        <Risca d={`M 130 ${CHAO + 6} Q 420 ${CHAO - 4} 680 ${CHAO + 8} T 1150 ${CHAO + 2}`} q={P(0, 0.6)} w={8} />
        {idoso(330, 0, <><path d="M -26 -184 Q 0 -212 27 -184 Q 20 -204 0 -206 Q -20 -204 -26 -184 Z" fill="#EEE" stroke="#EEE" strokeWidth={5} /><path d="M -18 -160 Q 0 -112 19 -160 Q 0 -146 -18 -160 Z" fill="#EEE" /><path d="M -46 -66 L -50 0" stroke="#6B4A2C" strokeWidth={8} strokeLinecap="round" /></>)}
        {idoso(800, 1, <><path d="M -28 -168 Q -30 -204 0 -204 Q 30 -204 28 -168 Q 12 -190 -28 -168 Z" fill="#EEE" /><circle cx={2} cy={-210} r={14} fill="#EEE" /><path d="M -34 -110 Q 0 -86 34 -110 L 40 -70 Q 0 -50 -40 -70 Z" fill="#C79A4B" /></>)}
        <g transform={`translate(0 ${(1 - chega) * 500})`}><Vidente x={cx} y={CHAO} s={1.25 + so * 0.2} sy={(1.25 + so * 0.2) * (1 + respira - so * 0.03)} giro={Math.sin(so * Math.PI * 4) * 2} /></g>

        {[0, 1, 2].map((i) => {
          const t = T - tr - i * 0.13, q = Math.max(0, Math.min(1, t / 0.4))
          return t > 0 ? <g key={i} transform={`translate(${mix(cx + 60, 560 + i * 62, q)} ${mix(CHAO - 110, CHAO - 14, q) - Math.sin(q * Math.PI) * 90}) rotate(${q * (200 + i * 70)})`}><path d="M -20 6 Q -18 -18 4 -17 Q 24 -12 20 8 Q 2 20 -20 6 Z" fill="#8E3BD6" stroke="#111" strokeWidth={5} /><path d="M -6 6 L 2 -8 L 8 6" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" /></g> : null
        })}

        {[0, 1, 2, 3].map((i) => { const y = queda(tm + i * 0.13, CHAO - 74 - (i % 2) * 14); return y === null ? null : <g key={i} transform={`translate(${850 + i * 42} ${y}) rotate(${i * 25 - 30})`}><ellipse rx={27} ry={24} fill="#FFC23D" stroke="#111" strokeWidth={6} /><path d="M -9 -8 Q 0 8 9 -6" stroke="#111" strokeWidth={4} fill="none" /></g> })}
        {(() => { const y = queda(tp, CHAO - 112); return y === null ? null : <g transform={`translate(925 ${y}) rotate(-14)`}><path d="M -88 22 Q -100 -34 -30 -44 Q 60 -54 92 -12 Q 100 26 60 34 Q -20 44 -88 22 Z" fill="#D79A4E" stroke="#111" strokeWidth={8} strokeLinejoin="round" />{[-44, 0, 44].map((x) => <path key={x} d={`M ${x - 8} -32 Q ${x + 6} -14 ${x + 2} 6`} stroke="#8A5420" strokeWidth={7} fill="none" strokeLinecap="round" />)}</g> })()}
        {tigela > 0 ? <g transform={`translate(915 ${CHAO + (1 - tigela) * 260})`}><path d="M -130 -84 Q -110 0 -54 0 L 56 0 Q 112 -2 130 -82 Q 0 -58 -130 -84 Z" fill="#A9623A" stroke="#111" strokeWidth={8} strokeLinejoin="round" /></g> : null}
      </Desenho>
    </Pagina>
  )
}
