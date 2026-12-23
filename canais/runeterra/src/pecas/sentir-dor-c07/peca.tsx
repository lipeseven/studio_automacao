import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Chama, Clerigo, Corrente, Desenho, num, pag, Pagina, quica, Quadro, rnd, suave, Texto, Traco, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Sentir a própria dor',
  descricao: 'Um clérigo hesita entre duas placas com motivos; correntes saem do quadro, o prendem em fogo violeta e palavras pesadas caem sobre ele até ele ajoelhar. Para castigos que fazem sentir o que se causou.',
  motor: 'remotion',
  campos: {
    ...pag, ...arte, motivo1: txt('Motivo 1 (use \\n)'), tempoMotivo1: num('Motivo 1 em (s)', 1.36), motivo2: txt('Motivo 2 (use \\n)'), tempoMotivo2: num('Motivo 2 em (s)', 2.98),
    tempoPrende: num('As correntes prendem em (s)', 4.24), tempoFogo: num('O fogo sobe em (s)', 5.14), peso1: txt('Palavra pesada 1'), tempoPeso1: num('Palavra 1 cai em (s)', 7.66), peso2: txt('Palavra pesada 2'), tempoPeso2: num('Palavra 2 cai em (s)', 8.42),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const t1 = campos.tempoMotivo1 ?? 1.36, t2 = campos.tempoMotivo2 ?? 2.98, tp = campos.tempoPrende ?? 4.24, p1 = campos.tempoPeso1 ?? 7.66, p2 = campos.tempoPeso2 ?? 8.42
  const entra = P(0, 0.5, quica), m1 = P(t1, 0.45, quica), m2 = P(t2, 0.45, quica), sai = P(tp - 0.35, 0.8, suave), prende = P(tp, 0.4), fogo = P(campos.tempoFogo, 0.8), d1 = P(p1 - 0.25, 0.3, cai), d2 = P(p2 - 0.25, 0.3, cai), peso = P(p1, 0.35, quica) * 0.5 + P(p2, 0.35, quica) * 0.5
  const olha = m1 * -9 + m2 * 18, x = 580 + abalo(tp + 0.3, 12) + abalo(p1, 8) + abalo(p2, 10), treme = Math.sin(T * 30) * 3 * fogo
  const placa = (px: number, q: number, texto: string, giro: number) => q > 0 ? (
    <g transform={`translate(${px} ${1026 + (1 - q) * 500 + sai * 700}) rotate(${giro + Math.sin(T * 2 + px) * 1.2 + sai * giro * 5})`}><path d="M 0 0 L 2 -420" stroke="#111" strokeWidth={34} strokeLinecap="round" /><path d="M 0 0 L 2 -420" stroke="#8A5A3A" strokeWidth={20} strokeLinecap="round" /><path d="M -205 -630 L 200 -640 L 208 -400 L -200 -392 Z" fill="#F1E7D3" stroke="#111" strokeWidth={10} strokeLinejoin="round" /><text textAnchor="middle" fontSize={68} fontWeight={700} fill="#111">{String(texto ?? '').split('\n').map((l, i, ls) => <tspan key={i} x={2} y={-516 + (i - (ls.length - 1) / 2) * 80 + 24}>{l}</tspan>)}</text></g>
  ) : null
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[40, 1030]} ate={[1160, 1026]} q={entra} s={3} />
        {placa(260, m1, campos.motivo1, -3)}{placa(900, m2, campos.motivo2, 3)}
        {fogo > 0 ? Array.from({ length: 7 }, (_, i) => <Chama key={i} x={x - 210 + i * 70} y={1024} s={fogo * (1.3 + rnd(i) * 1.1)} T={T} i={i} roxa />) : null}
        <g transform={`translate(${x + treme} ${1026 + (1 - entra) * 460})`}>
          {peso > 0.3
            ? <Boneco x={0} y={0} s={1.65} cor="#33424F" pose="joelho" giro={peso * 7} />
            : <Boneco x={0} y={0} s={1.5} cor="#33424F" giro={olha * (1 - prende)}><Clerigo /></Boneco>}
        </g>
        {prende > 0 ? [[430, -230, 0], [640, -130, 1], [850, -60, 2]].map(([y0, dy, i]) => <Corrente key={i} de={[1190, y0]} ate={[x - 70 + i * 24, 1026 + dy * (1 - peso * 0.35)]} q={P(tp + i * 0.1, 0.35)} arco={prende > 0.9 ? 12 : 70} s={1.15} />) : null}
        {fogo > 0 ? Array.from({ length: 4 }, (_, i) => <Chama key={i} x={x - 130 + i * 88} y={1040} s={fogo * (0.7 + rnd(i + 4) * 0.5)} T={T} i={i + 8} roxa />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1180} y={150} w={630} h={870} transform={`translateX(${(1 - entra) * 760 - prende * 14 + abalo(tp, 8)}px) rotate(${prende * -1.6}deg)`} filtro={`brightness(${1 + fogo * 0.15})`} />
      <Texto x={x + 10} y={-100 + d1 * 760 + P(p2, 0.3, quica) * 30} tam={140} claro o={d1} giro={-3 + abalo(p1, 3)}>{campos.peso1}</Texto>
      <Texto x={x + 30} y={-160 + d2 * 690 + abalo(p2, 6)} tam={140} claro o={d2} giro={4 + abalo(p2, 3)}>{campos.peso2}</Texto>
    </Pagina>
  )
}
