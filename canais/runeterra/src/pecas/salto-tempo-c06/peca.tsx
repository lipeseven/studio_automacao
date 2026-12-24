import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Desenho, img, num, OURO, pag, Pagina, quica, Quadro, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Salto no tempo',
  descricao: 'Uma régua do tempo corre embaixo do quadro até uma época distante; lá, uma estrela com lança é arrancada do céu e cai atravessando a arte. Para adiantar um fato futuro.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), marco1: txt('Marco de agora'), marco2: txt('Marco do futuro'), tempoSalta: num('A régua dispara em (s)', 1.5), tempoArranca: num('A estrela é arrancada em (s)', 2.7), tempoCai: num('A estrela cai em (s)', 3.6) },
}

const LONGE = 5200

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSalta ?? 1.5, ta = campos.tempoArranca ?? 2.7, tc = campos.tempoCai ?? 3.6
  const entra = P(0, 0.45, quica), corre = P(ts, Math.max(0.5, ta - ts), suave), nasce = P(ts + 0.4, 0.5, quica), puxa = P(ta, Math.max(0.2, tc - ta), suave), q = P(tc, 0.42, cai)
  const x = 960 + corre * LONGE + T * 14, treme = Math.sin(T * 50) * 9 * puxa * (1 - q)
  const yE = 250 + puxa * 40 + q * 690
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={330} y={150} w={1260} h={630} transform={`translate(${abalo(tc + 0.4, 12)}px, ${(1 - entra) * -900}px)`} />
      <Desenho>
        <g transform={`translate(${960 - x} 0)`}>
          <path d={`M -400 930 L ${LONGE + 3000} 930`} stroke="#111" strokeWidth={13} />
          {Array.from({ length: 58 }, (_, i) => <path key={i} d={`M ${i * 150 - 540} 930 l ${(i % 3) - 1} ${i % 5 ? -30 : -62}`} stroke="#111" strokeWidth={i % 5 ? 8 : 13} strokeLinecap="round" />)}
          <circle cx={960} cy={930} r={27 * entra} fill="#fff" stroke="#111" strokeWidth={11} />
          <circle cx={960 + LONGE + 40} cy={930} r={27 * nasce} fill={OURO} stroke="#111" strokeWidth={11} />
        </g>
        {corre > 0.02 && corre < 0.98 ? [0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${(i * 430 + 5000 - T * 2600) % 1920} ${868 + (i % 3) * 58} l 210 0`} stroke="#111" strokeWidth={8} strokeLinecap="round" opacity={0.35 * Math.sin(corre * Math.PI)} />) : null}
      </Desenho>
      <Texto x={960 + 960 - x} y={1015} tam={70} o={entra}>{campos.marco1}</Texto>
      <Texto x={960 + 960 + LONGE + 40 - x} y={1015} tam={70} o={nasce}>{campos.marco2}</Texto>
      <Brilho x={1130} y={yE} r={210} o={nasce * 0.9} />
      <Desenho>
        {q > 0 ? <path d={`M 1108 ${yE - 60} L 1130 ${yE - 60 - q * 420} L 1152 ${yE - 60} Z`} fill="#FFE08A" opacity={0.8} /> : null}
        <g transform={`translate(${1130 + treme} ${yE}) rotate(${T * 12 + q * 200}) scale(${nasce})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
          <path d="M 0 -96 L 20 -28 L 88 -28 L 34 14 L 54 82 L 0 42 L -54 82 L -34 14 L -88 -28 L -20 -28 Z" fill="#FFE08A" />
          <path d="M -5 44 L -5 -36 L -19 -36 L 0 -72 L 19 -36 L 5 -36 L 5 44 Z" fill="#111" strokeWidth={2} />
        </g>
        {T > tc + 0.4 && T < tc + 1 ? Array.from({ length: 9 }, (_, i) => { const g = Math.PI + (i / 8) * Math.PI, r = 60 + (T - tc - 0.4) * 420; return <path key={i} d={`M ${1130 + Math.cos(g) * r} ${930 + Math.sin(g) * r} l ${Math.cos(g) * 50} ${Math.sin(g) * 50}`} stroke="#F2A71B" strokeWidth={13} strokeLinecap="round" opacity={1 - (T - tc - 0.4) / 0.6} /> }) : null}
      </Desenho>
    </Pagina>
  )
}
