import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Midia, Texto, cam, mix, num, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Quebra-cabeça que se fecha',
  descricao: 'Tela cheia: a arte flutua em peças de quebra-cabeça espalhadas no escuro; na palavra elas correm para o lugar e a última se encaixa com um estalo. Para quem junta pistas e entende a história.',
  motor: 'remotion',
  campos: { ...cam(), nome: txt('Nome sobre a arte'), tempoNome: num('Nome em (s)', 1.54), tempoJunta: num('As peças se juntam em (s)', 2.4), tempoEncaixa: num('A última encaixa em (s)', 2.92), corFundo: { tipo: 'cor', rotulo: 'Cor do fundo', padrao: '#1B0B2E' } },
}

const COL = 5, LIN = 3, W = 1920 / COL, H = 1080 / LIN
// Lado de uma peça, de A a B, com o dente para um lado (s = 1 ou -1) ou reto (0).
function lado(ax: number, ay: number, bx: number, by: number, s: number) {
  if (!s) return `L ${bx} ${by} `
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L
  const p = (t: number, k: number) => `${(ax + dx * t + nx * k * s).toFixed(1)} ${(ay + dy * t + ny * k * s).toFixed(1)}`
  return `L ${p(0.41, 0)} C ${p(0.43, 26)} ${p(0.29, 44)} ${p(0.36, 72)} C ${p(0.42, 98)} ${p(0.58, 98)} ${p(0.64, 72)} C ${p(0.71, 44)} ${p(0.57, 26)} ${p(0.59, 0)} L ${bx} ${by} `
}
const h = (l: number, c: number) => (l === 0 || l === LIN ? 0 : rnd(l * 7 + c) > 0.5 ? 1 : -1)
const v = (l: number, c: number) => (c === 0 || c === COL ? 0 : rnd(l * 11 + c + 60) > 0.5 ? 1 : -1)
const PECAS = Array.from({ length: COL * LIN }, (_, i) => {
  const c = i % COL, l = Math.floor(i / COL), x = c * W, y = l * H
  return { c, l, d: `M ${x} ${y} ${lado(x, y, x + W, y, h(l, c))}${lado(x + W, y, x + W, y + H, v(l, c + 1))}${lado(x + W, y + H, x, y + H, -h(l + 1, c))}${lado(x, y + H, x, y, -v(l, c))}Z` }
})
const ULTIMA = 7

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tj = campos.tempoJunta ?? 2.4, te = campos.tempoEncaixa ?? 2.92, espalha = P(0, 0.7, solta), linha = 1 - P(te + 0.35, 0.5), nome = P(campos.tempoNome, 0.4, quica)
  const ordem = [...PECAS.keys()].sort((p, q) => Number(p === ULTIMA) - Number(q === ULTIMA))
  return (
    <AbsoluteFill style={{ background: campos.corFundo ?? '#1B0B2E', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${abalo(te + 0.12, 9)}px, 0) scale(1.02)` }}>
        {ordem.map((i) => {
          const { c, l, d } = PECAS[i], fim = i === ULTIMA, k = fim ? P(te - 0.08, 0.24, quica) : P(tj + rnd(i) * 0.16, 0.42, suave), solto = 1 - k
          const dx = ((c - 2) * 95 + (rnd(i + 5) - 0.5) * 210 + Math.sin(T * 1.1 + i) * 24) * solto, dy = ((l - 1) * 90 + (rnd(i + 15) - 0.5) * 230 + Math.cos(T * 0.9 + i * 2) * 24 - (fim ? 40 : 0)) * solto
          const giro = ((rnd(i + 25) - 0.5) * 90 + Math.sin(T * 0.8 + i) * 9) * solto, esc = mix(1, fim ? 1.02 : 0.66, solto) * mix(1.7, 1, espalha)
          return (
            <div key={i} style={{ position: 'absolute', inset: 0, transformOrigin: `${(c + 0.5) * W}px ${(l + 0.5) * H}px`, transform: `translate(${dx * mix(2.4, 1, espalha)}px, ${dy * mix(2.4, 1, espalha)}px) rotate(${giro}deg) scale(${esc})` }}>
              <div style={{ position: 'absolute', inset: 0, clipPath: `path('${d}')` }}><Midia src={campos.imagem} a={a} /></div>
              {linha > 0 ? <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d={d} fill="none" stroke="#111" strokeWidth={8} strokeLinejoin="round" opacity={linha} /></svg> : null}
            </div>
          )
        })}
      </div>
      <Texto x={960} y={930} tam={170} claro o={nome} dy={(1 - nome) * 70}>{campos.nome}</Texto>
    </AbsoluteFill>
  )
}
