import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Balao, Brilho, Desenho, Mandibulas, Quadro, Topo, cam, mix, num, pag, quica, suave, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'O rosto era a isca',
  descricao: 'Página branca: um retrato redondo balança na ponta de uma haste e puxa conversa num balão; na palavra, a página escurece como o fundo do mar, o retrato acende como isca e uma bocarra aparece em volta, esperando. Para quem é simpático demais.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoFala: num('O balão abre em (s)', 1.36), tempoIsca: num('A página escurece e a boca aparece em (s)', 2.6), tempoEspera: num('A boca se aproxima em (s)', 4.16) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ti = campos.tempoIsca ?? 2.6, entra = P(0, 0.5, quica), fala = P(campos.tempoFala, 0.35, quica) * (1 - P(ti - 0.1, 0.25)), noite = P(ti, 0.35), boca = P(ti + 0.08, 0.65, quica), perto = P(campos.tempoEspera, 0.6, suave)
  const pend = Math.sin(T * 2.1) * mix(5, 3, noite), sobe = (1 - entra) * -900, haste = 'M 1990 40 Q 1560 -60 1220 60 Q 1000 130 960 330'
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: ABISMO, opacity: noite }} />
      <Topo campos={campos} o={1 - noite} />
      <Mandibulas q={boca * 0.4 + perto * 0.05 + Math.sin(T * 2.6) * 0.008 * boca} cor="#3A1F5E" />
      <Brilho x={960} y={600} r={620 + Math.sin(T * 5) * 30} o={noite * 0.6} cor="190,110,255" />
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${sobe}px)` }}>
        <Desenho><path d={haste} fill="none" stroke="#111" strokeWidth={34} strokeLinecap="round" /><path d={haste} fill="none" stroke="#6B3A9E" strokeWidth={18} strokeLinecap="round" /></Desenho>
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '960px 330px', transform: `rotate(${pend}deg)` }}>
          <Quadro src={campos.imagem} a={a} x={715} y={325} w={490} h={490} redondo />
        </div>
        <Desenho>
          <Balao x={1330} y={330} w={400} h={210} tx={1400} ponta={[1235, 640]} q={fala}>
            {[0, 1, 2].map((i) => <circle key={i} cx={1440 + i * 90} cy={435 - Math.max(0, Math.sin(T * 8 - i * 0.9)) * 24} r={24} fill="#111" />)}
          </Balao>
        </Desenho>
      </div>
    </AbsoluteFill>
  )
}
