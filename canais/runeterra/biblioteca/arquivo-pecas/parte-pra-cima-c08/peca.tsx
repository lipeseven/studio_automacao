import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Sol, solta, suave, Texto, Tocha, Traco, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Parte pra cima',
  descricao: 'Um guerreiro desenhado é cercado por fanáticos com tochas; o quadro do personagem observa, toma impulso e se joga no cerco, mandando todo mundo pelos ares. Para resgates no meio da briga.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), cercado: txt('Quem está cercado', 'bárbaro'), tempoCercado: num('O cercado aparece em (s)', 1.12), tempoCerca: num('O cerco fecha em (s)', 1.58), inimigos: txt('Nome dos inimigos', 'os Ardentes'), tempoInimigos: num('Nome dos inimigos em (s)', 2.34), tempoRaiva: num('Os inimigos atiçam em (s)', 3.24), tempoAtaca: num('O quadro ataca em (s)', 4.8) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoAtaca ?? 4.8, bate = tt + 0.36, chega = P(0, 0.45, quica), barb = P(campos.tempoCercado, 0.45, quica), nome = P(campos.tempoInimigos, 0.4, quica), some = P(tt, 0.7, suave), raiva = P(campos.tempoRaiva, 0.3) * (1 - P(bate, 0.1)), impulso = P(tt - 0.4, 0.38, suave) * (1 - P(tt, 0.12)), voo = P(tt, 0.38, suave)
  const espia = P(0.55, 0.5, suave) * (1 - voo)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[60, 962]} ate={[1860, 958]} q={P(0, 0.4)} s={4} />
        {barb > 0 ? <Boneco x={1340 + abalo(bate, 14)} y={mix(1320, 956, barb)} s={1.75} cor="#6B4A2C" pose={T > bate ? 'bracos' : 'pe'} giro={Math.sin(T * 7) * 5 * (1 - P(bate, 0.3))}>
          <path d="M -40 -132 Q 0 -96 40 -132 L 46 -96 L 24 -106 L 8 -86 L -10 -106 L -28 -86 L -46 -100 Z" fill="#E8DCC2" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <path d="M -27 -176 Q 0 -214 27 -176 Z" fill="#9AA0AC" stroke="#111" strokeWidth={4} /><path d="M -25 -184 Q -56 -190 -54 -224 Q -38 -204 -18 -198 Z M 25 -184 Q 56 -190 54 -224 Q 38 -204 18 -198 Z" fill="#fff" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
        </Boneco> : null}
        {[1010, 1130, 1550, 1670, 1790].map((x, i) => {
          const lado = x < 1340 ? 1 : -1, q = P((campos.tempoCerca ?? 1.58) + i * 0.1, 0.6), t = Math.max(0, T - bate - (i > 1 ? 0.12 + i * 0.03 : i * 0.04)), v = lado > 0 ? -150 - i * 130 : 260 + i * 80
          return q > 0 ? (
            <Boneco key={i} x={mix(x + (lado > 0 ? -160 : 420), x, q) + lado * raiva * (26 + Math.sin(T * 11 + i) * 14) + v * t} y={990 + (i % 2) * 34 - (t > 0 ? 1500 * t - 1700 * t * t : Math.abs(Math.sin(T * 6 + i)) * 10)} s={lado * 1.12} sy={1.12} cor="#7A2A10" capuz passo={q < 1 ? Math.sin(T * 17) * 30 : 0} giro={t * (lado > 0 ? -420 : 380)} o={q}>
              <Tocha T={T} i={i} apaga={-raiva * 0.4} /><g transform="translate(0 -84) scale(0.21)"><Sol T={T} /></g>
            </Boneco>
          ) : null
        })}
        {T > bate ? Array.from({ length: 10 }, (_, i) => { const q = solta(Math.min(1, (T - bate) / 0.45)), g = (i / 10) * 6.28; return <path key={i} d={`M ${1050 + Math.cos(g) * (120 + q * 260)} ${780 + Math.sin(g) * (120 + q * 230)} l ${Math.cos(g) * 90 * (1 - q)} ${Math.sin(g) * 90 * (1 - q)}`} stroke="#111" strokeWidth={15} strokeLinecap="round" opacity={1 - q} /> }) : null}
      </Desenho>
      <Texto x={1340} y={1020} tam={78} o={barb * (1 - some)}>{campos.cercado}</Texto>
      <Texto x={1390} y={330} tam={116} o={nome * (1 - some)} dy={(1 - nome) * -90 - some * 60} giro={Math.sin(raiva * T * 20) * 0.8}>{campos.inimigos}</Texto>
      <Quadro src={campos.imagem} a={a} x={170} y={205} w={620} h={600} origem="50% 100%" transform={`translate(${espia * 26 - impulso * 80 + voo * 390 + abalo(bate, 18)}px, ${(1 - chega) * 950 + impulso * 24 - Math.sin(voo * Math.PI) * 130 + voo * 90}px) rotate(${espia * 2.5 - impulso * 9 + voo * 8 - P(bate, 0.4, quica) * 6}deg)`} />
    </Pagina>
  )
}
