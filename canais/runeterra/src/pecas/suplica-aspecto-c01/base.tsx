import React from 'react'
import { Boneco } from '../alinhamento-c08/base'
import { OURO } from '../nega-pergunta-c09/base'

// Partes comuns das peças novas do capítulo 1: a guerreira Asose (a mesma figura em todas as cenas do conto) e o escudo dela.
export const AZUL_ESCUDO = '#2C3A86'

// Escudo redondo centrado em (0, 0), raio 100. racha = 0 a 1.
export const Escudo = ({ racha = 0, luz = 0 }: { racha?: number; luz?: number }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {luz > 0 ? <circle r={128} fill="#FFE79A" opacity={0.55 * luz} /> : null}
    <circle r={100} fill={AZUL_ESCUDO} stroke="#111" strokeWidth={9} />
    <circle r={80} fill="none" stroke={OURO} strokeWidth={12} />
    <path d="M 0 -52 L 13 -14 L 52 0 L 13 14 L 0 52 L -13 14 L -52 0 L -13 -14 Z" fill={OURO} stroke="#111" strokeWidth={6} />
    {racha > 0 ? <path d="M 22 -100 L 2 -56 L 26 -20 L -8 14 L 14 50 L -10 98" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - racha} fill="none" stroke="#111" strokeWidth={10} /> : null}
  </g>
)

// Pés em (x, y), cerca de 200 de altura. ergue = 0 a 1: o escudo sobe do lado do corpo para a frente do rosto.
export const Asose = ({ x, y, s = 1, sy, giro = 0, o = 1, passo = 0, ergue = 0, racha = 0, linha, comEscudo = true }: { x: number; y: number; s?: number; sy?: number; giro?: number; o?: number; passo?: number; ergue?: number; racha?: number; linha?: string; comEscudo?: boolean }) => (
  <Boneco x={x} y={y} s={s} sy={sy} giro={giro} o={o} passo={passo} linha={linha} cor="#4A2C1C">
    <path d="M -29 -20 L -24 -84 L 24 -84 L 29 -20 Q 0 -8 -29 -20 Z" fill="#8C1F1F" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    <path d="M -26 -112 Q 0 -134 26 -112 L 24 -84 L -24 -84 Z" fill="#C98A1E" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    <path d="M -28 -168 Q -32 -206 2 -204 Q 34 -202 29 -168 Q 0 -188 -28 -168 Z M 24 -180 Q 58 -168 50 -112 Q 40 -92 36 -112 Q 38 -152 20 -168 Z" fill="#1B120E" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
    {comEscudo ? <g transform={`translate(${-46 + ergue * 2} ${-76 - ergue * 96}) scale(0.56)`}><Escudo racha={racha} /></g> : null}
  </Boneco>
)
