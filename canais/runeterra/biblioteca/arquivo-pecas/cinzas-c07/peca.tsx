import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, Brilho, C, Desenho, num, quica, rnd, Tela, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Reduzidos a cinzas',
  descricao: 'Agressores fecham o cerco em volta de um homem no pé da tela; uma onda sai da mão da personagem e os desfaz em cinzas, e só ele fica de pé. Para salvamentos violentos.',
  motor: 'remotion',
  campos: { ...arte, tempoCerco: num('O cerco fecha em (s)', 0.6), tempoOnda: num('A onda sai da mão em (s)', 2), tempoCinzas: num('Eles viram cinzas em (s)', 3.2), maoX: num('Mão, X (0 a 1)', 0.7), maoY: num('Mão, Y (0 a 1)', 0.56) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCinzas ?? 3.2, to = campos.tempoOnda ?? 2, mx = (campos.maoX ?? 0.7) * 1920, my = (campos.maoY ?? 0.56) * 1080
  const cerco = P(campos.tempoCerco, 0.9), carga = P(to, 0.9), onda = P(tc - 0.35, 0.7), livre = P(tc + 0.6, 0.5, quica)
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tc - 0.1, 16)} filtro={`brightness(${1 + carga * 0.15})`}>
      <Brilho x={mx} y={my} r={140 + carga * 260 + Math.sin(T * 20) * 14 * carga} o={carga * (1 - onda * 0.5)} cor={VIOLETA} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(8,5,14,0.9) 0%, rgba(8,5,14,0) 40%)' }} />
      <Desenho>
        {onda > 0 && onda < 1 ? [0, 1].map((i) => <ellipse key={i} cx={mx} cy={my} rx={onda * (1500 - i * 260)} ry={onda * (1000 - i * 200)} fill="none" stroke={i ? '#E3C2FF' : '#9B4DE0'} strokeWidth={46 * (1 - onda)} />) : null}
        <Boneco x={620} y={1050} s={1.6} pose={livre > 0.5 ? 'pe' : 'joelho'} cor="#C9B79B" giro={livre > 0.5 ? 0 : Math.sin(T * 12) * 2} />
        {[-3, -2, -1, 1, 2, 3].map((k, i) => {
          const x = 620 + k * (150 + (1 - cerco) * 300) + Math.sign(k) * 30, some = P(tc - 0.1 + (3 - k) * 0.05, 0.55), s = 1.55 + rnd(i) * 0.25
          return (
            <g key={k}>
              {some < 1 ? <Boneco x={x + Math.sin(T * 6 + i) * 6} y={1070} s={s} o={1 - some} cor={some > 0 ? '#5B5468' : '#050308'} giro={-Math.sign(k) * 8 * cerco} pose="pe"><path d="M 40 -62 L 54 -250 L 66 -214" stroke={some > 0 ? '#5B5468' : '#050308'} strokeWidth={11} strokeLinecap="round" fill="none" /></Boneco> : null}
              {some > 0 ? Array.from({ length: 16 }, (_, j) => { const t = Math.max(0, T - tc + 0.1 - (3 - k) * 0.05); return <rect key={j} x={x + (rnd(i * 20 + j) - 0.5) * 120 - t * (120 + rnd(j) * 160)} y={1060 - rnd(i * 9 + j) * 330 * (s / 1.6) - t * (40 + rnd(j + i) * 130)} width={8 + rnd(j) * 13} height={8 + rnd(j + 2) * 11} fill={j % 4 ? '#A79FB3' : '#B678F0'} opacity={Math.max(0, Math.min(1, some * 2) - t * 0.5)} /> }) : null}
            </g>
          )
        })}
      </Desenho>
    </Tela>
  )
}
