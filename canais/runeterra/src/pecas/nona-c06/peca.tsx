import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, img, num, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'A nona da fila',
  descricao: 'Oito círculos numerados se enfileiram sob a arte; a esfera da personagem despenca na ponta e empurra os outros para caber. Para quem entra numa lista de última hora.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte larga', padrao: '' }, ...cam(), tempoLista: num('A fila se monta em (s)', 0.7), tempoNona: num('A nona cai em (s)', 3.4), legenda: txt('Legenda'), tempoLegenda: num('Legenda entra em (s)', 4.2) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tn = campos.tempoNona ?? 3.4, entra = P(0, 0.5, quica), empurra = P(tn, 0.4, quica), cai9 = P(tn - 0.28, 0.4, quica), leg = P(campos.tempoLegenda, 0.4, quica)
  const passo = 190 - empurra * 8
  const x0 = 960 - 3.5 * 190 - empurra * 66
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={330} y={150} w={1260} h={530} transform={`translateY(${(1 - entra) * -800}px)`} />
      <Desenho>
        {Array.from({ length: 8 }, (_, i) => {
          const s = P((campos.tempoLista ?? 0.7) + i * 0.16, 0.4, quica), k = T - tn - (7 - i) * 0.05, onda = k > 0 && k < 0.6 ? Math.sin((k / 0.6) * Math.PI) * -26 : 0
          return s > 0 ? <g key={i} transform={`translate(${x0 + i * passo} ${815 + (1 - s) * 420 + onda}) rotate(${onda * 0.5})`}><circle r={72} fill="#1B1F4B" stroke="#111" strokeWidth={9} /><circle r={60} fill="none" stroke="#FFC23D" strokeWidth={5} /><text y={27} textAnchor="middle" fontSize={78} fontWeight={700} fill="#fff" style={{ fontFamily: 'inherit' }}>{i + 1}</text></g> : null
        })}
        {T > tn && T < tn + 0.5 ? [0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${x0 + 8 * passo - 76 + i * 38} ${900 + (T - tn) * 60} l ${(i - 2) * 13} 34`} stroke="#F2A71B" strokeWidth={11} strokeLinecap="round" opacity={1 - (T - tn) * 2} />) : null}
      </Desenho>
      {campos.esfera && cai9 > 0 ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: x0 + 8 * passo - 88, top: 815 - 88, width: 176, height: 176, transform: `translateY(${(1 - cai9) * -1050}px) rotate(${(1 - cai9) * -60 + Math.sin(T * 2.4) * 3}deg)` }} /> : null}
      <Texto x={960} y={985} tam={92} o={leg} dy={(1 - leg) * 60}>{campos.legenda}</Texto>
    </Pagina>
  )
}
