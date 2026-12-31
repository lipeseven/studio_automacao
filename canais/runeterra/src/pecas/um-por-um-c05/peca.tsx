import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, AREIA_ESCURA, Boneco, Desenho, PEDRA, Quadro, Texto, Topo, cai, cam, mix, num, pag, quebra, quica, rnd, suave, tempos, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Um por um, vale adentro',
  descricao: 'A arte em tela cheia encolhe para uma coluna e abre a página: num vale que se estreita, uma crista corre por baixo da areia, some com um fugitivo por vez e empurra os que sobram cada vez mais para o fundo. Para caçadas e cercos.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), temposPega: txt('Some com um em (s, até 4)', '0.6 1 1.5'), temposEmpurra: txt('Empurra os outros em (s)', '2 2.94 3.54 4.06'), vale: txt('Nome do lugar'), tempoVale: num('Nome do lugar em (s)', 4.6) },
}

const GENTE = [[-150, 40], [-95, -46], [-40, 62], [20, -8], [80, 52], [110, -58], [170, 14]]
const CORES = ['#7A2E22', '#1F5C5C', '#7A4B22', '#3F4E86', '#6A3A6E', '#2F6B3C', '#8A5A1E']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const pega = tempos(campos.temposPega ?? '0.6 1 1.5'), empurra = tempos(campos.temposEmpurra ?? '2 2.94 3.54 4.06')
  const e = P(0, 0.5, suave), vale = P(campos.tempoVale, 0.35, quica)
  const batida = [...pega, ...empurra].reduce((s, t) => s + abalo(t, 9), 0)
  const passos = empurra.reduce((s, t) => s + P(t, 0.42, quica), 0) / Math.max(1, empurra.length)
  const gx = mix(1200, 1610, passos) + T * 8, gy = 640
  // A crista: vai até cada vítima e, depois, fica logo atrás do grupo.
  const alvos = pega.map((t, i) => ({ t, x: 1200 + GENTE[i][0], y: gy + GENTE[i][1] }))
  let cx = 880, cy = 760
  alvos.forEach((v) => { const q = P(v.t - 0.24, 0.24, cai); cx = mix(cx, v.x, q); cy = mix(cy, v.y + 26, q) })
  const segue = P((pega[pega.length - 1] ?? 1.5) + 0.12, 0.35, suave)
  cx = mix(cx, gx - 235, segue); cy = mix(cy, gy + 40 + Math.sin(T * 6) * 26, segue)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <Desenho>
        <path d="M 870 190 Q 1300 160 1890 200 L 1890 1020 Q 1360 1050 860 1010 Z" fill={AREIA} stroke="#111" strokeWidth={8} strokeLinejoin="round" />
        {[[930, 610, 80], [1120, 800, 110], [1500, 760, 90], [1330, 480, 100], [1010, 480, 70]].map(([x, y, w], i) => <path key={i} d={`M ${x} ${y} q ${w / 2} -18 ${w} 0`} fill="none" stroke={AREIA_ESCURA} strokeWidth={6} strokeLinecap="round" />)}
        <path d="M 866 188 L 960 300 L 1090 262 L 1210 380 L 1330 340 L 1450 452 L 1590 430 L 1700 520 L 1892 540 L 1892 186 Q 1300 150 866 188 Z" fill={PEDRA} stroke="#111" strokeWidth={9} strokeLinejoin="round" />
        <path d="M 858 1012 L 950 900 L 1080 940 L 1200 838 L 1320 880 L 1460 786 L 1590 822 L 1710 744 L 1892 752 L 1892 1024 Q 1360 1052 858 1012 Z" fill={PEDRA} stroke="#111" strokeWidth={9} strokeLinejoin="round" />
        {/* Rastro cavado. */}
        <path d={`M 850 790 Q ${mix(850, cx, 0.5)} ${cy + 60 + Math.sin(T * 5) * 12} ${cx - 40} ${cy + 14}`} fill="none" stroke={AREIA_ESCURA} strokeWidth={30} strokeLinecap="round" opacity={0.8} />
        {GENTE.map(([dx, dy], i) => {
          const t0 = pega[i], some = P(t0, 0.28, cai)
          if (some >= 1) return null
          const base = i < pega.length ? 1200 + T * 8 * (1 - some) : gx
          return <Boneco key={i} x={base + dx * mix(1, 0.8, passos)} y={gy + dy * mix(1, 0.72, passos) + 40 + some * 40} s={0.56} sy={0.56 * (1 - some)} cor={CORES[i]} passo={Math.sin(T * 18 + i * 1.9) * 26} giro={8 + some * 30} />
        })}
        {/* Crista azulada de Rek'Sai cortando a areia. */}
        <g transform={`translate(${cx} ${cy + batida * 0.5}) scale(1.15)`} strokeLinejoin="round" stroke="#111">
          <path d="M -120 30 Q -70 -22 0 -26 Q 72 -20 110 30 Q 0 54 -120 30 Z" fill={AREIA_ESCURA} strokeWidth={7} />
          <path d="M -78 4 Q -92 -52 -138 -92 Q -40 -92 46 -8 Q -10 14 -78 4 Z" fill="#2B1746" strokeWidth={7} /><path d="M -92 -78 Q -34 -74 28 -12 Q -20 -24 -68 -26 Q -72 -54 -92 -78 Z" fill="#38B6D8" strokeWidth={5} />
        </g>
        {[...pega, ...empurra].map((t, i) => {
          const q = (T - t) / 0.5
          if (q <= 0 || q >= 1) return null
          const x0 = i < pega.length ? alvos[i].x : gx - 190, y0 = i < pega.length ? alvos[i].y + 40 : gy + 40
          return Array.from({ length: 9 }, (_, j) => <circle key={`${i}${j}`} cx={x0 + (rnd(i * 9 + j) - 0.5) * 260 * q} cy={y0 - Math.sin(q * Math.PI) * (50 + rnd(j + i) * 110)} r={15 * (1 - q) + 3} fill={AREIA_ESCURA} stroke="#111" strokeWidth={4} />)
        })}
      </Desenho>
      <Topo campos={campos} o={P(0.2, 0.3)} />
      <Texto x={1500} y={935} tam={130} claro o={vale} esc={mix(1.5, 1, vale)} giro={-3}>{quebra(campos.vale)}</Texto>
      <Quadro src={campos.imagem} a={a} x={mix(-29, 150, e)} y={mix(-16, 180, e)} w={mix(1978, 640, e)} h={mix(1112, 790, e)} transform={`translate(${batida}px, 0)`} />
      <Topo campos={{ esfera: campos.esfera }} o={P(0.3, 0.3)} />
    </AbsoluteFill>
  )
}
