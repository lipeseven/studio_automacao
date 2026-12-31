import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, Espada, img, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Três bandeiras em trégua',
  descricao: 'Sob um quadro largo, três bandeiras diferentes são fincadas, uma por grupo citado, e se empurram com espadas em riste; na trégua as espadas caem no chão e as bandeiras se encostam. Para rivais obrigados a se unir.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: img('Arte'), ...cam(), grupo1: txt('Grupo 1'), tempo1: num('Grupo 1 em (s)', 1), grupo2: txt('Grupo 2'), tempo2: num('Grupo 2 em (s)', 2), grupo3: txt('Grupo 3'), tempo3: num('Grupo 3 em (s)', 3),
    tempoTregua: num('As espadas caem em (s)', 4.3),
  },
}

// Cada bandeira tem forma e cor próprias.
const PANOS = [
  { d: 'M -265 -72 L 265 -72 L 265 72 L -265 72 Z', cor: '#2B2D3A' },
  { d: 'M -265 -66 Q -130 -96 0 -66 Q 130 -38 268 -70 L 236 0 L 268 70 Q 130 98 0 70 Q -130 42 -265 72 Z', cor: '#2F8FD0' },
  { d: 'M -262 -58 L -150 -78 L 40 -62 L 262 -82 L 250 66 L 190 52 L 160 88 L 96 58 L 40 80 L -40 62 L -96 90 L -150 60 L -256 74 Z', cor: '#8E3BB5' },
]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = [campos.tempo1 ?? 1, campos.tempo2 ?? 2, campos.tempo3 ?? 3], tt = campos.tempoTregua ?? 4.3
  const entra = P(0, 0.5, quica), paz = P(tt + 0.15, 0.7, suave)
  const golpe = ts.map((t) => (T > t + 0.2 ? Math.exp(-(T - t - 0.2) * 8) * Math.sin((T - t - 0.2) * 40) * 9 : 0)).reduce((s, v) => s + v, 0)
  const briga = P(ts[1] + 0.3, 0.3) * (1 - P(tt - 0.05, 0.3))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={350} y={150} w={1220} h={470} transform={`translateY(${(1 - entra) * -760 + golpe}px)`} />
      <Desenho>
        <path d="M 90 1048 Q 500 1036 960 1046 T 1830 1042" stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - P(0.3, 0.6)} opacity={P(0.3, 0.1)} />
        {PANOS.map((p, i) => {
          const q = P(ts[i], 0.24, cai)
          if (q <= 0) return null
          const x = [365, 960, 1555][i] + (1 - i) * 48 * paz + Math.sin(T * 11 + i * 2.1) * 34 * briga
          return (
            <g key={i} transform={`translate(${x} ${1046 - (1 - q) * 900}) rotate(${Math.sin(T * 11 + i * 2.1) * 5 * briga + Math.sin(T * 2 + i) * 0.8})`}>
              <path d="M 0 0 L 0 -330" stroke="#111" strokeWidth={26} strokeLinecap="round" /><path d="M 0 -4 L 0 -328" stroke="#B98A52" strokeWidth={13} strokeLinecap="round" />
              <g transform={`translate(0 -262) skewY(${Math.sin(T * 4 + i) * 1.6})`}>
                <path d={p.d} fill={p.cor} stroke="#111" strokeWidth={9} strokeLinejoin="round" />
              </g>
            </g>
          )
        })}
        {[0, 1, 2].map((i) => {
          const q = P(ts[i] + 0.2, 0.3, quica)
          if (q <= 0) return null
          const x0 = [590, 725, 1330][i], ang = [34, -26, -36][i], c = P(tt + i * 0.09, 0.42, cai), d = Math.max(0, T - tt - i * 0.09 - 0.42)
          const repica = d > 0 ? Math.exp(-d * 9) * Math.abs(Math.sin(d * 20)) * 30 : 0
          const lado = i === 0 ? 1 : -1
          return <g key={i} transform={`translate(${x0 + Math.sin(T * 13 + i * 1.7) * 40 * briga - lado * c * 60} ${965 + c * 66 - repica}) rotate(${ang + Math.sin(T * 13 + i * 1.7) * 20 * briga + (lado * 90 - ang) * c}) scale(${0.5 * q})`}><Espada cor="#D8E2EC" /></g>
        })}
      </Desenho>
      {[campos.grupo1, campos.grupo2, campos.grupo3].map((g, i) => {
        const q = P(ts[i], 0.24, cai)
        return <Texto key={i} x={[365, 960, 1555][i] + (1 - i) * 48 * paz + Math.sin(T * 11 + i * 2.1) * 50 * briga} y={784} tam={80} claro o={Math.min(1, q * 3)} dy={(1 - q) * -900} giro={Math.sin(T * 11 + i * 2.1) * 5 * briga}>{g}</Texto>
      })}
    </Pagina>
  )
}
