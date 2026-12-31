import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, Lanca, mix, num, OURO, pag, Pagina, Quadro, quica, solta, suave, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Disco erguido',
  descricao: 'A arte num disco: um raio do céu o alimenta, mortais o empurram para o alto e a luz dele cai sobre duas pessoas, que crescem em guerreiros dourados. Para poder canalizado e ascensão.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoRaio: num('O raio chega em (s)', 0.6), tempoErgue: num('Mortais erguem em (s)', 3.32), tempoLuz: num('A luz desce em (s)', 4.96), tempoCresce: num('Guerreiros crescem em (s)', 6) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoRaio ?? 0.6, te = campos.tempoErgue ?? 3.32, tl = campos.tempoLuz ?? 4.96, tg = campos.tempoCresce ?? 6
  const surge = P(0, 0.6, quica), raio = P(tr, 0.45, solta), ergue = (P(te, 0.35, suave) + P(te + 0.42, 0.35, suave) + P(te + 0.84, 0.35, suave)) / 3, luz = P(tl, 0.4), cresce = P(tg, 0.6, quica)
  const cy = mix(mix(1300, 700, surge), 445, ergue) + abalo(tr + 0.35, 10), pulso = 0.5 + 0.5 * Math.sin(T * 9)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {raio > 0 ? <g>
          {[[150, 0.35], [90, 0.7], [36, 1]].map(([w, o], i) => <path key={i} d={`M 1830 -40 L ${mix(1830, 960, raio)} ${mix(-40, cy, raio)}`} stroke={i === 2 ? '#FFF6D0' : OURO} strokeWidth={w * (0.85 + pulso * 0.15)} opacity={o} strokeLinecap="round" />)}
          {[0, 1, 2, 3].map((i) => { const k = ((T - tr) * 1.5 + i / 4) % 1; return k < raio ? <circle key={i} cx={mix(1830, 960, k)} cy={mix(-40, cy, k)} r={30} fill="#fff" opacity={0.85} /> : null })}
        </g> : null}
        {Array.from({ length: 12 }, (_, i) => { const g = (i / 12) * Math.PI * 2 + T * 0.35, r = 318 + raio * (26 + pulso * 16); return <path key={i} d={`M ${960 + Math.cos(g) * 296} ${cy + Math.sin(g) * 296} L ${960 + Math.cos(g) * r} ${cy + Math.sin(g) * r}`} stroke={OURO} strokeWidth={26} strokeLinecap="round" opacity={raio} /> })}
        {luz > 0 ? [330, 1590].map((x) => <path key={x} d={`M 960 ${cy} L ${mix(960, x - 170, luz)} ${mix(cy, 1070, luz)} L ${mix(960, x + 170, luz)} ${mix(cy, 1070, luz)} Z`} fill={OURO} opacity={0.42 + pulso * 0.12} />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} redondo x={680} y={cy - 280} w={560} h={560} transform={`rotate(${Math.sin(T * 3) * (ergue > 0 && ergue < 1 ? 3 : 0.6)}deg)`} />
      <Desenho>
        {[560, 720, 880, 1040, 1200, 1360].map((x, i) => {
          const q = P(0.25 + i * 0.07, 0.45, quica), forca = ergue > 0 && ergue < 1 ? Math.sin(T * 30 + i) * 3 : 0
          return <Boneco key={i} x={x + forca} y={mix(1400, 1075, q) - Math.sin(ergue * Math.PI) * 8} s={mix(1.15, 1.5, ergue)} pose="bracos" cor={['#7A4A22', '#14121C', '#5A3A22'][i % 3]} giro={(960 - x) * 0.018} />
        })}
        {[330, 1590].map((x, i) => {
          const q = P(0.6 + i * 0.12, 0.45, quica), s = mix(1.2, 2.6, cresce), ouro = cresce > 0.02
          return (
            <Boneco key={x} x={x} y={mix(1400, 1070, q)} s={s} cor="#5A3A22">
              <g opacity={Math.min(1, Math.max(0, cresce))}>
                <path d="M -32 0 L -25 -116 Q 0 -146 25 -116 L 32 0 Z" fill="#C98A1E" stroke="#111" strokeWidth={5} />
                <path d="M -26 -160 L -34 -238 L -8 -198 L 8 -198 L 34 -238 L 26 -160 L 0 -132 Z" fill={OURO} stroke="#111" strokeWidth={5} strokeLinejoin="round" />
                <circle cx={-10} cy={-176} r={4} fill="#fff" /><circle cx={10} cy={-176} r={4} fill="#fff" />
                {ouro ? <g transform={`translate(${i ? -50 : 50} -70) scale(0.8 ${0.8 * Math.max(0.1, cresce)})`}><Lanca /></g> : null}
              </g>
            </Boneco>
          )
        })}
      </Desenho>
    </Pagina>
  )
}
