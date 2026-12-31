import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, num, pag, Pagina, Quadro, quica, rnd, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { APOIO, Coracao } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'O que estava na frente',
  descricao: 'Neve cai e se junta no quadro, um cordão de lanternas balança no alto; o quadro se curva num pedido de desculpas e, ao lado, uma placa que cobria a outra é passada para trás, deixando a que importa na frente. Para prioridades corrigidas.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), tempoLanternas: num('As lanternas acendem em (s)', 0.8), tempoCurva: num('O quadro se curva em (s)', 2.8),
    frente: txt('Placa que estava na frente'), tempoFrente: num('As placas chegam em (s)', 3.8), tras: txt('Placa que vai para a frente'), tempoTroca: num('As placas trocam em (s)', 5.3),
  },
}

const CORES = ['#FFD84F', '#F47FB2', '#6FD0F2', '#C59BF5', '#8FE08A']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCurva ?? 2.8, tf = campos.tempoFrente ?? 3.8, tt = campos.tempoTroca ?? 5.3, tl = campos.tempoLanternas ?? 0.8
  const chega = P(0, 0.55, quica), curva = P(tc, 0.5, suave) * (1 - P(tc + 1.1, 0.6, suave) * 0.6), placas = P(tf, 0.5, quica), troca = P(tt, 0.55, suave), arco = Math.sin(troca * Math.PI)
  const neve = Math.min(1, T / 5)
  const placa = (t: string, x: number, y: number, giro: number, cor: string, claro: boolean) => (
    <div key={t} style={{ position: 'absolute', left: x - 320, top: y - 110, width: 640, height: 220, transform: `translateX(${(1 - placas) * 1100}px) rotate(${giro}deg)` }}>
      <div style={{ position: 'absolute', inset: 0, boxSizing: 'border-box', background: cor, border: '8px solid #111', borderRadius: 26 }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 122, lineHeight: 1.2, fontWeight: 700, color: claro ? '#fff' : '#111' }}>{t}</div>
    </div>
  )
  const dever = placa(campos.frente ?? '', 1370 - arco * 150 + troca * 90, 600 - troca * 120 + arco * 60, -3 + troca * 8, identidade.paleta.apoio ?? APOIO, true)
  const amizade = placa(campos.tras ?? '', 1460 + arco * 190 - troca * 90, 480 + troca * 170 - arco * 60, 5 - troca * 7, '#FFE3EF', false)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d={`M 1080 ${190 + Math.sin(T * 1.6) * 6} Q 1470 ${330 + Math.sin(T * 1.6) * 14} 1930 170`} fill="none" stroke="#111" strokeWidth={7} opacity={P(0, 0.4)} />
        {[0, 1, 2, 3, 4].map((i) => { const u = 0.08 + i * 0.2, x = (1 - u) ** 2 * 1080 + 2 * (1 - u) * u * 1470 + u * u * 1930, y = (1 - u) ** 2 * 190 + 2 * (1 - u) * u * 330 + u * u * 170, l = P(tl + i * 0.1, 0.3, quica); return <g key={i} transform={`translate(${x} ${y + Math.sin(T * 1.6) * 8}) rotate(${Math.sin(T * 2 + i) * 9})`} opacity={P(0, 0.4)}><circle cy={46} r={62 * l} fill={CORES[i]} opacity={0.28} /><path d="M 0 0 V 16" stroke="#111" strokeWidth={6} /><path d="M -24 18 H 24 L 32 46 L 24 76 H -24 L -32 46 Z" fill="#E9E7EE" stroke="#111" strokeWidth={6} strokeLinejoin="round" /><path d="M -24 18 H 24 L 32 46 L 24 76 H -24 L -32 46 Z" fill={CORES[i]} stroke="#111" strokeWidth={6} strokeLinejoin="round" opacity={Math.min(1, l)} /></g> })}
      </Desenho>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '560px 940px', transform: `translateX(${(1 - chega) * -1100}px) rotate(${curva * 7}deg) scale(1, ${1 - curva * 0.035})` }}>
        <Quadro src={campos.imagem} a={a} x={160} y={235} w={800} h={690} />
        <Desenho><path d={`M 150 243 Q 210 ${235 - neve * 52} 330 ${232 - neve * 30} Q 470 ${225 - neve * 66} 610 ${232 - neve * 34} Q 760 ${228 - neve * 58} 860 ${234 - neve * 24} Q 940 ${230 - neve * 34} 972 243 Q 560 ${250 + neve * 22} 150 243 Z`} fill="#F4F9FF" stroke="#111" strokeWidth={6} strokeLinejoin="round" /></Desenho>
      </div>
      {placas > 0 ? (troca < 0.5 ? [amizade, dever] : [dever, amizade]) : null}
      <Desenho>
        {troca >= 1 ? <g transform={`translate(1690 565) rotate(12) scale(${P(tt + 0.55, 0.3, quica) * 1.1})`}><Coracao /></g> : null}
        {Array.from({ length: 48 }, (_, i) => { const v = 90 + rnd(i) * 130, y = (rnd(i + 60) * 1160 + T * v) % 1160 - 40; return <circle key={i} cx={rnd(i + 120) * 1920 + Math.sin(T * 1.3 + i) * 30} cy={y} r={5 + rnd(i + 7) * 9} fill="#EAF4FF" stroke="#8FB4D9" strokeWidth={3} /> })}
      </Desenho>
      <Texto x={0} y={0} tam={10} o={0} />
    </Pagina>
  )
}
