import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Brilho, Desenho, Olhos, Rasgo, Tela, borrao, cai, cam, caminho, limita, naTela, num, rnd, solta, suave, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Aldeia que afunda',
  descricao: 'Arte de paisagem em tela cheia com uma aldeia pequena no chão: a terra treme, uma luz rasga o céu e cai sobre as casas, o chão se abre e todas afundam de uma vez, até sobrar o buraco com olhos no fundo. Para lugares engolidos.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 2.2884),
    aldeiaX: num('Aldeia: X na arte (0 a 1)', 0.3), aldeiaY: num('Aldeia: Y na arte (0 a 1)', 0.82), rasgoX: num('Rasgo no céu: X na arte (0 a 1)', 0.45),
    tempoTreme: num('O chão treme em (s)', 0.8), tempoRasga: num('A luz rasga o céu em (s)', 2.24), tempoAbre: num('O chão se abre em (s)', 3.64), tempoAfunda: num('A aldeia afunda em (s)', 4.52),
  },
}

const CASAS = [[-350, 6, 1], [-215, -34, 0.8], [-60, 14, 1.2], [115, -30, 0.85], [255, 8, 1.05], [385, -20, 0.75]]
const Casa = ({ i }: { i: number }) => (
  <g stroke="#111" strokeWidth={6} strokeLinejoin="round">
    <path d="M -66 0 L -60 -92 L 58 -96 L 66 0 Z" fill={i % 2 ? '#C98F52' : '#B87A42'} />
    {i % 3 === 0 ? <path d="M -46 -94 Q 0 -160 46 -96 Z" fill="#DDAE70" /> : <path d="M -74 -90 L -70 -112 L 70 -114 L 74 -92 Z" fill="#8F5D2D" />}
    <path d="M -16 0 L -14 -46 Q 0 -62 16 -46 L 18 0 Z" fill="#2A1A12" /><rect x={30} y={-66} width={18} height={20} fill="#FFD75A" />
  </g>
)

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5), em = naTela(a, campos.proporcaoArte || 2.2884)
  const tt = campos.tempoTreme ?? 0.8, tr = campos.tempoRasga ?? 2.24, ta = campos.tempoAbre ?? 3.64, tf = campos.tempoAfunda ?? 4.52
  const [x, y] = em(campos.aldeiaX ?? 0.3, campos.aldeiaY ?? 0.82), rx = em(campos.rasgoX ?? 0.45, 0)[0]
  const medo = P(tt, 0.5) * (1 - P(tf + 0.5, 0.5)), tremor = Math.sin(T * 57) * 7 * medo + abalo(tr, 16) + abalo(tf, 26, 4)
  const rasga = P(tr, 0.35, solta), cobre = P(tr + 0.12, 0.35, suave) * (1 - P(tf + 0.35, 0.5)), abre = P(ta, 0.75, suave), cresce = P(tf, 0.5, solta)
  const W = 545 * abre + 60 * cresce, H = 118 * abre + 26 * cresce, luz = 0.8 + Math.sin(T * 23) * 0.12
  return (
    <Tela src={campos.imagem} a={a} dx={tremor} dy={Math.cos(T * 49) * 4 * medo} filtro={`brightness(${1 - 0.32 * rasga})`}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${tremor}px, 0)` }}>
        <Desenho>
          <path d={`M ${rx - 40} 150 L ${rx + 40} 150 L ${x + 430} ${y + 20} L ${x - 430} ${y + 20} Z`} fill="#E6B3FF" opacity={0.42 * cobre * luz} />
        </Desenho>
        <Rasgo cx={rx} cy={170} hw={92 * rasga + Math.sin(T * 17) * 4 * rasga} hh={330 * rasga} s={7} cor="#C04DFF">
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 130px 330px at ${rx}px 170px, #fff 0%, #F6C6FF 35%, #C04DFF 100%)` }} />
        </Rasgo>
        <Brilho x={rx} y={200} r={520} o={rasga * 0.55 * luz} cor="200,110,255" />
        <Desenho>
          <defs><clipPath id="boca-da-aldeia"><path d={`M ${x - 1400} -400 H ${x + 1400} V ${y} H ${x + W} A ${Math.max(1, W)} ${Math.max(1, H)} 0 0 1 ${x - W} ${y} H ${x - 1400} Z`} /></clipPath></defs>
          {abre > 0 ? (
            <g strokeLinejoin="round">
              <path d={caminho(borrao(x, y, W * 1.09, H * 1.22, 3, 0.13, 30))} fill="#6E4224" stroke="#111" strokeWidth={8} />
              <path d={caminho(borrao(x, y, W, H, 8, 0.08, 30))} fill={ABISMO} stroke="#111" strokeWidth={6} />
              {[-250, 20, 280].map((dx, i) => <Olhos key={dx} x={x + dx} y={y + (i % 2 ? -14 : 24)} s={0.95} q={P(tf + 0.75 + i * 0.08, 0.2)} />)}
            </g>
          ) : null}
          <g clipPath={abre > 0 ? 'url(#boca-da-aldeia)' : undefined}>
            {CASAS.map(([dx, dy, s], i) => {
              const q = P(tf + rnd(i) * 0.14, 0.62, cai), torto = abre * (rnd(i + 4) - 0.5) * 34 + Math.sin(T * 44 + i) * 2.4 * medo
              return q < 1 ? <g key={i} transform={`translate(${x + dx * (1 - 0.35 * q)} ${y + dy + abre * 20 + q * 420}) rotate(${torto * (1 + q)}) scale(${s})`}><Casa i={i} /></g> : null
            })}
          </g>
          {/* Poeira que sobe quando a aldeia desaparece. */}
          {Array.from({ length: 16 }, (_, i) => { const v = limita((T - tf - rnd(i) * 0.3) / 1); return v > 0 ? <circle key={i} cx={x + (rnd(i + 6) - 0.5) * 1150} cy={y + 20 - v * 240 * rnd(i + 2)} r={34 + v * 95} fill="#A9805A" opacity={0.6 * Math.sin(v * Math.PI)} /> : null })}
        </Desenho>
      </div>
    </Tela>
  )
}
