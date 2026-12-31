import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, cai, Desenho, num, pag, Pagina, quica, Quadro, Risca, Riscado, rnd, suave, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Estante e conspiração',
  descricao: 'Uma obra citada salta da estante embaixo da faixa de arte; depois a estante afunda, encapuzados erguem punhais para a personagem e o nome dela é riscado e trocado. Para tramas contadas por um livro.',
  motor: 'remotion',
  campos: {
    ...pag, ...arte, obra: txt('Nome da obra'), tempoObra: num('O nome da obra entra em (s)', 0.48), tempoLivro: num('O livro cai em (s)', 2.3), tempoEstante: num('A estante chega em (s)', 3.24),
    dono1: txt('Dono 1'), tempoDono1: num('Dono 1 em (s)', 4.46), dono2: txt('Dono 2'), tempoDono2: num('Dono 2 em (s)', 5.14),
    tempoTrama: num('Os encapuzados sobem em (s)', 6.36), tempoPunhais: num('Os punhais sobem em (s)', 8.18), nome: txt('Nome riscado'), tempoNome: num('O nome entra em (s)', 8.46), nomeNovo: txt('Nome novo'), tempoNovo: num('O nome novo entra em (s)', 10.62),
    alvoX: num('Alvo na tela, X (0 a 1)', 0.67), alvoY: num('Alvo na tela, Y (0 a 1)', 0.3),
  },
}

const CORES = ['#7C3B3B', '#35577A', '#4E6B3A', '#8A6A2E', '#5B3F6E', '#39615F']
export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTrama ?? 6.36, tl = campos.tempoLivro ?? 2.3, tp = campos.tempoPunhais ?? 8.18
  const entra = P(0, 0.6), obra = P(campos.tempoObra, 0.45, quica) - P(tt - 0.7, 0.8, suave), livro = P(tl, 0.4, cai), est = P(campos.tempoEstante, 0.6, quica), some = P(tt - 0.2, 0.7, cai), pun = P(tp, 0.35, quica)
  const nome = P(campos.tempoNome, 0.4, quica), novo = P((campos.tempoNovo ?? 10.62) - 0.12, 0.25, cai)
  const ax = (campos.alvoX ?? 0.67) * 1920, ay = (campos.alvoY ?? 0.3) * 1080
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={290} y={150} w={1340} h={440} transform={`translate(${abalo(tp + 0.2, 8)}px, ${(1 - entra) * -620}px)`} filtro={`brightness(${1 - pun * 0.25})`} />
      <Texto x={960} y={672} tam={86} o={obra} dy={(1 - Math.min(1, obra)) * 40}>{campos.obra}</Texto>
      <Desenho>
        <Risca d={`M ${ax - 20} ${ay - 190} Q ${ax + 200} ${ay - 200} ${ax + 190} ${ay + 10} Q ${ax + 160} ${ay + 210} ${ax - 20} ${ay + 196} Q ${ax - 205} ${ay + 160} ${ax - 190} ${ay - 20} Q ${ax - 170} ${ay - 190} ${ax + 40} ${ay - 206}`} q={P(tp + 0.15, 0.6, suave)} cor="#D62828" w={13} />
        <g transform={`translate(0 ${some * 460})`}>
          {est > 0 ? [-1, 1].map((k) => Array.from({ length: 9 }, (_, i) => {
            const h = 190 + rnd(i * 3 + k) * 90, x = 960 + k * (112 + i * 82 + (1 - est) * 900)
            return <g key={`${k}${i}`} transform={`translate(${x} 1030) rotate(${k * (1 - est) * 12 + (i === 8 ? k * -6 : 0)})`}><rect x={-37} y={-h} width={74} height={h} rx={6} fill={CORES[(i + (k > 0 ? 2 : 0)) % 6]} stroke="#111" strokeWidth={7} /><path d={`M -24 ${-h + 34} L 24 ${-h + 34} M -24 -36 L 24 -36`} stroke="#E8C872" strokeWidth={6} /></g>
          })) : null}
          {livro > 0 ? <g transform={`translate(960 ${1030 - (1 - livro) * 1000 + Math.sin(T * 3) * 3}) rotate(${(1 - livro) * 40 + abalo(tl + 0.4, 5)})`}><rect x={-62} y={-320} width={124} height={320} rx={8} fill="#6A28B0" stroke="#111" strokeWidth={9} /><path d="M -10 -150 C -16 -210 -44 -224 -50 -196 C -40 -186 -34 -166 -10 -150 M 10 -150 C 16 -210 44 -224 50 -196 C 40 -186 34 -166 10 -150 M -40 -280 L 40 -280 M -40 -42 L 40 -42" stroke="#FFC23D" strokeWidth={7} fill="none" strokeLinecap="round" /></g> : null}
          <path d="M 60 1034 Q 900 1026 1860 1036 L 1858 1062 Q 900 1054 62 1062 Z" fill="#6B4A2C" stroke="#111" strokeWidth={7} opacity={Math.max(livro, est) > 0 ? 1 : 0} />
        </g>
        {Array.from({ length: 8 }, (_, i) => {
          const q = P(tt + i * 0.07, 0.5, quica), x = 190 + i * 220, ang = Math.max(-34, Math.min(34, ((ax - x) / 700) * 40))
          return q > 0 ? <Boneco key={i} x={x} y={1110 + (1 - q) * 380} s={1.3 + rnd(i) * 0.25} cor={i % 2 ? '#2C2A3A' : '#3A3022'} capuz giro={Math.sin(T * 3 + i) * 3}><g transform={`rotate(${ang}) translate(${30} ${-130 - pun * 70})`}><path d="M 0 60 L 0 0" stroke={i % 2 ? '#2C2A3A' : '#3A3022'} strokeWidth={15} strokeLinecap="round" /><path d="M -16 0 L 16 0 M 0 0 L 0 14" stroke="#111" strokeWidth={9} /><path d="M -9 -4 L 0 -72 L 9 -4 Z" fill="#DDE2EA" stroke="#111" strokeWidth={4} opacity={Math.min(1, q)} /></g></Boneco> : null
        })}
      </Desenho>
      {[[campos.dono1, campos.tempoDono1 ?? 4.46, 540], [campos.dono2, campos.tempoDono2 ?? 5.14, 1380]].map(([d, t, x]) => { const q = P(t, 0.4, quica); return d ? <Texto key={x} x={x} y={900} tam={120} claro o={q * (1 - some)} dy={(1 - q) * 70 + some * 200}>{d}</Texto> : null })}
      <Texto x={640} y={678} tam={124} o={nome} dy={(1 - nome) * 60}><Riscado q={P((campos.tempoNovo ?? 10.62) - 0.6, 0.4)} semente={4}>{campos.nome}</Riscado></Texto>
      <Texto x={1280} y={678} tam={150} o={novo} esc={2 - novo} giro={-5}>{campos.nomeNovo}</Texto>
    </Pagina>
  )
}
