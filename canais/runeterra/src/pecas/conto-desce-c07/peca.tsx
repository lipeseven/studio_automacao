import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AREIA, AREIA_ESCURA, Midia, PEDRA, Topo, cam, mix, num, pag, quica, rnd, suave, tempos, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Conto que desce ao fundo',
  descricao: 'A folha de um conto recebe o título palavra a palavra na página branca; depois a câmera despenca pela página, atravessa areia e rocha e para lá embaixo, na arte em tela cheia. Para contos que começam debaixo da terra.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tituloConto: txt('Título do conto (palavras com espaço, linhas com |)'), temposTitulo: txt('Palavras do título em (s, separados por espaço)'), tempoDesce: num('A câmera desce em (s)', 2.66), tempoChega: num('A câmera chega embaixo em (s)', 3.7) },
}

const FUNDO = 2500 // distância, em px, da página até a arte

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const td = campos.tempoDesce ?? 2.66, tc = campos.tempoChega ?? 3.7, cy = P(td, Math.max(0.4, tc - td), suave) * FUNDO, chega = P(0, 0.45, quica)
  const linhas = String(campos.tituloConto ?? '').split('|').map((l) => l.trim().split(/\s+/).filter(Boolean)), ts = tempos(campos.temposTitulo), tam = 120
  let n = 0
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translateY(${-cy + abalo(tc, 14)}px)` }}>
        <Topo campos={campos} />
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d="M -40 985 Q 480 950 960 975 T 1980 970 L 1980 1500 L -40 1500 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
          <path d="M -40 1440 Q 500 1400 1000 1452 T 1980 1430 L 1980 2050 L -40 2050 Z" fill={AREIA_ESCURA} stroke="#111" strokeWidth={8} />
          <path d={`M -40 1960 Q 400 1910 960 1968 T 1980 1940 L 1980 ${FUNDO + 40} L -40 ${FUNDO + 40} Z`} fill={PEDRA} stroke="#000" strokeWidth={8} />
          {Array.from({ length: 34 }, (_, i) => { const y = 1090 + i * 40, x = rnd(i) * 1860, s = 0.6 + rnd(i + 9); return <path key={i} transform={`translate(${x} ${y}) rotate(${rnd(i + 3) * 180}) scale(${s})`} d="M -44 -20 L 6 -34 L 46 -8 L 30 28 L -30 26 Z" fill={y > 1950 ? '#3A2455' : '#8F6432'} stroke="#111" strokeWidth={7} strokeLinejoin="round" /> })}
          <path d={`M 800 985 Q 850 1300 770 1600 Q 700 2000 640 ${FUNDO + 40} L 1290 ${FUNDO + 40} Q 1230 2000 1160 1600 Q 1090 1300 1130 985 Q 960 1012 800 985 Z`} fill={ABISMO} stroke="#111" strokeWidth={12} strokeLinejoin="round" />
        </svg>
        <div style={{ position: 'absolute', left: 0, top: FUNDO - 20, width: 1920, height: 1120, overflow: 'hidden', background: '#000' }}><Midia src={campos.imagem} a={a} /></div>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {/* Beirada de rocha que se abre sobre a arte. */}
          <path d={`M -40 ${FUNDO - 60} L 1980 ${FUNDO - 60} L 1980 ${FUNDO + 96} L 1800 ${FUNDO + 40} L 1640 ${FUNDO + 82} L 1500 ${FUNDO + 16} L 1290 ${FUNDO + 26} L 640 ${FUNDO + 20} L 450 ${FUNDO + 74} L 280 ${FUNDO + 30} L 120 ${FUNDO + 92} L -40 ${FUNDO + 50} Z`} fill={PEDRA} />
          <g transform={`translate(960 ${mix(-900, 530, chega)}) rotate(${-1.5 + Math.sin(T * 1.8) * 0.8})`} strokeLinejoin="round">
            <path d="M -470 -352 L 456 -364 L 474 352 L -458 362 Z" fill="#E4D8B8" stroke="#111" strokeWidth={8} transform="rotate(2.5)" />
            <path d="M -470 -358 L 462 -350 L 470 350 L 380 362 L -466 356 Z" fill="#FBF6E8" stroke="#111" strokeWidth={9} />
            <path d="M -300 236 q 150 -14 300 0 t 300 -4 M -300 286 q 130 -12 260 0 t 200 -2" fill="none" stroke="#B7AD96" strokeWidth={9} strokeLinecap="round" />
          </g>
        </svg>
        {linhas.map((ws, l) => (
          <div key={l} style={{ position: 'absolute', left: 0, width: 1920, top: 530 - (linhas.length * 150) / 2 - 70 + l * 150, display: 'flex', justifyContent: 'center', gap: 34 }}>
            {ws.map((w) => { const q = P(ts[n++] ?? 0, 0.3, quica); return <span key={w + n} style={{ display: 'inline-block', fontSize: tam, lineHeight: 1.25, fontWeight: 700, color: '#111', opacity: Math.min(1, q * 2), transform: `translateY(${(1 - q) * 46}px) rotate(-1.5deg)` }}>{w}</span> })}
          </div>
        ))}
      </div>
      {/* Riscos de velocidade durante a queda. */}
      {cy > 0 && cy < FUNDO ? <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{Array.from({ length: 12 }, (_, i) => { const x = 60 + i * 165, y = 1300 - ((T * 3200 + rnd(i) * 1700) % 1700); return <path key={i} d={`M ${x} ${y} l 0 -${150 + rnd(i + 2) * 160}`} stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.5 * Math.sin((cy / FUNDO) * Math.PI)} /> })}</svg> : null}
    </AbsoluteFill>
  )
}
