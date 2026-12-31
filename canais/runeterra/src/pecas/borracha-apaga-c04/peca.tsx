import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Midia, Pagina, Risca, Texto, cam, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C, type Pt } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Borracha que apaga a linhagem',
  descricao: 'Página branca: uma prancha de desenhos surge aos poucos, envelhece como papel antigo e é apagada por uma borracha em zigue-zague, com farelo caindo e só um fantasma do traço no fim.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Prancha'),
    legenda: txt('Legenda'), tempoLegenda: num('Legenda em (s)', 0.6), tempoEnvelhece: num('O papel envelhece em (s)', 2.8),
    tempoApaga: num('A borracha passa em (s)', 4.2), duracaoApaga: num('Quanto a borracha demora (s)', 1),
  },
}

const CX = 400, CY = 130, CW = 1120, CH = 815
const PASSADA: Pt[] = [[330, 180], [1600, 290], [330, 470], [1600, 640], [330, 810], [1600, 960], [420, 1030]]
const TRECHOS = PASSADA.slice(1).map((p, i) => Math.hypot(p[0] - PASSADA[i][0], p[1] - PASSADA[i][1]))
const TOTAL = TRECHOS.reduce((s, l) => s + l, 0)
function ponta(q: number): Pt {
  let d = Math.min(1, Math.max(0, q)) * TOTAL
  for (let i = 0; i < TRECHOS.length; i++) {
    if (d <= TRECHOS[i] || i === TRECHOS.length - 1) { const t = Math.min(1, d / TRECHOS[i]); return [PASSADA[i][0] + (PASSADA[i + 1][0] - PASSADA[i][0]) * t, PASSADA[i][1] + (PASSADA[i + 1][1] - PASSADA[i][1]) * t] }
    d -= TRECHOS[i]
  }
  return PASSADA[0]
}

export function Peca({ campos, quadros, fps, identidade, cena }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const ta = campos.tempoApaga ?? 4.2, da = campos.duracaoApaga ?? 1, fundo = identidade.paleta.fundo ?? '#fff'
  const q = P(ta, da, (t) => t), velho = P(campos.tempoEnvelhece, 1, suave), leg = P(campos.tempoLegenda, 0.45, quica)
  const [px, py] = ponta(q), chega = P(ta - 0.35, 0.35, quica), sai = P(ta + da, 0.45, suave)
  const id = `prancha-${cena.id}`
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <svg width={0} height={0} style={{ position: 'absolute' }}><defs><clipPath id={id} clipPathUnits="userSpaceOnUse">
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={[0.17, 0.38, 0.62, 0.86][i % 4] * CW} cy={[0.18, 0.5, 0.82][Math.floor(i / 4)] * CH} r={330 * P(i * 0.13, 0.7, solta)} />)}
      </clipPath></defs></svg>
      <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, overflow: 'hidden', clipPath: `url(#${id})` }}><Midia src={campos.imagem} a={a} filtro={`sepia(${velho * 0.6}) brightness(${1 - velho * 0.05})`} /></div>
      <Texto x={960} y={1008} tam={86} o={leg} dy={(1 - leg) * 80}>{campos.legenda}</Texto>
      <Desenho>
        <Risca d={`M ${PASSADA.map((p) => p.join(' ')).join(' L ')}`} q={q} cor={fundo} w={305} />
        {Array.from({ length: 34 }, (_, i) => {
          const ti = (i + 0.5) / 34, dt = T - ta - ti * da
          if (dt < 0) return null
          const [x, y] = ponta(ti)
          return <path key={i} transform={`translate(${x + (rnd(i) - 0.5) * 190 + (rnd(i + 5) - 0.5) * 120 * dt} ${y + 60 + dt * dt * 900}) rotate(${rnd(i + 8) * 360 + dt * 300})`} d="M -13 0 Q 0 -10 14 -2 Q 6 8 -13 0 Z" fill="#D98A9C" stroke="#111" strokeWidth={3} />
        })}
      </Desenho>
      {q > 0 && campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem, opacity: 0.07 * q, mixBlendMode: 'multiply' }} /> : null}
      {chega > 0 ? (
        <Desenho>
          <g transform={`translate(${px + (1 - chega) * -700 + sai * 900} ${py - (1 - chega) * 400 + sai * 500}) rotate(${-24 + Math.sin(T * 30) * 5 * (q > 0 && q < 1 ? 1 : 0)})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
            <path d="M -150 -72 Q -166 0 -150 74 L 40 78 L 40 -74 Z" fill="#3D6FB6" /><path d="M 40 -74 L 40 78 L 138 72 Q 172 2 132 -70 Z" fill="#F09AAE" />
            <path d="M -110 -34 L 0 -36" stroke="#fff" strokeWidth={12} strokeLinecap="round" opacity={0.6} />
          </g>
        </Desenho>
      ) : null}
    </Pagina>
  )
}
