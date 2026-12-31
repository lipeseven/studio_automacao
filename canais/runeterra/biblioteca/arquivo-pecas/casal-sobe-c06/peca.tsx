import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, img, num, OURO, pag, Pagina, quica, Quadro, rnd, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Casal na encosta',
  descricao: 'Dois amarrados pela mesma corda sobem uma crista desenhada aos trancos, com explosões mágicas no céu e a tribo acendendo lá embaixo. Para jornadas em nome de quem ficou.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), legenda: txt('Nomes sob a arte'), tempoLegenda: num('Nomes entram em (s)', 0.6), tempoSobe: num('Começam a subir em (s)', 1.5), tempoGuerra: num('Explosões no céu em (s)', 3), tempoTribo: num('A tribo acende em (s)', 5.5) },
}

const CRISTA: [number, number][] = [[430, 990], [620, 905], [900, 800], [1180, 565], [1330, 485], [1540, 240]]
const naCrista = (t: number) => {
  const k = Math.max(0, Math.min(0.9999, t)) * (CRISTA.length - 1), i = Math.floor(k), f = k - i
  return [CRISTA[i][0] + (CRISTA[i + 1][0] - CRISTA[i][0]) * f, CRISTA[i][1] + (CRISTA[i + 1][1] - CRISTA[i][1]) * f]
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const chega = P(0, 0.5, quica), leg = P(campos.tempoLegenda, 0.35)
  const ini = campos.tempoSobe ?? 1.5, dur = Math.max(1, quadros / fps - ini)
  const anda = (atraso: number) => { const t = Math.max(0, Math.min(1, (T - ini - atraso) / dur)) * 6, k = Math.min(5, Math.floor(t)); return (k + suave(Math.min(1, (t - k) * 1.35))) / 6 }
  const s1 = 0.14 + anda(0) * 0.68, s2 = 0.02 + anda(0.18) * 0.68
  const [x1, y1] = naCrista(s1), [x2, y2] = naCrista(s2)
  const tribo = P(campos.tempoTribo, 0.5, quica), tg = campos.tempoGuerra ?? 3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {Array.from({ length: 7 }, (_, i) => {
          const k = T - tg - i * 0.42
          if (k <= 0 || k > 1.1) return null
          const x = 1010 + rnd(i) * 380, y = 200 + rnd(i + 9) * 190, r = 30 + (1 - Math.exp(-k * 6)) * 110
          return <g key={i} opacity={1 - k / 1.1} fill="none" strokeWidth={13}><circle cx={x} cy={y} r={r} stroke={i % 2 ? '#2FB7E8' : '#9B4DE0'} /><circle cx={x} cy={y} r={r * 0.45} fill={i % 2 ? '#BFF0FF' : '#E3C6FF'} />{Array.from({ length: 7 }, (_, j) => <path key={j} d={`M ${x + Math.cos(j * 0.9) * r} ${y + Math.sin(j * 0.9) * r} l ${Math.cos(j * 0.9) * 44} ${Math.sin(j * 0.9) * 44}`} stroke="#111" strokeWidth={8} strokeLinecap="round" />)}</g>
        })}
        <g transform={`translate(0 ${(1 - chega) * 900})`}>
          <path d="M 200 1100 L 430 990 L 620 905 L 760 868 L 900 800 L 1180 565 L 1330 485 L 1540 240 L 1640 370 L 1720 420 L 1930 700 L 1930 1100 Z" fill="#8E93B8" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          <path d="M 1330 485 L 1540 240 L 1720 420 L 1640 455 L 1590 420 L 1520 500 L 1450 450 L 1400 520 Z" fill="#fff" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
          <path d="M 1000 1100 Q 1140 850 1240 780 M 1500 1100 Q 1540 800 1610 690 M 700 1100 Q 800 990 900 950" stroke="#5E6390" strokeWidth={9} fill="none" strokeLinecap="round" />
          {[250, 350, 160].map((x, i) => (
            <g key={x} transform={`translate(${x} ${1075 - (i === 0 ? 34 : i === 1 ? 70 : 0)}) scale(${0.3 + 0.7 * tribo})`} opacity={tribo}>
              <path d="M -52 10 L 0 -84 L 52 10 Z" fill="#B5793C" stroke="#111" strokeWidth={6} strokeLinejoin="round" /><path d="M -13 10 L 0 -34 L 13 10 Z" fill={OURO} />
            </g>
          ))}
          <path d={`M ${x1} ${y1 - 74} Q ${(x1 + x2) / 2} ${(y1 + y2) / 2 - 34 + Math.sin(T * 7) * 6} ${x2} ${y2 - 74}`} stroke="#111" strokeWidth={8} fill="none" />
          <Boneco x={x2} y={y2 + 8} s={0.82} passo={Math.sin(T * 9) * 24 || 1} giro={9} cor="#5A3A22" />
          <Boneco x={x1} y={y1 + 8} s={0.82} passo={Math.sin(T * 9 + 1) * 24 || 1} giro={9} />
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={170} y={150} w={760} h={420} transform={`translateY(${(1 - chega) * -700}px)`} />
      <Texto x={550} y={635} tam={78} o={leg} dy={(1 - leg) * 40}>{campos.legenda}</Texto>
    </Pagina>
  )
}
