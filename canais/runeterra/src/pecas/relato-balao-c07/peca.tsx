import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AREIA, Balao, Casa, Desenho, Olhos, Pagina, Pai, Quadro, Texto, borrao, cai, cam, caminho, limita, mix, num, pag, quica, suave, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Relato dentro do balão',
  descricao: 'Página branca: um viajante chega de longe até o quadro de sobreviventes, que treme; um oásis brota em volta e, no balão de fala deles, a aldeia inteira é engolida por um buraco. Para testemunhas que contam um desastre.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), origem: txt('Placa de onde ele vem'), tempoOrigem: num('A placa finca em (s)', 0.76), tempoEncontra: num('Ele chega em (s)', 2.22), tempoTreme: num('Os sobreviventes tremem em (s)', 2.94), lugar: txt('Nome do lugar'), tempoLugar: num('O oásis brota em (s)', 3.98), tempoBalao: num('O balão abre em (s)', 4.68), tempoEngole: num('O chão engole em (s)', 5.86), tempoTudo: num('O buraco toma o balão em (s)', 6.28) },
}

const Palmeira = ({ x, y, q, T, s = 1 }: { x: number; y: number; q: number; T: number; s?: number }) => q > 0 ? (
  <g transform={`translate(${x} ${y}) scale(${s * q} ${q})`} stroke="#111" strokeWidth={7} strokeLinejoin="round">
    <path d="M -16 0 Q -34 -150 10 -270 L 30 -264 Q 0 -150 18 0 Z" fill="#9A6A3C" />
    {[-150, -105, -62, -20, 28].map((g, i) => <path key={g} transform={`translate(20 -268) rotate(${g + Math.sin(T * 2 + i) * 4})`} d="M 0 0 Q 60 -46 138 6 Q 66 -4 0 0 Z" fill="#4F9A4A" />)}
  </g>
) : null

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEngole ?? 5.86, tt = campos.tempoTudo ?? 6.28, tc = campos.tempoEncontra ?? 2.22
  const entra = P(0, 0.45, quica), placa = P(campos.tempoOrigem, 0.4, quica), anda = P(0.1, tc - 0.1, suave), medo = P(campos.tempoTreme, 0.4)
  const oasis = P(campos.tempoLugar, 0.5, quica), bal = P(campos.tempoBalao, 0.45, quica), racha = P(te - 0.46, 0.4), abre = P(te, 0.45, suave), tudo = P(tt, 0.55, cai)
  const rx = 60 * racha + 250 * abre + 700 * tudo, ry = 16 * racha + 60 * abre + 560 * tudo
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Palmeira x={74} y={975} q={oasis} T={T} s={-0.9} /><Palmeira x={880} y={985} q={P((campos.tempoLugar ?? 3.98) + 0.1, 0.5, quica)} T={T + 1} />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={100} y={300} w={740} h={480} transform={`translate(${(1 - entra) * -1000 + Math.sin(T * 58) * 5 * medo}px, ${Math.cos(T * 49) * 3 * medo}px) rotate(${-1 + Math.sin(T * 1.7)}deg)`} />
      <Desenho>
        {oasis > 0 ? <g transform={`translate(470 930) scale(${oasis} ${oasis})`}><ellipse rx={390} ry={86} fill={AREIA} stroke="#111" strokeWidth={7} /><ellipse rx={330} ry={62} fill="#3E9BC9" stroke="#111" strokeWidth={6} />{[-190, 130].map((x, i) => <path key={x} d={`M ${x + Math.sin(T * 2 + i) * 14} ${i ? 34 : -30} q 28 -12 56 0 q 28 12 56 0`} fill="none" stroke="#DDF3FF" strokeWidth={6} strokeLinecap="round" />)}</g> : null}
        {placa > 0 ? <g transform={`translate(1660 1040) scale(${placa}) rotate(-3)`} stroke="#111" strokeWidth={8} strokeLinejoin="round"><path d="M -10 0 L -8 -150 L 10 -150 L 10 0 Z" fill="#7A4B22" /><path d="M -190 -268 L 150 -272 L 206 -206 L 150 -140 L -190 -146 Z" fill="#E9CF9C" /></g> : null}
        <Pai x={mix(2060, 1130, anda)} y={1045 - (abre > 0 ? Math.sin(limita((T - te) / 0.4) * Math.PI) * 70 : 0)} s={-1.4} passo={anda < 1 ? Math.sin(T * 9) * 22 : 0} giro={abre * -6} />
        <defs><clipPath id="relato-c07"><rect x={968} y={178} width={874} height={484} rx={62} /></clipPath></defs>
        <Balao x={960} y={170} w={890} h={500} tx={1060} ponta={[878, 735]} q={bal}>
          <g clipPath="url(#relato-c07)">
            <path d="M 900 520 Q 1200 490 1500 512 T 1900 510 L 1900 700 L 900 700 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
            {rx > 1 ? <path d={caminho(borrao(1405, 560, rx, ry, 7, 0.16, 34, T))} fill={ABISMO} stroke="#111" strokeWidth={9} strokeLinejoin="round" /> : null}
            {[[1130, 0.72], [1405, 0.95], [1680, 0.72]].map(([x, s], i) => { const c = P(te + i * 0.12 + 0.05, 0.5, cai); return <Casa key={x} x={mix(x, 1405, c)} y={mix(560, 640, c)} s={s} q={1 - c} giro={c * (i - 1 || 0.6) * 60 + Math.sin(T * 44) * 2 * racha * (1 - c)} /> })}
            <Olhos x={1405} y={430} s={2.2} q={P(tt + 0.3, 0.25)} />
          </g>
        </Balao>
      </Desenho>
      <Texto x={1655} y={835} tam={70} o={placa * 2 - 1} giro={-3}>{campos.origem}</Texto>
      <Texto x={470} y={930} tam={92} claro o={oasis} esc={oasis}>{campos.lugar}</Texto>
    </Pagina>
  )
}
