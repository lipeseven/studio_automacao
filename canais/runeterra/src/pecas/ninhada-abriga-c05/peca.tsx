import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AREIA, Desenho, Olhos, Pagina, Quadro, ROXO, Texto, Toca, cam, limita, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'
import { Filhote } from './base'

export const meta: MetaDaPeca = {
  nome: 'Mãe que abriga a ninhada',
  descricao: 'Página branca: filhotes saltam de tocas aos pés do quadro da mãe; uma massa escura com olhos invade pela direita, varre a palavra da página, e o quadro corre para a frente e a segura enquanto os filhotes se escondem atrás. Para quem protege os seus de uma influência.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), palavra: txt('Palavra'), tempoPalavra: num('Palavra em (s)', 2.58), tempoProtege: num('A mãe se põe em guarda em (s)', 3.22), tempoNinhada: num('Os filhotes saltam em (s)', 3.84),
    tempoInvade: num('A massa escura invade em (s)', 4.38), rotulo: txt('Nome de quem invade'), tempoRotulo: num('Nome e olhos em (s)', 5.28),
  },
}

const CHAO = 905, LUGARES = [330, 540, 750, 960], ESCONDE = [120, 235, 350, 465]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoProtege ?? 3.22, tn = campos.tempoNinhada ?? 3.84, ti = campos.tempoInvade ?? 4.38
  const entra = P(0, 0.55, quica), pal = P(campos.tempoPalavra, 0.4, quica), guarda = P(tg, 0.4, quica), corre = P(ti + 0.05, 0.5, quica), foge = P(ti + 0.1, 0.65, suave)
  const invade = P(ti, 0.65, suave), rot = P(campos.tempoRotulo, 0.35, quica), varre = P(ti + 0.1, 0.8, suave), bate = ti + 0.5
  const pulo = Math.max(0, Math.sin(limita((T - tg) / 0.4) * Math.PI)) * 60
  const qx = mix(270, 560, corre), recuo = T > bate ? Math.max(0, Math.sin((T - bate) * 5)) * 12 : 0
  // Borda da massa: ondula e se achata contra o quadro.
  const margem = Array.from({ length: 23 }, (_, i) => {
    const y = -40 + i * 53, contra = y > 230 && y < 800 ? 1 : 0
    return [mix(2100, contra ? 1352 - recuo : 1320 - Math.sin(i * 1.3 + T * 4) * 42 + (rnd(i) - 0.5) * 40, invade), y]
  })
  const massa = `M 2100 -60 L ${margem.map(([x, y]) => `${x.toFixed(1)} ${y}`).join(' L ')} L 2100 1160 Z`
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Texto x={1470} y={470} tam={190} o={pal * (1 - varre)} esc={mix(1.5, 1, pal)} dx={varre * 420} giro={-4 + varre * 16}>{campos.palavra}</Texto>
      <Desenho>
        <path d={`M -40 ${CHAO - 34} Q 420 ${CHAO - 62} 960 ${CHAO - 34} T 1980 ${CHAO - 40} L 1980 1140 L -40 1140 Z`} fill={AREIA} stroke="#111" strokeWidth={8} transform={`translate(0 ${(1 - entra) * 260})`} />
        {LUGARES.map((x, i) => <Toca key={x} x={x} y={CHAO + 60} r={78} s={i * 6 + 2} achata={0.34} q={P(tn - 0.25 + i * 0.07, 0.3, quica)} />)}
        <path d={massa} fill={ABISMO} stroke="#111" strokeWidth={14} strokeLinejoin="round" />
        {/* Correntes dentro da massa, sempre empurrando para a esquerda. */}
        {[0, 1, 2, 3].map((i) => { const u = (T * 0.55 + i / 4) % 1, y = 180 + i * 250; return <path key={i} d={`M ${2000 - u * 420} ${y} q -60 -50 -120 0 q -60 50 -120 0`} fill="none" stroke={ROXO} strokeWidth={13} strokeLinecap="round" opacity={Math.sin(u * Math.PI) * invade * 0.8} /> })}
        <Olhos x={1650} y={560} s={2.3} q={rot * (Math.sin(T * 2.3) > 0.985 ? 0.3 : 1)} />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={qx} y={245} w={780} h={560} origem="50% 100%" transform={`translate(${abalo(bate, 16) - recuo}px, ${(1 - entra) * -900 - pulo}px) rotate(${Math.sin(corre * Math.PI) * 7 + (T > bate ? 1.5 : 0) * corre}deg) scale(${1 + guarda * 0.04})`} />
      <Desenho>
        {LUGARES.map((x, i) => {
          const n = P(tn + i * 0.07, 0.42, quica), alto = Math.max(0, Math.sin(limita((T - tn - i * 0.07) / 0.45) * Math.PI)) * 95
          return <Filhote key={x} x={mix(x, ESCONDE[i], foge)} y={CHAO + 66 - alto + (i % 2) * 22 * foge} s={1.05} T={T} i={i} q={n} vira={foge > 0 && foge < 0.85 ? -1 : 1} corre={foge > 0 && foge < 1 ? 1 : 0.25} />
        })}
      </Desenho>
      <Texto x={1650} y={340} tam={86} claro o={rot} esc={mix(1.4, 1, rot)}>{campos.rotulo}</Texto>
    </Pagina>
  )
}
