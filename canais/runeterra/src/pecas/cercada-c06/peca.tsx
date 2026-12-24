import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, img, num, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Cercada por lanças',
  descricao: 'Lanças entram dos dois lados e fecham o cerco em volta do quadro, que balança; ele grita e o som sai em ondas tortas. Para pedidos de socorro.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoCerca: num('As lanças fecham em (s)', 0.5), tempoChama: num('O grito sai em (s)', 1.6), grito: txt('Grito'), tempoGrito: num('A palavra entra em (s)', 2) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCerca ?? 0.5, th = campos.tempoChama ?? 1.6, entra = P(0, 0.4, quica), g = P(campos.tempoGrito, 0.35, quica)
  const ferida = Math.sin(T * 3.1) * 1.6 - 3 * P(0.15, 0.5)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {T > th ? [0, 1, 2, 3].map((i) => { const k = (T - th - i * 0.2) / 0.9; return k > 0 && k < 1 ? <g key={i} opacity={1 - k} stroke="#111" strokeWidth={14} fill="none" strokeLinecap="round">{[-1, 1].map((m) => <path key={m} d={`M ${960 + m * (380 + k * 330)} ${340 - k * 60} Q ${960 + m * (450 + k * 380)} 520 ${960 + m * (384 + k * 330)} ${710 + k * 60}`} />)}</g> : null }) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={590} y={160} w={740} h={700} transform={`translate(${abalo(tc + 0.35, 13) + abalo(th, 18, 5)}px, ${(1 - entra) * 900}px) rotate(${ferida}deg) scale(${1 + 0.03 * P(th, 0.25, quica)})`} />
      <Desenho>
        {Array.from({ length: 12 }, (_, i) => {
          const m = i % 2 ? 1 : -1, j = Math.floor(i / 2), y = 250 + j * 112, q = P(tc + j * 0.05, 0.4, quica), cutuca = Math.max(0, Math.sin(T * 5 + i * 1.9)) * 16 * q
          return <g key={i} transform={`translate(${960 + m * (380 + (j % 2) * 26 + (1 - q) * 900 - cutuca)} ${y}) scale(${m} 1) rotate(${(j - 2.5) * 5})`} stroke="#111" strokeWidth={7} strokeLinejoin="round"><rect x={70} y={-11} width={900} height={22} fill="#7A5230" /><path d="M 0 0 L 92 -34 L 76 0 L 92 34 Z" fill="#C9CED8" /></g>
        })}
      </Desenho>
      <Texto x={960} y={960} tam={150} o={g} dy={(1 - g) * 60} giro={Math.sin(T * 30) * 0.8 * Math.max(0, 1 - (T - (campos.tempoGrito ?? 2)) * 1.6)}>{campos.grito}</Texto>
    </Pagina>
  )
}
