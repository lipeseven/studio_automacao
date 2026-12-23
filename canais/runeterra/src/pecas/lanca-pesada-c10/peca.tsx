import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Menina, Midia, mix, num, pag, Pagina, quica, suave, Traco, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Lança pesada demais',
  descricao: 'Arte de fundo branco solta na página, com um guerreiro de cada vez; uma lança é jogada para a menina ao lado, que se atrapalha e vai ao chão com ela. Para quem não leva jeito para a luta.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), corte: num('Divisa entre os dois guerreiros', 0.52), tempoSegundo: num('O segundo guerreiro em (s)', 1.58), tempoMenina: num('A menina aparece em (s)', 0.8), tempoJoga: num('A lança é jogada em (s)', 3.24), tempoCai: num('Ela cai em (s)', 4.14) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const c = campos.corte ?? 0.52, tj = campos.tempoJoga ?? 3.24, tc = campos.tempoCai ?? 4.14, W = 1160, H = 920
  const g1 = P(0, 0.5, quica), g2 = P(campos.tempoSegundo, 0.5, quica), men = P(campos.tempoMenina, 0.45, quica), voo = P(tj, 0.42, (t) => t), pega = tj + 0.42, cai = P(tc, 0.35, (t) => t * t), bate = tc + 0.35, rolou = P(tc, 0.75, suave)
  const segura = voo >= 1 && T < tc, bambo = segura ? Math.sin((T - pega) * 13) * 13 : 0
  const lx = voo < 1 ? mix(1270, 1640, voo) : mix(1640 + bambo * 2, 1790, rolou), ly = voo < 1 ? mix(560, 800, voo) - Math.sin(voo * Math.PI) * 260 : mix(800, 936, rolou) - Math.sin(rolou * Math.PI) * 230
  const lg = voo < 1 ? mix(20, 380, voo) : mix(20 + bambo * 1.6, 268, rolou)
  const metade = (esq: boolean, q: number, giro: number) => (
    <div style={{ position: 'absolute', left: esq ? 0 : W * c, top: 0, width: esq ? W * c : W * (1 - c), height: H, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: esq ? 0 : -W * c, top: 0, width: W, height: H, transform: `translateY(${(1 - q) * (H + 60)}px) rotate(${giro}deg)`, transformOrigin: `${esq ? 32 : 76}% 88%` }}><Midia src={campos.imagem} a={a} /></div>
    </div>
  )
  const susto = Math.sin(P(bate, 0.7) * Math.PI)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 225, top: 135, width: W, height: H, mixBlendMode: 'multiply' }}>
        {metade(true, g1, Math.sin(T * 1.3) * 0.5 - susto * 2)}{metade(false, g2, Math.sin(T * 1.1 + 1) * 0.5 - susto * 2.4 + Math.sin(P(tj - 0.15, 0.45) * Math.PI) * 4)}
      </div>
      <Desenho>
        <Traco de={[1410, 972]} ate={[1880, 968]} q={P(0.5, 0.4)} s={4} />
        <Menina x={1640 + bambo * 1.5 - cai * 60} y={964 + (1 - men) * 420 - Math.sin(P(pega, 0.2) * Math.PI) * -14 + cai * -26} s={1.35} linha="#111" giro={-bambo * 0.8 - cai * 84 + abalo(bate, 5, 6)} pose={T > pega - 0.15 ? 'bracos' : 'pe'} passo={segura ? Math.sin(T * 15) * 20 : 0} o={Math.min(1, men * 2)} />
        {T >= tj ? <g transform={`translate(${lx} ${ly}) rotate(${lg})`} strokeLinejoin="round" strokeLinecap="round"><path d="M 0 210 L 0 -190" stroke="#111" strokeWidth={22} /><path d="M 0 208 L 0 -190" stroke="#8A5A2E" strokeWidth={11} /><path d="M 0 -300 L 28 -218 L 0 -176 L -28 -218 Z" fill="#D9DEE8" stroke="#111" strokeWidth={8} /></g> : null}
        {P(bate, 0.5) > 0 && P(bate, 0.5) < 1 ? [-1, 0, 1].map((k) => { const q = P(bate, 0.5); return <path key={k} d={`M ${1540 + k * (110 + q * 90)} ${930 - (k ? 0 : 130 + q * 60)} q ${k * 26} -44 ${k ? k * 60 : 40} -10`} stroke="#111" strokeWidth={12} fill="none" strokeLinecap="round" opacity={1 - q} /> }) : null}
      </Desenho>
    </Pagina>
  )
}
