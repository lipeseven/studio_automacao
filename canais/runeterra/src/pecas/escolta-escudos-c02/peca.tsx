import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cam, num, pag, quica, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Escolta de escudos',
  descricao: 'Página branca: o quadro fica no meio e quatro escudos de óculos escuros e ponto no ouvido chegam de todos os lados e o cercam como seguranças; a frase se completa embaixo e o quadro espia por cima deles.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    frase: txt('Frase no alto'), tempoFrase: num('Frase em (s)', 1.8), tempoEscolta: num('Os escudos chegam em (s)', 3.6),
    legenda: txt('Legenda'), tempoLegenda: num('Legenda em (s)', 4.6), complemento: txt('Fim da legenda'), tempoComplemento: num('Fim da legenda em (s)', 5.6),
  },
}

// x, y finais, tamanho e de onde cada um chega.
const GUARDA = [[430, 660, 1.5, -900, 0], [1490, 660, 1.5, 900, 0], [735, 780, 1.36, -200, 800], [1185, 780, 1.36, 200, 800]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const te = campos.tempoEscolta ?? 3.6
  const entra = P(0, 0.5, quica), f = P(campos.tempoFrase, 0.4, quica), l = P(campos.tempoLegenda, 0.4, quica), c = P(campos.tempoComplemento, 0.4, quica)
  const treme = GUARDA.reduce((s, _, i) => s + abalo(te + i * 0.14 + 0.22, 9), 0), aperta = P(te + 0.2, 0.5, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Texto x={960} y={200} tam={88} o={f} dy={(1 - f) * -70}>{campos.frase}</Texto>
      <Quadro src={campos.imagem} a={a} x={540} y={275} w={840} h={560} origem="50% 100%" transform={`translate(${treme}px, ${(1 - entra) * 1100 + aperta * 16 - c * 26}px) rotate(${Math.sin(T * 2) * 0.8 + c * Math.sin(T * 9) * 0.7}deg) scale(${1 - aperta * 0.06})`} />
      <Desenho>
        {GUARDA.map(([x, y, s, dx, dy], i) => {
          const n = P(te + i * 0.14, 0.42, quica)
          if (n <= 0) return null
          const olha = Math.sin(T * 2.6 + i * 1.7) * 7
          return (
            <g key={i} transform={`translate(${x + (1 - n) * dx} ${y + (1 - n) * dy + Math.sin(T * 3 + i) * 3}) rotate(${(i % 2 ? 1 : -1) * 3 + (1 - n) * 20}) scale(${s})`} stroke="#111" strokeLinejoin="round" strokeLinecap="round">
              <path d="M 0 -112 Q 48 -82 94 -88 Q 104 40 0 122 Q -104 40 -94 -88 Q -48 -82 0 -112 Z" fill={i < 2 ? '#7E93B5' : '#94A8C8'} strokeWidth={8} />
              <path d="M 0 -88 Q 40 -64 72 -66 Q 78 26 0 92 Z" fill="#fff" opacity={0.22} stroke="none" />
              <g transform={`translate(${olha} -26)`}><path d="M -58 -14 L 58 -14 L 52 14 Q 32 26 10 12 L 0 -4 L -10 12 Q -32 26 -52 14 Z" fill="#111" strokeWidth={5} /><path d="M -44 -6 L -30 8 M 18 -6 L 32 8" stroke="#fff" strokeWidth={5} /></g>
              <path d={`M ${-22 + olha * 0.5} 36 Q ${olha * 0.5} 30 ${22 + olha * 0.5} 38`} fill="none" strokeWidth={8} />
              <path d="M 80 -30 q 12 10 0 18 q -10 8 0 16 q 10 8 -2 18" fill="none" strokeWidth={5} />
            </g>
          )
        })}
      </Desenho>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 955, textAlign: 'center', whiteSpace: 'pre', fontSize: 78, lineHeight: 1.25, fontWeight: 700, color: '#111' }}>
        <span style={{ display: 'inline-block', opacity: Math.min(1, l), transform: `translateY(${(1 - l) * 60}px)` }}>{campos.legenda}</span>
        <span style={{ display: 'inline-block', whiteSpace: 'pre', opacity: Math.min(1, c), transform: `translateY(${(1 - c) * 60}px)` }}>{campos.complemento ? ` ${campos.complemento}` : ''}</span>
      </div>
    </Pagina>
  )
}
