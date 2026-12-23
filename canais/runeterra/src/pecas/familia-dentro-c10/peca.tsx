import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { aro, C, cam, Desenho, Estrela, LILAS, LUAR, mix, num, OURO, pag, Pagina, pousa, Pt, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Família e grupo dentro dela',
  descricao: 'Estrelas saltam do quadro e enchem um círculo grande à mão; algumas viram douradas e se juntam num círculo menor, dentro do primeiro. Para grupo e subgrupo.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), fonte: txt('Fonte', 'segundo a wiki'), tempoFonte: num('Fonte entra em (s)', 0.56), grupo: txt('Nome da família', 'celestiais'), tempoGrupo: num('O círculo grande se desenha em (s)', 2.08), tempoEstrelas: num('As estrelas saltam em (s)', 2.98), subgrupo: txt('Nome do grupo de dentro', 'Aspectos'), tempoSubgrupo: num('O círculo de dentro em (s)', 4.24), tempoDentro: num('O grupo de dentro pulsa em (s)', 5.44) },
}

const FORA: Pt[] = [[1070, 560], [1150, 440], [1262, 470], [1120, 690], [1220, 600], [1200, 780], [1290, 880], [1490, 450], [1630, 510]]
const DE: Pt[] = [[1375, 480], [1560, 560], [1400, 840], [1430, 600], [1310, 710]]
const PARA: Pt[] = [[1400, 745], [1490, 750], [1580, 745], [1445, 835], [1540, 838]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEstrelas ?? 2.98, ts = campos.tempoSubgrupo ?? 4.24
  const chega = P(0, 0.75, pousa), fonte = P(campos.tempoFonte, 0.4, quica), nome = P((campos.tempoGrupo ?? 2.08) + 0.1, 0.4, quica), sub = P(ts + 0.1, 0.4, quica), junta = P(ts, 0.7, suave), pulsa = Math.sin(P(campos.tempoDentro, 0.6) * Math.PI)
  const estrela = ([x, y]: Pt, i: number, cor: string, s = 1) => {
    const q = P(te + i * 0.06, 0.55, suave)
    return q > 0 ? <g key={`${cor}${i}`} transform={`translate(${mix(800, x, q)} ${mix(470, y, q) - Math.sin(q * Math.PI) * 170 + Math.sin(T * 2 + i * 1.7) * 6}) rotate(${(1 - q) * -200 + Math.sin(T * 1.4 + i) * 9}) scale(${s * (0.4 + 0.6 * q)})`}><Estrela cor={cor} /></g> : null
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Risca d={aro(1370, 590, 385, 2)} q={P(campos.tempoGrupo, 0.8, suave)} />
        {FORA.map((p, i) => estrela(p, i, i % 2 ? LILAS : LUAR, 0.95))}
        <g transform={`translate(1490 755) scale(${1 + pulsa * 0.07}) translate(-1490 -755)`}>
          <Risca d={aro(1490, 755, 172, 5)} q={P(ts, 0.7, suave)} w={11} />
          {DE.map((p, i) => <g key={i}>{estrela([mix(p[0], PARA[i][0], junta), mix(p[1], PARA[i][1], junta)], i + 4, LUAR, 0.9)}<g opacity={junta}>{estrela([mix(p[0], PARA[i][0], junta), mix(p[1], PARA[i][1], junta)], i + 4, OURO, 0.9)}</g></g>)}
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={130} y={235} w={700} h={630} transform={`translateY(${(1 - chega) * -950 + Math.sin(T * 1.5) * 6}px) rotate(${-P(te, 0.2) * 2 + P(te + 0.2, 0.6, quica) * 2}deg)`} />
      <Texto x={480} y={945} tam={82} o={fonte} dy={(1 - fonte) * 80}>{campos.fonte}</Texto>
      <Texto x={1370} y={330} tam={96} o={nome} dy={(1 - nome) * -80}>{campos.grupo}</Texto>
      <Texto x={1490} y={668} tam={64} o={sub} esc={(0.6 + 0.4 * sub) * (1 + pulsa * 0.07)}>{campos.subgrupo}</Texto>
    </Pagina>
  )
}
