import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Guerreira, mix, num, OURO, pag, Pagina, pousa, Quadro, quica, Risca, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Ordem diante da fenda',
  descricao: 'O título de um conto desce como faixa; embaixo, uma guerreira de elmo chega, aponta a lança e um dragão desenhado de coleira desce diante de uma fenda que se abre no chão. Para encenar a situação de um conto.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Título do conto'), tempoGuerreira: num('A guerreira chega em (s)', 1.72), rotulo: txt('Rótulo da guerreira'), tempoRotulo: num('Rótulo entra em (s)', 2.66), tempoOrdem: num('Dá a ordem em (s)', 4.3), tempoDragao: num('O dragão desce em (s)', 4.6), tempoFenda: num('A fenda escancara em (s)', 5.46) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const tg = campos.tempoGuerreira ?? 1.72, to = campos.tempoOrdem ?? 4.3, tf = campos.tempoFenda ?? 5.46
  const faixa = P(0, 0.8, pousa), anda = P(tg, 0.9, suave), rot = P(campos.tempoRotulo ?? 2.66, 0.4, quica), ordem = P(to, 0.3, quica), d = P(campos.tempoDragao ?? 4.6, 0.85, pousa)
  const abre = P(0.7, 0.8) * (0.13 + Math.sin(T * 7) * 0.025) + P(tf, 0.35, quica) * 0.87, passo = anda > 0 && anda < 1 ? Math.abs(Math.sin(T * 13)) * 22 : 0
  const hx = mix(700, 1130, d), hy = mix(-220, 640, d) + Math.sin(T * 2.4) * 12
  const corpo = Array.from({ length: 30 }, (_, i) => ({ x: hx - 40 - i * 13, y: hy - i * 9 * mix(2.4, 0.4, d) + Math.sin(i * 0.42 - T * 5) * Math.min(i * 5, 52), r: 42 - i * 1.15 }))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[60, 1010]} ate={[1870, 1008]} q={P(0.2, 0.6)} s={6} />
        <g transform={`translate(${1530 + abalo(tf, 12)} 1010) scale(${Math.max(0, abre)} ${0.45 + abre * 0.55})`}>
          <path d="M 0 40 L -60 -40 L -190 -130 L -110 -210 L -170 -330 L -50 -400 L 10 -540 L 60 -410 L 180 -340 L 110 -220 L 200 -120 L 70 -40 Z" fill="#8E3BD6" stroke="#111" strokeWidth={12} strokeLinejoin="round" />
          <path d="M 0 0 L -110 -130 L -50 -220 L -90 -320 L 0 -440 L 90 -320 L 50 -220 L 120 -120 Z" fill="#1A0A2E" />
        </g>
        {abre > 0.5 ? [[-46, -170], [40, -250], [-20, -330], [58, -130]].map(([x, y], i) => <ellipse key={i} cx={1530 + x} cy={1010 + y} rx={20} ry={13 * Math.min(1, P(tf + 0.2 + i * 0.07, 0.25)) * (Math.sin(T * 3 + i * 2) > 0.94 ? 0.15 : 1)} fill="#E7A6FF" />) : null}
        {[0, 1, 2, 3, 4, 5].map((i) => { const k = (T * 0.8 + i / 6) % 1; return <circle key={i} cx={1530 + Math.sin(i * 4 + k * 3) * 170 * Math.max(0.25, abre)} cy={980 - k * 520} r={13 * (1 - k)} fill="#8E3BD6" opacity={P(0.8, 0.4)} /> })}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={340} y={150} w={1240} h={224} transform={`translateY(${(faixa - 1) * 420 + Math.sin(T * 1.5) * 4}px) rotate(${(1 - faixa) * -5}deg)`}
        dentro={<div style={{ position: 'absolute', top: 0, bottom: 0, width: 220, left: ((T * 520) % 2600) - 400, transform: 'skewX(-20deg)', background: 'linear-gradient(90deg, rgba(255,240,190,0), rgba(255,240,190,0.4), rgba(255,240,190,0))' }} />} />
      <Desenho>
        <Guerreira x={mix(-160, 420, anda) + ordem * 40} y={1010 - passo} s={1.85} giro={passo * 0.12 + ordem * 5} lanca={ordem * 62 + Math.sin(T * 2) * 1.5} />
        {d > 0 ? <g>
          {corpo.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r + 6} fill="#111" />)}{corpo.map((p, i) => <circle key={`c${i}`} cx={p.x} cy={p.y} r={p.r} fill={i % 7 === 3 ? '#4B62E0' : '#2C3AA6'} />)}
          {corpo.filter((_, i) => i % 3 === 1).map((p, i) => <circle key={`e${i}`} cx={p.x} cy={p.y - 6} r={5 + Math.sin(T * 6 + i) * 2} fill="#EAF2FF" />)}
          <g transform={`translate(${hx} ${hy}) rotate(${Math.sin(T * 3) * 4 + 6})`} stroke="#111" strokeWidth={7} strokeLinejoin="round">
            <path d="M -40 -40 Q -70 -110 -10 -130 Q -30 -90 6 -56 Z" fill={OURO} /><path d="M -50 -44 Q 20 -76 70 -36 L 122 -8 L 116 18 L 60 30 L 20 52 L -50 40 Z" fill="#DCE4F5" /><path d="M -10 -58 L 74 -36 L 48 -14 L -4 -24 Z" fill={OURO} />
            <circle cx={36} cy={-6} r={8} fill="#5BC8FF" strokeWidth={4} /><path d="M 60 26 L 74 8 L 88 22 L 102 6 L 114 18" fill="none" /><path d="M -44 -50 Q -22 0 -44 52" fill="none" stroke="#111" strokeWidth={34} /><path d="M -44 -50 Q -22 0 -44 52" fill="none" stroke={OURO} strokeWidth={21} />
          </g>
        </g> : null}
        <Risca d="M 760 800 Q 1000 730 1270 850" q={P(to + 0.1, 0.35)} w={14} /><Risca d="M 1210 795 L 1275 852 L 1196 888" q={P(to + 0.4, 0.2)} w={14} />
      </Desenho>
      <Texto x={440} y={472} tam={74} o={rot} dy={(1 - rot) * 70}>{campos.rotulo}</Texto>
    </Pagina>
  )
}
