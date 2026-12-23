import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Desenho, mix, num, OURO, pag, Pagina, pousa, Quadro, quica, suave, Traco, useArte, useCena } from '../gente-montanha-c10/base'
import { Espada } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Espadas e uma mão estendida',
  descricao: 'Espadas chovem e cravam dos dois lados do quadro; embaixo dele, alguém ajuda um caído a se levantar e as espadas pendem para trás. Para o bem que sobra no meio do mal.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoEspadas: num('As espadas caem em (s)', 1.3), tempoAjuda: num('A ajuda chega em (s)', 2.7), tempoLevanta: num('O caído se levanta em (s)', 3.32) },
}

const XS = [500, 1420, 370, 1550, 240, 1680, 110, 1810]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEspadas ?? 1.3, tl = campos.tempoLevanta ?? 3.32
  const desce = P(0, 0.75, pousa), caido = P(0.4, 0.45, quica), vem = P(campos.tempoAjuda, tl - (campos.tempoAjuda ?? 2.7), suave), ergue = P(tl, 0.32, quica), pende = P(tl, 0.5, quica)
  const treme = XS.reduce((s, _, i) => s + abalo(te + i * 0.12 + 0.2, 7, 11), 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[50, 1022]} ate={[1870, 1018]} q={P(0, 0.4)} s={6} />
        {XS.map((x, i) => {
          const q = P(te + i * 0.12, 0.2, cai), lado = x < 960 ? -1 : 1
          return q > 0 ? <g key={i} transform={`translate(${x} 1034) rotate(${(i % 3 - 1) * 6 + abalo(te + i * 0.12 + 0.2, 5, 8) + lado * pende * 13}) translate(0 ${-1100 * (1 - q) - 340}) rotate(180) scale(0.8)`}><Espada cor="#C9CFDB" /></g> : null
        })}
        {ergue > 0 ? Array.from({ length: 11 }, (_, i) => { const g = -Math.PI + (i / 10) * Math.PI, r = 165 + ergue * 40; return <path key={i} d={`M ${965 + Math.cos(g) * r * 1.35} ${1000 + Math.sin(g) * r} l ${Math.cos(g) * 44 * ergue} ${Math.sin(g) * 34 * ergue}`} stroke={OURO} strokeWidth={13} strokeLinecap="round" /> }) : null}
        <g transform={`translate(0 ${(1 - caido) * 260})`}>
          <Boneco x={1025} y={1016} s={-1.05} sy={1.05} pose="joelho" cor="#6B4A2C" o={1 - Math.min(1, ergue * 1.6)} giro={Math.sin(T * 3) * 2} />
          <Boneco x={1025} y={1016} s={-1.05} sy={0.62 + 0.43 * ergue} cor="#6B4A2C" o={Math.min(1, Math.max(0, ergue) * 1.6)} />
        </g>
        {vem > 0 ? <Boneco x={mix(560, 905, vem)} y={1016} s={1.1} cor="#3E5C8A" passo={vem < 1 ? Math.sin(T * 16) * 24 : 0} giro={vem * 6 - ergue * 8}><path d="M 18 -106 L 74 -90" stroke="#3E5C8A" strokeWidth={15} strokeLinecap="round" opacity={P(tl - 0.2, 0.2)} /></Boneco> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={590} y={170} w={740} h={600} transform={`translate(${treme}px, ${(1 - desce) * -900}px) rotate(${treme * 0.12}deg) scale(${1 + ergue * 0.02})`} />
    </Pagina>
  )
}
