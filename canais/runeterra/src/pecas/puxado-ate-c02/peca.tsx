import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Quadro, Tela, Texto, cam, mix, naTela, num, quica, solta, suave, tempos, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Puxado até alguém',
  descricao: 'Arte em tela cheia: fios saem de uma figura da arte e puxam, aos trancos, o retrato redondo de outro personagem; ele para antes de chegar e uma interrogação cresce entre os dois.',
  motor: 'remotion',
  campos: {
    ...cam('', 'Arte de quem puxa'), ...cam('2', 'Retrato de quem é puxado'), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778),
    alvoX: num('Quem puxa: X na arte (0 a 1)', 0.5), alvoY: num('Quem puxa: Y na arte (0 a 1)', 0.42),
    temposPuxa: txt('Trancos do puxão (s, separados por espaço)', '1.6 2.3 3'), tempoPergunta: num('Interrogação em (s)', 4),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5), b = useArte(campos, frame, quadros, '2', 0.6)
  const [ax, ay] = naTela(a, campos.proporcaoArte || 1.7778)(campos.alvoX ?? 0.5, campos.alvoY ?? 0.42)
  const ts = tempos(campos.temposPuxa), t0 = ts[0] ?? 1.6, tp = campos.tempoPergunta ?? 4
  const passeia = P(0, Math.max(0.5, t0), suave), puxa = ts.reduce((s, t) => s + P(t, 0.55, quica), 0) / Math.max(1, ts.length)
  const fios = P(t0, 0.5, solta), tenso = P(tp, 1.5, suave), perg = P(tp, 0.5, quica)
  // Passeia curioso pelo pé da tela; depois é arrastado e para antes de chegar.
  const x = mix(mix(-220, 400, passeia), ax - 430, puxa) + Math.sin(T * 47) * 5 * tenso
  const y = mix(870 - Math.abs(Math.sin(T * 5)) * 36 * (1 - Math.min(1, puxa * 3)), ay + 90, puxa) + Math.cos(T * 53) * 4 * tenso
  const estica = 0.05 * tenso + 0.03 * Math.min(1, fios) * Math.sin(T * 9)
  return (
    <Tela src={campos.imagem} a={a}>
      <Desenho>
        {fios > 0 ? [0, 1, 2, 3, 4].map((i) => {
          const o = (i - 2) * 38, mx = mix(ax, x, 0.5), my = mix(ay, y, 0.5) + (i - 2) * 46 * (1 - puxa * 0.6) + Math.sin(T * 6 + i * 2) * 16
          const d = `M ${ax} ${ay} Q ${mx} ${my} ${x + 120} ${y + o}`
          return <g key={i} fill="none" strokeLinecap="round"><path d={d} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - fios} stroke="#1B0B2E" strokeWidth={15} /><path d={d} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - fios} stroke="#D77BFF" strokeWidth={5} /></g>
        }) : null}
      </Desenho>
      <Quadro redondo src={campos.imagem2} a={b} x={x - 165} y={y - 165} w={330} h={330} transform={`rotate(${(1 - passeia) * -90 + Math.sin(T * 5) * 5 * (1 - tenso)}deg) scale(${1 + estica}, ${1 - estica})`} />
      <Texto x={(x + ax) / 2 + 20} y={y - 250} tam={270} claro o={perg} esc={0.5 + 0.5 * perg + tenso * 0.18} giro={8 + Math.sin(T * 2.4) * 4}>{'?'}</Texto>
    </Tela>
  )
}
