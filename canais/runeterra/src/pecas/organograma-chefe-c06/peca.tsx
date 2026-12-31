import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, OlhoFenda, Pagina, Quadro, Texto, Traco, cam, mix, num, pag, quica, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Organograma do chefe oculto',
  descricao: 'Página branca: a arte num quadro e, ao lado, o personagem num círculo no pé de um organograma. A linha sobe até uma caixa tracejada vazia, onde olhos se abrem quando os chefes são citados.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), ...cam('2', 'Personagem no círculo'),
    nome: txt('Nome ao lado do círculo', 'ele'), tempoNome: num('Nome em (s)', 1.2), tempoSobe: num('A linha sobe em (s)', 1.36), tempoCaixa: num('A caixa vazia surge em (s)', 2.02), chefes: txt('Nome da caixa', 'os chefes'), tempoChefes: num('Os olhos se abrem em (s)', 2.94),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2')
  const tc = campos.tempoChefes ?? 2.94, entra = P(0, 0.5, quica), bola = P(0.2, 0.5, quica), nome = P(campos.tempoNome, 0.3, quica)
  const linha = P(campos.tempoSobe, 0.65, suave), caixa = P(campos.tempoCaixa, 0.45), olhos = P(tc, 0.3, quica), rot = P(tc, 0.35, quica)
  const medo = P(tc, 0.35, quica), treme = T > tc ? Math.sin(T * 48) * 4 : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={90} y={190} w={910} h={720} transform={`translate(${(1 - entra) * -1100 + abalo(tc, 8)}px, 0) rotate(${(1 - entra) * -6}deg)`} />
      <Desenho>
        <Traco de={[1440, 720]} ate={[1440, 520]} q={linha} s={5} w={13} />
        <g transform={`translate(${abalo(tc, 10)} 0)`}>
          <path d="M 1110 290 Q 1430 278 1772 292 L 1768 516 Q 1440 524 1112 514 Z" pathLength={100} fill={olhos > 0 ? '#1B0B2E' : 'none'} fillOpacity={Math.min(1, olhos)} stroke="#111" strokeWidth={10} strokeDasharray={olhos > 0 ? undefined : '1.6 1.2'} opacity={caixa} strokeLinejoin="round" />
          {olhos > 0 ? [1245, 1440, 1635].map((x, i) => <OlhoFenda key={x} x={x} y={404} r={82} abre={P(tc + i * 0.07, 0.3, quica)} olhar={(1440 - x) / 260} giro={(i - 1) * -9} />) : null}
        </g>
      </Desenho>
      <Texto x={1440} y={402} tam={150} o={caixa * (1 - olhos)}>?</Texto>
      <Texto x={1440} y={212} tam={92} o={rot} esc={mix(1.5, 1, rot)}>{campos.chefes}</Texto>
      <Quadro src={campos.imagem2} a={a2} x={1310} y={715} w={260} h={260} redondo transform={`translate(${treme}px, ${(1 - bola) * 420 + medo * 22}px) scale(${1 - medo * 0.12})`} />
      <Texto x={1690} y={850} tam={92} o={nome} dx={(1 - nome) * 120}>{campos.nome}</Texto>
    </Pagina>
  )
}
