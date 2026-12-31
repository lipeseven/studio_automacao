import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, ACIDO, ACIDO_CLARO, Desenho, Fio, Pagina, Quadro, Texto, cai, cam, num, pag, quica, rnd, solta, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Conta que corrói a página',
  descricao: 'Página branca: imagem de um lado e, do outro, uma soma montada na fala; no último termo, as letras escorrem ácido, que pinga e abre um buraco no pé da página.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    termo1: txt('Frase de abertura'), tempo1: num('Frase em (s)', 0.4), termo1b: txt('Continuação da frase'), tempo1b: num('Continuação em (s)', 1.2),
    termo2: txt('Primeira parcela'), tempo2: num('Primeira parcela em (s)', 3.2), termo3: txt('Segunda parcela'), tempo3: num('Segunda parcela em (s)', 3.9),
    tempoCorroi: num('O ácido escorre em (s)', 4.3),
  },
}

const FIOS = [[190, 120], [330, 190], [470, 95], [600, 215], [745, 140], [880, 175]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const tc = campos.tempoCorroi ?? 4.3
  const entra = P(0, 0.5, quica), n1 = P(campos.tempo1, 0.35, quica), n1b = P(campos.tempo1b, 0.35, quica), n2 = P(campos.tempo2, 0.4, quica), n3 = P(campos.tempo3, 0.4, quica)
  const furo = P(tc + 0.45, 0.6, solta)
  const rx = 440 * furo, ry = 74 * furo
  let borda = ''
  for (let i = 0; i <= 28; i++) { const g = (i / 28) * Math.PI * 2, k = 1 + (rnd((i % 28) + 4) - 0.5) * 0.16; borda += `${i ? 'L' : 'M'} ${(540 + Math.cos(g) * rx * k).toFixed(1)} ${(985 + Math.sin(g) * ry * k).toFixed(1)} ` }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {furo > 0 ? <><path d={`${borda}Z`} fill={ACIDO} stroke="#111" strokeWidth={26} strokeLinejoin="round" /><path d={`${borda}Z`} fill={ABISMO} stroke={ACIDO} strokeWidth={13} strokeLinejoin="round" /></> : null}
        {FIOS.map(([x, h], i) => <Fio key={i} x={x} y={748} h={h * P(tc + rnd(i) * 0.25, 0.7, cai) * (1 + Math.sin(T * 3 + i) * 0.03)} w={26} />)}
        {FIOS.map(([x, h], i) => {
          const t = T - tc - 0.3 - rnd(i + 8) * 0.3
          if (t <= 0) return null
          const k = (t / 0.55) % 1, y0 = 760 + h
          return <g key={i}><ellipse cx={x} cy={y0 + (985 - y0) * k * k} rx={11} ry={16} fill={ACIDO} stroke="#111" strokeWidth={5} opacity={k > 0.92 ? (1 - k) * 12 : 1} /><circle cx={x + 16} cy={960 - ((t * 70 + i * 37) % 130)} r={9 + rnd(i) * 9} fill="none" stroke={ACIDO_CLARO} strokeWidth={5} opacity={furo * 0.9 * (1 - ((t * 70 + i * 37) % 130) / 130)} /></g>
        })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1090} y={190} w={700} h={620} origem="50% 60%" transform={`translateX(${(1 - entra) * 1000}px) rotate(${1.4 + (1 - entra) * 8 + Math.sin(T * 2.4) * 0.9}deg)`} />
      <Texto x={390} y={330} tam={104} o={n1} dy={(1 - n1) * 80}>{campos.termo1}</Texto>
      <Texto x={760} y={330} tam={104} o={n1b} dy={(1 - n1b) * 80}>{campos.termo1b}</Texto>
      <Texto x={540} y={530} tam={142} o={n2} dx={(1 - n2) * -260}>{campos.termo2}</Texto>
      <Texto x={540} y={705} tam={90} o={n3} dy={(1 - n3) * 90 + abalo(tc, 5)}>{campos.termo3}</Texto>
    </Pagina>
  )
}
