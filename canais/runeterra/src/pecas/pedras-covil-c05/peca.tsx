import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AREIA, Boneco, CenaIsca, Desenho, Olhos, PEDRA, ROXO, Tela, Topo, borrao, cam, caminho, limita, mix, num, pag, quica, recorte, rnd, suave, txt, useArte, useCena, type C } from '../conto-ergue-c05/base'

export const meta: MetaDaPeca = {
  nome: 'Abrigo que era o covil',
  descricao: 'Continua a peça Isca no anzol: a isca é puxada para a toca; a página anda para o lado e meninos correm até pedras pretas ao longe; anoitece, olhos acendem nas pedras e elas se abrem na arte, que toma a tela. Para refúgios que se revelam armadilha.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), ...cam('2', 'Isca'), legenda: txt('Legenda que veio da cena anterior'), duracaoAntes: num('Duração da cena anterior (s)', 3.28),
    tempoMorre: num('A isca é puxada em (s)', 0.68), tempoCorre: num('A página anda e eles correm em (s)', 1.22), tempoLonge: num('Chegam às pedras em (s)', 4), tempoNoite: num('Anoitece em (s)', 4.98), tempoOlhos: num('Olhos nas pedras em (s)', 6.02), tempoCovil: num('As pedras se abrem em (s)', 6.74),
  },
}

const ROCHAS = [[-430, 250, 210], [-260, 420, 230], [-40, 600, 270], [190, 470, 240], [390, 300, 220]]
const PX = 1330, PY = 850

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2')
  const tc = campos.tempoCorre ?? 1.22, tl = campos.tempoLonge ?? 4, tk = campos.tempoCovil ?? 6.74
  const pan = P(tc - 0.12, 0.7, suave), noite = P(campos.tempoNoite, 0.8, suave), olhos = P(campos.tempoOlhos, 0.35), abre = P(tk, 0.75, suave)
  const corre = limita((T - tc) / Math.max(0.5, tl - tc)), perto = suave(limita((T - tc - 0.2) / Math.max(0.5, tl - tc))), esc = mix(0.42, 0.95, perto)
  const chega = P(tl, 0.4)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {pan < 1 ? <CenaIsca src={campos.imagem2} a={a2} T={T} alarme={-10} isca={-10} tl={-1} fase={campos.duracaoAntes ?? 3.28} legenda={campos.legenda} tm={campos.tempoMorre ?? 0.68} dx={-1920 * pan} /> : null}
      <Topo campos={campos} o={1 - noite} />
      <AbsoluteFill style={{ background: ABISMO, opacity: noite }} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${1920 * (1 - pan) + abalo(tk, 12)}px, 0)` }}>
        <Desenho>
          {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={rnd(i) * 1920} cy={rnd(i + 50) * 560 + 20} r={2.5 + rnd(i + 90) * 4} fill="#fff" opacity={noite * (0.5 + 0.5 * Math.sin(T * 3 + i * 1.7))} />)}
          <path d="M -20 836 Q 420 790 960 826 T 1960 812 L 1960 1140 L -20 1140 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
          <path d="M -20 836 Q 420 790 960 826 T 1960 812 L 1960 1140 L -20 1140 Z" fill="#2A1545" opacity={noite * 0.82} />
          <g transform={`translate(${PX} ${PY}) scale(${esc})`} strokeLinejoin="round">
            {ROCHAS.map(([x, h, w], i) => {
              const lado = x < 0 ? -1 : 1, s = i * 9
              return (
                <g key={i} transform={`translate(${lado * abre * 900} ${abre * 260}) rotate(${lado * abre * 40} ${x} 0)`}>
                  <path d={`M ${x - w * 0.62} 24 L ${x - w * 0.46} ${-h * 0.45} L ${x - w * 0.2} ${-h * 0.62} L ${x + (rnd(s) - 0.5) * 60} ${-h} L ${x + w * 0.24} ${-h * 0.56} L ${x + w * 0.5} ${-h * 0.34} L ${x + w * 0.64} 24 Z`} fill={PEDRA} stroke={noite > 0.5 ? ROXO : '#111'} strokeWidth={9} />
                  <path d={`M ${x - w * 0.2} ${-h * 0.62} L ${x - w * 0.06} ${-h * 0.3} L ${x + w * 0.24} ${-h * 0.56}`} fill="none" stroke="#4A3D5E" strokeWidth={8} strokeLinecap="round" />
                </g>
              )
            })}
            {[[-240, -170, 0.9], [-30, -330, 1.5], [180, -190, 1], [-60, -110, 0.8], [350, -100, 0.7]].map(([x, y, s], i) => <Olhos key={i} x={x} y={y} s={s} q={limita(olhos * 5 - i) * (1 - abre)} />)}
          </g>
          {[0, 1, 2].map((i) => {
            const x = mix(180 - i * 150, 930 - i * 130, corre), parou = chega > 0
            return <Boneco key={i} x={x - olhos * 70 - abre * 500} y={960 + i * 26} s={0.95 - i * 0.05} cor={['#7A2E22', '#1F5C5C', '#7A4B22'][i]} linha={noite > 0.5 ? '#fff' : undefined} passo={parou && abre <= 0 ? 0 : Math.sin(T * 17 + i * 2) * 28} giro={mix(9, 0, chega) - olhos * 7} />
          })}
        </Desenho>
      </div>
      <Topo campos={campos} claro o={noite} />
      {abre > 0 ? (
        <div style={{ position: 'absolute', inset: 0, clipPath: recorte(borrao(mix(PX, 960, abre), mix(PY - 250, 540, abre), 1500 * abre, 1080 * abre, 6, 0.24, 26)) }}>
          <Tela src={campos.imagem} a={a} />
        </div>
      ) : null}
      {abre > 0 && abre < 1 ? <Desenho><path d={caminho(borrao(mix(PX, 960, abre), mix(PY - 250, 540, abre), 1500 * abre, 1080 * abre, 6, 0.24, 26))} fill="none" stroke="#0B0514" strokeWidth={18} strokeLinejoin="round" /></Desenho> : null}
    </AbsoluteFill>
  )
}
