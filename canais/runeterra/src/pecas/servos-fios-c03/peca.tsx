import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, Desenho, mix, num, pag, Pagina, quica, suave, Texto, txt, useCena } from '../nega-pergunta-c09/base'
import { imagem, ROXO, Solto } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Caídos que voltam por fios',
  descricao: 'Uma lua desenhada sobe com dois personagens em cima; o vilão chega, enlouquece e os derruba. Os dois perdem a cor e tombam, até que fios saem das mãos dele e os erguem como marionetes. Para derrota seguida de servidão.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: imagem('Vilão (recorte sem fundo)'), nome: txt('Nome do vilão'),
    imagem2: imagem('Primeiro caído (recorte)'), nome2: txt('Nome do primeiro'), tempoNome2: num('Nome do primeiro entra em (s)', 5),
    imagem3: imagem('Segundo caído (recorte)'), nome3: txt('Nome do segundo'), tempoNome3: num('Nome do segundo entra em (s)', 5.5),
    tempoLua: num('A lua sobe em (s)', 0.5), tempoVilao: num('O vilão chega em (s)', 2), tempoEnlouquece: num('O vilão enlouquece em (s)', 3), tempoGolpe: num('O golpe em (s)', 4.5),
    tempoMorrem: num('Os dois tombam em (s)', 6), tempoFios: num('Os fios os erguem em (s)', 7), tempoServos: num('Viram marionetes em (s)', 8),
  },
}

const CRATERAS = [[300, 960, 70], [560, 1010, 46], [840, 900, 60], [1130, 985, 88], [1430, 925, 52], [1690, 1010, 74]]

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo, golpe } = useCena(fps)
  const tm = campos.tempoMorrem ?? 6, tf = campos.tempoFios ?? 7, tg = campos.tempoGolpe ?? 4.5, tl = campos.tempoEnlouquece ?? 3
  const lua = P(campos.tempoLua ?? 0.5, 0.8, quica), vem = P(campos.tempoVilao ?? 2, 0.6, quica), louco = P(tl, 0.5) * (1 - P(tf, 0.5)), centro = P(tf - 0.25, 0.75, suave), ergue = P(tf + 0.1, 0.8, quica), servo = P(campos.tempoServos ?? 8, 0.4)
  const g = golpe(tg, 0.2, 0.5), chao = (1 - lua) * 330
  const zx = mix(1460 + (1 - vem) * 1000, 960, centro) - g * 330, zy = mix(470, 400, centro) + Math.sin(T * 2.2) * 12, zw = mix(660, 560, centro)
  const caido = (i: number) => {
    const m = P(tm + i * 0.18, 0.5, quica), lado = i ? 1 : -1
    const x = mix(mix(360, 700, i), i ? 1530 : 390, ergue) + abalo(tg, 26, 4) * lado
    const y = mix(mix([775, 715][i] + chao, [835, 785][i], m), 700 + servo * Math.sin(T * 5 + i * Math.PI) * 26, ergue)
    return { x, y, giro: mix(m * lado * -82, servo * Math.sin(T * 5 + i * 2) * 9, ergue) + Math.sin(T * 3 + i) * 3 * (1 - m), m }
  }
  const d = [caido(0), caido(1)]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(${abalo(tg, 12)} ${chao})`}>
          <circle cx={960} cy={2600} r={1800} fill="#D5D3DD" stroke="#111" strokeWidth={8} />
          {CRATERAS.map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.34} fill="#B9B6C6" stroke="#111" strokeWidth={5} />)}
        </g>
        {louco > 0 ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const an = (i / 8) * Math.PI * 2 + T * 0.7, r = 350 + Math.sin(T * 9 + i * 2) * 22, c = Math.cos(an), s = Math.sin(an); return <path key={i} d={`M ${zx + c * r} ${zy + s * r} l ${c * 26 - s * 24} ${s * 26 + c * 24} l ${c * 26 + s * 44} ${s * 26 - c * 44} l ${c * 34 - s * 22} ${s * 34 + c * 22}`} fill="none" stroke={ROXO} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={louco} /> }) : null}
        {ergue > 0 ? d.map((c, i) => [-1, 0, 1].map((k) => {
          const x0 = zx + (i ? 1 : -1) * 90 + k * 12, y0 = zy + 170, x1 = c.x + k * 85, y1 = c.y - (k ? 70 : 120), q = P(tf, 0.35), xm = mix(x0, x1, q), ym = mix(y0, y1, q)
          return <g key={`${i}${k}`} fill="none" strokeLinecap="round"><path d={`M ${x0} ${y0} Q ${(x0 + xm) / 2} ${(y0 + ym) / 2 - 70} ${xm} ${ym}`} stroke="#111" strokeWidth={13} /><path d={`M ${x0} ${y0} Q ${(x0 + xm) / 2} ${(y0 + ym) / 2 - 70} ${xm} ${ym}`} stroke="#B79BF5" strokeWidth={6} /></g>
        })) : null}
      </Desenho>
      {d.map((c, i) => <Solto key={i} src={campos[`imagem${i + 2}`]} x={c.x} y={c.y} w={300} giro={c.giro} esc={P(0.1 + i * 0.12, 0.4, quica)} filtro={`grayscale(${(c.m * (1 - ergue * 0.35)).toFixed(2)}) brightness(${(1 - c.m * 0.42).toFixed(2)})`} />)}
      {vem > 0 ? <Solto src={campos.imagem} x={zx + Math.sin(T * 47) * 9 * louco} y={zy} w={zw} esc={1 + louco * 0.12} giro={Math.sin(T * 9) * 7 * louco - g * 14} /> : null}
      <Texto x={zx} y={zy + zw / 2 + 48} tam={86} claro o={vem * (1 - g)}>{campos.nome}</Texto>
      {d.map((c, i) => { const n = P(campos[`tempoNome${i + 2}`] ?? 5, 0.35, quica); return <Texto key={i} x={c.x} y={c.y + 185} tam={72} claro o={n} dy={(1 - n) * 40}>{campos[`nome${i + 2}`]}</Texto> })}
    </Pagina>
  )
}
