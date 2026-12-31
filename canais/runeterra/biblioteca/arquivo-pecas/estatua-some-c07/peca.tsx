import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, Brilho, C, cai, Desenho, num, OURO, pag, Pagina, quica, Quadro, rnd, Traco, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'A estátua que some',
  descricao: 'Duas estátuas aladas ladeiam o quadro; o vento dos séculos desfaz uma delas em pó, e o povo se ajoelha só para a que ficou. Para memórias que apagam alguém.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoVento: num('O vento passa em (s)', 0.56), tempoSome: num('A estátua se desfaz em (s)', 1.7), tempoPovo: num('O povo se ajoelha em (s)', 2.76) },
}

const Base = ({ x, cor }: { x: number; cor: string }) => <path d={`M ${x - 130} 1020 L ${x - 124} 900 L ${x - 96} 896 L ${x - 92} 860 L ${x + 94} 856 L ${x + 98} 894 L ${x + 126} 898 L ${x + 132} 1020 Z`} fill={cor} stroke="#111" strokeWidth={9} strokeLinejoin="round" />
export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVento ?? 0.56, ts = campos.tempoSome ?? 1.7, tp = campos.tempoPovo ?? 2.76, entra = P(0, 0.45, quica), some = P(ts, 1.1, cai), pre = P(tp, 0.5)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[50, 1024]} ate={[1870, 1020]} q={1} s={2} />
        <g transform={`translate(0 ${(1 - entra) * 600})`}>
          <Base x={330} cor="#D9D3C5" /><Boneco x={330} y={858} s={1.75} cor="#C98A1E" asas={OURO} abre={0.82 + pre * 0.12} />
          <g transform={`translate(0 ${some * 90})`} opacity={1 - some * 0.35}><Base x={1590} cor="#BDB6A8" /></g>
          {some < 1 ? <Boneco x={1590 + Math.sin(T * 30) * 5 * (some > 0 ? 1 : 0)} y={858 + some * 60} s={1.75} cor="#5A5068" asas="#8B7BA6" abre={0.82 - some * 0.4} giro={some * 12} o={1 - some} /> : null}
        </g>
        {some > 0 ? Array.from({ length: 46 }, (_, i) => { const t = T - ts - rnd(i) * 0.7; return t > 0 && t < 1.7 ? <rect key={i} x={1430 + rnd(i + 2) * 320 + t * (180 + rnd(i) * 420)} y={500 + rnd(i + 5) * 360 + t * (rnd(i + 1) * 160 - 60)} width={9 + rnd(i) * 15} height={9 + rnd(i + 3) * 13} fill={i % 3 ? '#8B7BA6' : '#5A5068'} opacity={1 - t / 1.7} /> : null }) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={640} y={150} w={640} h={800} transform={`translate(${Math.sin(T * 1.2) * 4 - pre * 30}px, ${(1 - entra) * -900}px) rotate(${-pre * 1.6}deg)`} />
      <Desenho>
        {Array.from({ length: 9 }, (_, i) => { const t = T - tv - i * 0.24, x = -300 + t * 2100, y = 240 + rnd(i) * 700; return t > 0 && t < 1.3 ? <path key={i} d={`M ${x} ${y} q 130 -34 250 4 q 90 26 116 -22 q 6 -40 -34 -32`} stroke="#8E95A3" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.75} /> : null })}
        {[[540, 1.05], [660, 0.85], [130, 0.95]].map(([x, s], i) => { const q = P(tp + i * 0.1, 0.4, quica); return q > 0 ? <g key={i} transform={`translate(${x} ${1042 + (1 - q) * 240}) scale(${x > 330 ? -1 : 1} 1)`}><Boneco x={0} y={0} s={s} pose="joelho" cor={['#4B5560', '#8A6A4A', '#6B5A48'][i]} giro={Math.sin(T * 2.5 + i) * 2} /></g> : null })}
      </Desenho>
      <Brilho x={330} y={680} r={330} o={pre * 0.35} />
    </Pagina>
  )
}
