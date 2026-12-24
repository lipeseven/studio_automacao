import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Rasura } from '../_comum/Rasura'
import { Boneco, Brilho, C, cam, Desenho, img, num, OURO, pag, Pagina, pousa, quica, Quadro, ROXO, suave, Texto, txt, useArte, useCena } from './base'

export const meta: MetaDaPeca = {
  nome: 'Poder dividido em dois',
  descricao: 'Faixa de arte no topo; uma luz desce dela, se parte em duas e abre asas em duas silhuetas. A palavra entre elas é riscada. Para dois herdeiros do mesmo poder.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte da faixa', padrao: '' }, ...cam(), tempoDuas: num('As duas sobem em (s)', 0.5), tempoPoder: num('A luz desce em (s)', 1.5), tempoDivide: num('A luz se parte em (s)', 2.5), palavra: txt('Palavra negada'), tempoPalavra: num('Palavra entra em (s)', 4), tempoNega: num('Palavra é riscada em (s)', 5) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros, '', 0.05)
  const td = campos.tempoDivide ?? 2.5
  const desce = P(campos.tempoPoder, 0.8, pousa), parte = P(td, 0.6, suave), abre = P(td + 0.5, 0.5, quica)
  const pal = P(campos.tempoPalavra, 0.4, quica), nega = P(campos.tempoNega, 0.35)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={170} y={150} w={1580} h={440} />
      <Desenho>
        {[380, 1540].map((x, i) => {
          const sobe = P((campos.tempoDuas ?? 0.5) + i * 0.14, 0.5, quica)
          return <Boneco key={x} x={x} y={1050 + (1 - sobe) * 420 - abre * (14 + Math.sin(T * 2.4 + i) * 10)} s={1.45} asas={abre > 0 ? (i ? ROXO : OURO) : undefined} abre={Math.max(0.02, abre)} />
        })}
      </Desenho>
      {[-1, 1].map((k) => {
        const x = 960 + k * 580 * parte, y = 560 + desce * 150 + parte * 130 - Math.sin(parte * Math.PI) * 60
        return <div key={k} style={{ position: 'absolute', left: x - 90, top: y - 90, width: 180, height: 180, opacity: desce * (1 - abre * 0.35), borderRadius: '50%', background: `radial-gradient(circle, #fff 0%, ${k < 0 || parte < 0.2 ? OURO : ROXO} 34%, rgba(255,255,255,0) 70%)`, transform: `scale(${1 + 0.1 * Math.sin(T * 8)})` }} />
      })}
      <Brilho x={960} y={600} r={260} o={desce * (1 - parte)} />
      {campos.palavra ? (
        <Texto x={960} y={900 + nega * 26} tam={96} o={pal} dy={(1 - pal) * -130} giro={nega * -4}>
          {campos.palavra}
          <Rasura progresso={nega} cor={identidade.paleta.destaque ?? '#D62828'} semente={5} espessura={15} />
        </Texto>
      ) : null}
    </Pagina>
  )
}
