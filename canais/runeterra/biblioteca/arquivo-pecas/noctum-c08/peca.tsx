import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena, VENENO } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Flor venenosa',
  descricao: 'O segundo quadro vai embora, uma linha sai do que ficou e se embaraça; da ponta dela nasce uma flor que pinga veneno no quadro e o enche de veias. Para quem se perde e toma algo perigoso.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Quem fica'), ...cam('2', 'Quem vai embora'), tempoSome: num('O segundo vai embora em (s)', 0.4), tempoPerde: num('A linha se embaraça em (s)', 1.28), tempoFlor: num('A flor nasce em (s)', 2.72), tempoAbre: num('A flor se abre em (s)', 3.98), tempoVeneno: num('O veneno pinga no quadro em (s)', 4.26), nome: txt('Nome da flor', 'noctum'), tempoNome: num('Nome entra em (s)', 5.3) },
}

const NO = 'M 838 620 C 960 500 1040 760 1150 640 C 1260 520 1010 420 980 600 C 950 790 1240 830 1270 660 C 1300 500 1090 480 1120 660 C 1150 850 1330 830 1420 916'
const VEIAS = ['M 660 300 C 560 280 520 340 420 300 C 340 270 280 340 190 310', 'M 660 330 C 580 380 540 360 470 430 C 400 500 330 470 250 560', 'M 520 350 C 500 250 430 210 400 120', 'M 430 470 C 440 560 380 600 390 660', 'M 340 295 C 300 220 240 210 200 140']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tv = campos.tempoVeneno ?? 4.26, some = P(campos.tempoSome, 0.85, suave), perde = P(campos.tempoPerde, 1.2, suave), caule = P(campos.tempoFlor, 0.9), abre = P(campos.tempoAbre, 0.45, quica), nome = P(campos.tempoNome, 0.4, quica), veia = P(tv + 0.45, 0.9)
  const tonto = perde * (1 - P(campos.tempoFlor, 0.8)), balanca = Math.sin(T * 2.1) * 4
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Risca d={NO} q={perde} w={11} />
        {caule > 0 ? <g transform={`translate(1420 916) rotate(${balanca})`}>
          <Risca d="M 0 0 C -40 -120 44 -220 0 -390" q={caule} cor="#2F5B3A" w={20} />
          {[[-1, -130], [1, -220]].map(([k, y]) => <path key={k} transform={`translate(0 ${y}) scale(${k * P((campos.tempoFlor ?? 2.72) + 0.45, 0.4, quica)} 1)`} d="M 4 0 Q 60 -74 150 -46 Q 96 24 4 0 Z" fill="#3F7A4C" stroke="#111" strokeWidth={7} strokeLinejoin="round" />)}
          <g transform={`translate(0 -398) scale(${0.25 * caule + 0.95 * abre})`}>
            {Array.from({ length: 7 }, (_, i) => <path key={i} transform={`rotate(${i * 51.4 + 8})`} d={`M 0 0 Q ${-58 * abre - 10} -92 0 -${172 + (i % 3) * 14} Q ${62 * abre + 10} -88 0 0 Z`} fill={i % 2 ? '#5B1F96' : VENENO} stroke="#111" strokeWidth={7} strokeLinejoin="round" />)}
            <circle r={36 + Math.sin(T * 6) * 3} fill="#E3B8FF" stroke="#111" strokeWidth={7} />
          </g>
        </g> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={180} y={180} w={660} h={660} transform={`translate(${Math.sin(T * 5) * 16 * tonto + abalo(tv + 0.42, 12)}px, ${Math.cos(T * 3.7) * 8 * tonto}px) rotate(${Math.sin(T * 4) * 3.5 * tonto}deg)`} filtro={`saturate(${1 - tonto * 0.6 + veia * 0.3})`}
        dentro={<><div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 100% 45%, rgba(142,59,214,0.75), rgba(142,59,214,0.12) 70%)', opacity: veia }} /><svg viewBox="0 0 660 660" style={{ position: 'absolute', inset: 0 }}>{VEIAS.map((d, i) => <g key={i}><Risca d={d} q={P(tv + 0.45 + i * 0.13, 0.6)} cor="#2B0B4D" w={15} /><Risca d={d} q={P(tv + 0.45 + i * 0.13, 0.6)} cor="#C77BFF" w={6} /></g>)}</svg></>} />
      <Quadro src={campos.imagem2} a={b} x={1080} y={180} w={660} h={660} transform={`translateY(${some * -1000}px) rotate(${some * 4}deg)`} />
      <Desenho>{[0, 1, 2].map((i) => {
        const q = P(tv + i * 0.24, 0.45, cai), volta = 1 - q
        return q > 0 && q < 1 ? <path key={i} d="M -34 0 Q 0 -26 30 0 Q 0 26 -34 0 Z" transform={`translate(${mix(840, 1360, volta)} ${mix(500, 520, q) - Math.sin(q * Math.PI) * 150}) rotate(${mix(-40, 30, volta)}) scale(1.15)`} fill={VENENO} stroke="#111" strokeWidth={6} /> : null
      })}</Desenho>
      <Texto x={1420} y={986} tam={112} o={nome} dy={(1 - nome) * 90}>{campos.nome}</Texto>
    </Pagina>
  )
}
