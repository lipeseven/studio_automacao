import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, C, Desenho, mix, num, pag, Pagina, quica, Quadro, ROXO, suave, Texto, Traco, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Rejeitado que protege',
  descricao: 'O quadro empurra para longe uma esfera com uma palavra; ela volta e se abre em cúpula sobre quem precisa, aparando pedras. Para poderes rejeitados que salvam alguém.',
  motor: 'remotion',
  campos: { ...pag, ...arte, palavra: txt('Palavra na esfera'), tempoEmpurra: num('O quadro empurra em (s)', 1.1), tempoVolta: num('A esfera volta em (s)', 1.8), tempoProtege: num('A cúpula abre em (s)', 2.5) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const te = campos.tempoEmpurra ?? 1.1, tp = campos.tempoProtege ?? 2.5
  const surge = P(0.35, 0.45, quica), emp = P(te, 0.5), volta = P(campos.tempoVolta, Math.max(0.3, tp - (campos.tempoVolta ?? 1.8)), suave), cup = P(tp, 0.5, quica), soco = Math.sin(P(te - 0.1, 0.45) * Math.PI), entra = P(0, 0.45, quica)
  const x = mix(mix(1130, 1740, emp), 1420, volta), y = mix(mix(520, 330, emp), 640, volta) - Math.sin(volta * Math.PI) * 130 + Math.sin(T * 4) * 8
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[1010, 1012]} ate={[1860, 1008]} q={entra} s={3} />
        <Boneco x={1360} y={1008} s={1.5 * entra} cor="#6B5A48" /><Boneco x={1500} y={1008} s={0.95 * entra} cor="#C98A1E" />
        {cup > 0 ? <g><path d={`M ${1420 - 390 * cup} 1008 A ${390 * cup} ${430 * cup} 0 0 1 ${1420 + 390 * cup} 1008 Z`} fill="rgba(155,77,224,0.26)" stroke="#111" strokeWidth={20} /><path d={`M ${1420 - 390 * cup} 1008 A ${390 * cup} ${430 * cup} 0 0 1 ${1420 + 390 * cup} 1008`} fill="none" stroke={ROXO} strokeWidth={11} /></g> : null}
        {[0, 1, 2, 3].map((i) => { const t0 = tp + 0.35 + i * 0.28, c = P(t0, 0.3, (v) => v), r = Math.max(0, T - t0 - 0.3), k = i % 2 ? 1 : -1, bx = 1420 + k * (120 + i * 40), by = 628 + i * 14; return c > 0 && r < 1.2 ? <path key={i} transform={`translate(${c < 1 ? bx + k * (1 - c) * 160 : bx + k * r * 420} ${c < 1 ? mix(-60, by, c) : by - r * 380 + r * r * 900}) rotate(${T * 200 * k})`} d="M -30 -12 L -8 -32 L 26 -20 L 32 14 L 4 30 L -26 20 Z" fill="#8A8578" stroke="#111" strokeWidth={7} strokeLinejoin="round" /> : null })}
        {surge > 0 && cup < 1 ? <circle cx={x} cy={y} r={136 * surge * (1 - cup)} fill={ROXO} stroke="#111" strokeWidth={9} /> : null}
      </Desenho>
      <Texto x={x} y={y - cup * 260} tam={74} claro o={surge}>{campos.palavra}</Texto>
      <Quadro src={campos.imagem} a={a} x={130} y={150} w={820} h={870} transform={`translateX(${(1 - entra) * -1000 + soco * 60 + abalo(tp + 0.65, 4)}px) rotate(${soco * 2.5}deg)`} />
    </Pagina>
  )
}
