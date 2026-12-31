import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Pagina, Quadro, Risca, Texto, cai, cam, num, pag, quica, rnd, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Etiqueta que não cola',
  descricao: 'Página branca: ao lado do quadro do personagem, um papel com o nome da fonte se escreve; uma etiqueta bate no quadro e, no mesmo instante, ele se sacode e ela descola e cai.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    fonte: txt('Nome da fonte'), tempoFonte: num('O papel entra em (s)', 2),
    etiqueta: txt('Palavra da etiqueta'), tempoCola: num('A etiqueta bate em (s)', 4.4), tempoSolta: num('A etiqueta descola em (s)', 4.8),
  },
}

const linhaTorta = (x: number, y: number, w: number, s: number) => {
  let d = `M ${x} ${y}`
  for (let i = 1; i <= 24; i++) d += ` L ${x + (w * i) / 24} ${y + Math.sin(i * 1.9 + s) * 9 + (rnd(s * 9 + i) - 0.5) * 10}`
  return d
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tf = campos.tempoFonte ?? 2, tc = campos.tempoCola ?? 4.4, ts = campos.tempoSolta ?? 4.8
  const entra = P(0, 0.5, quica), papel = P(tf, 0.5, quica), bate = P(tc, 0.16, cai), cai1 = P(ts, 0.7, cai), k = Math.max(0, T - ts)
  const nao = k > 0 ? Math.sin(k * 30) * 34 * Math.exp(-k * 4.5) : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 1190, top: 190, width: 590, height: 740, transform: `translateX(${(1 - papel) * 900}px) rotate(${3 + (1 - papel) * 9 + Math.sin(T * 1.5) * 0.5}deg)` }}>
        <svg width={590} height={740} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d="M 6 8 L 582 0 L 588 640 L 500 738 L 0 732 Z" fill="#F7F0DC" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          <path d="M 588 640 L 494 646 L 500 738 Z" fill="#DCCFA8" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
          {Array.from({ length: 7 }, (_, i) => <Risca key={i} d={linhaTorta(60, 240 + i * 66, i === 6 ? 280 : 440 + rnd(i) * 30, i + 1)} q={P(tf + 0.35 + i * 0.27, 0.32, (t) => t)} cor="#5D5646" w={9} />)}
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 60, textAlign: 'center', fontSize: 78, lineHeight: 1.25, fontWeight: 700, color: '#111', whiteSpace: 'nowrap' }}>{campos.fonte}</div>
      </div>
      <Quadro src={campos.imagem} a={a} x={170} y={170} w={940} h={770} origem="50% 90%" transform={`translate(${(1 - entra) * -1300 + nao + abalo(tc, 12)}px, 0) rotate(${(1 - entra) * -6 + nao * 0.12 - 0.8 + Math.sin(T * 1.7) * 0.5}deg)`} />
      {bate > 0 ? (
        <div style={{ position: 'absolute', left: 330, top: 700, width: 620, height: 170, opacity: Math.min(1, bate * 3), transformOrigin: '4% 8%', transform: `translate(${nao * (1 - cai1) - cai1 * 60}px, ${cai1 * 620}px) rotate(${-6 + cai1 * 58}deg) scale(${1 + (1 - bate) * 0.9})` }}>
          <svg width={620} height={170} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d="M 8 6 L 612 0 L 604 84 L 616 164 L 0 168 L 12 90 Z" fill="#fff" stroke="#111" strokeWidth={9} strokeLinejoin="round" /></svg>
          <Texto x={310} y={84} tam={112}>{campos.etiqueta}</Texto>
        </div>
      ) : null}
    </Pagina>
  )
}
