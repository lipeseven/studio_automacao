import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { C, cai, cam, Desenho, Espada, Midia, num, pag, Pagina, pousa, quica, Quadro, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Regras e imaginação',
  descricao: 'Ao lado do quadro, um pergaminho de regras se desenrola e ganha vistos à mão; depois uma nuvem de pensamento sobe e o empurra para baixo, com a pessoa imaginada dentro, e espadas caem no chão. Para quem idealiza alguém.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Quem imagina', padrao: '' }, ...cam('', 'Quem imagina'), palavra: txt('Palavra do pergaminho'), tempoRegras: num('O pergaminho se abre em (s)', 1.4), imagem2: { tipo: 'imagem' as const, rotulo: 'Quem é imaginado', padrao: '' }, ...cam('2', 'Quem é imaginado'), tempoImagina: num('A nuvem sobe em (s)', 3.1), legenda: txt('Legenda da nuvem'), tempoLegenda: num('Legenda entra em (s)', 4.1), tempoFim: num('As espadas caem em (s)', 4.8) },
}

const NUVEM = 'M 150 470 C 20 470 0 320 110 290 C 60 160 220 80 320 140 C 380 10 600 10 660 120 C 790 60 920 170 860 290 C 960 340 900 480 770 470 C 700 570 540 570 470 510 C 380 590 200 580 150 470 Z'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2')
  const tr = campos.tempoRegras ?? 1.4, ti = campos.tempoImagina ?? 3.1, tf = campos.tempoFim ?? 4.8
  const entra = P(0, 0.5, quica), abre = P(tr, 0.9, suave), sai = P(ti, 0.7, suave), nuvem = P(ti + 0.05, 0.8, pousa), leg = P(campos.tempoLegenda, 0.4, quica)
  const h = 40 + abre * 640
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {P(tr - 0.35, 0.35) > 0 ? <g transform={`translate(1290 ${200 + sai * 1000 - (1 - P(tr - 0.35, 0.35, quica)) * 500}) rotate(${Math.sin(T * 2.2) * 1.4 + sai * 9})`}>
          <rect x={-310} y={0} width={620} height={h} fill="#F6E7C1" stroke="#111" strokeWidth={8} />
          {[0, 1, 2, 3].map((i) => {
            const y = 230 + i * 118, q = P(tr + 0.35 + i * 0.2, 0.3), v = P(tr + 0.6 + i * 0.25, 0.25)
            return y < h - 20 ? <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
              {q > 0 ? <path d={caminhoDoTraco([-130, y], [240 - (i % 2) * 70, y], i + 3, q)} stroke="#7A5C36" strokeWidth={13} /> : null}
              {v > 0 ? <path d="M -250 -6 Q -232 10 -222 30 Q -200 -20 -166 -46" transform={`translate(0 ${y})`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - v} stroke="#2E7D4A" strokeWidth={15} /> : null}
            </g> : null
          })}
          {[0, h].map((y, i) => <rect key={i} x={-344} y={y - 24} width={688} height={48} rx={24} fill="#B5793C" stroke="#111" strokeWidth={8} />)}
        </g> : null}
      </Desenho>
      <Texto x={1290} y={330 + sai * 1000} tam={104} o={P(tr + 0.25, 0.3)} giro={sai * 9}>{campos.palavra}</Texto>
      <Desenho>
        {[[1010, 0.16], [1290, 0], [1560, 0.28]].map(([x, d], i) => {
          const q = P(tf + d, 0.42, cai), k = Math.max(0, T - tf - d - 0.42)
          return q > 0 ? <g key={x} transform={`translate(${x} ${1010 - (1 - q) * 1200 - Math.abs(Math.sin(Math.min(1, k / 0.45) * Math.PI)) * 40}) rotate(${(i % 2 ? 84 : -84) + (1 - q) * 120}) scale(0.5)`}><Espada cor="#D5DAE4" /></g> : null
        })}
        <path d={caminhoDoTraco([860, 1040], [1780, 1040], 4, P(ti + 0.3, 0.6))} opacity={T > ti + 0.3 ? 1 : 0} stroke="#111" strokeWidth={10} fill="none" strokeLinecap="round" />
        {[[790, 420, 22], [850, 360, 34]].map(([x, y, r], i) => { const q = P(ti + i * 0.12, 0.35, quica); return <circle key={x} cx={x} cy={y + Math.sin(T * 2.5 + i) * 6} r={r * q} fill="#fff" stroke="#111" strokeWidth={q > 0 ? 8 : 0} /> })}
      </Desenho>
      <div style={{ position: 'absolute', left: 850, top: 150, width: 930, height: 580, opacity: Math.min(1, nuvem * 2), transformOrigin: '0% 45%', transform: `translateY(${Math.sin(T * 1.8) * 9}px) scale(${0.12 + nuvem * 0.88})` }}>
        <div style={{ position: 'absolute', inset: 0, clipPath: `path("${NUVEM}")` }}>
          <Midia src={campos.imagem2} a={a2} filtro={`brightness(${1.1 + leg * 0.15})`} />
        </div>
        <svg width={930} height={580} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d={NUVEM} fill="none" stroke="#111" strokeWidth={10} strokeLinejoin="round" /></svg>
      </div>
      <Quadro src={campos.imagem} a={a} x={170} y={150} w={580} h={760} transform={`translateY(${(1 - entra) * 1000}px)`} />
      <Texto x={1310} y={800} tam={96} o={leg} dy={(1 - leg) * 50}>{campos.legenda}</Texto>
    </Pagina>
  )
}
