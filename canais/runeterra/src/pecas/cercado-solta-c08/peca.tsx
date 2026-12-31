import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Tela, Texto, Traco, cam, limita, naTela, num, quica, rnd, tempos, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Cercado que arrebenta',
  descricao: 'Foto ou arte em tela cheia: uma cerca de madeira sobe na frente do bando, cada animal leva uma marca de tinta e uma placa cai; na fuga, as tábuas voam, as marcas somem e a poeira cobre o chão. Para soltar quem estava preso.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.4988),
    tempoCerca: num('A cerca sobe em (s)', 2.86), tempoMarcas: num('As marcas aparecem em (s)', 3.88), pontosMarca: txt('Marcas: X,Y na arte, separadas por ;'),
    placa: txt('Texto da placa'), tempoPlaca: num('A placa cai em (s)', 4.62), tempoSolta: num('A cerca arrebenta em (s)', 5.66), grito: txt('Grito da fuga'),
  },
}

const MADEIRA = '#A9713A'

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.75), em = naTela(a, campos.proporcaoArte || 1.4988)
  const tc = campos.tempoCerca ?? 2.86, tm = campos.tempoMarcas ?? 3.88, ts = campos.tempoSolta ?? 5.66
  const u = Math.max(0, T - ts), placa = P(campos.tempoPlaca, 0.5, quica)
  const voa = (i: number) => u > 0 ? `translate(${(rnd(i + 8) - 0.35) * 1500 * u} ${-(900 + rnd(i) * 700) * u + 2300 * u * u}) rotate(${(rnd(i + 3) - 0.5) * 620 * u})` : ''
  const treme = abalo(ts, 20, 3) + (u > 0 ? Math.sin(T * 48) * 5 : 0)
  const marcas = String(campos.pontosMarca ?? '').split(';').map((p) => tempos(p.replace(',', ' '))).filter((p) => p.length === 2)
  return (
    <Tela src={campos.imagem} a={a} dx={treme} dy={u > 0 ? Math.cos(T * 41) * 4 : 0}>
      <Desenho>
        {marcas.map(([x, y], i) => {
          const [mx, my] = em(x, y), q = P(tm + i * 0.08, 0.22, (t) => t), some = 1 - P(ts + i * 0.05, 0.35)
          return q > 0 && some > 0 ? <g key={i} opacity={some}>{[['#111', 26], ['#fff', 14]].map(([c, w]) => <React.Fragment key={c}><Traco de={[mx - 34, my - 30]} ate={[mx + 34, my + 30]} q={limita(q * 2)} s={i + 2} cor={c as string} w={w as number} /><Traco de={[mx + 32, my - 32]} ate={[mx - 34, my + 32]} q={limita(q * 2 - 1)} s={i + 9} cor={c as string} w={w as number} /></React.Fragment>)}</g> : null
        })}
        {u < 1.6 ? (
          <g stroke="#111" strokeWidth={9} strokeLinejoin="round">
            {[790, 950].map((y, r) => [0, 1, 2, 3].map((i) => {
              const q = P(tc + 0.25 + i * 0.07 + r * 0.1, 0.35, quica), x = i * 490 - 30, cx = x + 250
              return q > 0 ? <g key={`${r}${i}`} transform={voa(i + r * 5 + 20)} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}><path transform={`translate(${(1 - q) * -900} 0)`} d={`M ${x} ${y + rnd(i + r) * 18} L ${cx + 262} ${y - 8 + rnd(i + r + 1) * 18} l -6 52 L ${x + 8} ${y + 54 + rnd(i) * 10} Z`} fill={r ? '#8F5D2D' : MADEIRA} /></g> : null
            }))}
            {Array.from({ length: 9 }, (_, i) => {
              const q = P(tc + i * 0.045, 0.35, quica), x = i * 235 - 6, t = 690 + rnd(i) * 46
              return q > 0 ? <g key={i} transform={voa(i)} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}><path transform={`translate(0 ${(1 - q) * 480})`} d={`M ${x} 1160 L ${x + 4} ${t + 34} L ${x + 30} ${t} L ${x + 58} ${t + 30} L ${x + 60} 1160 Z`} fill="#B98046" /></g> : null
            })}
          </g>
        ) : null}
        {/* Poeira da correria. */}
        {u > 0 ? Array.from({ length: 22 }, (_, i) => {
          const v = limita((u - rnd(i) * 0.3) / 1.1)
          return v > 0 ? <circle key={i} cx={rnd(i + 5) * 1900 + v * 240} cy={1050 - v * 190 * rnd(i + 9)} r={60 + v * 150} fill="#D9BE93" opacity={0.75 * Math.sin(Math.min(1, v + 0.12) * Math.PI)} /> : null
        }) : null}
      </Desenho>
      {placa > 0 && u < 1.4 ? (
        <div style={{ position: 'absolute', left: 620, top: 800, width: 680, height: 190, transformOrigin: '50% 0%', transform: `translate(${u * 260}px, ${(1 - placa) * -1000 - 700 * u + 2300 * u * u}px) rotate(${(1 - placa) * 12 + Math.sin(T * 3) * 1.5 - 3 + u * 130}deg)` }}>
          <svg width={680} height={190} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><path d="M 10 12 L 668 0 L 680 172 L 0 190 Z" fill="#6B4322" stroke="#111" strokeWidth={10} strokeLinejoin="round" /><circle cx={40} cy={40} r={9} fill="#111" /><circle cx={640} cy={34} r={9} fill="#111" /></svg>
          <Texto x={340} y={94} tam={118} claro>{campos.placa}</Texto>
        </div>
      ) : null}
      {campos.grito ? [[430, 330, 0.18, -8, 140], [1380, 250, 0.42, 7, 180], [900, 480, 0.68, -3, 120]].map(([x, y, d, g, tam], i) => { const q = P(ts + d, 0.3, quica); return <Texto key={i} x={x} y={y} tam={tam} claro o={q} esc={0.5 + 0.5 * q} giro={g}>{campos.grito}</Texto> }) : null}
    </Tela>
  )
}
