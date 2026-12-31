import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Barbatana, Camelo, Desenho, Pagina, Pai, Quadro, cai, cam, mix, num, pag, quica, solta, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Atrai as feras',
  descricao: 'Página branca com deserto: uma caravana segue ao fundo; barbatanas surgem na areia e vão até ela, um homem pula e acena, e elas dão meia-volta e correm atrás dele para o outro lado. Para quem serve de isca para salvar os outros.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoAcena: num('O homem chama as feras em (s)', 1.56), tempoFeras: num('As barbatanas aparecem em (s)', 2.08), tempoFoge: num('Ele corre e elas vão atrás em (s)', 3.48) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAcena ?? 1.56, tf = campos.tempoFeras ?? 2.08, tl = campos.tempoFoge ?? 3.48
  const entra = P(0, 0.5, quica), foge = P(tl, 1.5, cai), vem = P(tf - 0.2, tl - tf + 0.2, solta), acena = T > ta && T < tl
  const px = mix(560, 960, P(0, ta, (t) => t)) - foge * 1500
  const carga = 420 + T * 95 + P(tl, 1.4, suave) * 260
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={1130} y={150} w={700} h={470} transform={`translateY(${(1 - entra) * -640}px) rotate(${2.5 - entra * 0.5}deg)`} />
      <Desenho>
        <g transform={`translate(0 ${(1 - entra) * 520})`}>
          <path d="M -40 640 Q 260 540 640 610 T 1300 580 T 1980 600 L 1980 1140 L -40 1140 Z" fill="#F1D9AE" stroke="#111" strokeWidth={8} />
          {[0, 1, 2].map((i) => <Camelo key={i} x={carga - i * 235} y={760} s={0.95} T={T + i * 0.7} />)}
          <path d="M -40 850 Q 360 800 900 842 T 1980 830 L 1980 1140 L -40 1140 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
          {[[120, 900], [720, 1040], [1500, 1020]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 70 -22 140 0`} fill="none" stroke="#B98646" strokeWidth={7} strokeLinecap="round" />)}
          {vem > 0 ? [0, 1, 2].map((i) => <Barbatana key={i} x={mix(2120 + i * 190, 1240 + i * 205, vem) - P(tl + 0.12 + i * 0.09, 1.45, cai) * 1500} y={930 + (i % 2) * 74} s={-(1 - i * 0.12)} T={T} i={i} />) : null}
          <Pai x={px} y={1000 - (acena ? Math.abs(Math.sin((T - ta) * 8)) * 60 : 0)} s={T > tl ? -1.35 : 1.35} pose={acena ? 'bracos' : 'pe'} passo={acena ? 0 : Math.sin(T * (T > tl ? 22 : 9)) * (T > tl ? 40 : 20)} giro={T > tl ? -10 : 0} />
          {acena ? [-1, 0, 1].map((k) => <path key={k} transform={`translate(${px} 690) rotate(${k * 32})`} d={`M 0 ${-14 - Math.sin(T * 16) * 8} L 0 -64`} stroke="#111" strokeWidth={11} strokeLinecap="round" />) : null}
        </g>
      </Desenho>
    </Pagina>
  )
}
