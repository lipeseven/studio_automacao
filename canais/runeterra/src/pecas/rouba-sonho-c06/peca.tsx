import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Boneco, Desenho, Estrela, Pagina, Quadro, Sol, Tentaculo, Texto, cam, mix, num, pag, quica, solta, suave, txt, useArte, useCena, type C, type Pt } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Ladrão de sonhos',
  descricao: 'Página branca: um sábio dorme na areia com o sonho numa nuvem, gente se ajoelha diante do quadro do personagem, e um tentáculo sai da arte, arranca o sonho da nuvem e o leva para dentro do quadro.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), tempoTemem: num('As pessoas se ajoelham em (s)', 1.88), rotulo: txt('Nome sob o quadro'), tempoRotulo: num('Nome em (s)', 2.64),
    tempoRouba: num('O tentáculo agarra o sonho em (s)', 3.3), tempoLeva: num('O sonho é levado em (s)', 3.6), vitima: txt('Nome da vítima'), tempoVitima: num('Nome da vítima em (s)', 4.42),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoRouba ?? 3.3, tv = campos.tempoLeva ?? 3.6, tt = campos.tempoTemem ?? 1.88
  const entra = P(0, 0.5, quica), sonho = P(0.35, 0.6, quica), estica = P(tg - 0.45, 0.45, solta), leva = P(tv, 0.75, suave)
  const murcha = P(tv + 0.1, 0.6, suave), rot = P(campos.tempoRotulo, 0.35, quica), vit = P(campos.tempoVitima, 0.35, quica), acorda = P(tv + 0.35, 0.3, quica)
  const base: Pt = [1190, 420], alvo: Pt = [mix(620, 1300, leva), mix(430, 370, leva)], boia = Math.sin(T * 1.8) * 9
  const nuvem = 1 - murcha * 0.55
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d="M -20 930 Q 320 880 700 925 T 1420 915 T 1950 930 L 1950 1100 L -20 1100 Z" fill={AREIA} stroke="#111" strokeWidth={9} />
        {[0, 1, 2].map((i) => {
          const j = T >= tt + i * 0.12, s = P(tt + i * 0.12, 0.3, quica), vem = P(0.5 + i * 0.15, 0.7, solta)
          return <Boneco key={i} x={1180 + i * 235 + (1 - vem) * 900 + (j ? Math.sin(T * 40 + i) * 3 : 0)} y={995} s={-1.25} sy={1.25 * (j ? mix(1.25, 1, s) : 1)} pose={j ? 'joelho' : 'pe'} passo={!j && vem < 1 ? Math.sin(T * 14 + i) * 26 : 0} cor="#5B3A22" />
        })}
        <g transform={`translate(${acorda * Math.sin(T * 40) * 3} ${Math.sin(T * 2) * 3})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
          <path d="M 170 962 L 800 958 L 812 990 L 160 994 Z" fill="#A83A3A" />
          <path d="M 330 950 Q 380 850 520 868 Q 700 876 780 955 Z" fill="#E9E1CF" /><path d="M 520 870 Q 560 910 550 952" fill="none" strokeWidth={6} />
          <circle cx={282} cy={898} r={58} fill="#B97B4C" />
          <path d="M 226 888 Q 214 816 292 822 Q 356 836 336 886 Q 280 862 226 888 Z" fill="#F4EAD2" /><circle cx={276} cy={838} r={11} fill="#D6A531" strokeWidth={5} />
          {acorda < 0.5 ? <path d="M 250 906 q 12 10 24 0 M 296 906 q 12 10 24 0" fill="none" strokeWidth={6} /> : <><circle cx={262} cy={902} r={9 * acorda} fill="#fff" strokeWidth={5} /><circle cx={308} cy={902} r={9 * acorda} fill="#fff" strokeWidth={5} /></>}
          <path d="M 246 928 Q 284 1004 322 930 Q 284 944 246 928 Z" fill="#EDEDED" strokeWidth={6} />
        </g>
        <g opacity={Math.min(1, sonho)} stroke="#111" strokeWidth={9} fill={murcha > 0.5 ? '#D9D9DE' : '#EEF4FF'} strokeLinejoin="round">
          <circle cx={352} cy={780} r={16 * sonho} /><circle cx={402} cy={706} r={26 * sonho} />
          <path transform={`translate(600 ${450 + boia + murcha * 60}) scale(${sonho * (1 + abalo(tg, 0.05))} ${sonho * nuvem})`} d="M -270 70 Q -350 -10 -262 -70 Q -262 -170 -140 -154 Q -60 -240 40 -176 Q 170 -220 206 -112 Q 316 -90 280 10 Q 300 100 190 108 Q 110 176 10 128 Q -110 180 -176 112 Q -240 122 -270 70 Z" />
        </g>
        <g transform={`translate(${alvo[0] - 20} ${alvo[1] + boia * (1 - leva) + 30}) scale(${sonho * mix(1, 0.3, leva)}) rotate(${leva * 50 + Math.sin(T * 2) * 4})`} opacity={leva >= 1 ? 0 : 1}>
          <g transform="translate(0 28)" stroke="#111" strokeWidth={8} strokeLinejoin="round"><path d="M 0 -30 Q -66 -66 -138 -40 L -138 52 Q -66 26 0 62 Q 66 26 138 52 L 138 -40 Q 66 -66 0 -30 Z" fill="#FFF6DF" /><path d="M 0 -30 L 0 62 M -108 -12 L -34 -10 M -108 16 L -34 20 M 34 -10 L 108 -12 M 34 20 L 108 16" fill="none" strokeWidth={6} /></g>
          <g transform="translate(-62 -86) scale(0.62)"><Sol T={T} /></g><g transform="translate(70 -80) rotate(12)"><Estrela /></g>
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1120} y={160} w={740} h={440} transform={`translate(${(1 - entra) * 900 + abalo(tv + 0.7, 10)}px, 0) rotate(${(1 - entra) * 6}deg)`} />
      <Desenho><Tentaculo p={[base, [1060, 250], [900, 560], [alvo[0] + 130, alvo[1] + 10]]} q={leva < 1 ? estica : 0} w={70} T={T} /></Desenho>
      <Texto x={1490} y={672} tam={112} o={rot} esc={mix(1.6, 1, rot)}>{campos.rotulo}</Texto>
      <Texto x={480} y={1034} tam={68} o={vit} dy={(1 - vit) * 40}>{campos.vitima}</Texto>
    </Pagina>
  )
}
