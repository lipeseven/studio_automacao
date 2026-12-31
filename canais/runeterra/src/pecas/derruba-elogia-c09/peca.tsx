import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, Traco, cai, cam, limita, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Derruba e elogia',
  descricao: 'Página branca: um retrato redondo atropela o quadro do rival, que tomba no chão; a cada qualidade reconhecida ele tenta se levantar, e na comparação fica de pé ao lado de quem se parece com ele. Para vitórias que terminam em respeito.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Quem cai'), ...cam('2', 'Quem derruba'), ...cam('3', 'Com quem se parece'), tempoBate: num('O golpe em (s)', 1), palavra1: txt('Primeira qualidade'), tempo1: num('Primeira em (s)', 3.72), palavra2: txt('Segunda qualidade'), tempo2: num('Segunda em (s)', 4.38), comparacao: txt('Comparação, embaixo'), tempoCompara: num('Comparação em (s)', 4.98), tempoParecido: num('O parecido aparece em (s)', 5.34) },
}

const X = 640, W = 420, H = 540, CHAO = 930

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), c = useArte(campos, frame, quadros, '3')
  const tb = campos.tempoBate ?? 1, t1 = campos.tempo1 ?? 3.72, t2 = campos.tempo2 ?? 4.38
  const entra = P(0, 0.38, quica), recua = P(0.3, Math.max(0.1, tb - 0.55), suave), vai = P(tb - 0.2, 0.2, cai), volta = P(tb + 0.1, 0.6, suave)
  const queda = P(tb, 0.42, cai), quicou = T > tb + 0.42 ? Math.abs(Math.sin((T - tb - 0.42) * 11)) * 9 * Math.exp(-(T - tb - 0.42) * 5) : 0
  const giro = queda * 90 - quicou - P(t1, 0.4, quica) * 24 - P(t2, 0.4, quica) * 30 - P(campos.tempoCompara, 0.45, quica) * 36
  const bx = 330 - (1 - entra) * 700 - recua * 60 * (1 - vai) + vai * (1 - volta) * 150, p1 = P(t1, 0.35, quica), p2 = P(t2, 0.35, quica), cp = P(campos.tempoCompara, 0.35, quica), par = P(campos.tempoParecido, 0.42, quica), pousa = tb + 0.42
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${abalo(pousa, 16)}px)` }}>
        <Desenho>
          <Traco de={[60, CHAO + 8]} ate={[1870, CHAO + 4]} q={entra} s={7} w={10} />
          {T > pousa && T < pousa + 0.7 ? Array.from({ length: 10 }, (_, i) => { const u = (T - pousa) / 0.7; return <circle key={i} cx={1080 + i * 54 + (rnd(i) - 0.5) * 60 * u} cy={CHAO - Math.sin(u * Math.PI) * (30 + rnd(i + 3) * 60)} r={(12 + rnd(i + 6) * 16) * (1 - u)} fill="#D9CDB8" stroke="#111" strokeWidth={4} /> }) : null}
          {T > tb - 0.04 && T < tb + 0.4 ? <g transform={`translate(630 640) scale(${0.7 + P(tb - 0.04, 0.3, quica) * 0.6})`} opacity={1 - P(tb + 0.18, 0.2)}><path d="M 0 -150 L 34 -58 L 128 -96 L 72 -14 L 150 44 L 54 46 L 40 146 L -18 62 L -104 118 L -66 24 L -156 -8 L -62 -40 L -92 -124 L -20 -64 Z" fill="#FFC23D" stroke="#111" strokeWidth={9} strokeLinejoin="round" /></g> : null}
        </Desenho>
        <Quadro src={campos.imagem} a={a} x={X} y={CHAO - H} w={W} h={H} origem="100% 100%" transform={`translateY(${(1 - entra) * -1000}px) rotate(${giro}deg)`} />
        <Quadro src={campos.imagem2} a={b} x={bx - 190} y={510} w={380} h={380} redondo transform={`translateY(${Math.sin(T * 3) * 7}px) rotate(${vai * (1 - volta) * 14}deg)`} />
        <Quadro src={campos.imagem3} a={c} x={1265} y={515} w={390} h={390} redondo o={Math.min(1, par * 2)} transform={`translateY(${(1 - par) * 420 + Math.sin(T * 3 + 1) * 5}px) scale(${mix(0.5, 1, limita(par))})`} />
      </div>
      <Texto x={1465} y={235} tam={128} o={p1} esc={mix(1.5, 1, p1)} giro={-3}>{campos.palavra1}</Texto>
      <Texto x={1475} y={400} tam={128} o={p2} esc={mix(1.5, 1, p2)} giro={2}>{campos.palavra2}</Texto>
      <Texto x={1460} y={1003} tam={84} o={cp} dy={(1 - cp) * 50}>{campos.comparacao}</Texto>
    </Pagina>
  )
}
