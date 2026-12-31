import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Chama, Desenho, Espada, Midia, num, pag, Pagina, quica, rnd, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Espada que racha a faixa',
  descricao: 'Uma dupla numa faixa larga; uma espada em chamas despenca do alto bem entre os dois, crava no chão e, quando se parte, racha a própria faixa e cada metade vai para um lado. Para o fato que separa um par.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte da dupla', padrao: '' }, ...cam(), nome1: txt('Nome da esquerda'), nome2: txt('Nome da direita'), tempoNomes: num('Nomes entram em (s)', 1.2), tempoBrilho: num('O brilho surge no alto em (s)', 2.7), tempoCai: num('A espada despenca em (s)', 4.2), tempoParte: num('Tudo se parte em (s)', 6) },
}

const W = 1580, H = 526
const CORTE: [number, number][] = [[802, 0], [772, 90], [806, 190], [778, 290], [808, 390], [780, H]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tb = campos.tempoBrilho ?? 2.7, tc = campos.tempoCai ?? 4.2, tp = campos.tempoParte ?? 6, bateu = tc + 0.5
  const entra = P(0, 0.5, quica), estrela = P(tb, Math.max(0.3, tc - tb)), q = P(tc, 0.5, cai), k = T - bateu, abre = P(tp, 0.5, quica), racha = P(tp - 0.12, 0.12), nomes = P(campos.tempoNomes, 0.4, quica)
  const treme = abalo(bateu, 20) + abalo(tp, 14)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {[-1, 1].map((m) => {
        const lado = m < 0 ? 0 : W
        const forma = [[lado, 0], ...CORTE, [lado, H]]
        return (
          <div key={m} style={{ position: 'absolute', left: 170, top: 170, width: W, height: H, transform: `translate(${m * abre * 62}px, ${(1 - entra) * -800 + treme + abre * 12}px) rotate(${m * abre * 1.6}deg)`, transformOrigin: m < 0 ? '0% 100%' : '100% 100%' }}>
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', clipPath: `polygon(${forma.map(([x, y]) => `${x}px ${y}px`).join(', ')})` }}><Midia src={campos.imagem} a={a} filtro={`brightness(${1 - estrela * 0.3 * (1 - q) + (k > 0 ? 0.5 * Math.exp(-k * 4) : 0)})`} /></div>
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <path d={`M ${CORTE[0][0]} 0 L ${lado} 0 L ${lado} ${H} L ${CORTE[5][0]} ${H}`} fill="none" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
              <path d={CORTE.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ')} fill="none" stroke="#111" strokeWidth={6} strokeLinejoin="round" opacity={racha} />
            </svg>
          </div>
        )
      })}
      <Texto x={450} y={800} tam={96} o={nomes} dy={(1 - nomes) * 60 + treme}>{campos.nome1}</Texto>
      <Texto x={1470} y={800} tam={96} o={nomes} dy={(1 - nomes) * 60 + treme}>{campos.nome2}</Texto>
      <Brilho x={960} y={170} r={80 + estrela * 260} o={estrela * (1 - q)} />
      <Desenho>
        {k > 0 ? <ellipse cx={960} cy={1026} rx={100 + k * 800} ry={16 + k * 90} fill="none" stroke="#F2A71B" strokeWidth={14} opacity={Math.max(0, 1 - k)} /> : null}
        {[-1, 1].map((m, i) => (
          <g key={m} transform={`translate(${960 + m * abre * 170} ${-620 + q * 1090 + abre * 16}) rotate(${180 - m * abre * 12}) scale(1.24)`} opacity={q > 0 ? 1 : 0}>
            {[-370, -270, -170, -80].map((v, j) => <g key={v} transform={`translate(${-m * 26} ${v}) rotate(180)`}><Chama T={T} i={j + i * 4} s={0.6 + (q < 1 ? 0.45 : 0)} /></g>)}
            <Espada parte={m < 0 ? 'dir' : 'esq'} />
          </g>
        ))}
        {k > 0 ? <path d="M 730 1086 L 780 1010 L 860 1034 L 915 986 L 962 1024 L 1015 982 L 1070 1036 L 1150 1012 L 1200 1086 Z" fill="#5E6390" stroke="#111" strokeWidth={7} strokeLinejoin="round" /> : null}
        {[bateu, tp].map((t) => Array.from({ length: 14 }, (_, i) => {
          const g = T - t
          if (g <= 0 || g > 1) return null
          const m = i % 2 ? 1 : -1
          return <circle key={`${t}${i}`} cx={960 + m * (60 + rnd(i) * 620) * g} cy={(t === tp ? 520 : 1000) - 520 * g * (0.5 + rnd(i + 9)) + 800 * g * g} r={(9 + rnd(i + 4) * 9) * (1 - g)} fill="#F07A14" stroke="#111" strokeWidth={3} />
        }))}
      </Desenho>
    </Pagina>
  )
}
