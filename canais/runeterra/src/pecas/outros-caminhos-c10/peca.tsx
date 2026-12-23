import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { aro, C, cam, Desenho, Menina, naTela, num, Pt, quica, Risca, suave, Tela, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Outros caminhos',
  descricao: 'Mapa em tela cheia: a câmera sai de perto de um lugar, abre para o mundo inteiro, e trilhas pontilhadas partem dele para todos os lados. Para mostrar que existem outras opções.',
  motor: 'remotion',
  campos: { ...cam('', 'Mapa'), proporcao: num('Largura dividida pela altura do mapa', 1), deX: num('Ponto de partida X', 0.395), deY: num('Ponto de partida Y', 0.705), destinos: txt('Destinos (x,y; x,y)', '0.33,0.37; 0.75,0.36; 0.56,0.43; 0.6,0.57; 0.88,0.69; 0.28,0.48'), tempoCaminhos: num('As trilhas partem em (s)', 1.22) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const em = naTela(a, campos.proporcao ?? 1), [x0, y0] = em(campos.deX ?? 0.395, campos.deY ?? 0.705), tc = campos.tempoCaminhos ?? 1.22
  const fins = String(campos.destinos ?? '').split(';').map((s) => s.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)) as Pt[]
  return (
    <Tela src={campos.imagem} a={a}>
      <Desenho>
        {fins.map(([u, v], i) => {
          const [x1, y1] = em(u, v), q = P(tc + i * 0.1, 0.8, suave), fim = P(tc + i * 0.1 + 0.7, 0.35, quica), k = i % 2 ? 1 : -1
          const L = Math.hypot(x1 - x0, y1 - y0), cx = (x0 + x1) / 2 + (k * (y1 - y0) * 0.24), cy = (y0 + y1) / 2 - (k * (x1 - x0) * 0.24), n = Math.max(4, Math.round(L / 34))
          return (
            <g key={i}>
              {Array.from({ length: n }, (_, j) => (j + 1) / (n + 0.6)).filter((t) => t <= q).map((t, j) => {
                const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1
                return <circle key={j} cx={x} cy={y} r={9 + 3 * Math.max(0, Math.sin(T * 7 - j * 0.6))} fill="#fff" stroke="#111" strokeWidth={5} />
              })}
              {fim > 0 ? <g><Risca d={aro(x1, y1, 40 + 5 * Math.sin(T * 5 + i), i)} q={Math.min(1, fim)} cor="#111" w={17} /><Risca d={aro(x1, y1, 40 + 5 * Math.sin(T * 5 + i), i)} q={Math.min(1, fim)} cor="#fff" w={8} /></g> : null}
            </g>
          )
        })}
        <Menina x={x0} y={y0 + 14 - Math.abs(Math.sin(T * 5)) * 10 - Math.sin(P(tc, 0.4) * Math.PI) * 34} s={0.42 + 0.2 * a.z} linha="#fff" giro={Math.sin(T * 3.4) * 7} pose={T > tc ? 'bracos' : 'pe'} />
      </Desenho>
    </Tela>
  )
}
