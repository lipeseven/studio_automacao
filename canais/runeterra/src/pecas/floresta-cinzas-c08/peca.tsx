import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Risca, Texto, mix, num, pag, quica, rnd, suave, txt, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Lillia e a floresta que vira cinzas',
  descricao: 'Página branca desenhada: a Lillia tímida no meio da floresta em flor; as copas se desfazem em cinzas, ela murcha junto, e depois brotos nascem um a um até ela erguer a cabeça.',
  motor: 'remotion',
  campos: {
    ...pag,
    nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 0.5),
    tempoTimida: num('Ela se encolhe em (s)', 1.5),
    tempoCinzas: num('Floresta vira cinzas em (s)', 3.9),
    tempoBrotos: num('Brotos nascem em (s)', 5),
    tempoEsperanca: num('Ela ergue a cabeça em (s)', 6.4),
  },
}

const CHAO = 890
const ARVORES = [{ x: 170, s: 0.95 }, { x: 420, s: 1.15 }, { x: 640, s: 0.8 }, { x: 1330, s: 0.85 }, { x: 1540, s: 1.18 }, { x: 1780, s: 0.95 }]
const COPA = [[-70, -330, 74], [66, -340, 80], [0, -410, 86], [-112, -262, 54], [116, -270, 56], [0, -300, 76]]
const LINHA = { stroke: '#111', strokeWidth: 7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Flor({ x, y, s, cor }: { x: number; y: number; s: number; cor: string }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{[0, 72, 144, 216, 288].map((g) => <ellipse key={g} transform={`rotate(${g})`} cy={-20} rx={13} ry={19} fill={cor} stroke="#111" strokeWidth={4} />)}<circle r={10} fill="#FFE08A" stroke="#111" strokeWidth={4} /></g>
}

// Lillia: metade corça, cabelo em forma de botão de flor e o galho com a flor pendurada. Virada para a direita, cascos em y = 0.
function Lillia({ T, baixa, esperanca }: { T: number; baixa: number; esperanca: number }) {
  const respira = Math.sin(T * 2.4) * 3
  const cab = mix(0, 20, baixa), orelha = mix(0, 34, baixa)
  return (
    <g {...LINHA}>
      {/* patas de trás e da frente */}
      {[[-128, 1], [-92, 0], [38, 1], [70, 0]].map(([x, tras]) => <g key={x}><path d={`M ${x} -120 L ${x - 6} -58 L ${x + 2} -14`} fill="none" stroke="#111" strokeWidth={30} /><path d={`M ${x} -120 L ${x - 6} -58 L ${x + 2} -14`} fill="none" stroke={tras ? '#A9745A' : '#C98F70'} strokeWidth={18} /><path d={`M ${x - 13} -16 L ${x + 15} -16 L ${x + 20} 0 L ${x - 15} 0 Z`} fill="#4A3040" strokeWidth={5} /></g>)}
      <path d="M -150 -166 Q -196 -196 -186 -226 Q -152 -220 -138 -186 Z" fill="#FFF4EC" />
      <path d={`M -152 -140 Q -166 -206 -92 -${208 + respira} Q -10 -${218 + respira} 62 -206 Q 104 -188 94 -130 Q 70 -96 0 -102 Q -120 -90 -152 -140 Z`} fill="#C98F70" />
      {[[-112, -172], [-78, -186], [-44, -170], [-92, -148], [-8, -184]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={8} fill="#FFF4EC" stroke="none" />)}
      {/* saia de pétalas e tronco */}
      <g transform={`rotate(${baixa * 9} 60 -200)`}>
        <path d="M 30 -196 L 40 -300 Q 64 -322 92 -300 L 100 -196 Z" fill="#F5D3E6" />
        <path d="M 14 -178 Q 24 -232 62 -236 Q 106 -232 116 -178 Q 98 -164 88 -184 Q 74 -160 62 -184 Q 46 -160 38 -184 Q 28 -166 14 -178 Z" fill="#B98AD8" />
        {/* galho com a flor pendurada */}
        <path d="M 150 -130 Q 164 -300 142 -430 Q 146 -476 200 -470" fill="none" strokeWidth={19} />
        <path d="M 150 -130 Q 164 -300 142 -430 Q 146 -476 200 -470" fill="none" stroke="#8A5A3C" strokeWidth={9} />
        <g transform={`translate(202 -470) rotate(${Math.sin(T * 2.8) * 8})`}>
          <path d="M 0 0 L 0 30" fill="none" strokeWidth={6} />
          <circle cy={66} r={66} fill="#FFD6F0" stroke="none" opacity={esperanca * 0.6} />
          <g transform="translate(0 32)">{[-1, 0, 1].map((k) => <path key={k} transform={`rotate(${k * mix(10, 44, esperanca)})`} d="M 0 0 Q -24 30 0 62 Q 24 30 0 0 Z" fill={k ? '#E77DB4' : '#FFB9DC'} strokeWidth={5} />)}</g>
        </g>
        <path d="M 84 -284 Q 124 -262 150 -286" fill="none" strokeWidth={24} /><path d="M 84 -284 Q 124 -262 150 -286" fill="none" stroke="#FFE3D3" strokeWidth={13} />
        {/* cabeça */}
        <g transform={`translate(66 ${-318 + cab}) rotate(${cab * 0.9})`}>
          <path d={`M -44 -72 L ${-112 + orelha * 0.5} ${-98 + orelha * 1.8} Q -92 -44 -44 -46 Z`} fill="#C98F70" />
          <path d={`M 44 -74 L ${108 - orelha * 0.5} ${-104 + orelha * 1.8} Q 92 -46 46 -48 Z`} fill="#C98F70" />
          <path d="M -58 6 Q -86 -76 -34 -124 Q -8 -150 2 -178 Q 14 -148 40 -124 Q 88 -74 60 6 Q 30 24 0 18 Q -32 24 -58 6 Z" fill="#C48AE0" />
          <path d="M 2 -178 Q -22 -120 -16 -86 M 2 -178 Q 30 -120 24 -86" fill="none" strokeWidth={5} />
          <path d="M -46 -36 Q -48 -76 2 -84 Q 52 -78 50 -36 Q 46 14 4 18 Q -40 14 -46 -36 Z" fill="#FFE3D3" />
          <path d="M -48 -40 Q -34 -84 6 -88 Q 44 -84 52 -42 Q 30 -56 18 -72 Q 2 -50 -48 -40 Z" fill="#D9A6EE" strokeWidth={5} />
          {baixa > 0.6 ? <path d="M -26 -24 Q -17 -16 -8 -24 M 16 -24 Q 25 -16 34 -24" fill="none" strokeWidth={5} /> : <><ellipse cx={-16} cy={-24} rx={8} ry={12} fill="#4B2A66" stroke="none" /><ellipse cx={25} cy={-24} rx={8} ry={12} fill="#4B2A66" stroke="none" /><circle cx={-13} cy={-29} r={3.5} fill="#fff" stroke="none" /><circle cx={28} cy={-29} r={3.5} fill="#fff" stroke="none" /></>}
          <circle cx={-29} cy={-5} r={8} fill="#FF9DB0" stroke="none" opacity={0.75} /><circle cx={38} cy={-5} r={8} fill="#FF9DB0" stroke="none" opacity={0.75} />
          <path d={`M -4 2 Q 5 ${mix(-4, 11, esperanca)} 14 2`} fill="none" strokeWidth={5} />
        </g>
      </g>
    </g>
  )
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const tc = campos.tempoCinzas ?? 3.9, tb = campos.tempoBrotos ?? 5, te = campos.tempoEsperanca ?? 6.4
  const nome = P(campos.tempoNome, 0.35, quica)
  const timida = P(campos.tempoTimida, 0.35) * (1 - P((campos.tempoTimida ?? 1.5) + 0.8, 0.5, suave))
  const luto = P(tc, 0.8, suave), esp = P(te - 0.15, 0.55, quica)
  const baixa = Math.max(timida * 0.5, luto * (1 - esp))
  const chega = P(0, 0.7, quica)
  const treme = timida * Math.sin(T * 46) * 3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Risca q={P(0, 0.5, suave)} w={9} d={`M 40 ${CHAO + 4} Q 500 ${CHAO - 10} 960 ${CHAO + 3} T 1884 ${CHAO}`} />
        {ARVORES.map((v, i) => {
          const e = P(i * 0.06, 0.55, quica)
          const c = P(tc + Math.abs(v.x - 960) / 2600, 0.75, suave)
          const vento = Math.sin(T * 1.6 + i) * 2.2
          return (
            <g key={v.x} transform={`translate(${v.x} ${CHAO}) scale(${v.s} ${v.s * e})`} {...LINHA}>
              <path d={`M -28 0 Q -14 -90 -24 -${mix(230, 120, c)} L 20 -${mix(236, 96, c)} Q 14 -90 32 0 Z`} fill={c > 0.5 ? '#6E6A70' : '#8A5A3C'} />
              {c < 1 ? <g transform={`rotate(${vento} 0 -200) translate(0 ${c * 60})`} opacity={1 - c}>
                {COPA.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r * (1 - c * 0.5)} fill={c > 0.25 ? '#A9A4AC' : k % 2 ? '#F7A9CC' : '#FFC7DE'} />)}
              </g> : null}
              {Array.from({ length: 9 }, (_, k) => {
                const q = P(tc + 0.1 + rnd(i * 9 + k) * 0.6, 1.7)
                if (q <= 0 || q >= 1) return null
                return <path key={k} transform={`translate(${(rnd(i + k * 3) - 0.5) * 230 + q * 130} ${-290 - q * 240 + rnd(k) * 130}) rotate(${q * 220 + k * 40})`} d="M -13 -4 L 4 -12 L 14 3 L -3 11 Z" fill="#8E8A92" stroke="none" opacity={1 - q} />
              })}
            </g>
          )
        })}
        {ARVORES.flatMap((v, i) => [-70, 74].map((dx, k) => {
          const ordem = [2, 3, 1, 4, 0, 5].indexOf(i) * 2 + k
          const b = P(tb + ordem * 0.13, 0.55, quica)
          if (b <= 0) return null
          const h = (110 + rnd(i * 2 + k) * 60) * b
          return <g key={`${i}-${k}`}><path d={`M ${v.x + dx} ${CHAO} q ${k ? 12 : -12} ${-h / 2} 0 ${-h}`} stroke="#5E8F55" strokeWidth={11} strokeLinecap="round" fill="none" /><Flor x={v.x + dx} y={CHAO - h} s={1.25 * b} cor={ordem % 2 ? '#FFB9DC' : '#F58FC0'} /></g>
        }))}
        <g transform={`translate(${950 + treme} ${CHAO - Math.sin(Math.min(1, esp) * Math.PI) * 26}) scale(${1.32 * chega})`} style={{ filter: `saturate(${mix(1, 0.35, luto * (1 - Math.min(1, esp)))})` }}>
          <Lillia T={T} baixa={baixa} esperanca={Math.min(1, esp)} />
        </g>
      </Desenho>
      <Texto x={960} y={974} tam={96} o={nome} dy={(1 - nome) * 50}>{campos.nome}</Texto>
    </Pagina>
  )
}
