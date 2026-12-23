import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Linha que não fica reta',
  descricao: 'A arte em círculo gira como chave e estica uma linha torta até ela ficar reta; quando as pessoas andam por ela, a linha se contorce de novo e a chave é jogada para trás. Para o que não dá para consertar.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoAperta: num('A chave aperta em (s)', 1.84), palavra: txt('Palavra sobre a linha', 'destino'), tempoPalavra: num('Palavra entra em (s)', 2.48), tempoGente: num('As pessoas entram em (s)', 3.92), tempoTorce: num('A linha se contorce em (s)', 4.26) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAperta ?? 1.84, tt = campos.tempoTorce ?? 4.26
  const rola = P(0, 0.6, quica), g1 = P(ta, 0.3, quica), g2 = P(ta + 0.42, 0.3, quica), g3 = P(ta + 0.84, 0.3, quica), reto = (g1 + g2 + g3) / 3, torce = P(tt, 0.7, quica), pal = P(campos.tempoPalavra, 0.4, quica)
  const linha = (x: number) => {
    const u = (x - 60) / 1160, ponta = Math.min(1, (1 - u) * 5) * Math.min(1, u * 8 + 0.2)
    return 720 + ponta * ((1 - reto) * (Math.sin(u * 15 + T * 0.9) * 46 + Math.sin(u * 27) * 18) + torce * (Math.sin(u * 11 - T * 2.6) * 95 + Math.sin(u * 19 + T * 1.7) * 38))
  }
  let d = ''
  for (let i = 0; i <= 90; i++) { const x = 60 + (i / 90) * 1160 * P(0.1, 0.8, suave); d += `${i ? 'L' : 'M'} ${x.toFixed(1)} ${linha(x).toFixed(1)} ` }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d={d} stroke="#111" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {[0, 1, 2].map((i) => {
          const q = P((campos.tempoGente ?? 3.92) + i * 0.22, 2.2, (t) => t), x = mix(-60, 990 - i * 270, q), incl = (Math.atan2(linha(x + 14) - linha(x - 14), 28) * 180) / Math.PI
          return q > 0 ? <Boneco key={i} x={x} y={linha(Math.max(60, x)) - 8} s={1.05 - i * 0.08} cor={['#5A3324', '#3E5C8A', '#2F5B3A'][i]} passo={q < 1 ? Math.sin(T * 13 + i) * 25 : 0} giro={incl * 0.45} /> : null
        })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={1170} y={270} w={640} h={640} redondo transform={`translate(${(1 - rola) * 900 + torce * 46}px, ${-torce * 18}px) rotate(${(1 - rola) * 200 - 26 + (g1 + g2 + g3) * 15 - torce * 38 + Math.sin(T * 9) * torce * 1.2}deg)`} />
      <Texto x={600} y={430} tam={130} o={pal} dy={(1 - pal) * -120 + torce * Math.sin(T * 4) * 12} giro={torce * (-7 + Math.sin(T * 5) * 3)}>{campos.palavra}</Texto>
    </Pagina>
  )
}
