import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Anel, Boneco, Brilho, C, cam, Canhao, Desenho, Lua, LUAR, mix, num, pag, Pagina, Pistola, pousa, Quadro, quica, Risca, suave, Texto, Traco, txt, useArte, useCena } from './base'

export const meta: MetaDaPeca = {
  nome: 'Alinhamento de luas',
  descricao: 'Uma montanha se ergue, três luas descem e se alinham sobre o cume, armas sobem em volta e um povo encapuzado ergue os braços, ao lado do quadro. Para nascimentos sob um sinal do céu.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoMontanha: num('A montanha sobe em (s)', 0.9), lugar: txt('Nome do lugar', 'Targon'), tempoLugar: num('Nome do lugar em (s)', 1.58), tempoLuas: num('As luas descem em (s)', 2.26), tempoAlinha: num('As luas se alinham em (s)', 2.92), tempoArmas: num('As armas sobem em (s)', 4.48), tempoPovo: num('O povo chega em (s)', 5.66) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const m = P(campos.tempoMontanha, 0.6, quica), ta = campos.tempoAlinha ?? 2.92, alinha = P(ta, 0.65, suave), luz = P(ta + 0.6, 0.45), lugar = P(campos.tempoLugar, 0.4)
  const armas: [number, number, number, React.ReactNode][] = [[175, 470, -14, <Canhao />], [850, 440, 12, <Pistola />], [845, 690, 0, <Anel />]]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Brilho x={510} y={560} r={330} o={luz * (0.5 + 0.1 * Math.sin(T * 4))} />
      <Desenho>
        {m > 0 ? <g transform={`translate(510 985) scale(1 ${m})`} stroke="#111" strokeLinejoin="round">
          <path d="M -400 0 L -262 -148 L -214 -120 L -92 -330 L -58 -300 L 4 -418 L 72 -286 L 104 -306 L 226 -118 L 268 -140 L 402 0 Z" fill="#4B4F78" strokeWidth={11} />
          <path d="M -58 -300 L 4 -418 L 72 -286 L 34 -308 L 10 -270 L -22 -312 Z" fill="#fff" strokeWidth={7} />
        </g> : null}
        <Traco de={[70, 988]} ate={[960, 986]} q={P(campos.tempoMontanha, 0.4)} s={4} />
        {luz > 0 ? <Risca d="M 510 175 Q 516 360 513 566" q={luz} cor={LUAR} w={16} /> : null}
        {[0, 1, 2].map((i) => {
          const d = P((campos.tempoLuas ?? 2.26) + i * 0.1, 0.8, pousa), lado = [-250, 230, -120][i]
          return d > 0 ? <g key={i} transform={`translate(${510 + lado * (1 - alinha) + Math.sin(T * 1.6 + i * 2) * 16 * (1 - alinha)} ${mix(-120, 205 + i * 132, d)}) rotate(${(1 - alinha) * [50, -70, 30][i]}) scale(${0.52 + luz * 0.05 * Math.sin(T * 5 + i)})`}><Lua cor={luz > 0.5 ? '#EAF4FF' : LUAR} /></g> : null
        })}
        {armas.map(([x, y, g, arma], i) => {
          const q = P((campos.tempoArmas ?? 4.48) + i * 0.16, 0.5, quica)
          return q > 0 ? <g key={i} transform={`translate(${x} ${mix(1250, y, q) + Math.sin(T * 2 + i * 2) * 9}) rotate(${g + (i === 2 ? T * 80 : Math.sin(T * 1.7 + i) * 5)}) scale(0.95)`}>{arma}</g> : null
        })}
        {[170, 320, 700, 850].map((x, i) => { const q = P((campos.tempoPovo ?? 5.66) + i * 0.1, 0.4, quica); return q > 0 ? <Boneco key={x} x={x} y={mix(1300, 1050, q)} s={0.82} cor="#2B2F63" capuz pose={T > (campos.tempoPovo ?? 5.66) + 0.55 ? 'bracos' : 'pe'} giro={Math.sin(T * 3 + i) * 2} /> : null })}
      </Desenho>
      <Texto x={510} y={855} tam={92} claro o={lugar} dy={(1 - lugar) * 40}>{campos.lugar}</Texto>
      <Quadro src={campos.imagem} a={a} x={1020} y={150} w={810} h={880} transform={`translateY(${Math.sin(T * 1.1) * 6}px) rotate(${Math.sin(T * 0.8) * 0.5}deg)`} filtro={`brightness(${1 + luz * 0.15})`} />
    </Pagina>
  )
}
