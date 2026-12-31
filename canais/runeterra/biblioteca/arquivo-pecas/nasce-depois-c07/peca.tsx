import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Desenho, Estrela, num, OURO, pag, Pagina, quica, Quadro, ROXO, suave, Traco, useArte, useCena } from './base'

export const meta: MetaDaPeca = {
  nome: 'Nasce logo depois',
  descricao: 'Duas estrelas caem uma depois da outra e viram duas crianças; uma casa sobe em volta delas e uma luz só se divide entre as duas, ao lado do quadro. Para gêmeos e origens divididas.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempo1: num('Primeira estrela cai em (s)', 2.8), tempo2: num('Segunda estrela cai em (s)', 3.9), tempoCasa: num('A casa sobe em (s)', 5.2), tempoPoder: num('A luz se divide em (s)', 6.8) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPoder ?? 6.8, casa = P(campos.tempoCasa, 0.55, quica), luz = P(tp, 0.35), parte = P(tp + 0.3, 0.55, suave), pulso = P(tp + 0.75, 0.4, quica)
  const crianca = (t0: number, x: number, cor: string) => {
    const q = P(t0, 0.5, cai), n = P(t0 + 0.45, 0.4, quica)
    return (
      <g key={x}>
        {q > 0 && n < 1 ? <g transform={`translate(${x + (1 - q) * 170} ${-80 + q * 960}) rotate(${T * 300}) scale(${1.1 * (1 - n)})`}><Estrela cor={cor} /></g> : null}
        {n > 0 ? <Boneco x={x} y={956} s={1.25 * n} cor={cor} pose={pulso > 0.4 ? 'bracos' : 'pe'} giro={Math.sin(T * 3 + x) * 3} /> : null}
      </g>
    )
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[90, 962]} ate={[930, 960]} q={1} s={4} w={12} />
        {casa > 0 ? <g transform={`translate(510 960) scale(1 ${casa})`} stroke="#111" strokeWidth={11} strokeLinejoin="round"><path d="M -310 0 L -304 -350 L 306 -344 L 310 0 Z" fill="#F1E7D3" /><path d="M -372 -330 L -8 -590 L 376 -326 Z" fill="#8A5A3A" /></g> : null}
        {crianca(campos.tempo1 ?? 2.8, 390, '#D9920F')}
        {crianca(campos.tempo2 ?? 3.9, 630, '#7A35BF')}
        {luz > 0 ? [[-1, OURO], [1, ROXO]].map(([k, cor]) => <circle key={cor as string} cx={510 + (k as number) * parte * 120} cy={mix(260, 690, parte) + Math.sin(T * 5 + (k as number)) * 6} r={(52 - parte * 18) * luz} fill={parte > 0.05 ? (cor as string) : '#FFF3C9'} stroke="#111" strokeWidth={7} />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1010} y={150} w={820} h={880} transform={`translateY(${Math.sin(T * 1.1) * 6}px) rotate(${Math.sin(T * 0.8) * 0.5}deg) scale(${1 + 0.03 * Math.sin(pulso * Math.PI)})`} filtro={`brightness(${1 + pulso * 0.15})`} />
    </Pagina>
  )
}
const mix = (x: number, y: number, t: number) => x + (y - x) * t
