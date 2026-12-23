import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, ASA, C, Casa, Desenho, Estrela, num, OURO, pag, Pagina, quica, Quadro, suave, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Séculos de procura',
  descricao: 'O quadro caminha enquanto a paisagem corre por baixo e sol e lua giram cada vez mais rápido; à frente, um contorno tracejado com asas sempre escapa. Para buscas longas sem encontrar.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoDoi: num('O quadro se curva em (s)', 1.68), tempoAnda: num('Começa a andar em (s)', 2.38), tempoSeculos: num('O tempo dispara em (s)', 3.28), tempoSome: num('O contorno some em (s)', 4.48) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const td = campos.tempoDoi ?? 1.68, ta = campos.tempoAnda ?? 2.38, ts = campos.tempoSeculos ?? 3.28, tf = campos.tempoSome ?? 4.48
  const entra = P(0, 0.5, quica), doi = P(td, 0.4) * (1 - P(ta - 0.1, 0.4)), anda = P(ta, 0.4), foge = P(ta + 0.2, 0.6, quica), some = P(tf, 0.7, suave)
  const off = Math.max(0, T - ta) * 260 + Math.max(0, T - ts) ** 2 * 620, ceu = 0.5 + off / 620, passo = Math.abs(Math.sin(Math.max(0, T - ta) * 8)) * anda
  const volta = (x: number, v: number, larg: number) => ((((x - off * v) % larg) + larg) % larg) - 300
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {[0, 1].map((k) => { const an = ceu + k * Math.PI, x = 960 - Math.cos(an) * 960, y = 760 - Math.sin(an) * 540; return y < 900 ? <g key={k} transform={`translate(${x} ${y})`}>{k ? <path d="M 30 -78 A 84 84 0 1 0 60 62 A 66 66 0 1 1 30 -78 Z" fill="#C9D2E8" stroke="#111" strokeWidth={9} strokeLinejoin="round" /> : <circle r={76} fill={OURO} stroke="#111" strokeWidth={9} />}</g> : null })}
        {[0, 700, 1300, 1950].map((x, i) => <path key={x} transform={`translate(${volta(x, 0.45, 2600)} 940) scale(${1 + (i % 2) * 0.35})`} d="M -260 0 L -120 -220 L -70 -180 L 30 -330 L 120 -190 L 170 -220 L 300 0 Z" fill="#AEB6C8" stroke="#111" strokeWidth={8} strokeLinejoin="round" />)}
        <path d="M -20 1090 L -20 930 Q 480 906 960 928 T 1940 920 L 1940 1090 Z" fill="#CFE0B8" stroke="#111" strokeWidth={9} />
        {[100, 520, 980, 1500, 1980, 2420].map((x, i) => <g key={x} transform={`translate(${volta(x, 1, 2700)} ${985 + (i % 2) * 34})`}>{i % 3 === 1 ? <Casa x={0} y={0} s={0.8} /> : <g stroke="#111" strokeWidth={8} strokeLinejoin="round"><path d="M -12 0 L -10 -70 L 12 -70 L 14 0 Z" fill="#6B4A2C" /><path d="M -74 -56 L 0 -250 L 76 -58 Q 0 -30 -74 -56 Z" fill={i % 2 ? '#5C8A4A' : '#C98A3A'} /></g>}</g>)}
        <g transform={`translate(${1610 + some * 330} ${520 + Math.sin(T * 5) * 22 - some * 90}) rotate(${10 + Math.sin(T * 3) * 4}) scale(${1.55 * foge})`} opacity={1 - some} fill="none" stroke="#111" strokeWidth={8} strokeDasharray="20 15" strokeLinecap="round">
          <path d={ASA} transform="translate(0 60)" /><path d={ASA} transform="translate(0 60) scale(-1 1)" /><path d="M -32 110 L -25 -6 Q 0 -36 25 -6 L 32 110 Z" /><circle cy={-62} r={27} />
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={380} y={240} w={760} h={700} origem="50% 100%" transform={`translateY(${(1 - entra) * 900 - passo * 34 + doi * 14}px) rotate(${doi * -5 + anda * 3 + Math.sin(Math.max(0, T - ta) * 8) * 1.6 * anda}deg) scale(${1 - doi * 0.04})`} filtro={`saturate(${1 - doi * 0.6 - some * 0.35})`} />
      <Desenho>{T > ts ? [0, 1, 2].map((i) => { const t = (T * 1.4 + i / 3) % 1; return <g key={i} transform={`translate(${1240 + i * 60 - t * 1300} ${230 + i * 70}) scale(0.5) rotate(${T * 200})`} opacity={Math.sin(t * Math.PI) * 0.8}><Estrela cor="#C9D2E8" /></g> }) : null}</Desenho>
    </Pagina>
  )
}
