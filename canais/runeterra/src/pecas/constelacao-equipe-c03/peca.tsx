import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Estrela, mix, num, OURO, pag, Pagina, pousa, Pt, Quadro, quica, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { imagem, noArco, numeros, partes, Solto } from './base'

export const meta: MetaDaPeca = {
  nome: 'Equipe em constelação',
  descricao: 'Do quadro da líder saltam estrelas, uma por nome citado, e um traço à mão liga todas numa constelação; quem tem retrato aparece no lugar da estrela. Para apresentar uma equipe nome a nome.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Líder'), nome: txt('Nome da líder'), tempoNome: num('Nome da líder entra em (s)', 0.4),
    membros: txt('Membros (até 4, separados por |)'), temposMembros: txt('Cada membro entra em (s, separados por espaço)', '1 2 3 4'),
    retrato1: imagem('Retrato do 1º membro'), retrato2: imagem('Retrato do 2º membro'), retrato3: imagem('Retrato do 3º membro'), retrato4: imagem('Retrato do 4º membro'),
    luzX: num('De onde saltam as estrelas, X na tela (0 a 1)', 0.24), luzY: num('De onde saltam as estrelas, Y na tela (0 a 1)', 0.4),
  },
}

const LUGAR: Pt[] = [[1090, 320], [1580, 400], [1150, 720], [1630, 800]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const nomes = partes(campos.membros).slice(0, 4), ts = numeros(campos.temposMembros)
  const origem: Pt = [(campos.luzX ?? 0.24) * 1920, (campos.luzY ?? 0.4) * 1080]
  const chega = P(0, 0.55, quica), nome = P(campos.tempoNome ?? 0.4, 0.35, quica)
  const salto = ts.reduce((s, t) => s + abalo(t, 5, 8), 0)
  const pontos: Pt[] = [[800, 520], ...LUGAR]
  const fim = (ts[nomes.length - 1] ?? 4) + 0.3
  // Depois de pronta, um brilho percorre a constelação sem parar.
  const passeio = Math.max(0, T - 1) * 1.5 % nomes.length, k = Math.floor(passeio), qk = passeio - k
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={130} y={225} w={670} h={650} transform={`translateX(${(1 - chega) * -900}px) rotate(${salto * 0.4 - 1}deg)`} />
      <Texto x={465} y={945} tam={84} o={nome} dy={(1 - nome) * 60}>{campos.nome}</Texto>
      <Desenho>
        {nomes.map((_, i) => <Traco key={i} de={pontos[i]} ate={pontos[i + 1]} q={P((ts[i] ?? i + 1) + 0.12, 0.35, suave)} s={i + 3} w={9} />)}
        {T > (ts[k] ?? 99) + 0.5 ? <circle cx={mix(pontos[k][0], pontos[k + 1][0], qk)} cy={mix(pontos[k][1], pontos[k + 1][1], qk)} r={13 * Math.sin(qk * Math.PI)} fill={OURO} stroke="#111" strokeWidth={4} /> : null}
        {nomes.map((n, i) => {
          const q = P(ts[i] ?? i + 1, 0.42, pousa), [x, y] = noArco(origem, LUGAR[i], q, 150)
          if (q <= 0) return null
          const pulsa = 1 + Math.sin(T * 5 + i * 1.6) * 0.05 + P(fim, 0.25) * (1 - P(fim + 0.25, 0.3)) * 0.2
          return <g key={i} transform={`translate(${x} ${y}) rotate(${(1 - q) * -260 + Math.sin(T * 2 + i) * 6}) scale(${(campos[`retrato${i + 1}`] ? 2.9 : 1.7) * pulsa * (0.25 + 0.75 * q)})`}><Estrela /></g>
        })}
      </Desenho>
      {nomes.map((n, i) => {
        const t = ts[i] ?? i + 1, q = P(t, 0.42, pousa), r = P(t + 0.2, 0.35, quica), [x, y] = noArco(origem, LUGAR[i], q, 150), ret = campos[`retrato${i + 1}`]
        return (
          <React.Fragment key={i}>
            <Solto src={ret} x={x} y={y} w={230} esc={r} giro={Math.sin(T * 2.4 + i) * 3} o={r} />
            <Texto x={LUGAR[i][0]} y={LUGAR[i][1] + (ret ? 150 : 112)} tam={70} o={r} dy={(1 - r) * 40}>{n}</Texto>
          </React.Fragment>
        )
      })}
    </Pagina>
  )
}
