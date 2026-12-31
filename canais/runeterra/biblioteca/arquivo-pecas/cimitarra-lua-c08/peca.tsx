import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cai, cam, Cimitarra, Desenho, LUA, mix, num, pousa, quica, suave, Tela, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Cimitarra e lua',
  descricao: 'Tela cheia: um homem ajoelhado ergue o rosto, uma cimitarra crava no chão ao lado dele e uma lua crescente desce do céu e se encaixa na curva da lâmina. Para revelar um detalhe que volta depois.',
  motor: 'remotion',
  campos: { ...cam(), tempoOlha: num('O homem ergue o rosto em (s)', 1.04), tempoLamina: num('A cimitarra crava em (s)', 2.64), tempoLua: num('A lua desce em (s)', 3.26), tempoEncaixa: num('A lua encaixa na lâmina em (s)', 4.24), homemX: num('Posição do homem (0 a 1)', 0.24) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLua ?? 3.26, tz = campos.tempoEncaixa ?? 4.24, hx = (campos.homemX ?? 0.24) * 1920
  const sobe = P(0.1, 0.55, quica), olha = P(campos.tempoOlha, 0.7, suave), crava = P((campos.tempoLamina ?? 2.64) - 0.25, 0.25, cai), lua = P(tl, Math.max(0.3, tz - tl), pousa), luz = P(tz - 0.05, 0.35)
  const x = hx + 270, y = mix(-200, 1062, crava), giro = 7 + abalo(campos.tempoLamina, 7, 5)
  return (
    <Tela src={campos.imagem} a={a} dy={abalo(campos.tempoLamina, 9)}>
      <Desenho>
        <path d={`M -20 1100 L -20 1006 Q 420 ${990} 900 1024 Q 1300 1060 1940 1048 L 1940 1100 Z`} fill="#07060E" />
        <Boneco x={hx} y={mix(1420, 1036, sobe)} s={1.95} cor="#3A2616" linha="#BFD9FF" pose="joelho" giro={mix(13, -7, olha) + Math.sin(T * 1.8) * 1.2}>
          <path d="M -32 -84 Q 0 -118 30 -86 L 38 -58 L 18 -68 L 2 -48 L -14 -66 L -34 -52 Z" fill="#CDBfA0" /><path d="M -10 -140 Q 12 -170 38 -140 Z" fill="#9AA0AC" />
        </Boneco>
      </Desenho>
      <Brilho x={x + 10} y={y - 420} r={400} o={luz * (0.6 + 0.12 * Math.sin(T * 5))} />
      <Desenho>
        {crava > 0 ? <g transform={`translate(${x} ${y}) rotate(${giro}) scale(1.45)`}><Cimitarra cor={luz > 0.5 ? '#EAF4FF' : '#C4CFDF'} /></g> : null}
        {lua > 0 ? <g opacity={Math.min(1, lua * 3) * (1 - luz * 0.35)} transform={`translate(${mix(1010, x, lua)} ${mix(-180, y, lua)}) rotate(${mix(-60, giro, lua)}) scale(${mix(1, 1.45, lua)}) translate(-24 ${mix(0, -252, lua)}) scale(1.05 ${mix(1.05, 1.68, lua)})`}><path d={LUA} fill="#EAF4FF" fillOpacity={mix(0.95, 0.35, luz)} stroke="#fff" strokeWidth={8} strokeLinejoin="round" /></g> : null}
      </Desenho>
    </Tela>
  )
}
