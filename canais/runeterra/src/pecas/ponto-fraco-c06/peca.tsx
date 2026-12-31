import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Desenho, Risca, Tela, Texto, Traco, VIOLETA, cam, mix, naTela, num, quica, rnd, solta, suave, txt, useArte, useCena, type C, type Pt } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Mira no ponto fraco',
  descricao: 'Arte em tela cheia: estrelas são ligadas por linhas de estudo no céu; depois uma mira percorre a paisagem, para num ponto e ele racha, deixando uma luz vazar.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778), ceuX: num('Estrelas: X na arte (0 a 1)', 0.78), ceuY: num('Estrelas: Y na arte (0 a 1)', 0.2), tempoEstrelas: num('As estrelas se ligam em (s)', 0.4),
    tempoMira: num('A mira começa a procurar em (s)', 1.42), pontoX: num('Ponto fraco: X na arte (0 a 1)', 0.2), pontoY: num('Ponto fraco: Y na arte (0 a 1)', 0.5), tempoAcha: num('A mira para em (s)', 2.38), palavra: txt('Palavra'), tempoPalavra: num('Palavra em (s)', 2.38), tempoRacha: num('O ponto racha em (s)', 2.64), tempoVaza: num('A luz vaza em (s)', 3.34),
  },
}

const EST: Pt[] = [[-0.15, 0.06], [-0.09, -0.08], [-0.01, -0.03], [0.05, -0.12], [0.12, -0.02], [0.08, 0.11], [-0.03, 0.12]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), em = naTela(a, campos.proporcaoArte || 1.7778)
  const te = campos.tempoEstrelas ?? 0.4, tm = campos.tempoMira ?? 1.42, ta = campos.tempoAcha ?? 2.38, tr = campos.tempoRacha ?? 2.64
  const est = EST.map(([u, v]) => em((campos.ceuX ?? 0.78) + u, (campos.ceuY ?? 0.2) + v))
  const [fx, fy] = em(campos.pontoX ?? 0.2, campos.pontoY ?? 0.5), rota: Pt[] = [est[2], em(0.62, 0.72), em(0.42, 0.25), [fx, fy]]
  const d = (ta - tm) / 3, k = [0, 1, 2].map((i) => P(tm + i * d, d, suave))
  const mx = rota[0][0] + k.reduce((s, q, i) => s + (rota[i + 1][0] - rota[i][0]) * q, 0), my = rota[0][1] + k.reduce((s, q, i) => s + (rota[i + 1][1] - rota[i][1]) * q, 0)
  const trava = P(ta, 0.3, quica), racha = P(tr, 0.55, solta), vaza = P(campos.tempoVaza, 0.7, suave), pal = P(campos.tempoPalavra, 0.4, quica), some = P(tm, 0.8, suave)
  const R = mix(150, 104, trava) + Math.sin(T * 6) * 4
  const galho = (i: number) => { let g = (i / 7) * Math.PI * 2 + rnd(i) * 0.7, x = fx, y = fy, s = `M ${x} ${y}`; for (let j = 0; j < 5; j++) { const l = 42 + rnd(i * 7 + j) * 58; g += (rnd(i * 5 + j) - 0.5) * 1.3; x += Math.cos(g) * l; y += Math.sin(g) * l; s += ` L ${x.toFixed(1)} ${y.toFixed(1)}` } return s }
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tr, 14, 5)} dy={Math.sin(T) * 5}>
      <Desenho>
        <g opacity={1 - some}>{est.map((p, i) => i ? <Traco key={i} de={est[i - 1]} ate={p} q={P(te + i * 0.13, 0.18)} s={i} cor="#EAF2FF" w={7} /> : null)}
          {est.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(${P(te + i * 0.13 - 0.1, 0.25, quica) * (1 + 0.14 * Math.sin(T * 7 + i))}) rotate(${T * 20})`}><path d="M 0 -30 L 7 -7 L 30 0 L 7 7 L 0 30 L -7 7 L -30 0 L -7 -7 Z" fill="#fff" stroke="#111" strokeWidth={5} /></g>)}</g>
        {racha > 0 ? Array.from({ length: 7 }, (_, i) => <g key={i}><Risca d={galho(i)} q={racha} w={26} cor="#0C0418" />{vaza > 0 ? <Risca d={galho(i)} q={vaza} w={9 + Math.sin(T * 8 + i) * 2} cor={VIOLETA} /> : null}</g>) : null}
      </Desenho>
      <Brilho x={fx} y={fy} r={260 * vaza + Math.sin(T * 7) * 12} o={vaza * 0.75} cor="190,70,255" />
      <Desenho>
        {T >= tm ? <g opacity={P(tm, 0.25)} transform={`translate(${mx} ${my}) rotate(${(1 - trava) * T * 60})`} fill="none" strokeLinecap="round">{[['#111', 24], ['#fff', 11]].map(([c, w]) => <g key={c} stroke={c as string} strokeWidth={w as number}><circle r={R} />{[0, 90, 180, 270].map((g) => <path key={g} transform={`rotate(${g})`} d={`M 0 ${-R - 46} L 0 ${-R + 34}`} />)}</g>)}</g> : null}
      </Desenho>
      <Texto x={960} y={925} tam={156} claro o={pal} esc={mix(1.5, 1, pal)}>{campos.palavra}</Texto>
    </Tela>
  )
}
