import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Coroa, Desenho, Espada, img, num, OURO, pag, Pagina, pousa, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Protetora desce e julga',
  descricao: 'O quadro da juíza desce do alto quase sem peso diante de um rei desenhado, faz uma pergunta em balão, ele nega com a cabeça e a espada dela o atravessa. Para julgamentos de uma pergunta só.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte de quem julga', padrao: '' }, ...cam(), tempoDesce: num('Ela desce em (s)', 0.4), pergunta: txt('Pergunta'), tempoPergunta: num('Pergunta entra em (s)', 1.8), resposta: txt('Resposta'), tempoResposta: num('O rei nega em (s)', 4.5), tempoEspada: num('A espada atravessa em (s)', 5.4) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEspada ?? 5.4, tr = campos.tempoResposta ?? 4.5
  const desce = P(campos.tempoDesce, 1.1, pousa), perg = P(campos.tempoPergunta, 0.4, quica), resp = P(tr, 0.35, quica), arma = P(te - 0.4, 0.25), fura = P(te, 0.2, cai), cede = P(te + 0.45, 0.9, cai)
  const nega = T > tr && T < te ? Math.sin((T - tr) * 17) * 7 : 0, medo = desce * (1 - fura) * Math.sin(T * 30) * 2
  const recuo = arma * (1 - fura) * 60, xE = 880 - recuo + fura * 390, sai = 1 - P(te - 0.45, 0.6)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d="M 1050 1030 Q 1420 1014 1850 1032" stroke="#111" strokeWidth={11} fill="none" strokeLinecap="round" />
        {desce > 0 ? <path d="M 260 -20 L 780 -20 L 1010 1000 L 60 1000 Z" fill={OURO} opacity={0.2 * desce + 0.04 * Math.sin(T * 5)} /> : null}
        <g transform={`translate(${1490 + medo + fura * 46} ${1026 + (1 - P(0, 0.4, quica)) * 500}) rotate(${nega * 0.5 + fura * 5 + cede * 76})`}>
          <Boneco x={0} y={0} s={2.25} cor={cede > 0.25 ? '#4A4A52' : '#6B1F2E'}><Coroa /><path d="M -26 -114 L -62 2 L -34 6 L -10 -124 Z M 26 -114 L 62 2 L 34 6 L 10 -124 Z" fill="#F3F0E6" stroke="#111" strokeWidth={4} strokeLinejoin="round" /></Boneco>
        </g>
        {arma > 0 ? <g transform={`translate(${xE - (1 - arma) * 700} ${840 + abalo(te + 0.2, 8)}) rotate(90) scale(1.3)`}><Espada /></g> : null}
        {T > te + 0.15 && T < te + 0.75 ? Array.from({ length: 12 }, (_, i) => { const k = T - te - 0.15, g = i * 0.524, r = 60 + (1 - Math.exp(-k * 8)) * 230; return <path key={i} d={`M ${1500 + Math.cos(g) * r} ${830 + Math.sin(g) * r} l ${Math.cos(g) * 70} ${Math.sin(g) * 70}`} stroke="#F2A71B" strokeWidth={15} strokeLinecap="round" opacity={1 - k / 0.6} /> }) : null}
        <g transform={`translate(1360 ${310 - (1 - perg) * 90}) scale(${0.5 + 0.5 * perg})`} opacity={Math.min(1, perg) * sai}><path d="M -390 -110 Q -396 -152 -340 -152 L 350 -156 Q 400 -152 398 -100 L 396 70 Q 396 122 340 120 L -330 122 L -470 176 L -392 60 Z" fill="#fff" stroke="#111" strokeWidth={10} strokeLinejoin="round" /></g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={210} y={160} w={670} h={590} transform={`translateY(${-(1 - desce) * 900 + Math.sin(T * 1.9) * 10}px)`} />
      <Texto x={1362} y={294} tam={72} o={perg * sai} dy={(1 - perg) * -90}>{campos.pergunta}</Texto>
      <Texto x={1760} y={640} tam={110} o={resp * (1 - P(te, 0.7))} dy={(1 - resp) * 50} giro={nega}>{campos.resposta}</Texto>
    </Pagina>
  )
}
