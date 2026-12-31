import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, Midia, Pagina, Quadro, Rasgo, cam, num, pag, quica, rnd, solta, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Eco que abre um rasgo',
  descricao: 'Página branca: ondas de voz saem do quadro e se espalham pelo papel; no puxão, a página se rasga do outro lado e, lá dentro, outra arte acende.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quadro de quem chama'), ...cam('2', 'Arte dentro do rasgo'),
    vozX: num('Voz sai de: X no quadro (0 a 1)', 0.5), vozY: num('Voz sai de: Y no quadro (0 a 1)', 0.42),
    tempoEco: num('O eco começa em (s)', 2.3), tempoRasgo: num('A página se rasga em (s)', 4.2), tempoAcende: num('A arte do rasgo acende em (s)', 5.3),
    rasgoX: num('Centro X do rasgo (px)', 1430), rasgoY: num('Centro Y do rasgo (px)', 620),
  },
}

const X = 170, Y = 165, W = 960, H = 780
// Onda de voz torta, nunca um círculo perfeito.
const onda = (cx: number, cy: number, r: number, s: number) => {
  let d = ''
  for (let k = 0; k <= 60; k++) {
    const g = (k / 60) * Math.PI * 2, rr = r * (1 + Math.sin(g * 5 + s) * 0.012 + Math.sin(g * 3 - s * 2) * 0.014)
    d += `${k ? 'L' : 'M'} ${(cx + Math.cos(g) * rr).toFixed(1)} ${(cy + Math.sin(g) * rr).toFixed(1)} `
  }
  return `${d}Z`
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2', 0.62)
  const te = campos.tempoEco ?? 2.3, tr = campos.tempoRasgo ?? 4.2, ta = campos.tempoAcende ?? 5.3
  const entra = P(0, 0.5, quica), puxa = P(tr, 0.6, quica), abre = P(tr, 0.45, quica), alarga = P(ta, 0.5, quica), acende = P(ta, 0.6)
  const vx = (campos.vozX ?? 0.5) * W, vy = (campos.vozY ?? 0.42) * H
  const ondas = Array.from({ length: 9 }, (_, i) => ({ i, k: (T - te - i * 0.55) / 2.1 })).filter((o) => o.k > 0 && o.k < 1)
  const desenha = (cx: number, cy: number, cor: string, w: number) => ondas.map(({ i, k }) => <path key={i} d={onda(cx, cy, 40 + solta(k) * 1500, rnd(i) * 9 + T)} fill="none" stroke={cor} strokeWidth={w * (1 - k * 0.5)} opacity={(1 - k) * 0.9} />)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>{desenha(X + vx, Y + vy, ABISMO, 13)}</Desenho>
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} transform={`translateX(${(1 - entra) * -1250 + puxa * 26 + abalo(tr, 8)}px) rotate(${(1 - entra) * -5 + puxa * 1.5}deg)`}
        dentro={<svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{desenha(vx, vy, '#E7B8FF', 9)}</svg>} />
      <Rasgo cx={campos.rasgoX ?? 1430} cy={campos.rasgoY ?? 620} hw={abre * 58 + alarga * 52 + (abre > 0 ? Math.sin(T * 5) * 3 * (1 - acende) : 0)} hh={abre * 330} s={3}>
        <div style={{ position: 'absolute', inset: 0, opacity: acende }}><Midia src={campos.imagem2} a={b} /></div>
      </Rasgo>
    </Pagina>
  )
}
