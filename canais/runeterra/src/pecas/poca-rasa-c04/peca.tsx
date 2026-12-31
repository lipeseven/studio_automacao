import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, Traco, X, cai, cam, mix, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Mergulho na poça rasa',
  descricao: 'Página branca: o quadro balança numa corda enquanto o que existe sobre ele entra ao lado (o primeiro item leva um X); a corda solta, ele mergulha para o fundo e bate numa poça rasa, com a profundidade medida.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    item1: txt('Item negado (leva X)'), tempoItem1: num('Item negado em (s)', 0.9), tempoX: num('X em (s)', 1.3),
    item2: txt('Item 2'), tempoItem2: num('Item 2 em (s)', 2.6), item3: txt('Item 3'), tempoItem3: num('Item 3 em (s)', 5),
    tempoMergulha: num('O mergulho começa em (s)', 6.3), tempoBate: num('Bate no fundo em (s)', 7.1), medida: txt('Medida da profundidade', 'raso'), tempoMedida: num('Medida em (s)', 7.5),
  },
}

const CX = 1340, AGUA = 905, FUNDO = 965, W = 660, H = 390

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tm = campos.tempoMergulha ?? 6.3, tb = campos.tempoBate ?? 7.1
  const entra = P(0, 0.6, quica), sobe = P(tm, 0.35, suave), desce = P(tb - 0.32, 0.32, cai), solto = T >= tb - 0.32
  const n1 = P(campos.tempoItem1, 0.4, quica), n2 = P(campos.tempoItem2, 0.4, quica), n3 = P(campos.tempoItem3, 0.4, quica), m = P(campos.tempoMedida, 0.4, quica)
  // Cada item que chega dá um tranco na corda.
  const balanco = (Math.sin(T * 2) * 2.4 + [campos.tempoItem1, campos.tempoItem2, campos.tempoItem3].reduce((s, t) => s + abalo(t, 1.6, 5), 0)) * (1 - desce)
  const y = mix(mix(-620, 235, entra) - sobe * 55, FUNDO - H, desce) - Math.sin(P(tb, 0.35, (t) => t) * Math.PI) * 26
  const onda = Math.sin(T * 4) * 5, dt = T - tb
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d={`M 860 ${AGUA} Q 900 ${FUNDO + 42} 1330 ${FUNDO + 44} Q 1790 ${FUNDO + 42} 1820 ${AGUA} Z`} fill="#2B5C8A" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
        <ellipse cx={1340} cy={AGUA} rx={480} ry={34 + onda * 0.4} fill="#5E9CCB" stroke="#111" strokeWidth={9} />
      </Desenho>
      <div style={{ position: 'absolute', inset: 0, transform: `rotate(${balanco}deg)`, transformOrigin: `${CX}px -200px` }}>
        <Desenho>
          <path d={solto ? `M ${CX} -250 Q ${CX + 60 * Math.sin(T * 9)} -60 ${CX - 20} ${mix(y - 90, -300, P(tb - 0.32, 0.5))}` : `M ${CX} -250 L ${CX} ${y - 74}`} fill="none" stroke="#7A5230" strokeWidth={13} strokeLinecap="round" />
          {!solto ? <path d={`M ${CX - 190} ${y + 6} L ${CX} ${y - 78} L ${CX + 190} ${y + 6}`} fill="none" stroke="#7A5230" strokeWidth={10} strokeLinejoin="round" /> : null}
        </Desenho>
        <Quadro src={campos.imagem} a={a} x={CX - W / 2} y={y} w={W} h={H} origem="50% 100%" transform={`rotate(${P(tb, 0.5, quica) * -4 + abalo(tb, 3)}deg)`} />
      </div>
      <Desenho>
        {desce > 0.9 ? <path d={`M 905 ${AGUA + 14} Q 1100 ${AGUA + 34 + onda} 1340 ${AGUA + 32 - onda} Q 1580 ${AGUA + 34 + onda} 1775 ${AGUA + 14} Q 1720 ${FUNDO + 36} 1330 ${FUNDO + 38} Q 950 ${FUNDO + 36} 905 ${AGUA + 14} Z`} fill="#3F7DB0" opacity={0.86} /> : null}
        {dt > 0 && dt < 1.1 ? Array.from({ length: 18 }, (_, i) => { const vx = (rnd(i) - 0.5) * 1300, vy = 520 + rnd(i + 20) * 620; return <path key={i} transform={`translate(${CX + (rnd(i + 7) - 0.5) * 560 + vx * dt} ${AGUA - vy * dt + 1500 * dt * dt}) scale(${1 - dt * 0.7})`} d="M 0 -24 Q 20 4 0 18 Q -20 4 0 -24 Z" fill="#5E9CCB" stroke="#111" strokeWidth={5} /> }) : null}
        {m > 0 ? <g transform={`translate(1868 ${(AGUA + FUNDO + 44) / 2}) scale(1 ${m})`} stroke="#111" strokeWidth={9} strokeLinecap="round" fill="none"><path d="M 0 -50 L 0 50 M -14 -36 L 0 -52 L 14 -36 M -14 36 L 0 52 L 14 36" /></g> : null}
      </Desenho>
      <Texto x={470} y={360} tam={86} o={n1} dx={(1 - n1) * -400}>{campos.item1}</Texto>
      <Desenho><X x={470} y={362} r={78} q={P(campos.tempoX, 0.4, solta)} s={5} /></Desenho>
      <Texto x={455} y={570} tam={80} o={n2} dx={(1 - n2) * -400} giro={-1.5}>{campos.item2}</Texto>
      <Texto x={475} y={740} tam={80} o={n3} dx={(1 - n3) * -400} giro={1}>{campos.item3}</Texto>
      <Desenho>{m > 0 ? <Traco de={[665, 952]} ate={[842, 948]} q={m} s={3} w={10} /> : null}</Desenho>
      <Texto x={480} y={945} tam={118} o={m} esc={0.5 + 0.5 * m} giro={-3}>{campos.medida}</Texto>
    </Pagina>
  )
}
