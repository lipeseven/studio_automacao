import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Canhao, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, solta, Texto, Traco, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Peso do Gravitum',
  descricao: 'Faixa larga de arte no topo; um canhão pesado cai no chão, dispara uma esfera escura e a gravidade achata os inimigos, com o próprio quadro cedendo ao peso. Para armas que prendem ou esmagam pelo peso.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), nome: txt('Nome da arma', 'Gravitum'), tempoNome: num('Nome entra em (s)', 0.05), tempoCanhao: num('O canhão cai em (s)', 0.98), tempoPrende: num('A gravidade prende em (s)', 1.98) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCanhao ?? 0.98, tp = campos.tempoPrende ?? 1.98, tiro = tp - 0.32
  const nome = P(campos.tempoNome, 0.4, quica), desce = P(tc - 0.22, 0.28, cai), recuo = P(tiro, 0.08) * (1 - P(tiro + 0.08, 0.4)), bola = P(tiro, 0.32, solta), peso = P(tp, 0.3, quica), firme = P(tp + 0.7, 0.35, quica), puxa = (T * 1.7) % 1
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[60, 992]} ate={[1860, 990]} q={P(0, 0.4)} s={4} />
        {peso > 0 ? <ellipse cx={1390} cy={996} rx={430 * peso} ry={38 * peso} fill="#3B2A63" opacity={0.85} /> : null}
        {[1100, 1240, 1390, 1540, 1680].map((x, i) => {
          const q = P(i * 0.07, 0.4, quica), sy = mix(1.1, 0.42 - firme * 0.12, peso)
          return <Boneco key={i} x={x + (1 - peso) * Math.sin(T * 8 + i) * 12} y={mix(1300, 1000 + (i % 2) * 12, q)} s={mix(1.1, 1.38, peso)} sy={sy} cor="#7A2A10" capuz={peso < 0.5} pose={peso > 0.5 ? 'joelho' : 'pe'} giro={peso * [-6, 5, 0, 7, -5][i] + Math.sin(T * 24 + i) * 1.5 * peso} />
        })}
        {peso > 0 ? [1100, 1245, 1390, 1535, 1680].map((x, i) => <g key={i} opacity={peso * (1 - puxa * 0.6)} transform={`translate(${x} ${mix(690, 800, (puxa + i * 0.2) % 1)})`}><Risca d="M 0 -52 Q 5 -10 0 44 M -30 14 L 0 46 L 30 12" q={1} cor="#574388" w={15} /></g>) : null}
        {bola > 0 && peso < 1 ? <g transform={`translate(${mix(600, 1390, bola)} ${mix(795, 760, bola) + peso * 180})`}><circle r={54 + bola * 26} fill="#1B1030" stroke="#C39BFF" strokeWidth={13} /><circle r={26} fill="#574388" /></g> : null}
        {desce > 0 ? <g transform={`translate(${380 - recuo * 70} ${mix(240, 806, desce) + abalo(tc + 0.06, 14)}) rotate(${mix(-30, -5, desce) - recuo * 10}) scale(1.85)`}><Canhao /></g> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={330} y={150} w={1260} h={410} origem="0% 0%" transform={`translateY(${abalo(tc + 0.06, 9) + peso * 14}px) rotate(${peso * 1.9 + firme * 0.5}deg)`} />
      <Texto x={820} y={662} tam={112} o={nome} dy={(1 - nome) * 120 + peso * 22}>{campos.nome}</Texto>
    </Pagina>
  )
}
