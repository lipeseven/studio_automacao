import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Guerreira, mix, num, pag, Pagina, Quadro, quica, rnd, suave, Traco, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Gigante em cacos',
  descricao: 'Guerreiros marcham ao lado do quadro do personagem até dar de cara com um Ascendido desenhado, enorme, que se ergue atrás de uma cidade; na palavra, o corpo dele se abre em pedaços que ficam pairando, e a cidade escurece sob as garras. Para seres quebrados que ainda mandam.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoMarcham: num('Os guerreiros entram em (s)', 0.26), tempoErgue: num('O gigante se ergue em (s)', 2.42), tempoQuebra: num('O corpo se abre em pedaços em (s)', 3.9), tempoToma: num('Ele toma a cidade em (s)', 4.92) },
}

type Caco = { d: string; x: number; y: number; cor: string }
const O = '#B98A2E', E = '#6E4E1C', L = '#2E4FA3'
const CACOS: Caco[] = [
  { d: 'M -168 -330 L -44 -396 L -34 -510 L 18 -412 L 58 -500 L 78 -384 L 66 -300 L -44 -292 Z', x: -40, y: -380, cor: O },
  { d: 'M -150 -312 L -40 -276 L 46 -284 L 24 -246 L -104 -264 Z', x: -50, y: -280, cor: E },
  { d: 'M -172 -226 L -6 -240 L -24 -62 L -124 -92 Z', x: -85, y: -155, cor: O }, { d: 'M 10 -240 L 190 -222 L 132 -72 L -8 -62 Z', x: 80, y: -150, cor: E }, { d: 'M -112 -72 L 122 -56 L 82 92 L -72 82 Z', x: 5, y: 10, cor: L },
  { d: 'M -292 -232 L -186 -252 L -182 -150 L -272 -130 Z', x: -235, y: -190, cor: L }, { d: 'M -292 -110 L -202 -120 L -232 42 L -322 32 Z', x: -262, y: -40, cor: O }, { d: 'M -334 46 L -230 52 L -238 136 L -274 92 L -300 146 L -320 94 L -354 124 Z', x: -285, y: 92, cor: E },
  { d: 'M 206 -248 L 306 -226 L 288 -126 L 200 -146 Z', x: 250, y: -188, cor: O }, { d: 'M 216 -118 L 304 -106 L 334 36 L 246 44 Z', x: 275, y: -36, cor: E }, { d: 'M 244 54 L 344 48 L 362 126 L 328 96 L 310 148 L 284 94 L 248 138 Z', x: 300, y: 94, cor: L },
]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoMarcham ?? 0.26, te = campos.tempoErgue ?? 2.42, tq = campos.tempoQuebra ?? 3.9, tt = campos.tempoToma ?? 4.92
  const chega = P(0, 0.5, quica), cidade = P(0.5, 0.6, quica), ergue = P(te, 1.1, quica), susto = P(te + 0.25, 0.3, quica), quebra = P(tq, 0.4, quica), toma = P(tt, 0.7, suave)
  const treme = T > te && ergue < 1 ? Math.sin(T * 50) * 5 : 0
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={170} y={170} w={620} h={730} transform={`translate(${-susto * 34 + treme * 0.5}px, ${(1 - chega) * 1000}px) rotate(${-susto * 2.4}deg)`} />
      <Desenho>
        {ergue > 0 ? <g transform={`translate(${1500 + abalo(tq, 16)} ${mix(1420, 600, ergue) + Math.sin(T * 1.5) * 8 + toma * 34}) scale(0.92)`}>
          <ellipse cx={0} cy={-150} rx={190} ry={270} fill="#C084FF" opacity={quebra * (0.5 + 0.15 * Math.sin(T * 6))} />
          {CACOS.map((c, i) => {
            const paira = quebra * Math.sin(T * 1.9 + i * 1.4), braco = Math.abs(c.x) > 220 && c.y > -100 ? toma : 0
            return (
              <g key={i} transform={`translate(${c.x * 0.2 * quebra + paira * 6 - Math.sign(c.x) * braco * 70} ${(c.y + 150) * 0.17 * quebra + paira * 9 + braco * 96}) rotate(${(rnd(i) - 0.5) * 22 * quebra + paira * 2} ${c.x} ${c.y})`}>
                <path d={c.d} fill={c.cor} stroke="#111" strokeWidth={9} strokeLinejoin="round" />
                {i === 0 ? <><path d="M -62 -352 L -8 -364 L -22 -338 Z" fill="#fff" stroke="#111" strokeWidth={5} /><circle cx={-28} cy={-351} r={7 + quebra * 3} fill="#8E3BD6" /></> : null}
                {i === 2 || i === 3 ? <path d={`M ${c.x - 34} ${c.y - 30} l 26 34 l 34 -20`} stroke="#FFD75A" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
              </g>
            )
          })}
          {quebra > 0 ? Array.from({ length: 14 }, (_, i) => { const g = i * 0.45 + T * 0.7, r = 230 + rnd(i) * 130; return <path key={i} transform={`translate(${Math.cos(g) * r * quebra} ${-150 + Math.sin(g) * r * 0.75 * quebra}) rotate(${T * 60 + i * 40})`} d="M -10 -8 L 11 -4 L 2 11 Z" fill={i % 2 ? O : L} stroke="#111" strokeWidth={4} opacity={quebra} /> }) : null}
        </g> : null}
        <g transform={`translate(${treme} ${(1 - cidade) * 420})`} strokeLinejoin="round">
          {[[1140, 120, 130], [1264, 176, 104], [1372, 110, 150], [1528, 204, 110], [1642, 132, 124], [1770, 90, 96]].map(([x, h, w], i) => {
            const cede = toma * (8 + rnd(i) * 22)
            return <g key={i} transform={`translate(${x} ${1004 + cede * 0.5}) rotate(${(rnd(i + 4) - 0.5) * toma * 16})`}><path d={`M 0 0 L 8 ${-h} L ${w - 8} ${-h} L ${w} 0 Z`} fill="#E0BE7A" stroke="#111" strokeWidth={8} /><path d={`M 0 0 L 8 ${-h} L ${w - 8} ${-h} L ${w} 0 Z`} fill="#3A2456" opacity={toma * 0.85} />{i % 2 ? <path d={`M 18 ${-h} Q ${w / 2} ${-h - 74} ${w - 18} ${-h} Z`} fill={toma > 0.5 ? '#6E4E1C' : '#EDB021'} stroke="#111" strokeWidth={8} /> : null}<rect x={w / 2 - 13} y={-h * 0.62} width={26} height={34} rx={12} fill={toma > 0.5 ? '#D9A6FF' : '#5A3A22'} /></g>
          })}
        </g>
        <Traco de={[90, 1008]} ate={[1880, 1004]} q={P(0.1, 0.7)} s={6} w={10} />
        {[0, 1, 2].map((i) => { const q = P(tg + i * 0.16, 1.5, suave), m = q > 0 && q < 1; return q > 0 ? <Guerreira key={i} x={mix(-220, 1040 - i * 104, q) - susto * (56 + i * 12)} y={1006 - (m ? Math.abs(Math.sin(T * 10 + i)) * 16 : 0)} s={1.12} giro={m ? 4 : -susto * 11} lanca={susto * 48} /> : null })}
      </Desenho>
    </Pagina>
  )
}
