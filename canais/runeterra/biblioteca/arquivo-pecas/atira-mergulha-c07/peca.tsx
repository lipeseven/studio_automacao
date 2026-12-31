import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, Brilho, C, cai, Desenho, Espada, mix, num, OURO, pag, Pagina, Penas, quica, Quadro, rnd, suave, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Atira e mergulha',
  descricao: 'O quadro arremessa meia espada numa figura alada, mergulha até uma pilha de escombros e se curva sobre alguém caído, cuja luz vai embora. Para largar a luta por quem está morrendo.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoAtira: num('Atira a espada em (s)', 0.52), tempoAcerta: num('A espada acerta em (s)', 2.5), tempoMergulha: num('O quadro mergulha em (s)', 3.2), tempoChao: num('Chega aos escombros em (s)', 4.02), tempoSegura: num('Se curva sobre o caído em (s)', 4.92), tempoMorre: num('A luz vai embora em (s)', 6.4) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAtira ?? 0.52, tk = campos.tempoAcerta ?? 2.5, tm = campos.tempoMergulha ?? 3.2, tc = campos.tempoChao ?? 4.02
  const entra = P(0, 0.45, quica), arma = P(ta, Math.max(0.3, tk - ta - 0.65), suave), voa = P(tk - 0.65, 0.65, (t) => t), leva = P(tk, 1.2), mer = P(tm, Math.max(0.3, tc - tm), cai), seg = P(campos.tempoSegura, 0.8, suave), morre = P(campos.tempoMorre, 0.9, suave), chao = P(tm - 0.1, 0.6, quica)
  const qx = 230 + arma * -40 + Math.sin(voa * Math.PI) * 70 + mer * 330, qy = 210 + Math.sin(T * 2) * 8 * (1 - mer) + mer * 210
  const kx = 1540 + leva * 700, ky = 640 + Math.sin(T * 3) * 14 - leva * 420
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {leva < 1 ? <Boneco x={kx + abalo(tk, 20)} y={ky} s={1.9} cor="#C98A1E" asas={OURO} abre={0.9 + Math.sin(T * 7) * 0.12} giro={leva * 34} /> : null}
        <Penas T={T} t0={tk} n={9} x0={1250} x1={1850} y0={200} v={330} />
        <g transform={`translate(0 ${(1 - chao) * 420})`}>
          <path d="M -20 1090 L -20 1010 L 180 960 L 330 1000 L 520 930 L 700 985 L 900 960 L 1180 990 L 1360 930 L 1560 985 L 1740 940 L 1940 990 L 1940 1090 Z" fill="#8A8578" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          {[[250, 950, 1.3], [1450, 930, 1.5], [1680, 965, 1], [620, 975, 0.9]].map(([x, y, s], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${i * 37}) scale(${s})`} d="M -70 40 L -84 -30 L -10 -58 L 66 -34 L 80 34 L 6 56 Z" fill={i % 2 ? '#A9A294' : '#756F63'} stroke="#111" strokeWidth={8} strokeLinejoin="round" />)}
          <g transform="translate(1370 962) rotate(-86) scale(1.35)"><Boneco x={0} y={0} cor={morre > 0.5 ? '#6F6A62' : '#8A6A44'} /></g>
        </g>
        {Array.from({ length: 12 }, (_, i) => { const t = T - tc; return t > 0 && t < 1.2 ? <rect key={i} x={860 + (rnd(i) - 0.5) * 500 * (0.4 + t)} y={930 - t * (420 + rnd(i + 4) * 400) + t * t * 900} width={26 + rnd(i) * 26} height={24 + rnd(i + 2) * 22} transform={`rotate(${T * 90 * (i % 2 ? 1 : -1)} ${860 + (rnd(i) - 0.5) * 500 * (0.4 + t)} ${930 - t * (420 + rnd(i + 4) * 400) + t * t * 900})`} fill="#8A8578" stroke="#111" strokeWidth={6} /> : null })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={qx} y={qy + abalo(tc, 16)} w={640} h={530} transform={`scale(${entra}) rotate(${arma * -9 * (1 - voa) + Math.sin(voa * Math.PI) * 8 + Math.sin(mer * Math.PI) * 16 + seg * 11}deg) translateX(${seg * 110}px)`} filtro={`saturate(${1 - morre * 0.85}) brightness(${1 - morre * 0.25})`} />
      <Desenho>
        {arma > 0 && T < tk + 0.9 ? <g transform={`translate(${voa > 0 ? mix(760, 1520, voa) + leva * 260 : 800 - arma * 40} ${(voa > 0 ? mix(460, 430, voa) - Math.sin(voa * Math.PI) * 130 : 460) + leva * leva * 900}) rotate(${70 + voa * 740 - (1 - voa) * arma * 50 + leva * 300}) scale(${0.75 * Math.min(1, arma * 2)})`}><Espada parte="esq" cor="#C98BFF" guarda="#5B2A8C" /></g> : null}
      </Desenho>
      <Brilho x={1290} y={930 - morre * 700} r={150 + Math.sin(T * 5) * 10} o={P(tc, 0.5) * (1 - P((campos.tempoMorre ?? 6.4) + 0.2, 0.4))} />
      {morre > 0 ? <Desenho><circle cx={1290 + Math.sin(T * 4) * 20} cy={900 - morre * 640} r={20 * (1 - morre * 0.6)} fill={OURO} stroke="#111" strokeWidth={5} opacity={1 - morre * morre} /></Desenho> : null}
    </Pagina>
  )
}
