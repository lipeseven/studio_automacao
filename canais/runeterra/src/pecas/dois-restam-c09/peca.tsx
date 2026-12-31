import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Balao, Boneco, Desenho, Pagina, Quadro, Texto, Traco, Volta, borrao, cai, cam, caminho, limita, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Só restam dois',
  descricao: 'Página branca: uma fila de gente é engolida por buracos até sobrarem dois, que viram retratos redondos no escuro; o primeiro se revela inteiro, o segundo racha e fica como interrogação até a resposta virá-lo. Para sobreviventes e identidades reveladas em dois tempos.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Primeiro'), ...cam('2', 'Segundo'), tempoSomem: num('A fila começa a sumir em (s)', 0.1), tempoViram: num('Os dois viram retratos em (s)', 2.56), nome: txt('Nome do primeiro'), tempoNome: num('O primeiro se revela em (s)', 3.74),
    tempoInteira: num('O primeiro ganha o círculo em (s)', 4.86), tempoRacha: num('O segundo racha em (s)', 5.3), pergunta: txt('Pergunta no balão'), tempoPergunta: num('Pergunta em (s)', 6.18), nome2: txt('Nome do segundo'), tempoNome2: num('O segundo se revela em (s)', 7.6),
  },
}

const N = 9, FICAM = [2, 6], CORES = ['#B3392F', '#4F9A4A', '#4B2F8F', '#7C5230', '#3E7FA8', '#8C2F4B', '#2B2440', '#D9A441', '#5B7F8C']
const D = 520, CXS = [520, 1400], CY = 590

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const artes = [useArte(campos, frame, quadros), useArte(campos, frame, quadros, '2')]
  const t0 = campos.tempoSomem ?? 0.1, tv = campos.tempoViram ?? 2.56, tr = campos.tempoRacha ?? 5.3, vira = P(tv, 0.55, suave), mostra = [P(campos.tempoNome, 0.4, suave), P(campos.tempoNome2, 0.4, suave)], racha = P(tr, 0.35), bal = P(campos.tempoPergunta, 0.35, quica)
  const rachas: Pt[][] = [[[1330, 345], [1390, 440], [1350, 520], [1430, 590]], [[1390, 440], [1500, 470], [1570, 430]], [[1350, 520], [1240, 560], [1190, 650]]]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {vira < 1 ? <Traco de={[90, 846]} ate={[1830, 842]} q={P(0, 0.4)} s={5} w={9} /> : null}
        {Array.from({ length: N }, (_, i) => {
          const x = 220 + i * 185, k = FICAM.indexOf(i), ordem = [0, 7, 3, 8, 1, 5, 4].indexOf(i)
          if (k >= 0) return vira < 1 ? <Boneco key={i} x={mix(x, CXS[k], vira)} y={840 - Math.abs(Math.sin(T * 5 + i)) * 5} s={mix(1.25, 1.7, vira)} cor={CORES[i]} giro={Math.sin(T * 30) * 1.6 * P(0.4, 0.4)} o={1 - P(tv + 0.3, 0.22)} /> : null
          const t = t0 + ordem * 0.19, abre = P(t, 0.18, quica), some = P(t + 0.14, 0.26, cai), fecha = P(t + 0.5, 0.25)
          return (
            <g key={i}>
              {abre * (1 - fecha) > 0.02 ? <path d={caminho(borrao(x, 846, 92 * abre * (1 - fecha), 30 * abre * (1 - fecha), i, 0.2, 20))} fill={ABISMO} stroke="#111" strokeWidth={8} strokeLinejoin="round" /> : null}
              {some < 1 ? <Boneco x={x} y={840 + some * 14} s={1.25 * (1 - some * 0.55)} sy={1.25 * (1 - some)} cor={CORES[i]} pose={abre > 0 ? 'bracos' : 'pe'} /> : null}
            </g>
          )
        })}
      </Desenho>
      {CXS.map((cx, i) => {
        const q = P(tv + 0.25 + i * 0.08, 0.42, quica), m = mostra[i], lado = Math.cos(m * Math.PI), rev = lado < 0
        return q > 0 ? (
          <div key={cx} style={{ position: 'absolute', inset: 0, transformOrigin: `${cx}px ${CY}px`, transform: `translateX(${i ? abalo(tr, 12) : 0}px) rotate(${Math.sin(T * 1.6 + i) * 0.8}deg) scale(${q * Math.max(0.03, Math.abs(lado))}, ${q})` }}>
            <Quadro src={rev ? campos[i ? 'imagem2' : 'imagem'] : ''} a={artes[i]} x={cx - D / 2} y={CY - D / 2} w={D} h={D} redondo dentro={rev ? null : <div style={{ position: 'absolute', inset: 0, background: ABISMO }} />} />
            {rev ? null : <Texto x={cx} y={CY} tam={270} claro>?</Texto>}
          </div>
        ) : null
      })}
      <Desenho>
        <Volta x={CXS[0]} y={CY} r={282} q={P(campos.tempoInteira, 0.6)} s={3} cor="#FFC23D" w={12} />
        {racha > 0 ? rachas.map((p, j) => p.slice(1).map((ate, i) => <g key={`${j}${i}`}><Traco de={p[i]} ate={ate} q={limita(racha * 4 - i - j * 0.5)} s={j * 5 + i} w={24} /><Traco de={p[i]} ate={ate} q={limita(racha * 4 - i - j * 0.5)} s={j * 5 + i} w={8} cor="#C04DFF" /></g>)) : null}
        <Balao x={730} y={148} w={460} h={190} tx={850} ponta={[745, 430]} q={bal} />
        {Array.from({ length: 6 }, (_, i) => { const u = racha > 0 ? limita((T - tr) / 0.8) : 1; return u < 1 ? <path key={i} transform={`translate(${1390 + (rnd(i) - 0.5) * 420 * (0.4 + u)} ${500 + u * u * 460 - rnd(i + 4) * 90}) rotate(${u * 300 * (rnd(i + 7) - 0.5)})`} d="M -18 -12 L 16 -16 L 8 20 Z" fill={ABISMO} stroke="#111" strokeWidth={5} opacity={1 - u} /> : null })}
      </Desenho>
      <Texto x={960} y={243} tam={112} o={bal} esc={bal}>{campos.pergunta}</Texto>
      <Texto x={CXS[0]} y={945} tam={98} o={P((campos.tempoNome ?? 3.74) + 0.1, 0.35, quica)}>{campos.nome}</Texto>
      <Texto x={CXS[1]} y={945} tam={98} o={P((campos.tempoNome2 ?? 7.6) + 0.16, 0.3, quica)}>{campos.nome2}</Texto>
    </Pagina>
  )
}
