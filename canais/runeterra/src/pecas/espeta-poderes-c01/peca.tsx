import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Chama } from '../alinhamento-c08/base'
import { C, cam, Coroa, Desenho, Estrela, Lanca, mix, num, pag, Pagina, pousa, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Enfrenta quem vier',
  descricao: 'Uma lança salta para fora do quadro do personagem e rebate, um por um, os poderes que investem contra ele; no fim desce uma estrela coroada, cheia de si, e a lança também se levanta para ela. Para juramentos teimosos ditos com ironia.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoLanca: num('A lança salta do quadro em (s)', 1.04), tempoPoder1: num('A bola de fogo bate em (s)', 2.3), tempoPoder2: num('A espada bate em (s)', 3.3), linha1: txt('Primeira linha'), tempoLinha1: num('Primeira linha em (s)', 2.1), linha2: txt('Segunda linha'), tempoLinha2: num('A estrela desce e a linha entra em (s)', 4.12), tempoMira: num('A lança mira a estrela em (s)', 4.84) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLanca ?? 1.04, p1 = campos.tempoPoder1 ?? 2.3, p2 = campos.tempoPoder2 ?? 3.3, t2 = campos.tempoLinha2 ?? 4.12, tm = campos.tempoMira ?? 4.84
  const chega = P(0, 0.5, quica), sai = P(tl, 0.4, quica), l1 = P(campos.tempoLinha1 ?? 2.1, 0.4, quica), l2 = P(t2, 0.4, quica), estrela = P(t2 - 0.3, 0.9, pousa), mira = P(tm, 0.35, quica)
  const estocada = (t: number) => (T < t - 0.12 ? 0 : T < t ? (T - t + 0.12) / 0.12 : Math.exp(-(T - t) * 6))
  const cutuca = estocada(p1) + estocada(p2) + mira * 0.4, tranco = abalo(p1, 12) + abalo(p2, 14)
  // Vem da direita, bate na ponta da lança e é jogado para longe, girando.
  const investe = (t: number, y0: number, sobe: number) => {
    const vem = P(t - 0.5, 0.5, (q) => q * q), k = Math.max(0, T - t)
    return vem > 0 && k < 1.1 ? { x: mix(2120, 1330, vem) + k * 900, y: mix(y0, 545, vem) - k * sobe + k * k * 1500, g: k * 620 } : null
  }
  const b1 = investe(p1, 300, 900), b2 = investe(p2, 760, 1100), recuo = mira * 60
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(${mix(600, 840, sai) + cutuca * 70 + tranco} ${548 + Math.sin(T * 3) * 5}) rotate(${mix(90, 62, mira)}) scale(1.75)`} opacity={sai > 0 ? 1 : 0}><Lanca /></g>
        {b1 ? <g transform={`translate(${b1.x} ${b1.y}) rotate(${b1.g})`}><g transform="rotate(90) scale(1.5)"><Chama T={T} /></g><circle r={62} fill="#5A2A1C" stroke="#111" strokeWidth={9} /><path d="M -30 -18 L -4 6 L 26 -22 M -12 34 L 12 20" stroke="#FF9A2E" strokeWidth={9} fill="none" strokeLinecap="round" /></g> : null}
        {b2 ? <g transform={`translate(${b2.x} ${b2.y}) rotate(${-90 + b2.g})`} stroke="#111" strokeWidth={8} strokeLinejoin="round"><path d="M -30 160 L -36 10 L 0 -64 L 36 10 L 30 160 Z" fill="#5C1220" /><path d="M -84 160 Q 0 196 84 160 L 78 190 Q 0 224 -78 190 Z" fill="#2A2333" /><path d="M -13 206 L -13 290 L 13 290 L 13 206 Z" fill="#2A2333" /><circle cy={118} r={15} fill="#FFD75A" /></g> : null}
        {[p1, p2].map((t) => { const k = T - t; return k > 0 && k < 0.35 ? <g key={t} stroke="#111" strokeWidth={11} strokeLinecap="round">{[-70, -25, 20, 65, 110].map((g) => <path key={g} transform={`translate(1330 545) rotate(${g})`} d={`M ${50 + k * 260} 0 L ${88 + k * 420} 0`} opacity={1 - k / 0.35} />)}</g> : null })}
        {estrela > 0 ? <g transform={`translate(${1530 + recuo} ${mix(-260, 420, estrela) + Math.sin(T * 2.3) * 9}) rotate(${mira * 13 + Math.sin(T * 1.7) * 3})`}>
          <g transform="scale(3.3)"><Estrela /></g><g transform="translate(4 -142) scale(0.62) rotate(4)"><Coroa /></g>
          <g fill="#111">{[-34, 34].map((x) => <ellipse key={x} cx={x} cy={-8} rx={11 + mira * 5} ry={(mix(7, 20, mira))} />)}</g><path d={mira > 0.5 ? 'M -22 50 Q 0 28 22 50' : 'M -24 34 Q 0 52 28 28'} stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" />
        </g> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={170} y={170} w={700} h={740} transform={`translate(${-cutuca * 12 + tranco}px, ${(1 - chega) * 1000}px) rotate(${-cutuca * 1.3}deg)`} />
      <Texto x={1400} y={870} tam={66} o={l1} dy={(1 - l1) * 80}>{campos.linha1}</Texto>
      <Texto x={1400} y={975} tam={90} o={l2} dy={(1 - l2) * 80}>{campos.linha2}</Texto>
    </Pagina>
  )
}
