import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, rnd, suave, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Volta por cima',
  descricao: 'Um papel enorme barra o caminho do quadro; na fala, o quadro dá uma volta completa no ar por cima dele, cai em cima, esmaga o papel e fica maior. Para superação dita ao pé da letra.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), obstaculo: txt('Palavra no papel', 'contrato'),
    tempoPulo1: num('Primeiro pulinho em (s)', 0.7), tempoPulo2: num('Segundo pulinho em (s)', 1.4), tempoVolta: num('Dá a volta em (s)', 2.9), tempoCai: num('Cai em cima em (s)', 3.5),
  },
}

const W = 620, H = 366, CHAO = 985

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.2)
  const tv = campos.tempoVolta ?? 2.9, tc = Math.max(tv + 0.3, campos.tempoCai ?? 3.5)
  const chega = P(0, 0.5, quica), voo = P(tv, tc - tv, (t) => t), esmaga = P(tc, 0.12)
  const pulo = [campos.tempoPulo1 ?? 0.7, campos.tempoPulo2 ?? 1.4].reduce((s, t) => s + Math.sin(P(t, 0.42, (k) => k) * Math.PI) * 95, 0)
  const agacha = Math.sin(P(tv - 0.3, 0.32, (k) => k) * Math.PI) // antecipação antes do salto
  const esc = mix(1, 1.62, suave(voo)), base = mix(CHAO - 8, CHAO - 58, voo)
  const x = mix(425, 1040, voo), y = base - (H / 2) * esc - Math.sin(voo * Math.PI) * 330 - pulo
  const bate = abalo(tc, 0.05, 6)
  const ameaca = (1 - voo) * (Math.sin(T * 2.4) * 2 - 5 * P(1, 0.8, suave))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Risca d={`M 60 ${CHAO + 4} Q 520 ${CHAO - 6} 980 ${CHAO + 5} T 1860 ${CHAO}`} q={P(0, 0.5)} w={9} />
        <g transform={`translate(1040 ${CHAO}) rotate(${ameaca}) scale(${1 + esmaga * 0.75} ${mix(1, 0.12, esmaga)})`}>
          <path d="M -178 0 L -186 -560 L 176 -572 L 184 -4 Z" fill="#FBF3DC" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          <text y={-466} textAnchor="middle" fontSize={74} fontWeight={700} fill="#111">{campos.obstaculo}</text>
          {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M -136 ${-404 + i * 40} q 60 ${rnd(i) * 12 - 6} ${190 + rnd(i + 3) * 80} 0`} fill="none" stroke="#8E8797" strokeWidth={8} strokeLinecap="round" />)}
          <path d="M -30 -78 q 26 -66 44 -14 q 12 34 34 -20 q 12 -26 24 8 q 14 26 58 -10" fill="none" stroke="#1B2C9C" strokeWidth={9} strokeLinecap="round" />
        </g>
        {T > tc ? Array.from({ length: 12 }, (_, i) => {
          const q = Math.min(1, (T - tc) / 0.7), l = i % 2 ? 1 : -1
          return <circle key={i} cx={1040 + l * (440 + q * (90 + rnd(i) * 230))} cy={CHAO - 14 - Math.sin(q * Math.PI * 0.8) * (30 + rnd(i + 8) * 110)} r={(14 + rnd(i + 4) * 20) * (1 - q * 0.6)} fill="#E2DCCF" stroke="#111" strokeWidth={5} opacity={Math.min(1, (1 - q) * 2.5)} />
        }) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={x - W / 2} y={y - H / 2} w={W} h={H} transform={`translateX(${(1 - chega) * -900}px) rotate(${suave(voo) * 360 - agacha * 7}deg) scale(${esc * (1 + bate + agacha * 0.05)}, ${esc * (1 - bate - agacha * 0.13)})`} origem="50% 50%" />
    </Pagina>
  )
}
