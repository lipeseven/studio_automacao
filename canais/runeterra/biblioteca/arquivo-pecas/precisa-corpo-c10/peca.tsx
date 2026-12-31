import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, Estrela, mix, num, OURO, pag, Pagina, pousa, Quadro, quica, suave, Traco, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Precisa de um corpo',
  descricao: 'Uma estrela tenta empurrar uma pedra e atravessa como fantasma; então entra no corpo de alguém, que acende e empurra a pedra para fora. Para poderes que dependem de um hospedeiro.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoTenta: num('A estrela tenta sozinha em (s)', 0.48), tempoCorpo: num('A pessoa sobe em (s)', 1.5), tempoEntra: num('A estrela entra nela em (s)', 1.94), tempoAge: num('Ela empurra a pedra em (s)', 2.56) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTenta ?? 0.48, tn = campos.tempoEntra ?? 1.94, ta = campos.tempoAge ?? 2.56
  const chega = P(0, 0.75, pousa), pedra = P(0.1, 0.45, quica), vai = P(tt, 0.5, suave), volta = P(tt + 0.62, 0.6, suave), corpo = P(campos.tempoCorpo, 0.42, quica), entra = P(tn, 0.42, suave), acende = P(tn + 0.36, 0.2), corre = P(ta - 0.12, 0.3, suave), empurra = P(ta + 0.12, 1, (t) => t * t)
  const px = 1190 + corre * 195 + empurra * 560, rx = 1560 + empurra * 560
  const ex = mix(mix(mix(1180, 1730, vai), 1190, volta), 1190, entra), ey = mix(mix(-120, 560, chega) + vai * 230 - volta * 290 + Math.sin(T * 3) * 12, 790, entra), fantasma = Math.sin(vai * Math.PI)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[930, 966]} ate={[1880, 962]} q={P(0, 0.4)} s={6} />
        <g transform={`translate(${rx + (fantasma > 0 ? Math.sin(T * 40) * 2 * fantasma : 0)} ${830 + (1 - pedra) * 460}) rotate(${empurra * 250})`} stroke="#111" strokeWidth={10} strokeLinejoin="round"><path d="M -128 22 L -104 -84 L -20 -134 L 78 -108 L 132 -14 L 104 90 L 8 132 L -92 104 Z" fill="#8D93A3" /><path d="M -60 -60 L -10 -30 L -34 30 M 60 -50 L 40 20 L 78 54" fill="none" strokeWidth={8} strokeLinecap="round" /></g>
        {corpo > 0 ? <>
          <Boneco x={px} y={960 + (1 - corpo) * 460} s={1.6} cor="#6B4A2C" passo={T > ta ? Math.sin(T * 14) * 26 : 0} giro={corre * 13} o={1 - acende} />
          <g opacity={acende}>
            {Array.from({ length: 9 }, (_, i) => { const g = (i / 9) * 6.28 + T * 0.6, r = 190 + Math.sin(T * 7 + i) * 10; return <path key={i} d={`M ${px + Math.cos(g) * r} ${790 + Math.sin(g) * r} l ${Math.cos(g) * 40} ${Math.sin(g) * 40}`} stroke={OURO} strokeWidth={14} strokeLinecap="round" opacity={1 - empurra * 0.6} /> })}
            <Boneco x={px} y={960} s={1.6} cor={OURO} linha="#111" passo={T > ta ? Math.sin(T * 14) * 26 : 0} giro={corre * 13}><path d="M 14 -108 L 64 -96" stroke="#111" strokeWidth={22} strokeLinecap="round" opacity={corre} /><path d="M 14 -108 L 64 -96" stroke={OURO} strokeWidth={13} strokeLinecap="round" opacity={corre} /></Boneco>
          </g>
        </> : null}
        {entra < 1 ? <g transform={`translate(${ex} ${ey}) rotate(${vai * 200 - volta * 200 + Math.sin(T * 2) * 8}) scale(${mix(1.9, 0.5, entra)})`} opacity={1 - fantasma * 0.6}><Estrela /></g> : null}
        {volta > 0 && volta < 1 ? [0, 1, 2].map((i) => <path key={i} d={`M ${1640 + i * 40} ${560 - i * 26} l 26 -34`} stroke="#111" strokeWidth={11} strokeLinecap="round" opacity={1 - volta} />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={120} y={235} w={750} h={700} transform={`translateX(${(1 - P(0, 0.5, quica)) * -950}px) rotate(${Math.sin(P(ta, 0.6) * Math.PI) * 3.5}deg)`} />
    </Pagina>
  )
}
