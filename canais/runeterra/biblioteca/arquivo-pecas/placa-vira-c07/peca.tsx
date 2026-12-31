import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, ASA, Boneco, C, Desenho, num, OURO, pag, Pagina, quica, Quadro, ROXO, suave, Traco, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Placa de dois sentidos',
  descricao: 'Uma placa pendurada mostra como um lado chama o fato e gira para mostrar a palavra do outro; depois uma asa sai do quadro e abriga pessoas pequenas. Para o mesmo ato visto de dois jeitos.',
  motor: 'remotion',
  campos: { ...pag, ...arte, quem1: txt('Quem diz a primeira'), palavra1: txt('Primeira palavra'), tempo1: num('Primeira palavra em (s)', 0.6), quem2: txt('Quem diz a segunda'), palavra2: txt('Segunda palavra'), tempo2: num('A placa gira em (s)', 2.1), tempoGente: num('As pessoas chegam em (s)', 3.6), tempoAsa: num('A asa cobre em (s)', 4.2) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const desce = P(campos.tempo1 ? campos.tempo1 - 0.3 : 0.3, 0.5, quica), gira = P(campos.tempo2, 0.5, suave), entra = P(0, 0.5, quica), asa = P(campos.tempoAsa, 0.7, quica)
  const c = Math.cos(gira * Math.PI), verso = gira > 0.5, bal = Math.sin(T * 2.2) * 2 + Math.sin(gira * Math.PI) * 5
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[90, 1024]} ate={[980, 1020]} q={entra} s={7} />
        <g transform={`translate(1090 1090) scale(${-3.9 * asa} ${2.4 * asa})`}><path d={ASA} fill="#5B2A8C" stroke="#111" strokeWidth={4} strokeLinejoin="round" opacity={0.95} /></g>
        {[0, 1, 2, 3, 4].map((i) => { const q = P((campos.tempoGente ?? 3.6) + i * 0.12, 0.8), anda = q > 0 && q < 1; return q > 0 ? <Boneco key={i} x={-120 + q * (560 + i * 98)} y={1020 - (anda ? Math.abs(Math.sin(T * 14 + i)) * 10 : 0)} s={[1, 0.7, 1.05, 0.62, 0.9][i]} cor={['#6B5A48', '#8A6A4A', '#4B5560', '#A07A4C', '#5E4A66'][i]} passo={anda ? Math.sin(T * 14 + i) * 24 || 1 : 0} /> : null })}
        <g transform={`translate(520 ${-460 * (1 - desce)}) rotate(${bal} 0 -100)`}>
          <path d="M -240 -100 L -240 270 M 240 -100 L 240 270" stroke="#111" strokeWidth={9} />
          <g transform={`translate(0 395) scale(${Math.max(0.03, Math.abs(c))} 1)`}><path d="M -376 -134 L 372 -140 L 378 138 L -370 142 Z" fill={verso ? ROXO : OURO} stroke="#111" strokeWidth={10} strokeLinejoin="round" /></g>
        </g>
      </Desenho>
      <div style={{ position: 'absolute', left: 520, top: 395, transform: `translate(-50%, -50%) translateY(${-460 * (1 - desce)}px) rotate(${bal}deg) scaleX(${Math.max(0.03, Math.abs(c))})` }}>
        <Texto x={0} y={-72} tam={50} claro>{verso ? campos.quem2 : campos.quem1}</Texto>
        <Texto x={0} y={30} tam={118} claro>{verso ? campos.palavra2 : campos.palavra1}</Texto>
      </div>
      <Quadro src={campos.imagem} a={a} x={1040} y={150} w={780} h={870} transform={`translateX(${(1 - entra) * 1000}px) rotate(${asa * -1.5}deg)`} />
    </Pagina>
  )
}
