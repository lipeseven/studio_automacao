import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cam, Desenho, mix, naTela, num, Pt, quica, suave, Tela, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Fios do destino',
  descricao: 'Tela cheia: fios ligam uma constelação a pessoas no chão; elas se afastam, os fios se esticam e dão nó, até uma luz descer e desatar tudo. Para destinos que se embaraçam.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.778), tempoGente: num('As pessoas surgem em (s)', 1.04), tempoAfasta: num('Elas se afastam em (s)', 2.36), tempoNos: num('Os nós apertam em (s)', 3.12), tempoBrilha: num('A constelação brilha em (s)', 3.98), tempoDesce: num('A luz desce em (s)', 6.36), tempoDesata: num('Os nós se desfazem em (s)', 6.94), chegaX: num('Onde a luz chega X', 0.6), chegaY: num('Onde a luz chega Y', 0.72) },
}

const ESTRELAS: Pt[] = [[0.26, 0.33], [0.445, 0.25], [0.47, 0.51], [0.64, 0.385]]
const DE = [330, 480, 630, 780], ATE = [120, 370, 690, 900]
const NO = 'M -70 -14 C -10 -60 60 -20 20 26 C -20 70 -66 14 -20 -22 C 30 -62 76 22 16 40 C -44 54 -40 -40 14 -36 C 56 -30 40 34 70 14'

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const em = naTela(a, campos.proporcao ?? 1.778), td = campos.tempoDesce ?? 6.36, tz = campos.tempoDesata ?? 6.94
  const longe = P(campos.tempoAfasta, 1.4, suave), brilha = P(campos.tempoBrilha, 0.8), desce = P(td, 0.7, suave), solta = P(tz, 0.8, suave)
  const [hx, hy] = em(0.42, 0.14), [cx, cy] = em(campos.chegaX ?? 0.6, campos.chegaY ?? 0.72)
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 + 0.16 * brilha * (1 - desce)})`}>
      <Desenho><path d={`M -30 1100 L -30 985 Q 300 ${952 + Math.sin(T) * 3} 700 990 Q 960 1010 1090 1100 Z`} fill="#0D0820" transform={`translate(0 ${(1 - P(0.3, 0.6)) * 160})`} /></Desenho>
      {ESTRELAS.map(([u, v], i) => { const [x, y] = em(u, v); return <Brilho key={i} x={x} y={y} r={60 + brilha * 60} o={(0.35 + 0.65 * brilha) * (0.75 + 0.25 * Math.sin(T * 5 + i * 2))} cor="255,150,220" /> })}
      <Desenho>
        {ESTRELAS.map(([u, v], i) => {
          const q = P((campos.tempoGente ?? 1.04) + i * 0.12, 0.5, quica), fio = P((campos.tempoGente ?? 1.04) + 0.3 + i * 0.12, 0.6, suave)
          const x = mix(DE[i], ATE[i], longe), y = 992 + (i % 2) * 10, [sx, sy] = em(u, v), no = P((campos.tempoNos ?? 3.12) + i * 0.16, 0.55, quica) * (1 - solta)
          const mx = (sx + x) / 2 + Math.sin(T * 1.6 + i) * 16 + no * (i % 2 ? 46 : -46), my = (sy + y - 160) / 2 + no * 40, tenso = 1 - Math.max(no, solta)
          const d = `M ${sx} ${sy} Q ${(sx + mx) / 2 + tenso * 40} ${(sy + my) / 2 + tenso * 30} ${mx} ${my} Q ${(x + mx) / 2 - tenso * 40} ${(y + my) / 2} ${x} ${y - 130}`
          const cor = solta > 0.5 ? '#FFE2A0' : '#FFC4EC', anda = longe > 0 && longe < 1 ? Math.sin(T * 9 + i) * 20 : 0
          return (
            <g key={i}>
              {fio > 0 ? <path d={d} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - fio} stroke={cor} strokeWidth={5 + solta * 3} fill="none" strokeLinecap="round" /> : null}
              {no > 0.01 ? <g transform={`translate(${mx} ${my}) rotate(${i * 50 + solta * 260}) scale(${1.15 * no})`}><path d={NO} stroke="#2A0E3C" strokeWidth={18} fill="none" strokeLinecap="round" /><path d={NO} stroke={cor} strokeWidth={8} fill="none" strokeLinecap="round" /></g> : null}
              {q > 0 ? <Boneco x={x} y={mix(1330, y, q) - Math.abs(anda) * 0.3} s={(i > 1 ? 1 : -1) * 0.95} sy={0.95} cor="#1B1233" linha="#E7B8FF" passo={anda} giro={(i > 1 ? 7 : -7) * Math.sin(longe * Math.PI)} /> : null}
            </g>
          )
        })}
      </Desenho>
      <Brilho x={mix(hx, cx, desce)} y={mix(hy, cy, desce)} r={130 + 40 * Math.sin(desce * Math.PI)} o={desce > 0 ? 1 - P(td + 0.7, 0.5) * 0.6 : 0} cor="220,170,255" />
      <Brilho x={cx} y={cy} r={160 + solta * 700} o={P(td + 0.6, 0.2) * (1 - solta) * 0.9} cor="255,190,240" />
    </Tela>
  )
}
