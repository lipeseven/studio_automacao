import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { cam, Desenho, lista, Midia, mix, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro que encolhe ou cresce em degraus',
  descricao: 'O quadro do personagem muda de tamanho um degrau por palavra, ganhando ou perdendo a cor: encolhe, treme e ronca de fome, ou cresce, dispara e toma a tela inteira. Para fraqueza e para força que aumenta; as duas pontas se emendam em cenas diferentes.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    escalaDe: num('Tamanho no começo (1 = grande)', 1), temposDegraus: txt('Instantes dos degraus (s)'), escalasDegraus: txt('Tamanho em cada degrau'),
    cinzaDe: num('Sem cor no começo (0 a 1)', 0), cinzaAte: num('Sem cor no fim (0 a 1)', 0),
    tempoRonco: num('Ronca de fome em (s; -1 = não)', -1), tempoDispara: num('Dispara de um lado ao outro em (s; -1 = não)', -1), tempoTela: num('Toma a tela em (s; -1 = não)', -1),
    palavra1: txt('Palavra à esquerda (quebra com |)'), tempo1: num('Palavra à esquerda em (s)', 1), palavra2: txt('Palavra à direita (quebra com |)'), tempo2: num('Palavra à direita em (s)', 2),
    palavra3: txt('Palavra sobre a tela cheia'), tempo3: num('Palavra da tela cheia em (s)', 4), tamanho: num('Tamanho das palavras (px)', 110),
  },
}

const quebra = (s: unknown) => String(s ?? '').replace(/\|/g, '\n')

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = lista(campos.temposDegraus), es = lista(campos.escalasDegraus), tam = campos.tamanho ?? 110
  let s = campos.escalaDe ?? 1, passos = 0
  ts.forEach((t, i) => { const p = P(t, 0.45, quica); s = mix(s, es[i] ?? s, p); passos += Math.min(1, p) })
  const k = P(campos.tempoTela, 0.6, suave), td = campos.tempoDispara ?? -1, tr = campos.tempoRonco ?? -1
  const cinza = mix(campos.cinzaDe ?? 0, campos.cinzaAte ?? 0, ts.length ? passos / ts.length : 0) * (1 - k)
  const d = td >= 0 && T >= td && T < td + 0.6 ? (T - td) / 0.6 : 0, corre = Math.sin(d * Math.PI * 2) * 190
  const ronco = tr >= 0 && T >= tr ? Math.sin((T - tr) * 34) * Math.exp(-(T - tr) * 2.2) : 0
  const fraco = cinza * Math.sin(T * 5) * 1.1
  const w = 1180 * s, h = 740 * s
  const quadro = (dx: number, o: number) => <Quadro src={campos.imagem} a={a} x={mix(960 - w / 2 + dx, 0, k)} y={mix(930 - h, 0, k)} w={mix(w, 1920, k)} h={mix(h, 1080, k)} o={o} origem="50% 100%" filtro={cinza > 0.01 ? `grayscale(${cinza}) brightness(${1 - cinza * 0.15})` : undefined} transform={`rotate(${fraco + corre * 0.02}deg) scale(${1 + ronco * 0.03} ${1 - ronco * 0.05})`} />
  const p1 = P(campos.tempo1, 0.35, quica), p2 = P(campos.tempo2, 0.35, quica), p3 = P(campos.tempo3, 0.35, quica), some = 1 - P(campos.tempoTela, 0.35)
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        <Texto x={280} y={600} tam={tam} o={p1 * some} dx={(1 - p1) * -120}>{quebra(campos.palavra1)}</Texto>
        <Texto x={1640} y={600} tam={tam} o={p2 * some} dx={(1 - p2) * 120}>{quebra(campos.palavra2)}</Texto>
        <Desenho>
          {tr >= 0 && T >= tr ? [0, 1, 2].map((i) => {
            const q = Math.min(1, Math.max(0, (T - tr - i * 0.12) / 0.75)), r = w / 2 + 26 + q * 90
            return q > 0 && q < 1 ? [-1, 1].map((l) => <path key={`${i}${l}`} d={`M ${960 + l * r} ${930 - h * 0.78} q ${l * 34} ${h * 0.14} 0 ${h * 0.28} t 0 ${h * 0.28}`} stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" opacity={1 - q} />) : null
          }) : null}
        </Desenho>
      </Pagina>
      {d > 0 ? <>{quadro(corre * 0.35, 0.18)}{quadro(corre * 0.68, 0.32)}</> : null}
      {k < 1 ? quadro(corre, 1) : <AbsoluteFill style={{ overflow: 'hidden' }}><Midia src={campos.imagem} a={a} /></AbsoluteFill>}
      <Texto x={960} y={880} tam={170} claro o={p3} esc={mix(1.5, 1, p3)}>{campos.palavra3}</Texto>
    </AbsoluteFill>
  )
}
