import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Chama, Corrente, Desenho, FERRO, num, pag, Pagina, quica, Quadro, rnd, suave, Texto, Traco, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Bênção negada',
  descricao: 'Grilhões descem da faixa de arte e prendem um rebelde; uma luz começa a descer até ele, recua no "não" e volta para o quadro, e a raiva dele pega fogo com uma palavra. Para pedidos recusados por quem enxerga o motivo.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoPrende: num('Os grilhões prendem em (s)', 0.3), tempoDor: num('Ele sente a dor em (s)', 2.76), tempoNega: num('A luz recua em (s)', 3.5), palavra: txt('Palavra do motivo'), tempoPalavra: num('A palavra pega fogo em (s)', 5.94) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPrende ?? 0.3, td = campos.tempoDor ?? 2.76, tn = campos.tempoNega ?? 3.5, tv = campos.tempoPalavra ?? 5.94
  const entra = P(0, 0.45), sobe = P(0, 0.5, quica), dor = P(td, 0.3) * (1 - P(td + 0.5, 0.4)), luz = P(tp + 1.4, Math.max(0.8, tn - tp - 1.4), suave), nega = P(tn, 0.45, cai), raiva = P(tv - 0.25, 0.6), pal = P(tv, 0.45, quica)
  const ly = 560 + luz * 170 - nega * 330, x = 960 + Math.sin(T * 36) * (dor * 8 + raiva * 4)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[300, 1040]} ate={[1620, 1036]} q={sobe} s={11} />
        {luz > 0 && nega < 1 ? <g opacity={1 - nega * 0.4}><path d={`M ${960 - 60} 560 L ${960 + 60} 560 L ${960 + 100 + luz * 40} ${ly} L ${960 - 100 - luz * 40} ${ly} Z`} fill="rgba(255,205,90,0.5)" /><circle cx={960} cy={ly} r={(46 + Math.sin(T * 7) * 5) * Math.min(1, luz * 3)} fill="#FFF3C9" stroke="#111" strokeWidth={8} />{Array.from({ length: 8 }, (_, i) => { const an = i * 0.785 + T, r = 66 + Math.sin(T * 6 + i) * 6; return <path key={i} d={`M ${960 + Math.cos(an) * r} ${ly + Math.sin(an) * r} l ${Math.cos(an) * 26} ${Math.sin(an) * 26}`} stroke="#E0A92E" strokeWidth={10} strokeLinecap="round" opacity={Math.min(1, luz * 3)} /> })}</g> : null}
        {raiva > 0 ? Array.from({ length: 8 }, (_, i) => <Chama key={i} x={x - 210 + i * 60} y={1036} s={raiva * (1 + rnd(i) * 1.1)} T={T} i={i} />) : null}
        <Boneco x={x} y={1036 + (1 - sobe) * 460} s={1.5} cor={raiva > 0.5 ? '#2B1410' : '#4A3A30'} pose="bracos" giro={dor * Math.sin(T * 20) * 5}><path d="M -34 -4 L -46 26 M 34 -4 L 46 26" stroke="#4A3A30" strokeWidth={2} /></Boneco>
        {[-1, 1].map((k) => <React.Fragment key={k}><Corrente de={[960 + k * 500, 540]} ate={[x + k * 80, 744 + abalo(tp + 0.4, 10) + dor * 14]} q={P(tp + (k > 0 ? 0.08 : 0), 0.4)} arco={24 - dor * 20} cor={FERRO} s={1.15} />{P(tp + 0.35, 0.2) > 0 ? <rect x={x + k * 80 - 30} y={730 + dor * 14} width={60} height={46} rx={10} fill="#7C828F" stroke="#111" strokeWidth={9} transform={`rotate(${k * 14} ${x + k * 80} 752) scale(1)`} /> : null}</React.Fragment>)}
        {raiva > 0 ? [0, 1, 2].map((i) => <Chama key={i} x={x - 90 + i * 90} y={1052} s={raiva * 0.8} T={T} i={i + 9} />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={330} y={150} w={1260} h={410} transform={`translateY(${(1 - entra) * -580 + abalo(tp + 0.4, 6)}px)`} filtro={`brightness(${1 + luz * 0.12 * (1 - nega) - nega * 0.15})`} />
      <Texto x={1480} y={800} tam={136} o={pal} esc={0.4 + 0.6 * pal} giro={-6 + Math.sin(T * 24) * 0.8 * pal}>{campos.palavra}</Texto>
      <Desenho>{pal > 0 ? [0, 1, 2, 3].map((i) => <Chama key={i} x={1280 + i * 130} y={742 - i * 14} s={pal * (0.45 + rnd(i) * 0.3)} T={T} i={i + 3} />) : null}</Desenho>
    </Pagina>
  )
}
