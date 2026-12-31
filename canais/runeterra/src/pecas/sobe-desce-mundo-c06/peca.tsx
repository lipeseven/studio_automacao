import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Midia, OlhoFenda, Texto, cai, cam, limita, mix, num, quica, rnd, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Do fundo do mar ao pico',
  descricao: 'Tela cheia num mundo só, na vertical: na arte do meio, construções sobem da areia e desabam; a câmera mergulha até o fundo do oceano, onde um olho procura com um facho de luz, e depois dispara para cima até os picos.',
  motor: 'remotion',
  campos: {
    ...cam(), tempoSobem: num('As construções sobem em (s)', 1.3), tempoCaem: num('As construções caem em (s)', 2.12), tempoMar: num('A câmera mergulha em (s)', 2.96), palavraMar: txt('Palavra no mar'), tempoPalavraMar: num('Palavra no mar em (s)', 4.02),
    tempoPicos: num('A câmera sobe em (s)', 4.92), palavraPicos: txt('Palavra nos picos'), tempoPalavraPicos: num('Palavra nos picos em (s)', 5.4),
  },
}

const PREDIOS = [
  { x: 640, h: 330, d: 'M -210 0 L -150 -90 L -140 -90 L -90 -180 L -80 -180 L -30 -270 L 0 -330 L 30 -270 L 80 -180 L 90 -180 L 140 -90 L 150 -90 L 210 0 Z' },
  { x: 1010, h: 470, d: 'M -52 0 L -40 -400 L 0 -470 L 40 -400 L 52 0 Z' },
  { x: 1400, h: 360, d: 'M -190 0 L -190 -300 L -220 -300 L -220 -360 L 220 -360 L 220 -300 L 190 -300 L 190 0 L 110 0 L 110 -170 Q 0 -280 -110 -170 L -110 0 Z' },
]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.6)
  const ts = campos.tempoSobem ?? 1.3, tc = campos.tempoCaem ?? 2.12, tm = campos.tempoMar ?? 2.96, tp = campos.tempoPicos ?? 4.92
  const mar = P(tm, 0.85, suave), alto = P(tp, 0.85, suave), y = mix(-1080 * mar, 1080, alto)
  const pm = P(campos.tempoPalavraMar, 0.35, quica), pp = P(campos.tempoPalavraPicos, 0.35, quica)
  const g = Math.sin((T - tm) * 2.4) * 26
  const nuvem = (cx: number, cy: number, s: number) => <path key={`${cx}${cy}`} transform={`translate(${cx + Math.sin(T * 0.6 + cx) * 40} ${cy}) scale(${s})`} d="M -260 60 Q -330 0 -230 -40 Q -200 -120 -90 -90 Q 0 -160 90 -84 Q 210 -110 230 -30 Q 330 0 250 60 Z" fill="#F3F6FF" stroke="#111" strokeWidth={6} />
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#02060F' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${abalo(tc + 0.2, 12, 4)}px, ${y}px)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}><Midia src={campos.imagem} a={a} /></div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1080, height: 1080, background: 'linear-gradient(#15708C 0%, #083650 38%, #030A18 100%)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: -1080, height: 1082, background: 'linear-gradient(#070A22 0%, #26407E 55%, #C98A4E 100%)' }} />
        <Desenho>
          <defs><clipPath id="chao-c06"><rect x={0} y={-100} width={1920} height={930} /></clipPath></defs>
          <g clipPath="url(#chao-c06)">
            {PREDIOS.map((p, i) => {
              const s = P(ts + i * 0.14, 0.55, quica), c = P(tc + i * 0.13, 0.65, cai)
              return s > 0 ? <path key={i} transform={`translate(${p.x} ${830 + (1 - s) * p.h + c * p.h * 1.05}) rotate(${c * (i % 2 ? 24 : -17)})`} d={p.d} fill="#4A2A12" stroke="#120803" strokeWidth={9} strokeLinejoin="round" /> : null
            })}
          </g>
          {PREDIOS.map((p, i) => <ellipse key={i} cx={p.x} cy={834} rx={280 * P(ts + i * 0.14, 0.4)} ry={30} fill="#7A4314" />)}
          {T > tc ? Array.from({ length: 21 }, (_, i) => { const u = limita((T - tc - 0.2 - (i % 3) * 0.13) / 0.9), p = PREDIOS[i % 3]; return u > 0 && u < 1 ? <circle key={i} cx={p.x + (rnd(i) - 0.5) * 520 * (0.4 + u)} cy={820 - u * (90 + rnd(i + 5) * 190)} r={26 + u * 66} fill="#D9A15C" opacity={(1 - u) * 0.75} /> : null }) : null}

          <path d={`M -40 1110 ${Array.from({ length: 11 }, (_, i) => `Q ${i * 200 + 60} ${1040 + Math.sin(T * 4 + i) * 22} ${i * 200 + 160} 1092`).join(' ')} L 2100 1150 L -40 1150 Z`} fill="#15708C" />
          <g transform={`rotate(${g} 960 1420)`}><path d="M 930 1420 L 560 2340 L 1360 2340 L 990 1420 Z" fill="#D85CFF" opacity={0.27} /></g>
          <path d="M -20 2180 L -20 2010 Q 300 1950 620 2030 Q 980 2080 1300 2010 Q 1640 1950 1950 2030 L 1950 2180 Z" fill="#020610" stroke="#000" strokeWidth={8} />
          {[[420, 2010, -14], [560, 2020, 8], [1440, 1995, 16]].map(([x, yy, r]) => <path key={x} transform={`translate(${x} ${yy}) rotate(${r})`} d="M -34 20 L -26 -150 L -44 -158 L -44 -184 L 44 -184 L 44 -158 L 26 -150 L 34 20 Z" fill="#0E2A3C" stroke="#000" strokeWidth={8} strokeLinejoin="round" />)}
          <OlhoFenda x={960 + Math.sin(T * 1.6) * 30} y={1410 + Math.sin(T * 2.2) * 14} r={170} olhar={-g / 34} />
          {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={rnd(i) * 1920 + Math.sin(T * 2 + i) * 16} cy={2160 - ((rnd(i + 40) * 1000 + T * (110 + rnd(i + 7) * 160)) % 1040)} r={5 + rnd(i + 3) * 14} fill="none" stroke="#A8E3F2" strokeWidth={5} opacity={0.6} />)}

          {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={rnd(i + 200) * 1920} cy={-1070 + rnd(i + 300) * 520} r={2 + rnd(i) * 4} fill="#fff" opacity={0.5 + 0.5 * Math.sin(T * 5 + i)} />)}
          {[['M -40 0 L 260 -520 L 330 -470 L 480 -640 L 860 0 Z', '#4B5F8E', 'M 480 -640 L 366 -512 L 430 -540 L 480 -490 L 530 -550 L 590 -455 Z'], ['M 1060 0 L 1420 -560 L 1500 -500 L 1600 -600 L 1990 0 Z', '#3E5181', 'M 1420 -560 L 1330 -420 L 1400 -455 L 1450 -400 L 1490 -506 Z'], ['M 440 0 L 960 -780 L 1500 0 Z', '#5F76AB', 'M 960 -780 L 806 -548 L 890 -590 L 950 -510 L 1010 -590 L 1116 -556 Z']].map(([d, c, n], i) => <g key={i} stroke="#111" strokeWidth={9} strokeLinejoin="round"><path d={d} fill={c} /><path d={n} fill="#F7FAFF" /></g>)}
          <OlhoFenda x={960} y={mix(-620, -880, P(tp + 0.55, 0.5, quica))} r={105} o={P(tp + 0.5, 0.15)} olhar={Math.sin(T * 3) * 0.6} />
          {[nuvem(250, -40, 1.5), nuvem(900, -10, 1.8), nuvem(1620, -50, 1.6), nuvem(520, -210, 0.8), nuvem(1420, -250, 0.7)]}
        </Desenho>
        <Texto x={960} y={1690} tam={150} claro o={pm} dy={(1 - pm) * 80}>{campos.palavraMar}</Texto>
        <Texto x={960} y={-270} tam={150} claro o={pp} dy={(1 - pp) * 80}>{campos.palavraPicos}</Texto>
      </div>
    </AbsoluteFill>
  )
}
