import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Desenho, num, pag, Pagina, quica, Quadro, Riscado, rnd, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Reboco que cai',
  descricao: 'Parte da arte está coberta de reboco, como mural censurado; ele racha e despenca aos pedaços revelando quem estava escondido, e a legenda errada é riscada e corrigida. Para verdades apagadas.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoTreme: num('O reboco racha em (s)', 2.08), tempoRevela: num('O reboco cai em (s)', 3.3), antes: txt('Legenda errada'), depois: txt('Legenda certa'), tempoRisca: num('A errada é riscada em (s)', 5.44), tempoDepois: num('A certa entra em (s)', 5.78), cobreX: num('Reboco cobre a partir de X (0 a 1)', 0.4), cobreY: num('Reboco cobre a partir de Y (0 a 1)', 0.3) },
}

const W = 1400, H = 700, NX = 9, NY = 5
// Vértices da malha, tortos por dentro e retos nas bordas; vizinhos compartilham o mesmo ponto.
const v = (i: number, j: number) => [(i / NX) * W + (i > 0 && i < NX ? (rnd(i * 7 + j * 13) - 0.5) * 90 : 0), (j / NY) * H + (j > 0 && j < NY ? (rnd(i * 11 + j * 5 + 3) - 0.5) * 80 : 0)]
export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTreme ?? 2.08, tr = campos.tempoRevela ?? 3.3, entra = P(0, 0.5, quica), racha = P(tt, 0.8), cx = campos.cobreX ?? 0.4, cy = campos.cobreY ?? 0.3, antes = P(0.4, 0.45, quica), dep = P(campos.tempoDepois, 0.45, quica)
  const cacos: React.ReactNode[] = []
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const mx = (i + 0.5) / NX, my = (j + 0.5) / NY
    if (!((mx > cx && my > cy) || my > 0.8)) continue
    const n = i + j * NX, t = Math.max(0, T - tr - rnd(n) * 1.15 - (1 - my) * 0.25), px = mx * W, py = my * H
    if (t > 1.3) continue
    const d = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)].map(([x, y], k) => `${k ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z', cinza = 200 + Math.floor(rnd(n + 2) * 16)
    cacos.push(<path key={n} d={d} transform={`translate(${t * (rnd(n + 4) - 0.5) * 160} ${t * t * 1500}) rotate(${t * (rnd(n + 6) - 0.5) * 160} ${px} ${py})`} fill={`rgb(${cinza},${cinza - 7},${cinza - 22})`} stroke={`rgba(60,52,40,${0.12 + racha * 0.88})`} strokeWidth={2 + racha * 5} strokeLinejoin="round" />)
  }
  const treme = abalo(tt, 9) + abalo(tr, 12)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={260} y={150} w={W} h={H} transform={`translate(${treme}px, ${(1 - entra) * -880}px) rotate(${Math.sin(T * 1.1) * 0.3}deg)`} dentro={<svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>{cacos}</svg>} />
      <Desenho>
        {Array.from({ length: 16 }, (_, i) => { const t = T - tr - 0.35 - rnd(i) * 1.2; return t > 0 && t < 1.1 ? <path key={i} transform={`translate(${720 + rnd(i + 2) * 920 + t * (rnd(i) - 0.5) * 240} ${850 - t * 60 + t * t * 520}) rotate(${t * 340 * (i % 2 ? 1 : -1)}) scale(${0.6 + rnd(i + 5) * 0.7})`} d="M -22 8 L -16 -18 L 12 -22 L 24 2 L 6 20 Z" fill="#CFC7B4" stroke="#111" strokeWidth={6} strokeLinejoin="round" /> : null })}
      </Desenho>
      <Texto x={600} y={950} tam={104} o={antes} dy={(1 - antes) * 60}><Riscado q={P(campos.tempoRisca, 0.4)} semente={9}>{campos.antes}</Riscado></Texto>
      <Texto x={1340} y={950} tam={118} o={dep} dy={(1 - dep) * 110} giro={-2}>{campos.depois}</Texto>
    </Pagina>
  )
}
