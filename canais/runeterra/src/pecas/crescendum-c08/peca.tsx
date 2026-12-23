import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Anel, Boneco, C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, suave, Texto, Traco, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Lâmina que dá a volta',
  descricao: 'Retrato no centro com inimigos dos dois lados; uma lâmina em anel sai do quadro, derruba um lado, passa por trás, derruba o outro e volta. Para o golpe que encerra a luta.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), nome: txt('Nome da arma', 'Crescendum'), tempoNome: num('Nome entra em (s)', 0.05), tempoLamina: num('A lâmina aparece em (s)', 0.9), tempoCorta: num('A lâmina dá a volta em (s)', 1.6), duracaoVolta: num('Duração da volta (s)', 0.95) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCorta ?? 1.6, dv = campos.duracaoVolta ?? 0.95, nome = P(campos.tempoNome, 0.4, quica), surge = P(campos.tempoLamina, 0.4, quica), volta = P(tc, dv, (t) => t), chega = P(0, 0.4, quica)
  const onde = (q: number) => [960 - Math.sin(q * Math.PI * 2) * 790, 520 + (1 - Math.cos(q * Math.PI * 2)) * 190] as const
  const [lx, ly] = onde(volta), atras = volta > 0.36 && volta < 0.64
  const lamina = surge > 0 ? <Desenho>
    {volta > 0 && volta < 1 ? <path d={Array.from({ length: 9 }, (_, i) => { const [x, y] = onde(Math.max(0, volta - i * 0.017)); return `${i ? 'L' : 'M'} ${x} ${y}` }).join(' ')} fill="none" stroke="#9FC4E8" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" opacity={0.45} /> : null}
    <g transform={`translate(${lx} ${ly}) rotate(${T * 900}) scale(${surge * 1.35 * (atras ? 0.85 : 1)})`}><Anel /></g>
  </Desenho> : null
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[60, 962]} ate={[1860, 960]} q={1} s={4} />
        {[[230, 0.2], [430, 0.15], [1500, 0.7], [1700, 0.75]].map(([x, q0], i) => {
          const k = i < 2 ? -1 : 1, c = P(tc + q0 * dv, 0.5, suave), ch = P(i * 0.06, 0.4, quica)
          return <Boneco key={i} x={x + k * c * 60 + (1 - ch) * k * 400 - k * (1 - c) * P(0.3, 1.2) * 34} y={962 - Math.sin(c * Math.PI) * 130} s={-k * 1.35} sy={1.35} cor="#7A2A10" capuz giro={k * c * 88 + Math.sin(T * 10 + i) * 4 * (1 - c)} />
        })}
      </Desenho>
      {atras ? lamina : null}
      <Quadro src={campos.imagem} a={a} x={640} y={165} w={640} h={700} origem="50% 100%" transform={`translateY(${(1 - chega) * 60}px) rotate(${mix(0, -2.5, P(tc, 0.15)) + 2.5 * P(tc + dv - 0.05, 0.3, quica) + abalo(tc + dv, 0.8)}deg)`} />
      {atras ? null : lamina}
      <Texto x={960} y={1022} tam={90} o={nome} dy={(1 - nome) * 90}>{campos.nome}</Texto>
    </Pagina>
  )
}
