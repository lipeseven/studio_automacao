import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cai, cam, limita, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Trocadilho que cai do alto',
  descricao: 'Página branca: a câmera fecha na arte e uma palavra surge ao lado; na piada, a palavra gêmea despenca em cima dela, a empurra para baixo, e uma cabeça de alho cai sobre o quadro e se desfaz em dentes.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), palavra: txt('Primeira palavra'), tempoPalavra: num('Primeira palavra em (s)', 1.82), gemea: txt('Palavra gêmea'), tempoGemea: num('A gêmea despenca em (s)', 3.78), liga: txt('Ligação', 'e'), tempoLiga: num('Ligação em (s)', 4.34), tempoPula: num('A primeira palavra pula em (s)', 4.56),
  },
}

const DENTE = 'M 0 -52 Q 34 -18 28 22 Q 18 48 -8 44 Q -34 34 -26 0 Q -20 -30 0 -52 Z'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoGemea ?? 3.78, tu = campos.tempoPula ?? 4.56
  const entra = P(0, 0.5, quica), p = P(campos.tempoPalavra, 0.4, quica), g = P(tg - 0.12, 0.38, quica), empurra = P(tg, 0.35, quica), l = P(campos.tempoLiga, 0.25, quica)
  const pulo = T > tu ? Math.abs(Math.sin((T - tu) * 9)) * 70 * Math.exp(-(T - tu) * 4) : 0, alho = P(tg - 0.1, 0.4, cai), abre = P(tu, 0.3, suave)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={100} y={290} w={960} h={640} transform={`translate(${(1 - entra) * -1200}px, ${Math.max(0, abalo(tg + 0.28, 20))}px) rotate(${(1 - entra) * -5 + abalo(tg + 0.28, 1.6)}deg)`} />
      <Texto x={1490} y={mix(570, 830, empurra) - pulo} tam={250} o={p} esc={mix(0.4, 1, p)}>{campos.palavra}</Texto>
      <Texto x={1490} y={345} tam={250} o={P(tg - 0.12, 0.08)} dy={(1 - g) * -620} giro={abalo(tg + 0.15, 4)}>{campos.gemea}</Texto>
      <Texto x={1490} y={595} tam={150} o={l} esc={mix(2, 1, l)}>{campos.liga}</Texto>
      <Desenho>
        {alho > 0 ? (
          <g transform={`translate(580 ${mix(-240, 215, alho) + Math.max(0, abalo(tg + 0.28, 20))}) scale(${1 + abalo(tg + 0.3, 0.12)} ${1 - abalo(tg + 0.3, 0.12)})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
            <path d="M -14 -84 Q -20 -130 6 -152 L 26 -142 Q 12 -118 18 -84 Z" fill="#DCE3B8" />
            <path d="M 0 -96 Q 34 -78 78 -44 Q 128 6 88 52 Q 44 84 0 76 Q -44 84 -88 52 Q -128 6 -78 -44 Q -34 -78 0 -96 Z" fill="#FBF6EA" /><path d="M -6 -88 Q -62 -10 -36 70 M 6 -88 Q 62 -10 36 70" fill="none" stroke="#B7A6C2" strokeWidth={7} />
          </g>
        ) : null}
        {abre > 0 ? [0, 1, 2, 3].map((i) => {
          const u = limita((T - tu - i * 0.04) / 0.5), lado = i % 2 ? 1 : -1, x = 580 + lado * (110 + i * 95) * u, y = mix(230, 252, u) - Math.sin(u * Math.PI) * (90 + rnd(i) * 60)
          return u > 0 ? <path key={i} transform={`translate(${x} ${y}) rotate(${u * lado * (80 + i * 30)}) scale(0.85)`} d={DENTE} fill="#FBF6EA" stroke="#111" strokeWidth={9} strokeLinejoin="round" /> : null
        }) : null}
      </Desenho>
    </Pagina>
  )
}
