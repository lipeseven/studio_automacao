import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Coroa, Desenho, img, num, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'O rei que era a lei',
  descricao: 'Um livro aberto conta a história: um rei sobe num pedestal com uma palavra gravada, aponta, e um alçapão engole os idosos à frente dele. Para tiranos de contos.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoRei: num('O rei surge em (s)', 2.3), palavra: txt('Palavra do pedestal'), tempoPalavra: num('O pedestal cresce em (s)', 3.6), tempoAponta: num('O rei aponta em (s)', 4.5), tempoCaem: num('Os idosos caem em (s)', 5.4) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPalavra ?? 3.6, tq = campos.tempoCaem ?? 5.4
  const abre = P(0, 0.6, quica), rei = P(campos.tempoRei, 0.5, quica), ped = P(tp - 0.2, 0.6, quica), aponta = P(campos.tempoAponta, 0.3, quica), abismo = P(tq - 0.12, 0.25, cai)
  const topo = 1000 - ped * 330
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {/* Livro: a arte fica na página da esquerda e a história acontece ao lado. */}
        <g transform={`translate(0 ${(1 - abre) * 900})`}><path d="M 200 178 Q 520 128 850 178 L 850 716 Q 520 664 200 716 Z" fill="#8A5A2C" stroke="#111" strokeWidth={9} strokeLinejoin="round" /></g>
        <path d={`M 90 1010 L ${280 - 0} 1010 M ${880} 1010 L 1850 1010`} stroke="#111" strokeWidth={11} strokeLinecap="round" />
        {[-1, 1].map((m) => <path key={m} d={`M 0 0 L ${m * -300} 0`} transform={`translate(${580 + m * 300} 1010) rotate(${m * -abismo * 84})`} stroke="#111" strokeWidth={15} strokeLinecap="round" />)}
        {[360, 510, 660, 800].map((x, i) => {
          const s = P(0.5 + i * 0.12, 0.45, quica), q = Math.max(0, T - tq - i * 0.06)
          return <Boneco key={x} x={x + q * 14 * (i % 2 ? 1 : -1)} y={1004 + (1 - s) * 400 + 1500 * q * q} s={1.05} cor="#77798C" giro={8 + Math.sin(T * 2 + i) * 2 + q * (i % 2 ? 160 : -140) + aponta * -5} pose={q > 0 ? 'bracos' : 'pe'}><path d="M -24 -186 Q 0 -214 24 -186 L 20 -176 L -20 -176 Z M -12 -158 L 0 -118 L 12 -158 Z" fill="#fff" stroke="#111" strokeWidth={4} /><path d="M 48 0 L 44 -96 Q 40 -116 24 -104" fill="none" stroke="#7A5230" strokeWidth={9} strokeLinecap="round" opacity={q > 0 ? 0 : 1} /></Boneco>
        })}
        <g transform={`translate(${abalo(tp + 0.2, 7)} 0)`}>
          {ped > 0 ? <path d={`M 1180 ${topo} L 1660 ${topo} L 1710 1010 L 1130 1010 Z`} fill="#C9CCD4" stroke="#111" strokeWidth={9} strokeLinejoin="round" /> : null}
          <Boneco x={1420} y={topo + 4 + (1 - rei) * 900} s={1.95} cor="#6B1F2E" giro={-aponta * 4 + Math.sin(T * 2) * 0.8}>
            <Coroa /><path d="M -26 -114 L -62 2 L -34 6 L -10 -124 Z M 26 -114 L 62 2 L 34 6 L 10 -124 Z" fill="#F3F0E6" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
            <path d="M -22 -112 L -122 -92" stroke="#6B1F2E" strokeWidth={17} strokeLinecap="round" opacity={aponta > 0.3 ? 1 : 0} /><path d="M -122 -92 L -146 -87" stroke="#111" strokeWidth={9} strokeLinecap="round" opacity={aponta > 0.3 ? 1 : 0} />
          </Boneco>
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={230} y={196} w={590} h={480} transform={`translateY(${(1 - abre) * 900}px)`} />
      <Texto x={1420} y={topo + 175} tam={190} o={ped}>{campos.palavra}</Texto>
    </Pagina>
  )
}
