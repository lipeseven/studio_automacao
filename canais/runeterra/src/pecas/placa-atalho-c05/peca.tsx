import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AREIA, Boneco, Desenho, Pagina, Quadro, Texto, Toca, cai, cam, limita, mix, num, pag, quebra, quica, suave, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Placa de falso atalho',
  descricao: 'Página branca: a arte num quadro e, ao lado, um malandro encapuzado finca uma placa que aponta para um buraco; um viajante com o nariz no mapa passa e cai. Depois um medidor de perigo sobe e estoura. Para armadilhas contadas com ironia.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), placa: txt('Texto da placa'), tempoPlaca: num('A placa é fincada em (s)', 0.56), tempoViajante: num('O viajante aparece em (s)', 1.6), tempoCai: num('Ele cai em (s)', 3.06), medidor: txt('Nome do medidor'), tempoMedidor: num('O medidor aparece em (s)', 4.04), tempoEstoura: num('O medidor estoura em (s)', 6.1) },
}

const CHAO = 905

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPlaca ?? 0.56, tv = campos.tempoViajante ?? 1.6, tc = campos.tempoCai ?? 3.06, tm = campos.tempoMedidor ?? 4.04, te = campos.tempoEstoura ?? 6.1
  const entra = P(0, 0.5, quica), finca = P(tp, 0.3, cai), anda = limita((T - tv) / Math.max(0.3, tc - tv)), queda = P(tc, 0.5, cai), sai = P(tc + 0.35, 0.8, suave)
  const med = P(tm, 0.45, quica), agulha = mix(-80, 48, P(tm + 0.3, 1.3, suave)) + Math.sin(T * 13) * 3 + P(te, 0.35, quica) * 74, estoura = P(te + 0.1, 0.5)
  const bandidoX = mix(860, 1050, P(0.05, 0.45)) - sai * 420
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(0 ${(1 - entra) * 260})`}>
          <path d={`M 860 ${CHAO} Q 1200 ${CHAO - 26} 1500 ${CHAO} T 1990 ${CHAO - 6} L 1990 1140 L 820 1140 Z`} fill={AREIA} stroke="#111" strokeWidth={8} />
          <Toca x={1680} y={CHAO + 56} r={165} achata={0.36} s={7} olhos={P(tc + 0.45, 0.25) * (1 - 0.7 * Math.max(0, Math.sin((T - tc) * 7)) * (T < tc + 1.4 ? 1 : 0))} />
        </g>
        {finca > 0 ? (
          <g transform={`translate(1220 ${CHAO + 30 - (1 - finca) * 760}) rotate(${-3 + abalo(tp + 0.3, 7)})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
            <path d="M -13 0 L -10 -300 L 14 -300 L 15 0 Z" fill="#7A4B22" /><path d="M -178 -330 L 150 -338 L 226 -262 L 156 -184 L -172 -190 Z" fill="#D9A866" /><circle cx={-152} cy={-262} r={7} fill="#111" />
          </g>
        ) : null}
        <Boneco x={bandidoX} y={CHAO + 40} s={1.05} capuz cor="#3A2230" passo={sai > 0 && sai < 1 ? Math.sin(T * 18) * 26 : 0} giro={-7 * P(tp - 0.2, 0.15) * (1 - P(tp + 0.05, 0.12))} />
        {anda > 0 && queda < 1 ? (
          <Boneco x={mix(880, 1690, anda) + queda * 10} y={CHAO + 60 + queda * 60} s={0.95 * (1 - queda * 0.85)} giro={queda * 80} cor="#1F5C5C" passo={queda ? 0 : Math.sin(T * 13) * 26}>
            <path d="M 30 -128 L 92 -150 L 102 -86 L 42 -66 Z" fill="#FFF7E3" stroke="#111" strokeWidth={6} strokeLinejoin="round" /><path d="M 48 -84 Q 66 -128 88 -112" fill="none" stroke="#B3392F" strokeWidth={5} strokeDasharray="8 7" />
          </Boneco>
        ) : null}
      </Desenho>
      {finca > 0 ? <Texto x={1232} y={CHAO + 30 - 262 - (1 - finca) * 760} tam={78} giro={-4 + abalo(tp + 0.3, 7)}>{campos.placa}</Texto> : null}
      <Quadro src={campos.imagem} a={a} x={150} y={180} w={720} h={690} transform={`translate(${(1 - entra) * -1000 + abalo(tp + 0.3, 6)}px, 0) rotate(${(1 - entra) * -5}deg)`} />
      {med > 0 ? (
        <>
          <Desenho>
            <g transform={`translate(${1440 + abalo(te, 16)} 420) scale(${med * (1 + 0.08 * P(te, 0.3, quica))})`} strokeLinejoin="round">
              <path d="M -230 24 A 230 230 0 0 1 230 24 Z" fill="#fff" stroke="#111" strokeWidth={10} />
              {['#6DBB5A', '#F2C230', '#EE8A26', '#C93030'].map((c, i) => { const g0 = Math.PI * (1 + i / 4), g1 = Math.PI * (1 + (i + 1) / 4), p = (r: number, g: number) => `${(Math.cos(g) * r).toFixed(1)} ${(Math.sin(g) * r).toFixed(1)}`; return <path key={c} d={`M ${p(205, g0)} A 205 205 0 0 1 ${p(205, g1)} L ${p(130, g1)} A 130 130 0 0 0 ${p(130, g0)} Z`} fill={c} stroke="#111" strokeWidth={5} /> })}
              <g transform={`rotate(${agulha})`}><path d="M -11 0 L 0 -188 L 11 0 Z" fill={ABISMO} stroke="#111" strokeWidth={5} /></g><circle r={20} fill={ABISMO} />
              {estoura > 0 && estoura < 1 ? Array.from({ length: 9 }, (_, i) => { const g = -1.1 + i * 0.27; return <path key={i} transform={`translate(${190 + Math.cos(g) * estoura * 230} ${-30 + Math.sin(g) * estoura * 230 + estoura * estoura * 160}) rotate(${estoura * 400 + i * 40})`} d="M -14 -8 L 12 -12 L 8 14 Z" fill="#C93030" stroke="#111" strokeWidth={5} opacity={1 - estoura} /> }) : null}
            </g>
          </Desenho>
          <Texto x={1440} y={512} tam={64} o={med}>{quebra(campos.medidor)}</Texto>
        </>
      ) : null}
    </Pagina>
  )
}
