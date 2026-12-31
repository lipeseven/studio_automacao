import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, num, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Cordas que se rompem',
  descricao: 'Arte em tela cheia atravessada por cordas de instrumento: elas tocam uma a uma, emudecem e depois arrebentam, até sobrar uma só, quase sem som. Para músicos, vozes perdidas e silêncios forçados.',
  motor: 'remotion',
  campos: {
    ...cam(),
    nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 0.3),
    temposToca: txt('Instante em que cada corda toca (s, separados por espaço)', '1.1 1.4 1.68 2.02 2.35'),
    tempoCala: num('As cordas emudecem em (s)', 2.88),
    temposRompe: txt('Instante em que cada corda arrebenta (s, separados por espaço)', '4.66 4.9 5.24 5.62'),
    alturaCordas: num('Altura da primeira corda (px)', 580),
  },
}

const lista = (s: unknown) => String(s ?? '').split(/\s+/).filter(Boolean).map(Number)

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const toca = lista(campos.temposToca ?? '1.1 1.4 1.68 2.02 2.35'), rompe = lista(campos.temposRompe ?? '4.66 4.9 5.24 5.62')
  const cala = P(campos.tempoCala ?? 2.88, 0.6, suave), n = P(campos.tempoNome ?? 0.3, 0.35, quica)
  const y0 = campos.alturaCordas ?? 580
  const tranco = rompe.reduce((s, t) => (T > t ? s + Math.exp(-(T - t) * 9) * Math.sin((T - t) * 60) * 9 : s), 0)
  // A última corda da ordem de quebra que sobra continua inteira.
  const ordem = [1, 4, 0, 3, 2]
  return (
    <Tela src={campos.imagem} a={a} dy={tranco} filtro={`saturate(${1 - cala * 0.45}) brightness(${1 - cala * 0.22})`}>
      <AbsoluteFill style={{ opacity: cala, background: 'radial-gradient(ellipse at 50% 32%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.6) 100%)' }} />
      <Desenho>
        {toca.map((t, i) => {
          const y = y0 + i * 66, estica = P(0.1 + i * 0.07, 0.45, suave)
          const tq = rompe[ordem.indexOf(i)] ?? 1e9
          const r = Math.max(0, T - tq)
          let d: string
          if (r <= 0) {
            const viva = T > t ? (0.45 + 0.55 * Math.exp(-(T - t) * 2.2)) * (1 - cala) : 0
            // Antes de arrebentar a corda treme; a que sobra mal se mexe.
            const tensa = tq < 1e9 ? Math.max(0, 1 - (tq - T) / 0.35) * 9 : cala * (4 + 3 * Math.sin(T * 2))
            const amp = 40 * viva + (T > tq - 0.35 || tq === 1e9 ? tensa : 0)
            d = Array.from({ length: 49 }, (_, k) => {
              const u = k / 48
              return `${k ? 'L' : 'M'} ${(u * 1960 * estica - 20).toFixed(1)} ${(y + Math.sin(u * Math.PI) * amp * Math.sin(T * (58 + i * 7)) + Math.sin(u * Math.PI * 3) * amp * 0.3 * Math.sin(T * 91 + i)).toFixed(1)}`
            }).join(' ')
          } else {
            const bx = 560 + rnd(i + 4) * 800, k = 1 - Math.exp(-r * 5), g = r * r * 900
            const onda = Math.sin(r * 24) * 70 * Math.exp(-r * 4)
            const lado = (x0: number, s: number) => `M ${x0} ${y} Q ${x0 + (bx - x0) * (0.6 - k * 0.2)} ${y + k * 60 + onda} ${bx - s * k * Math.abs(bx - x0) * 0.62} ${y + Math.min(620, g) + onda}`
            d = `${lado(-20, 1)} ${lado(1940, -1)}`
          }
          return (
            <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={r > 0 ? Math.max(0, 1 - Math.max(0, r - 0.5) * 1.6) : 1}>
              <path d={d} stroke="#111" strokeWidth={14 - i} /><path d={d} stroke="#F2E3B4" strokeWidth={8 - i * 0.8} />
            </g>
          )
        })}
      </Desenho>
      <Texto x={960} y={975} tam={124} claro o={n} dy={(1 - n) * 110}>{campos.nome}</Texto>
    </Tela>
  )
}
