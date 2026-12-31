import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, Traco, cam, mix, num, pag, quica, rnd, solta, txt, useArte, useCena, type C } from '../mandibulas-c02/base'
import { Coxa } from './coxa'

export const meta: MetaDaPeca = {
  nome: 'Come, cresce e espeta',
  descricao: 'Página branca: o quadro abocanha as coxas assadas que passam e cresce a cada uma, ganha placas de carapaça em volta e, quando uma palavra é riscada, dispara espinhos pela página até prender a próxima refeição.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    tempoCresce: num('Primeiro crescimento em (s)', 1), tempoCome1: num('Primeira mordida em (s)', 1.9), tempoCome2: num('Segunda mordida em (s)', 2.7), tempoAumenta: num('Aumenta em (s)', 3.2),
    tempoCarapaca: num('A carapaça aparece em (s)', 4.2), corCarapaca: { tipo: 'cor', rotulo: 'Cor da carapaça', padrao: '#8C2348' },
    palavra: txt('Palavra que é riscada'), tempoPalavra: num('Palavra em (s)', 5.8), tempoRisca: num('Palavra riscada em (s)', 6.4),
    tempoDispara: num('Dispara os espinhos em (s)', 7.4), tempoEspeta: num('A refeição é espetada em (s)', 9.9), tempoEspera: num('Fica esperando em (s)', 10.8),
  },
}

const ESQ = 150, MEIO = 610
const PRESOS = [[1210, 350, -14], [1530, 300, -17], [1190, 890, 13], [1770, 470, -7]]

// Espinho deitado, com a ponta em (0, 0), apontando para a direita.
const Espinho = ({ x, y, g }: { x: number; y: number; g: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${g})`} stroke="#111" strokeWidth={7} strokeLinejoin="round">
    <path d="M 0 0 Q -120 -34 -262 -30 Q -284 0 -262 32 Q -120 30 0 0 Z" fill="#E6D8BE" /><path d="M -190 -32 Q -240 -34 -262 -30 Q -284 0 -262 32 Q -236 32 -192 28 Q -206 0 -190 -32 Z" fill="#7A3FA8" />
  </g>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const m1 = campos.tempoCome1 ?? 1.9, m2 = campos.tempoCome2 ?? 2.7, tc = campos.tempoCarapaca ?? 4.2, td = campos.tempoDispara ?? 7.4, te = campos.tempoEspeta ?? 9.9
  const entra = P(0, 0.45, quica), linear = (t: number) => t
  // Bote: avança e volta em volta do instante da mordida.
  const bote = (t: number) => Math.sin(P(t - 0.16, 0.42, linear) * Math.PI)
  const golpe = bote(m1) + bote(m2)
  const w = 400 + P(campos.tempoCresce, 0.45, quica) * 90 + P(m1 + 0.12, 0.4, quica) * 90 + P(m2 + 0.12, 0.4, quica) * 90 + P(campos.tempoAumenta, 0.5, quica) * 140
  const h = w / 1.6946, x = ESQ + golpe * 95, y = MEIO - h / 2, dir = x + w
  const recuo = -Math.sin(P(td - 0.1, 0.4, linear) * Math.PI) * 45 - Math.sin(P(te - 0.35, 0.35, linear) * Math.PI) * 35
  // As duas primeiras coxas entram correndo pela direita e chegam à boca na hora da mordida.
  const presa = (t: number, i: number) => {
    const q = P(t - 0.95, 0.95, linear), some = P(t, 0.1, linear)
    return q > 0 && some < 1 ? <Coxa key={i} x={mix(2050, dir + 40, q)} y={MEIO + 10 - Math.abs(Math.sin(T * 11)) * 26} s={1.05 * (1 - some)} giro={Math.sin(T * 11) * 7} passo={Math.sin(T * 22) * 24} medo={q} /> : null
  }
  // A última foge de um lado para o outro até ser presa.
  const vem = P(td - 1, 0.7, solta), foge = P(td + 0.15, te - td - 0.2, linear), presaJa = T >= te, tr = Math.max(0, T - te)
  const cx3 = mix(2080, 1500, vem) + Math.sin(foge * Math.PI * 4) * 165 * (1 - foge * 0.4), espera = P(campos.tempoEspera, 0.3)
  const ultimo = P(te - 0.2, 0.2, linear), p = P(campos.tempoPalavra, 0.4, quica), r = P(campos.tempoRisca, 0.35), some = P(td - 0.1, 0.7)
  const placas = Array.from({ length: 16 }, (_, i) => {
    const lado = i < 6 ? 0 : i < 8 ? 1 : i < 14 ? 2 : 3, k = lado === 0 ? (i + 0.5) / 6 : lado === 1 ? (i - 5.5) / 2 : lado === 2 ? (i - 7.5) / 6 : (i - 13.5) / 2
    const [bx, by, g] = [[k * w, 6, 0], [w - 6, k * h, 90], [w - k * w, h - 6, 180], [6, h - k * h, 270]][lado]
    return { bx, by, g, n: P(tc + i * 0.05, 0.3, quica), s: 0.8 + rnd(i + 2) * 0.35 }
  })
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Texto x={1400} y={420} tam={150} o={p * (1 - some)} dy={(1 - p) * -90 + some * 50}>{campos.palavra}</Texto>
      <Desenho>
        <g opacity={1 - some}><Traco de={[1110, 445]} ate={[1690, 395]} q={r * 2} s={4} cor="#D62828" w={18} /><Traco de={[1685, 440]} ate={[1125, 410]} q={r * 2 - 1} s={8} cor="#D62828" w={18} /></g>
        <g transform={`translate(${x + recuo + abalo(tc + 0.8, 6)} ${y + (1 - entra) * 900}) rotate(${Math.sin(T * 2.2) * 0.8 + golpe * 3} ${w / 2} ${h / 2})`}>
          {placas.map(({ bx, by, g, n, s }, i) => n > 0 ? <g key={i} transform={`translate(${bx} ${by}) rotate(${g}) scale(${n * s})`} stroke="#111" strokeWidth={7} strokeLinejoin="round"><path d="M -62 14 Q -50 -30 8 -74 Q 26 -34 64 14 Z" fill={campos.corCarapaca ?? '#8C2348'} /><path d="M -30 2 Q -20 -24 6 -46" fill="none" stroke="#D9698F" strokeWidth={8} strokeLinecap="round" /></g> : null)}
        </g>
        {presa(m1, 1)}{presa(m2, 2)}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={x + recuo + abalo(tc + 0.8, 6)} y={y} w={w} h={h} transform={`translateY(${(1 - entra) * 900}px) rotate(${Math.sin(T * 2.2) * 0.8 + golpe * 3}deg)`} />
      <Desenho>
        {vem > 0 ? <Coxa x={presaJa ? 1500 + Math.sin(tr * 26) * 16 * Math.exp(-tr * 4) : cx3} y={MEIO + 40 - mix(Math.abs(Math.sin(T * 12)) * 34, 34, ultimo)} s={1.35} giro={mix(Math.sin(T * 12) * 9, 8, ultimo) + Math.sin(tr * 24) * 12 * Math.exp(-tr * 4)} passo={Math.sin(T * 24) * 26 * (1 - ultimo) + Math.sin(T * 9) * 9 * espera} medo={presaJa ? 1 - espera * 0.8 : 1} /> : null}
        {PRESOS.map(([ex, ey, g], i) => {
          const q = P(td + i * 0.13, 0.2, linear), t0 = T - td - i * 0.13 - 0.2
          return q > 0 ? <Espinho key={i} x={mix(dir, ex, q)} y={mix(MEIO, ey, q)} g={g + (t0 > 0 ? Math.sin(t0 * 40) * 5 * Math.exp(-t0 * 6) : 0)} /> : null
        })}
        {ultimo > 0 ? <Espinho x={mix(dir, 1650, ultimo)} y={MEIO + 28} g={(presaJa ? Math.sin(tr * 40) * 4 * Math.exp(-tr * 6) : 0)} /> : null}
        {[0, 1, 2].map((i) => { const n = P((campos.tempoEspera ?? 10.8) + i * 0.16, 0.25, quica); return n > 0 ? <circle key={i} cx={1450 + i * 58} cy={385 - Math.sin(T * 6 - i) * 6} r={17 * n} fill="#111" /> : null })}
      </Desenho>
    </Pagina>
  )
}
