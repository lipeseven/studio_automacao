import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, AREIA_ESCURA, Boneco, Desenho, Pagina, Sol, Texto, limita, mix, num, pag, quica, suave, txt, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Sede até o rio',
  descricao: 'A página entra deslizando por cima da cena anterior (use na camada 1): sob um sol enorme, alguém caminha cambaleando pela areia, vira o cantil e só cai uma gota; no fim alcança a água, que ganha nome, e se ajoelha. Para travessias no limite das forças.',
  motor: 'remotion',
  campos: {
    ...pag, corRoupa: { tipo: 'cor', rotulo: 'Cor da roupa', padrao: '#7A2E22' },
    tempoTropeca: num('Tropeça em (s)', 1.02), tempoCantil: num('Vira o cantil em (s)', 1.62), tempoAgua: num('Chega à água em (s)', 2.6), lugar: txt('Nome da água'), tempoLugar: num('Nome da água em (s)', 2.8),
  },
}

const CHAO = 850

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const tt = campos.tempoTropeca ?? 1.02, tc = campos.tempoCantil ?? 1.62, ta = campos.tempoAgua ?? 2.6
  const entra = P(0, 0.5, suave), anda = limita((T - 0.1) / Math.max(0.5, ta - 0.1)), x = mix(330, 1290, anda)
  const tropeca = Math.max(0, Math.sin(limita((T - tt) / 0.5) * Math.PI)), cantil = P(tc, 0.3, quica) * (1 - P(ta - 0.25, 0.25)), gota = limita((T - tc - 0.3) / 0.4)
  const ajoelha = P(ta, 0.22), nome = P(campos.tempoLugar, 0.35, quica), roupa = campos.corRoupa ?? '#7A2E22'
  const giro = 9 + Math.sin(T * 5) * 5 + tropeca * 24
  const y = CHAO + 46 + tropeca * 12
  return (
    <AbsoluteFill style={{ transform: `translateX(${(1 - entra) * 1930}px)` }}>
      <Pagina campos={campos} identidade={identidade} T={T}>
        <Desenho>
          <g transform={`translate(1500 330) scale(${1.45 + Math.sin(T * 4) * 0.05})`}><Sol T={T} /></g>
          <path d="M -40 760 Q 300 640 720 730 T 1500 720 T 1980 700 L 1980 1140 L -40 1140 Z" fill="#F1D9AE" stroke="#111" strokeWidth={7} />
          <path d={`M -40 ${CHAO} Q 420 ${CHAO - 36} 900 ${CHAO} T 1980 ${CHAO + 4} L 1980 1140 L -40 1140 Z`} fill={AREIA} stroke="#111" strokeWidth={8} />
          {/* Calor subindo da areia. */}
          {[260, 620, 980].map((cx, i) => { const u = (T * 0.7 + i / 3) % 1; return <path key={cx} d={`M ${cx} ${690 - u * 120} q 26 -34 0 -68 q -26 -34 0 -68`} fill="none" stroke={AREIA_ESCURA} strokeWidth={9} strokeLinecap="round" opacity={Math.sin(u * Math.PI) * 0.7} /> })}
          {/* Água */}
          <path d={`M 1330 1140 Q 1350 1010 1410 960 Q 1440 912 1530 ${902 + Math.sin(T * 3) * 4} Q 1740 890 1980 900 L 1980 1140 Z`} fill="#3E9BC9" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          {[0, 1, 2].map((i) => <path key={i} d={`M ${1500 + i * 130 + Math.sin(T * 2 + i) * 18} ${930 + (i % 2) * 14} q 28 -14 56 0 q 28 14 56 0`} fill="none" stroke="#DDF3FF" strokeWidth={7} strokeLinecap="round" />)}
          {/* Pegadas tortas que ficam para trás. */}
          {Array.from({ length: 24 }, (_, i) => { const px = 250 + i * 44; return px < x - 30 ? <ellipse key={i} cx={px} cy={CHAO + 52 + (i % 2) * 16 + Math.sin(i * 1.3) * 7} rx={13} ry={6} fill={AREIA_ESCURA} /> : null })}
          {ajoelha < 1 ? (
            <Boneco x={x} y={y} s={1.3} cor={roupa} giro={giro} o={1 - ajoelha} passo={Math.sin(T * 7.5) * 19}>
              {cantil > 0 ? (
                <g transform={`translate(${mix(44, 34, cantil)} ${mix(-60, -238, cantil)}) rotate(${cantil * 160 - giro}) scale(${Math.min(1, cantil)})`} stroke="#111" strokeWidth={6} strokeLinejoin="round">
                  <path d="M -9 -38 L 9 -38 L 9 -24 Q 34 -12 30 14 Q 24 38 0 38 Q -24 38 -30 14 Q -34 -12 -9 -24 Z" fill="#A9713A" />
                </g>
              ) : null}
            </Boneco>
          ) : null}
          {gota > 0 && gota < 1 ? <path transform={`translate(${x + 92} ${mix(y - 262, y - 30, gota * gota)})`} d="M 0 -20 Q 15 2 0 12 Q -15 2 0 -20 Z" fill="#3E9BC9" stroke="#111" strokeWidth={5} /> : null}
          {ajoelha > 0 ? <Boneco x={1290} y={CHAO + 46} s={1.3} cor={roupa} pose="joelho" o={ajoelha} giro={4 + Math.sin(T * 4) * 2} /> : null}
        </Desenho>
        <Texto x={1655} y={1005} tam={88} claro o={nome} dy={(1 - nome) * 50}>{campos.lugar}</Texto>
      </Pagina>
    </AbsoluteFill>
  )
}
