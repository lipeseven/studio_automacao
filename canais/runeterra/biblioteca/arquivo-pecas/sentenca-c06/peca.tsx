import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Corrente, Desenho, Espada, img, num, pag, Pagina, quica, Quadro, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Sentença interrompida',
  descricao: 'Um condenado de joelhos sob uma espada enorme que desce; correntes agarram a lâmina no último instante e a arte de quem julga é empurrada pela de quem impede. Para execuções barradas.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Quem julga', padrao: '' }, ...cam('', 'Quem julga'), imagem2: { tipo: 'imagem' as const, rotulo: 'Quem impede', padrao: '' }, ...cam('2', 'Quem impede'), pedido: txt('Pedido do condenado'), tempoPedido: num('Pedido entra em (s)', 3), tempoDesce: num('A espada desce em (s)', 4), tempoSegura: num('O golpe é segurado em (s)', 6.3), pergunta: txt('Pergunta'), tempoPergunta: num('Pergunta entra em (s)', 8) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a1 = useArte(campos, frame, quadros), a2 = useArte(campos, frame, quadros, '2')
  const td = campos.tempoDesce ?? 4, ts = campos.tempoSegura ?? 6.3
  const entra = P(0, 0.5, quica), ergue = P(0.5, 0.8, suave), desce = P(td, ts - td + 0.25, suave), agarra = P(ts, 0.3), puxa = P(ts + 0.3, 0.7, quica), troca = P(ts, 0.5, suave)
  const ped = P(campos.tempoPedido, 0.35, quica) * (1 - P(ts, 0.7)), per = P(campos.tempoPergunta, 0.4, quica)
  // A ponta da lâmina para a um palmo da cabeça do condenado.
  const y = -560 + ergue * 380 + desce * 430 - puxa * 120 + abalo(ts + 0.25, 12)
  const medo = Math.sin(T * 26) * (2 + desce * 4) * (1 - puxa)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 960, top: 150, width: 800, height: 730, overflow: 'hidden', borderRadius: 10, transform: `translateX(${(1 - entra) * 1000}px)` }}>
        <Quadro src={campos.imagem} a={a1} x={0} y={-troca * 730} w={800} h={730} />
        <Quadro src={campos.imagem2} a={a2} x={0} y={730 - troca * 730} w={800} h={730} />
      </div>
      <Desenho>
        <path d="M 170 1034 Q 520 1016 880 1036" stroke="#111" strokeWidth={10} fill="none" strokeLinecap="round" />
        <Boneco x={510 + medo} y={1030 + (1 - entra) * 500} s={1.9} cor="#6B2A2A" pose="joelho" giro={-2 + puxa * 3} />
        <g transform={`translate(${545 + abalo(ts + 0.1, 9)} ${y}) rotate(${180 + puxa * 7}) scale(1.02)`}><Espada /></g>
        <Corrente de={[-40, 470]} ate={[545, y + 230]} q={agarra} arco={50 - puxa * 46} />
        <Corrente de={[960, 330]} ate={[545, y + 300]} q={agarra} arco={50 - puxa * 46} />
      </Desenho>
      <Texto x={270} y={760} tam={74} o={ped} dy={(1 - ped) * 30} giro={-5}>{campos.pedido}</Texto>
      <Texto x={1360} y={965} tam={64} o={per} dy={(1 - per) * 50}>{campos.pergunta}</Texto>
    </Pagina>
  )
}
