import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, Espada, img, num, pag, Pagina, quica, Quadro, suave, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Parte de batalha em batalha',
  descricao: 'O quadro da personagem deixa uma família desenhada para trás e salta de um choque de espadas para outro, enquanto a família encolhe. Para quem abandona os seus pela guerra.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte de quem parte', padrao: '' }, ...cam(), tempoParte: num('Ela parte em (s)', 1.9), tempo1: num('Primeira batalha em (s)', 2.9), tempo2: num('Segunda batalha em (s)', 4) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoParte ?? 1.9, t1 = campos.tempo1 ?? 2.9, t2 = campos.tempo2 ?? 4
  const entra = P(0, 0.45, quica), recua = P(tp - 0.25, 0.25) * (1 - P(tp, 0.2)), v1 = P(tp, Math.max(0.4, t1 - tp), suave), v2 = P(t2 - 0.35, 0.4, suave)
  const x = 700 - recua * 40 + v1 * 470 + v2 * 130, y = 330 - v1 * 170 - Math.sin(v1 * Math.PI) * 40 + v2 * 280 - Math.sin(v2 * Math.PI) * 60
  const choque = (cx: number, cy: number, t: number, s: number) => {
    const q = P(t - 0.18, 0.2), k = T - t
    if (q <= 0) return null
    const bate = k > 0 ? Math.sin(k * 60) * 5 * Math.exp(-k * 6) : 0
    return (
      <g transform={`translate(${cx} ${cy})`}>
        {k > 0 && k < 0.7 ? Array.from({ length: 10 }, (_, i) => { const g = i * 0.628, r = 50 + (1 - Math.exp(-k * 8)) * 130; return <path key={i} d={`M ${Math.cos(g) * r} ${Math.sin(g) * r - 80} l ${Math.cos(g) * 52} ${Math.sin(g) * 52}`} stroke="#F2A71B" strokeWidth={13} strokeLinecap="round" opacity={1 - k / 0.7} /> }) : null}
        {[-1, 1].map((m) => <g key={m} transform={`translate(${m * (110 + (1 - q) * 380)} 120) rotate(${m * (-44 + bate)}) scale(${s})`}><Espada cor={m < 0 ? '#DDE3EA' : '#B9A3E8'} /></g>)}
      </g>
    )
  }
  const longe = v1 * 0.24 + v2 * 0.14
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(${330 - longe * 260} 1020) scale(${1 - longe})`}>
          <path d="M -230 12 Q 0 -10 240 14" stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" />
          <Boneco x={-90} y={(1 - entra) * 500} s={1.75} cor="#5A3A22" giro={v1 * -3} />
          <Boneco x={60} y={(1 - entra) * 560} s={0.95} cor="#B9821F" pose={v1 > 0.15 ? 'bracos' : 'pe'} giro={v1 * 6 + Math.sin(T * 8) * 3 * v1} />
          <Boneco x={170} y={(1 - entra) * 620} s={0.95} cor="#6B35A0" pose={v1 > 0.15 ? 'bracos' : 'pe'} giro={v1 * 8 + Math.sin(T * 8 + 1) * 3 * v1} />
        </g>
        {choque(1010, 800, t1, 0.62)}
        {choque(1090, 330, t2, 0.6)}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={x} y={y} w={560} h={500} transform={`translateY(${(1 - entra) * -800}px) rotate(${Math.sin(v1 * Math.PI) * 5 - Math.sin(v2 * Math.PI) * 6}deg)`} />
    </Pagina>
  )
}
