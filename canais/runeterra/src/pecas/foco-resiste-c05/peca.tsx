import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, OSSO, Olhos, Pagina, Quadro, Texto, borrao, cam, caminho, mix, num, pag, quica, rnd, tempos, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'
import { Filhote } from '../ninhada-abriga-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Foco de resistência',
  descricao: 'Página branca com o quadro no meio: um bando de olhos e dentes devora a página pelas bordas, a mordidas, até sobrar só um círculo em volta dele; então o quadro incha, empurra a escuridão de volta e a legenda fecha a frase, com os filhotes espiando por trás. Para quem resiste cercado.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), tempoBando: num('Os olhos do bando surgem em (s)', 0.94), temposMordidas: txt('Mordidas na página em (s)', '1.54 1.92 2.2'), tempoResiste: num('O quadro empurra de volta em (s)', 3.88),
    palavra1: txt('Legenda: primeira palavra'), tempoPalavra1: num('Primeira palavra e filhotes em (s)', 5.06), palavra2: txt('Legenda: segunda palavra'), tempoPalavra2: num('Segunda palavra e último empurrão em (s)', 5.32),
  },
}

const CX = 960, CY = 540, DENTES = 30

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ms = tempos(campos.temposMordidas ?? '1.54 1.92 2.2'), tr = campos.tempoResiste ?? 3.88, t2 = campos.tempoPalavra2 ?? 5.32
  const entra = P(0, 0.5, quica), chega = P(campos.tempoBando, 0.5, quica)
  const morde = ms.reduce((s, t) => s + P(t, 0.24, quica), 0) / Math.max(1, ms.length), r1 = P(tr, 0.5, quica), r2 = P(t2, 0.5, quica)
  // Tamanho do círculo de página que ainda não foi comido.
  const ronda = Math.sin(T * 6) * 9
  const rx = mix(mix(mix(mix(1500, 1090, chega), 650, morde), 900, r1), 1230, r2) + ronda
  const ry = mix(mix(mix(mix(980, 690, chega), 430, morde), 590, r1), 790, r2) + ronda * 0.7
  const n1 = P(campos.tempoPalavra1, 0.35, quica), n2 = P(t2, 0.35, quica)
  const treme = ms.reduce((s, t) => s + abalo(t, 8), 0) + abalo(t2, 16) + Math.sin(T * 48) * 3 * P(tr - 0.6, 0.6) * (1 - P(tr, 0.1))
  return (
    <Pagina campos={{}} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0 }}><Pagina campos={campos} identidade={identidade} T={T}>{null}</Pagina></div>
      <Desenho>
        {Array.from({ length: DENTES }, (_, i) => {
          const g = (i / DENTES) * Math.PI * 2 + Math.sin(T * 1.3) * 0.02, m = 0.075, ponta = 62 + rnd(i) * 46
          const p = (k: number, fora: number) => `${(CX + Math.cos(k) * (rx + fora)).toFixed(1)} ${(CY + Math.sin(k) * (ry + fora)).toFixed(1)}`
          return <path key={i} d={`M ${p(g - m, 60)} L ${p(g + (rnd(i + 9) - 0.5) * 0.05, -ponta * Math.min(1, chega))} L ${p(g + m, 60)} Z`} fill={OSSO} stroke="#111" strokeWidth={8} strokeLinejoin="round" />
        })}
        <path fillRule="evenodd" d={`M -300 -300 H 2220 V 1380 H -300 Z ${caminho(borrao(CX, CY, rx, ry, 21, 0.07, 44, T))}`} fill={ABISMO} stroke="#111" strokeWidth={12} strokeLinejoin="round" />
        {[-152, -28, 152, 28, 180, 0].map((g, i) => {
          const k = (g * Math.PI) / 180
          return <Olhos key={g} x={CX + Math.cos(k) * (rx + 150)} y={CY + Math.sin(k) * (ry + 105)} s={1 + rnd(i) * 0.6} q={P((campos.tempoBando ?? 0.94) + i * 0.06, 0.25) * (1 - 0.6 * r1 * (1 - P(tr + 0.6, 0.4))) * (Math.sin(T * 2.1 + i * 2) > 0.97 ? 0.3 : 1)} />
        })}
        {/* Filhotes que espiam por trás do quadro. */}
        {[[610, 1], [1310, -1]].map(([x, v], i) => <Filhote key={x} x={x - v * 90 * n1} y={705} s={1.15} T={T} i={i} vira={-v} q={Math.min(1, n1)} />)}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={590} y={215} w={740} h={500} transform={`translate(${treme}px, ${(1 - entra) * 1000}px) rotate(${Math.sin(T * 1.8) * 0.9}deg) scale(${(1 - 0.07 * Math.min(1, morde) * (1 - r1)) * (1 + 0.07 * r1 + 0.05 * r2)})`} />
      <Texto x={795} y={860} tam={136} o={n1} dy={(1 - n1) * 60} giro={-2}>{campos.palavra1}</Texto>
      <Texto x={1115} y={860} tam={136} o={n2} esc={mix(1.6, 1, n2)} giro={-2 + abalo(t2, 5)}>{campos.palavra2}</Texto>
    </Pagina>
  )
}
