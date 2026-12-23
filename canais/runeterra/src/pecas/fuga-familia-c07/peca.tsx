import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, Chama, Desenho, num, rnd, solta, Tela, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Família em fuga',
  descricao: 'Arte em tela cheia que perde a cor como lembrança; um pai corre com duas crianças pelo pé da tela e tochas surgem atrás deles. Para lembrar de quem chegou fugindo.',
  motor: 'remotion',
  campos: { ...arte, tempoTochas: num('As tochas surgem em (s)', 1.9) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const l = P(0, 0.6), x = -260 + solta(Math.min(1, frame / quadros)) * 1720, passo = Math.sin(T * 15) * 28 || 1, toc = P(campos.tempoTochas, 0.5)
  return (
    <Tela src={campos.imagem} a={a} filtro={`sepia(${l * 0.75}) brightness(${1 - l * 0.35})`} dy={Math.sin(T * 15) * 2}>
      <Desenho>
        <path d="M 0 1080 L 0 1010 Q 400 972 900 1002 T 1920 984 L 1920 1080 Z" fill="#0D0A12" />
        {Array.from({ length: 9 }, (_, i) => { const t = (T * 1.5 + rnd(i)) % 1; return <circle key={i} cx={x - 90 - t * 230 - i * 14} cy={1000 - t * 70 - rnd(i + 3) * 24} r={14 + t * 28} fill="#C9B79B" opacity={0.5 * (1 - t)} /> })}
        <Boneco x={x} y={1010 - Math.abs(passo) * 0.5} s={2} passo={passo} giro={9} cor="#0D0A12" />
        <Boneco x={x - 130} y={1012 - Math.abs(passo) * 0.7} s={1.15} passo={-passo} giro={12} cor="#C98A1E" />
        <Boneco x={x + 130} y={1012 - Math.abs(passo) * 0.4} s={1.05} passo={passo} giro={12} cor="#7A35BF" />
        {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${-420 + toc * (560 + i * 130)} ${i % 2 ? 0 : 14})`}><Boneco x={0} y={1040} s={1.55} passo={Math.sin(T * 14 + i) * 26 || 1} giro={10} cor="#0D0A12"><path d="M 40 -62 L 66 -190" stroke="#0D0A12" strokeWidth={13} strokeLinecap="round" /><Chama x={68} y={-196} s={0.55} T={T} i={i} /></Boneco></g>)}
      </Desenho>
    </Tela>
  )
}
