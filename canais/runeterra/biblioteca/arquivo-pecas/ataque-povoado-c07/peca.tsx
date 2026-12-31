import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Casa, cai, Chama, Desenho, mix, num, pag, Pagina, quica, Quadro, rnd, Traco, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Ataque ao povoado',
  descricao: 'Uma fila de casinhas dorme embaixo do quadro largo; flechas em chamas caem por trás dele, acertam os telhados e tudo pega fogo. Para ataques que mudam o rumo.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoAtaque: num('As flechas caem em (s)', 1.3) },
}

const CASAS = [[170, 0.95], [450, 1.15], [760, 0.9], [1060, 1.2], [1390, 0.95], [1700, 1.1]]
export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAtaque ?? 1.3, tiro = (i: number) => ta - 0.35 + i * 0.13, treme = CASAS.reduce((s, _, i) => s + abalo(tiro(i) + 0.4, 6), 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[-20, 1040]} ate={[1940, 1036]} q={1} s={9} />
        {CASAS.map(([x, s], i) => { const n = P(i * 0.06, 0.45, quica), f = P(tiro(i) + 0.4, 0.7); return <g key={x}><Casa x={x} y={1036} s={s * n} giro={abalo(tiro(i) + 0.4, 5)} cor={f > 0.5 ? '#B9A58A' : undefined} /><Chama x={x - 30} y={1036 - 190 * s} s={f * 1.1} T={T} i={i} /><Chama x={x + 50} y={1036 - 150 * s} s={f * 0.75} T={T} i={i + 5} /></g> })}
        {CASAS.map(([x, s], i) => { const q = P(tiro(i), 0.4, cai); return q > 0 ? <g key={x} transform={`translate(${mix(x - 420, x, q)} ${mix(-120, 1036 - 180 * s, q)}) rotate(${-28 - rnd(i) * 6})`}><path d="M 0 0 L 0 -150 M 0 -150 l -16 -22 M 0 -150 l 16 -22" stroke="#111" strokeWidth={9} strokeLinecap="round" /><Chama y={0} s={0.45} T={T} i={i} /></g> : null })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={330} y={140} w={1260} h={540} transform={`translate(${treme}px, ${treme * 0.6}px) rotate(${treme * 0.08}deg)`} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 420, opacity: P(ta + 0.2, 0.9) * 0.35, background: 'linear-gradient(0deg, rgba(240,110,20,0.9), rgba(240,110,20,0))' }} />
    </Pagina>
  )
}
