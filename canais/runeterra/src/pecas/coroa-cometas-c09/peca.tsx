import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, mix, naTela, num, OURO, Risca, rnd, Tela, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Coroa que cai em cometas',
  descricao: 'Tela cheia: a coroa da arte racha e solta pedaços dourados, que descem pela tela como cometas, cada vez maiores. Para poderes e prisões que se desfazem.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura ÷ altura da arte', 2.703), coroaX: num('Coroa X (0 a 1 da arte)', 0.655), coroaY: num('Coroa Y (0 a 1 da arte)', 0.27), tempoRacha: num('Racha em (s)', 0.94), tempoPedacos: num('Pedaços caem em (s)', 2.24), tempoCometas: num('Cometas grandes em (s)', 3.82) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0)
  const [cx, cy] = naTela(a, campos.proporcao ?? 2.703)(campos.coroaX ?? 0.655, campos.coroaY ?? 0.27)
  const tr = campos.tempoRacha ?? 0.94, tp = campos.tempoPedacos ?? 2.24, tc = campos.tempoCometas ?? 3.82
  const rachas = ['M 0 -96 L 16 -50 L -10 -14 L 22 24 L 8 74', 'M 16 -50 L 66 -34 L 88 4', 'M -10 -14 L -62 -8 L -104 -44', 'M 22 24 L 78 46', 'M -62 -8 L -84 40']
  const cometa = (i: number, grande: boolean) => {
    const t0 = grande ? tc - 0.35 + (i % 7) * 0.13 : tp - 0.1 + i * 0.17, d = grande ? 0.95 : 1.35, k = (T - t0) / d
    if (k <= 0 || k >= 1.1) return null
    const ox = grande ? 700 + rnd(i) * 1500 : cx + (rnd(i) - 0.5) * 200, oy = grande ? -160 : cy + (rnd(i + 7) - 0.5) * 110, vx = -(520 + rnd(i + 3) * 620), s = grande ? 1.5 + rnd(i + 5) * 0.9 : 0.62 + rnd(i + 5) * 0.4
    const y = oy + 60 * k + 1240 * k * k, x = ox + vx * k, g = (Math.atan2(60 + 2480 * k, vx) * 180) / Math.PI, cauda = mix(30, grande ? 360 : 230, Math.min(1, k * 1.8))
    return (
      <g key={`${grande}${i}`} transform={`translate(${x} ${y}) rotate(${g}) scale(${s})`}>
        <path d={`M 0 -30 Q ${-cauda * 0.5} -22 ${-cauda} 0 Q ${-cauda * 0.5} 22 0 30 Z`} fill="#F07A14" opacity={0.65} /><path d={`M 0 -18 Q ${-cauda * 0.35} -12 ${-cauda * 0.68} 0 Q ${-cauda * 0.35} 12 0 18 Z`} fill="#FFE79A" />
        <path transform={`rotate(${T * 420 + i * 50})`} d="M -30 -16 L 2 -36 L 34 -10 L 20 28 L -20 30 Z" fill={OURO} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
      </g>
    )
  }
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tr, 14, 4) + abalo(tp, 10)} dy={abalo(tc, 16, 4)}>
      <Brilho x={cx} y={cy} r={250 + Math.sin(T * 9) * 30} o={P(0, 0.6) * (0.3 + Math.sin(T * 13) * 0.14) + P(tr, 0.2) * 0.25} />
      <Desenho>
        <g transform={`translate(${cx} ${cy}) rotate(12) scale(${a.z * 0.95})`}>{rachas.map((d, i) => <React.Fragment key={i}><Risca d={d} q={P(tr + i * 0.13, 0.22)} w={13} /><Risca d={d} q={P(tr + i * 0.13, 0.22)} cor="#FFF6D0" w={5} o={0.75 + Math.sin(T * 10 + i) * 0.25} /></React.Fragment>)}</g>
        {Array.from({ length: 13 }, (_, i) => cometa(i, false))}{Array.from({ length: 7 }, (_, i) => cometa(i, true))}
      </Desenho>
    </Tela>
  )
}
