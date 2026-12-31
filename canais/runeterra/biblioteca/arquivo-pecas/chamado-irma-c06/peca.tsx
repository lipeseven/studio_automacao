import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Cidade, contorno, Desenho, Midia, num, quica, ROXO, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Chamado que atravessa a arte',
  descricao: 'Arte de dupla em tela cheia: lanças cercam quem está de um lado, o grito dela sai em ondas e a câmera corre até a outra, que está ocupada cobrindo a cidade com uma cúpula. Para pedidos que chegam e não são atendidos.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte da dupla', padrao: '' }, ...cam(), brilho: num('Luz da arte no começo (1 = normal)', 1.7), lugar: txt('Nome do lugar'), tempoLugar: num('Nome do lugar entra em (s)', 0.6), tempoCerca: num('As lanças fecham em (s)', 3.1), grito: txt('Grito'), tempoGrito: num('O grito sai em (s)', 4.6), tempoVolta: num('A câmera corre até a outra em (s)', 5.6), tempoProtege: num('A cúpula cobre a cidade em (s)', 6.7) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCerca ?? 3.1, tg = campos.tempoGrito ?? 4.6, tv = campos.tempoVolta ?? 5.6
  const vira = P(tv, 0.9, suave), lug = P(campos.tempoLugar, 0.4, quica) * (1 - P(tc - 0.2, 0.7, suave)), gri = P(tg + 0.3, 0.35, quica), cup = P(campos.tempoProtege, 0.7, suave)
  const luz = (campos.brilho ?? 1.7) * (1 - vira) + 1.1 * vira
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(tc + 0.3, 12)}px, ${abalo(tg, 8)}px) scale(1.02)` }}>
        <Midia src={campos.imagem} a={a} filtro={`brightness(${luz})`} />
        <Desenho>
          {/* Ondas do grito: andam da esquerda para a direita e chegam fracas. */}
          {[0, 1, 2, 3, 4].map((i) => {
            const k = (T - tg - i * 0.28) / 1.9
            if (k <= 0 || k >= 1) return null
            const x = 1000 - vira * 1500 + k * 1500
            return <path key={i} d={`M ${x} ${420 - 90 - k * 210} Q ${x + 90 + k * 120} 420 ${x} ${420 + 90 + k * 210}`} fill="none" stroke="#fff" strokeWidth={20 * (1 - k) + 3} strokeLinecap="round" opacity={1 - k} />
          })}
          {/* Lanças em primeiro plano, que ficam para trás com a câmera. */}
          <g transform={`translate(${-vira * 2300} 0)`}>
            {[-20, 170, 360, 1420, 1610, 1800, 1960].map((x, i) => {
              const s = P(tc + (i % 4) * 0.08, 0.4, quica), dir = x < 960 ? 1 : -1
              return <g key={x} transform={`translate(${x - dir * (1 - s) * 420} ${1160 + (1 - s) * 620 + Math.sin(T * 5 + i) * 8}) rotate(${dir * (20 + (i % 3) * 7)})`} stroke="#111" strokeLinejoin="round"><path d="M 0 0 L 0 -560" strokeWidth={26} /><path d="M 0 0 L 0 -560" stroke="#7A5230" strokeWidth={14} /><path d="M 0 -700 L -36 -580 L 0 -548 L 36 -580 Z" fill="#D5DAE4" strokeWidth={8} /></g>
            })}
          </g>
          {vira > 0 ? <g transform={`translate(${(1 - vira) * 1900} 0)`}>
            <g transform="translate(0 545) scale(1 0.5)"><Cidade cor="#1C1830" /></g>
            <path d="M 60 1100 C 120 700 520 610 960 612 C 1400 610 1800 700 1860 1100" fill={ROXO} fillOpacity={0.3 * cup} stroke="none" />
            {cup > 0 ? <path d="M 60 1100 C 120 700 520 610 960 612 C 1400 610 1800 700 1860 1100" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - cup} fill="none" stroke="#D9A6FF" strokeWidth={15 + Math.sin(T * 7) * 3} strokeLinecap="round" /> : null}
          </g> : null}
        </Desenho>
        <Texto x={960} y={880} tam={180} o={lug} dy={(1 - P(campos.tempoLugar, 0.4, quica)) * 110} claro>{campos.lugar}</Texto>
        {gri > 0 && vira < 1 ? <div style={{ position: 'absolute', left: 1210 - vira * 1700, top: 560, fontSize: 200, fontWeight: 700, lineHeight: 1.2, color: '#fff', textShadow: contorno(11), whiteSpace: 'pre', opacity: Math.min(1, gri) * (1 - vira), transform: `translateX(-50%) scale(${0.4 + gri * 0.6}) rotate(-5deg)` }}>{campos.grito}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
