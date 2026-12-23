import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, rnd, suave, Traco, useArte, useCena, VERDE, VERMELHO } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Morde e é curado',
  descricao: 'O quadro se inclina para ajudar um lobo ferido, que crava os dentes nele; mesmo mordido, o quadro manda a cura e as feridas do lobo se fecham. Para bondade que não espera gratidão.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoVai: num('O quadro se aproxima em (s)', 0.42), tempoRosna: num('O lobo abre a boca em (s)', 1.3), tempoMorde: num('Ele morde em (s)', 1.68), tempoCura: num('A cura chega em (s)', 2.98) },
}

const PELO = '#565D72', FERIDAS = ['M -470 -18 Q -440 20 -430 74', 'M -410 -30 Q -384 14 -372 70', 'M -352 -30 Q -330 6 -320 54']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tm = campos.tempoMorde ?? 1.68, tc = campos.tempoCura ?? 2.98
  const chega = P(0, 0.45, quica), vai = P(campos.tempoVai, 0.7, suave), abre = P(campos.tempoRosna, 0.3, quica), bote = P(tm - 0.1, 0.16), fecha = P(tm + 0.02, 0.09), larga = P(tc + 0.35, 0.6, suave), cura = P(tc + 0.2, 0.7, suave)
  const boca = 30 * abre * (1 - fecha) + 7 * bote * (1 - larga) + 3 * Math.sin(T * 30) * abre * (1 - fecha), bate = tm + 0.08
  const puxa = bote * (1 - larga) * Math.sin(T * 13) * 5, x = 610 + bote * 222 * (1 - larga) - abre * (1 - bote) * 40, y = 770 - bote * 30 * (1 - larga) + larga * 46
  const qx = 1100 - vai * 100 + abalo(bate, 20) + puxa * 1.4
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[50, 984]} ate={[1870, 980]} q={P(0, 0.4)} s={8} />
        <g transform={`translate(${610 + (x - 610) * 0.45} ${780 + (1 - chega) * 500})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <path d="M -500 120 Q -600 90 -560 -20 Q -520 60 -440 90 Z" fill={PELO} transform={`rotate(${larga > 0 ? Math.sin(T * 14) * 12 * larga : 0} -470 110)`} />
          <path d={`M -140 60 Q -210 ${-66 - Math.sin(T * 4) * 7} -400 ${-62 - Math.sin(T * 4) * 7} Q -520 -40 -524 110 L -520 200 L 70 200 Q 80 148 -30 136 Q -60 100 -40 40 Z`} fill={PELO} />
          <path d="M -430 200 Q -430 120 -330 128 Q -250 140 -230 200 Z" fill="#4A5064" /><path d="M -150 200 L -140 154 L 60 158 Q 92 176 74 200 Z" fill="#4A5064" />
        </g>
        <g transform={`translate(${610 + (x - 610) * 0.45} ${780 + (1 - chega) * 500})`}>{FERIDAS.map((d, i) => <Risca key={i} d={d} q={1 - Math.min(1, Math.max(0, cura * 1.6 - i * 0.25))} cor={VERMELHO} w={15} />)}</g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={qx} y={215} w={690} h={715} origem="100% 100%" transform={`translateX(${(1 - chega) * 1000}px) rotate(${-vai * 4 + abalo(bate, 4, 5) + larga * 2}deg)`} dentro={<div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 10% 60%, rgba(120,255,170,0.75), rgba(120,255,170,0) 65%)', opacity: P(tc, 0.3) * (0.7 + 0.2 * Math.sin(T * 8)) }} />} />
      <Desenho>
        <g opacity={P(bate, 0.05)}>{[0, 1, 2].map((i) => <path key={i} d={`M ${qx + 4 + i * 34} ${700 + i * 14} q 12 26 2 56`} stroke={VERMELHO} strokeWidth={12} fill="none" strokeLinecap="round" />)}</g>
        <g transform={`translate(${x + puxa} ${y + (1 - chega) * 500}) rotate(${-abre * 5 * (1 - bote) + larga * 12})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
          <g transform={`rotate(${boca} -20 24)`}><path d="M -110 44 L 20 16 L 200 22 Q 222 38 192 56 L 40 78 Q -40 92 -110 44 Z" fill="#4A5064" />{[70, 112, 154].map((t) => <path key={t} d={`M ${t} 22 l 13 -30 l 13 30 Z`} fill="#fff" strokeWidth={5} />)}</g>
          <path d="M -170 60 L -190 -104 L -136 -84 L -110 -206 L -40 -118 Q 40 -122 92 -70 L 226 -42 Q 262 -30 250 0 L 234 18 L 20 22 Q -40 84 -170 60 Z" fill={PELO} />
          {[88, 132, 176, 210].map((t) => <path key={t} d={`M ${t} 18 l 12 32 l 13 -32 Z`} fill="#fff" strokeWidth={5} opacity={Math.min(1, abre * 2) * (1 - larga)} />)}
          <ellipse cx={240} cy={-22} rx={24} ry={18} fill="#111" />
          <circle cx={40} cy={-60} r={15} fill="#FFD75A" strokeWidth={6} opacity={1 - larga} /><path d="M 10 -84 L 66 -66" strokeWidth={11} strokeLinecap="round" opacity={1 - larga} />
          <path d="M 18 -58 Q 40 -40 64 -56" fill="none" strokeWidth={9} strokeLinecap="round" opacity={larga} />
        </g>
        {Array.from({ length: 14 }, (_, i) => {
          const q = P(tc + i * 0.045, 0.6, suave)
          return q > 0 && q < 1 ? <path key={i} d="M -20 0 H 20 M 0 -20 V 20" transform={`translate(${mix(1060, 170 + rnd(i) * 220, q)} ${mix(560, 770 + rnd(i + 5) * 80, q) - Math.sin(q * Math.PI) * (180 + rnd(i + 2) * 170)}) rotate(${q * 90}) scale(${0.8 + rnd(i + 7) * 0.8})`} stroke={VERDE} strokeWidth={14} strokeLinecap="round" opacity={Math.min(1, (1 - q) * 4)} /> : null
        })}
      </Desenho>
    </Pagina>
  )
}
