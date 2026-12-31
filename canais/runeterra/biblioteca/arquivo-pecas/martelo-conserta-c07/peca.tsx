import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, cai, Desenho, Estrela, num, pag, Pagina, quica, Quadro, rnd, suave, Traco, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Martelo que conserta',
  descricao: 'Ao lado do quadro, um martelo bate numa lâmina torta sobre a bigorna: a primeira pancada assusta, as seguintes endireitam até ela brilhar. Para castigos que consertam.',
  motor: 'remotion',
  campos: { ...pag, ...arte, temposBatidas: txt('Instantes das batidas (s, separados por espaço)', '0.96 2.12 2.62'), tempoBrilha: num('A lâmina brilha em (s)', 3) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = String(campos.temposBatidas ?? '').split(/\s+/).filter(Boolean).map(Number), n = Math.max(1, ts.length)
  const entra = P(0, 0.45, quica), reto = ts.reduce((s, t) => s + P(t, 0.18, quica), 0) / n, brilha = P(campos.tempoBrilha, 0.4, quica), pancada = ts.reduce((s, t) => s + abalo(t, 9), 0)
  // Sobe devagar antes de cada batida e desce de uma vez.
  const ergue = ts.reduce((m, t) => Math.max(m, T < t ? P(t - 0.42, 0.28, suave) * (1 - P(t - 0.1, 0.1, cai)) : 0), 0), some = P((ts[n - 1] ?? 2.6) + 0.15, 0.4, cai)
  const torto = 1 - reto, d = `M 1130 ${742 + torto * 20} Q 1290 ${742 - torto * 210} 1420 ${742 + torto * 6} T 1770 ${742 - torto * 150}`
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[1010, 1030]} ate={[1880, 1026]} q={entra} s={4} />
        <g transform={`translate(0 ${(1 - entra) * 420 + Math.abs(pancada) * 0.5})`}>
          <path d="M 1120 770 L 1700 764 Q 1690 830 1560 846 L 1540 930 L 1640 1026 L 1220 1028 L 1310 932 L 1296 850 Q 1160 846 1120 770 Z" fill="#596070" stroke="#111" strokeWidth={11} strokeLinejoin="round" />
          <path d={d} stroke="#111" strokeWidth={62} fill="none" strokeLinecap="round" /><path d={d} stroke={torto > 0.6 ? '#C98A6A' : '#DDE4EE'} strokeWidth={42} fill="none" strokeLinecap="round" /><path d={d} stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.5 + brilha * 0.5} transform="translate(0 -9)" />
          <path d="M 1100 700 L 1138 700 L 1140 790 L 1102 792 Z M 1010 726 L 1102 726 L 1102 764 L 1010 766 Z" fill="#6A28B0" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
        </g>
        <g transform={`translate(${1810 + some * 420} ${490 - some * 300}) rotate(${-14 + ergue * 66 + some * 40})`} opacity={entra}>
          <path d="M 0 0 L -330 20" stroke="#111" strokeWidth={46} strokeLinecap="round" /><path d="M 0 0 L -330 20" stroke="#8A5A3A" strokeWidth={28} strokeLinecap="round" />
          <path d="M -400 -90 L -292 -96 L -284 134 L -394 138 Z" fill="#7A35BF" stroke="#111" strokeWidth={11} strokeLinejoin="round" />
        </g>
        {ts.map((t0, i) => { const t = T - t0; return t > 0 && t < 0.6 ? Array.from({ length: 12 }, (_, j) => { const an = -Math.PI * (0.08 + 0.84 * rnd(j + i * 12)), v = 500 + rnd(j + 3) * 500, px = 1450 + Math.cos(an) * v * t, py = 720 + Math.sin(an) * v * t + t * t * 900; return <path key={`${i}${j}`} d={`M ${px} ${py} l ${Math.cos(an) * 34} ${Math.sin(an) * 34}`} stroke={j % 2 ? '#F0A020' : '#7A35BF'} strokeWidth={12 * (1 - t / 0.6)} strokeLinecap="round" /> }) : null })}
        {brilha > 0 ? [[1240, 640, 1.2], [1500, 580, 1.7], [1700, 660, 1]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y + Math.sin(T * 5 + i) * 10}) rotate(${T * 50 + i * 30}) scale(${s * P((campos.tempoBrilha ?? 3) + i * 0.08, 0.35, quica)})`}><Estrela /></g>) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={110} y={180} w={830} h={840} transform={`translate(${(1 - entra) * -1000 + pancada * 0.6}px, ${pancada * 0.4}px) rotate(${Math.sin(T * 1.3) * 0.7}deg)`} />
    </Pagina>
  )
}
