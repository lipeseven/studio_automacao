import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, OlhoFenda, Desenho, Pasta, Rasgo, Tela, cai, cam, limita, mix, num, quica, suave, tempos, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Despacho pela fenda',
  descricao: 'Arte em tela cheia onde uma fenda se rasga; pastas voam em arco e são sugadas por ela uma a uma, e a fenda se fecha como quem engole.',
  motor: 'remotion',
  campos: {
    ...cam(), fendaX: num('Fenda: X na tela (0 a 1)', 0.66), fendaY: num('Fenda: Y na tela (0 a 1)', 0.48), tempoAbre: num('A fenda se abre em (s)', 0.1),
    itens: txt('Pastas (separadas por |)'), temposItens: txt('Cada pasta é sugada em (s)', '0.36 0.58 0.8'), tempoEngole: num('A fenda engole em (s)', 1.5),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const x = (campos.fendaX ?? 0.66) * 1920, y = (campos.fendaY ?? 0.48) * 1080, te = campos.tempoEngole ?? 1.5, ts = tempos(campos.temposItens)
  const abre = P(campos.tempoAbre, 0.4, quica), engole = P(te, 0.3, suave), itens = String(campos.itens ?? '').split('|').map((s) => s.trim()).filter(Boolean)
  const hw = 135 * abre * (1 - engole * 0.93) + abalo(te, 10) + Math.sin(T * 9) * 5 * abre
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(te, 14, 5)}>
      <Brilho x={x} y={y} r={620} o={abre * 0.5 * (1 - engole * 0.4)} cor="170,60,240" />
      <Rasgo cx={x} cy={y} hw={Math.max(0, hw)} hh={430 * Math.min(1.05, abre)} s={6}><Desenho><OlhoFenda x={x} y={y + 10} r={120} abre={0.7 * abre} olhar={Math.sin(T * 6) * 0.4} giro={8} /></Desenho></Rasgo>
      {itens.map((t, i) => {
        const u = limita((T - (ts[i] ?? 0) + 0.3) / 0.95), q = cai(u), px = mix(-560, x, q), py = mix(330 + i * 240, y, q) - Math.sin(u * Math.PI) * 130
        return u < 1 ? <Pasta key={i} x={px - 380} y={py - 85} w={760} h={170} texto={t} tam={66} transform={`rotate(${mix(-8, 70, q)}deg) scale(${mix(1, 0.05, q * q)})`} carimbo={1} /> : null
      })}
    </Tela>
  )
}
