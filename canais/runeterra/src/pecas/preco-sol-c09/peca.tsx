import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, Elmo, Lanca, mix, num, pag, Pagina, pousa, Quadro, quica, Risca, Sol, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Preço de um sol',
  descricao: 'Uma etiqueta de preço é pendurada num sol, que se apaga, racha e despenca; do outro lado, uma luz puxa um soldado da fileira e um elmo desce sobre ele. Para castigos e substituições frias.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), etiqueta: txt('Texto da etiqueta', 'preço'), tempoEtiqueta: num('A etiqueta cai em (s)', 0.74), tempoMorte: num('O sol se apaga em (s)', 1.7), tempoSepara: num('Puxa o soldado em (s)', 3.56), palavra: txt('Palavra final'), tempoPalavra: num('Palavra final em (s)', 5.64), tempoElmo: num('O elmo pousa em (s)', 6.18) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEtiqueta ?? 0.74, tm = campos.tempoMorte ?? 1.7, ts = campos.tempoSepara ?? 3.56, tl = campos.tempoElmo ?? 6.18
  const etiq = P(te, 0.4, quica), morre = P(tm, 0.45), f = Math.max(0, T - tm - 0.72), separa = P(ts, 0.75, quica), feixe = P(ts - 0.15, 0.4), elmo = P(tl - 0.7, 0.7, pousa), pal = P(campos.tempoPalavra ?? 5.64, 0.45, quica), vazio = P(tm + 1.3, 0.5)
  const chega = P(0, 0.5, quica), dy = mix(470, 0, separa) + (1 - chega) * 300 + abalo(tl, 8), balanca = Math.sin((T - te) * 5) * 14 * Math.exp(-Math.max(0, T - te) * 1.1)
  const c = (x: number, y: number) => Math.round(mix(x, y, morre))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {feixe > 0 ? <path d={`M 440 0 L 640 0 L ${mix(640, 880, feixe)} 1080 L ${mix(440, 200, feixe)} 1080 Z`} fill="#FFE79A" opacity={feixe * (0.6 + Math.sin(T * 6) * 0.08)} /> : null}
        {[1130, 1720].map((x, i) => <g key={x} transform={`translate(${x + Math.sign(x - 1430) * P(tm + 0.7, 0.6, suave) * 26 + Math.sin(T * 34 + i) * 3 * morre * (1 - vazio)} ${420 + Math.sin(T * 1.8 + i * 2) * 14}) scale(${mix(0.4, 1.02, P(i * 0.1, 0.4, quica))})`}><Sol T={T + i * 3} /></g>)}
        <circle cx={1430} cy={420} r={112} fill="none" stroke="#111" strokeWidth={9} strokeDasharray="28 22" opacity={vazio} transform={`rotate(${T * 10} 1430 420)`} />
        <g transform={`translate(${1430 + Math.sin(T * 60) * 6 * morre * (f > 0 ? 0 : 1) - f * 60} ${420 + Math.sin(T * 1.8 + 1) * 14 * (1 - morre) + f * f * 1500}) rotate(${f * -70})`}>
          <g transform={`scale(${1.35 - morre * 0.12})`}><Sol T={T * (1 - morre)} cor={`rgb(${c(255, 120)},${c(194, 122)},${c(61, 132)})`} /><Risca d="M -52 -46 L -14 -20 L -26 12 L 16 26 L 6 60" q={P(tm + 0.15, 0.25)} w={9} /><Risca d="M -14 -20 L 26 -36 L 50 -14" q={P(tm + 0.35, 0.2)} w={8} /></g>
          {etiq > 0 ? <g transform={`translate(66 74) rotate(${balanca + 6}) scale(${etiq})`}><path d="M 0 0 L 6 62" stroke="#111" strokeWidth={7} /><path d="M -34 62 L 46 62 L 150 98 L 150 196 L -130 196 L -130 98 Z" fill="#fff" stroke="#111" strokeWidth={9} strokeLinejoin="round" /><circle cx={6} cy={88} r={11} fill="none" stroke="#111" strokeWidth={6} /><text x={10} y={174} textAnchor="middle" fontSize={76} fontWeight={700} fill="#111" style={{ fontFamily: 'inherit' }}>{campos.etiqueta}</text></g> : null}
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={250} y={370} w={580} h={600} filtro={`brightness(${mix(0.55, 1.05, feixe)})`} transform={`translateY(${dy + Math.sin(T * 1.6) * 5 * separa}px) rotate(${Math.sin(separa * Math.PI) * -3}deg)`} />
      <Desenho>
        {[90, 190, 880, 1000, 1120, 1240].map((x, i) => { const q = P(0.05 + i * 0.07, 0.4, quica), olha = separa * Math.sign(540 - x) * 7; return <Boneco key={x} x={x + (x < 540 ? -1 : 1) * separa * 24} y={mix(1420, 1095, q) - Math.abs(Math.sin(T * 2 + i)) * 7} s={1.2} cor={i % 2 ? '#5A3A22' : '#14121C'} giro={olha}><g transform="translate(44 -70)"><Lanca cor="#C9CEDA" /></g></Boneco> })}
        {elmo > 0 ? <g transform={`translate(${540} ${mix(-200, 318, elmo) + dy}) rotate(${(1 - elmo) * 16}) scale(0.92)`}><Elmo /></g> : null}
      </Desenho>
      <Texto x={1430} y={700} tam={116} o={pal} dy={(1 - pal) * 110}>{campos.palavra}</Texto>
    </Pagina>
  )
}
