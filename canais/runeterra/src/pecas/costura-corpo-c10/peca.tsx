import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, mix, num, pag, Pagina, Pt, Quadro, quica, rnd, suave, useArte, useCena, VERMELHO } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Costura e espeta',
  descricao: 'Uma agulha costura a volta inteira do quadro, ponto por ponto; depois mira e espeta a arte, que se encolhe de dor. Para quem fez algo com as próprias mãos e sofre por isso.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoCostura: num('A agulha começa em (s)', 0.3), tempoFim: num('A costura termina em (s)', 1.85), tempoMira: num('A agulha mira em (s)', 2.1), tempoDoi: num('A agulha espeta em (s)', 2.5), alvoX: num('Onde espeta X', 0.62), alvoY: num('Onde espeta Y', 0.42) },
}

const X = 380, Y = 200, W = 1160, H = 730, F = 26, N = 72
// Ponto na volta do quadro, começando no canto de cima à esquerda.
function volta(t: number): [number, number, number] {
  const w = W + F * 2, h = H + F * 2, d = Math.min(0.9999, Math.max(0, t)) * 2 * (w + h), x = X - F, y = Y - F
  if (d < w) return [x + d, y, 0]
  if (d < w + h) return [x + w, y + d - w, 90]
  if (d < 2 * w + h) return [x + w - (d - w - h), y + h, 180]
  return [x, y + h - (d - 2 * w - h), 270]
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const t0 = campos.tempoCostura ?? 0.3, td = campos.tempoDoi ?? 2.5
  const chega = P(0, 0.45, quica), q = P(t0, (campos.tempoFim ?? 1.85) - t0, suave), mira = P(campos.tempoMira, 0.3, suave), fura = P(td, 0.07, cai), dor = P(td + 0.06, 0.12)
  const [vx, vy, vg] = volta(q), alvo: Pt = [X + W * (campos.alvoX ?? 0.62), Y + H * (campos.alvoY ?? 0.42)], recuo = 170 * (1 - fura) + 18 * Math.sin(T * 20) * mira * (1 - fura)
  const nx = mix(vx, alvo[0] - recuo * 0.8, mira), ny = mix(vy + Math.sin(T * 34) * 13 * (q < 1 && q > 0 ? 1 : 0), alvo[1] - recuo * 0.6, mira), ng = mix(vg > 180 ? vg - 360 : vg, 37, mira)
  const enc = 1 - 0.045 * dor + abalo(td + 0.07, 0.02, 6)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - chega) * 1000}px) scale(${enc}) rotate(${abalo(td + 0.07, 2.4, 6)}deg)`, transformOrigin: `${alvo[0]}px ${alvo[1]}px` }}>
        <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} dentro={<div style={{ position: 'absolute', inset: 0, opacity: dor, background: `radial-gradient(circle at ${(campos.alvoX ?? 0.62) * 100}% ${(campos.alvoY ?? 0.42) * 100}%, rgba(214,40,40,0.75), rgba(214,40,40,0.1) 45%, rgba(214,40,40,0) 70%)` }} />} />
        <Desenho>{Array.from({ length: N }, (_, i) => i / N).filter((t) => t < q).map((t, i) => {
          const [x, y, g] = volta(t + 0.4 / N)
          return <path key={i} d={`M -13 ${rnd(i) * 10 - 5} L 13 ${rnd(i + 90) * 10 - 5}`} transform={`translate(${x} ${y}) rotate(${g + rnd(i + 30) * 16 - 8})`} stroke="#6A4BC4" strokeWidth={11} strokeLinecap="round" />
        })}</Desenho>
      </div>
      <Desenho>
        {q > 0 ? <g transform={`translate(${nx} ${ny}) rotate(${ng})`}>
          <path d={`M -172 0 Q -240 ${50 + Math.sin(T * 9) * 26} -300 ${-10 + Math.sin(T * 7) * 30}`} stroke="#6A4BC4" strokeWidth={8} fill="none" strokeLinecap="round" />
          <path d="M 0 0 L -60 -9 L -168 -13 Q -190 0 -168 13 L -60 9 Z" fill="#D9DEE8" stroke="#111" strokeWidth={7} strokeLinejoin="round" /><path d="M -166 0 L -138 0" stroke="#111" strokeWidth={7} strokeLinecap="round" />
        </g> : null}
        {dor > 0 ? Array.from({ length: 8 }, (_, i) => { const g = (i / 8) * 6.28 + 0.2, r = 50 + dor * 70; return <path key={i} d={`M ${alvo[0] + Math.cos(g) * r} ${alvo[1] + Math.sin(g) * r} l ${Math.cos(g) * 60} ${Math.sin(g) * 60}`} stroke={VERMELHO} strokeWidth={14} strokeLinecap="round" /> }) : null}
      </Desenho>
    </Pagina>
  )
}
