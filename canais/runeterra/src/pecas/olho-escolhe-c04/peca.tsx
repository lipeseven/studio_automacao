import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, Desenho, Tela, Texto, Volta, cam, naTela, num, quica, solta, suave, tempos, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Olho que escolhe',
  descricao: 'Arte em tela cheia: tudo escurece em volta do olho do personagem, que brilha; depois ele marca, um a um, os alvos espalhados pela cena, com círculos à mão numerados.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.6946),
    olhoX: num('Olho: X na arte (0 a 1)', 0.628), olhoY: num('Olho: Y na arte (0 a 1)', 0.228), tempoOlho: num('O olho acende em (s)', 2.2), tempoAbre: num('A cena clareia em (s)', 3.7),
    alvos: txt('Alvos na arte (x,y; x,y)', '0.15,0.5; 0.25,0.62; 0.1,0.82'), temposAlvos: txt('Cada alvo é marcado em (s)', '4.5 4.8 5.1'),
    palavra: txt('Palavra 1'), tempoPalavra: num('Palavra 1 em (s)', 4.5), palavra2: txt('Palavra 2'), tempoPalavra2: num('Palavra 2 em (s)', 5.8),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), em = naTela(a, campos.proporcaoArte || 1.6946)
  const [ox, oy] = em(campos.olhoX ?? 0.628, campos.olhoY ?? 0.228)
  const acende = P(campos.tempoOlho, 0.7, suave), abre = P(campos.tempoAbre, 0.8, suave), fecha = P(campos.tempoPalavra2, 0.6, suave)
  const escuro = Math.max(acende * (1 - abre), fecha * 0.85)
  const ts = tempos(campos.temposAlvos), p1 = P(campos.tempoPalavra, 0.4, quica), p2 = P(campos.tempoPalavra2, 0.4, quica)
  const alvos = String(campos.alvos ?? '').split(';').map((s) => s.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite))
  return (
    <Tela src={campos.imagem} a={a} dx={Math.sin(T * 0.9) * 9} dy={Math.sin(T * 0.7) * 5}>
      <AbsoluteFill style={{ opacity: escuro, background: `radial-gradient(circle at ${ox}px ${oy}px, rgba(8,3,16,0) ${150 * a.z}px, rgba(8,3,16,0.82) ${440 * a.z}px)` }} />
      <Brilho x={ox} y={oy} r={(95 + Math.sin(T * 5) * 14) * a.z} o={(0.55 + 0.2 * Math.sin(T * 5)) * Math.max(acende * (1 - abre * 0.4), fecha)} cor="90,255,205" />
      <Desenho>
        {alvos.map(([u, v], i) => { const [x, y] = em(u, v); return <Volta key={i} x={x} y={y} r={(92 + Math.sin(T * 5 + i) * 4) * a.z} q={P(ts[i], 0.35, solta)} s={i + 3} /> })}
      </Desenho>
      {alvos.map(([u, v], i) => { const [x, y] = em(u, v), n = P((ts[i] ?? -1) < 0 ? -1 : ts[i] + 0.15, 0.3, quica); return <Texto key={i} x={x + 120 * a.z} y={y - 85 * a.z} tam={96} claro o={n} esc={0.4 + 0.6 * n}>{`${i + 1}º`}</Texto> })}
      <Texto x={1130} y={820} tam={158} claro o={p1} dy={(1 - p1) * 90}>{campos.palavra}</Texto>
      <Texto x={1130} y={972} tam={104} claro o={p2} dy={(1 - p2) * 70}>{campos.palavra2}</Texto>
    </Tela>
  )
}
