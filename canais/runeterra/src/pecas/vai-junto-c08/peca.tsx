import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cai, cam, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Destino caído, vai junto',
  descricao: 'Página branca: dois quadros diante de uma estrada; a cidade do destino, no fim dela, entorta e desaba. O primeiro segue assim mesmo, o segundo hesita, corre e se encosta nele. Para quem acompanha alguém sabendo que vai dar errado.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quem segue na frente'), ...cam('2', 'Quem decide ir junto'),
    destino: txt('Nome do destino'), tempoDestino: num('Nome do destino em (s)', 0.66), tempoCai: num('O destino desaba em (s)', 1.8),
    tempoVai: num('O segundo corre e se junta em (s)', 3.24), frase: txt('Frase do fim'), tempoFrase: num('Frase do fim em (s)', 3.24),
  },
}

const CHAO = 800
const TORRES = [[1360, 150, 90], [1450, 250, 100], [1552, 190, 96], [1650, 310, 110], [1762, 170, 92]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0), b = useArte(campos, frame, quadros, '2', 0)
  const tc = campos.tempoCai ?? 1.8, tv = campos.tempoVai ?? 3.24
  const para = P(tc, 0.3), segue = P(tc + 0.85, 1.5, suave), corre = P(tv, 0.5, quica), recua = P(tc, 0.3, quica) * (1 - P(tv - 0.12, 0.2))
  const xa = mix(560, 600, Math.min(1, T / tc)) + segue * 130, anda = Math.max(1 - para, Math.sin(segue * Math.PI))
  const xb = mix(80, xa - 425, corre), pulo = corre > 0 && corre < 1 ? Math.abs(Math.sin(corre * Math.PI * 2)) * 60 : 0
  const n = P(campos.tempoDestino, 0.35, quica), nCai = P(tc + 0.1, 0.75, suave), f = P(campos.tempoFrase, 0.35, quica)
  const treme = abalo(tc + 0.35, 13)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(0, ${treme}px)` }}>
        <Desenho>
          <g stroke="#111" strokeWidth={8} strokeLinejoin="round">
            {TORRES.map(([x, h, w], i) => {
              const q = P(tc + i * 0.07, 0.65, cai), lado = i < 2 ? -1 : 1
              return (
                <g key={i} transform={`translate(${x + w / 2} ${CHAO}) rotate(${lado * q * (58 + rnd(i) * 26)}) translate(0 ${q * 34}) scale(1 ${1 - q * 0.45})`}>
                  <path d={`M ${-w / 2} 6 L ${-w / 2 + 5} ${-h} ${i % 2 ? `Q 0 ${-h - 76} ${w / 2 - 5} ${-h}` : `L ${-w / 4} ${-h} v 24 h ${w / 4} v -24 L ${w / 2 - 5} ${-h}`} L ${w / 2} 6 Z`} fill={i % 2 ? '#E6C28A' : '#D2A768'} />
                  {q < 0.4 ? <path d={`M ${-9} ${-h + 66} v 30 M ${16} ${-h + 66} v 30`} strokeWidth={9} strokeLinecap="round" /> : null}
                </g>
              )
            })}
          </g>
          {Array.from({ length: 12 }, (_, i) => { const v = Math.max(0, Math.min(1, (T - tc - 0.2 - rnd(i) * 0.35) / 1.1)); return v > 0 ? <circle key={i} cx={1330 + rnd(i + 4) * 540} cy={CHAO - 10 - v * 170 * rnd(i + 7)} r={26 + v * 70} fill="#CDB38C" opacity={0.7 * Math.sin(v * Math.PI)} /> : null })}
          <path d={`M 40 ${CHAO + 6} Q 560 ${CHAO - 8} 1080 ${CHAO + 7} T 1890 ${CHAO}`} fill="none" stroke="#111" strokeWidth={10} strokeLinecap="round" />
          <path d={`M 70 ${CHAO + 44} H 1850`} stroke="#111" strokeWidth={8} strokeDasharray="44 32" strokeLinecap="round" />
        </Desenho>
        <Quadro src={campos.imagem2} a={b} x={xb} y={CHAO - 450} w={410} h={440} origem="50% 100%" transform={`translate(0, ${-pulo - Math.abs(Math.sin(T * 5)) * 7 * (1 - para)}px) rotate(${-recua * 7 + (corre > 0 ? Math.sin(corre * Math.PI) * 9 : 0) + Math.sin(T * 2) * 0.8}deg)`} />
        <Quadro src={campos.imagem} a={a} x={xa} y={CHAO - 450} w={410} h={440} origem="50% 100%" transform={`translate(0, ${-Math.abs(Math.sin(T * 5.5)) * 14 * anda}px) rotate(${Math.sin(T * 5.5) * 2.2 * anda + abalo(tv + 0.25, 5)}deg)`} />
      </div>
      <Texto x={1605} y={385} tam={100} o={n * (1 - P(tc + 0.35, 0.5))} dy={(1 - n) * -60 + nCai * 330} giro={nCai * 24}>{campos.destino}</Texto>
      <Texto x={620} y={940} tam={136} o={f} dy={(1 - f) * 80}>{campos.frase}</Texto>
    </Pagina>
  )
}
