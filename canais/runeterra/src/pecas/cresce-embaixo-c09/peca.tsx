import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AREIA, AREIA_ESCURA, Desenho, MAGENTA, Olhos, Pagina, Quadro, ROXO, Texto, Traco, borrao, cam, caminho, limita, mix, num, pag, quica, rnd, suave, tempos, txt, useArte, useCena, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Cresce embaixo da terra',
  descricao: 'Página em corte: a arte fica em cima e o subsolo sobe, com túneis. A cada acontecimento uma rachadura desce da arte e alimenta uma massa escura lá no fundo, que incha, ganha nome e abre os olhos. Para ameaças que crescem escondidas.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoSolo: num('O subsolo sobe em (s)', 0.44), temposRacha: txt('Rachaduras descem em (s, até 3)', '3 5.48'), tempoIncha: num('A massa incha em (s)', 7.36), nome: txt('Nome da massa'), tempoNome: num('Nome em (s)', 7.96), tempoOlhos: num('Os olhos se abrem em (s)', 8.32) },
}

const CX = 960, CY = 890
const RACHAS: Pt[][] = [
  [[520, 575], [600, 650], [560, 715], [720, 780], [CX - 60, CY - 10]],
  [[1400, 575], [1330, 640], [1390, 710], [1200, 785], [CX + 60, CY - 10]],
  [[980, 575], [930, 650], [1000, 720], [CX, CY - 30]],
]
const TUNEIS = ['M -40 760 Q 300 700 520 860 T 960 900', 'M 1960 720 Q 1640 720 1480 850 T 960 900', 'M 240 1100 Q 420 960 960 910', 'M 1720 1100 Q 1500 980 960 910']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const ts = tempos(campos.temposRacha ?? '3 5.48').slice(0, 3), ti = campos.tempoIncha ?? 7.36
  const entra = P(0, 0.42, quica), solo = P(campos.tempoSolo, 0.8, suave), incha = P(ti, 0.7, quica), nome = P(campos.tempoNome, 0.4, quica), olhos = P(campos.tempoOlhos, 0.25, quica)
  const come = ts.reduce((s, t) => s + P(t + 0.55, 0.5, quica), 0), treme = ts.reduce((s, t) => s + abalo(t, 12), 0) + abalo(ti, 10)
  const pulso = 1 + Math.sin(T * 3.4) * 0.035, rx = (60 + come * 62 + incha * 250) * pulso, ry = (38 + come * 34 + incha * 70) * pulso
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={250} y={150} w={1420} h={mix(800, 430, solo)} transform={`translate(${treme}px, ${(1 - entra) * -900}px)`} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${treme}px, ${(1 - solo) * 620}px)` }}>
        <Desenho>
          <path d="M -60 590 Q 240 562 520 582 T 1060 578 T 1560 584 T 1990 574 L 1990 1200 L -60 1200 Z" fill={AREIA_ESCURA} stroke="#111" strokeWidth={9} />
          <path d="M -60 594 Q 240 566 520 586 T 1060 582 T 1560 588 T 1990 578 L 1990 622 Q 1500 640 1060 618 T -60 636 Z" fill={AREIA} />
          {Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={rnd(i) * 1920} cy={660 + rnd(i + 40) * 400} rx={12 + rnd(i + 9) * 22} ry={8 + rnd(i + 19) * 10} fill="#8F6230" />)}
          {TUNEIS.map((d, i) => <g key={i} fill="none" strokeLinecap="round"><path d={d} stroke="#111" strokeWidth={88} /><path d={d} stroke={ABISMO} strokeWidth={72} /></g>)}
          {ts.map((t, k) => {
            const p = RACHAS[k], q = P(t, 0.55), n = p.length - 1, fraco = 1 - P(t + 1.6, 0.8) * 0.45
            return q > 0 ? (
              <g key={k}>
                {p.slice(1).map((ate, i) => <Traco key={i} de={p[i]} ate={ate} q={limita(q * n - i)} s={k * 9 + i} w={34} />)}
                <g opacity={fraco}>{p.slice(1).map((ate, i) => <Traco key={i} de={p[i]} ate={ate} q={limita(q * n - i)} s={k * 9 + i} w={15} cor={k % 2 ? ROXO : MAGENTA} />)}</g>
                {T < ti + 0.6 ? [0, 1, 2, 3].map((i) => { const u = (T - t) * 0.9 - i * 0.25; if (u <= 0) return null; const v = (u % 1) * n, j = Math.min(n - 1, Math.floor(v)), f = v - j; return <circle key={i} cx={mix(p[j][0], p[j + 1][0], f)} cy={mix(p[j][1], p[j + 1][1], f)} r={13} fill="#F3C4FF" stroke="#111" strokeWidth={4} /> }) : null}
              </g>
            ) : null
          })}
          <path d={caminho(borrao(CX, CY, rx + 22, ry + 20, 9, 0.2, 40, T * 1.6))} fill={ROXO} stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          <path d={caminho(borrao(CX, CY, rx, ry, 4, 0.16, 40, T * 2))} fill="#0E0618" />
          <Olhos x={CX} y={CY - 62} s={2.3} q={olhos * (Math.sin(T * 2.3) > 0.98 ? 0.2 : 1)} />
        </Desenho>
        <Texto x={CX} y={CY + 34} tam={96} claro o={nome} esc={mix(0.6, 1, nome)}>{campos.nome}</Texto>
      </div>
    </Pagina>
  )
}
