import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cam, Cimitarra, Desenho, mix, num, Quadro, quica, suave, Tela, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Pelos olhos dele',
  descricao: 'A câmera mergulha num rosto, as pálpebras se fecham e se abrem do outro lado: uma arma largada no chão, pegadas que surgem, alguém fugindo no horizonte e dois círculos que saem no rastro. Para visões e perseguições.',
  motor: 'remotion',
  campos: { ...cam('', 'Fundo'), ...cam('2', 'Primeiro círculo'), ...cam('3', 'Segundo círculo'), tempoFecha: num('As pálpebras fecham em (s)', 0.7), tempoAbre: num('As pálpebras abrem em (s)', 1.62), tempoArma: num('A arma acende em (s)', 3), tempoPegadas: num('As pegadas surgem em (s)', 4.48), tempoFoge: num('Alguém foge em (s)', 5.1), tempoDois: num('Os dois aparecem em (s)', 6.6), tempoBusca: num('Os dois seguem o rastro em (s)', 7.2) },
}

// Rastro da arma ao horizonte.
const rastro = (t: number) => [mix(620, 1700, t) + Math.sin(t * 7) * 46, mix(985, 742, Math.pow(t, 0.8)), mix(1, 0.32, t)] as const

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), c = useArte(campos, frame, quadros, '3')
  const ta = campos.tempoAbre ?? 1.62, fecha = P(campos.tempoFecha, 0.35, suave), abre = P(ta, 0.6, suave), l = fecha * (1 - abre * 0.97), dentro = T >= (campos.tempoFecha ?? 0.7) + 0.35
  const arma = P(campos.tempoArma, 0.5), foge = P(campos.tempoFoge, 2.1, (t) => t), dois = P(campos.tempoDois, 0.45, quica), busca = P(campos.tempoBusca, 1.7, suave), tp = campos.tempoPegadas ?? 4.48
  const [fx, fy, fs] = rastro(mix(0.32, 1, foge)), pulo = Math.abs(Math.sin(T * 11))
  const borda = 175 + l * 400, meio = -95 + l * 700
  return (
    <Tela src={campos.imagem} a={a} filtro={dentro ? 'saturate(0.75) brightness(0.72)' : undefined} dx={Math.sin(T * 1.3) * 5} dy={Math.sin(T * 1.9) * 4}>
      {dentro ? <>
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(30,50,120,0) 35%, rgba(12,14,40,0.9) 78%)' }} />
        <Desenho>
          <path d="M -20 1100 L -20 800 Q 380 742 800 778 Q 1300 822 1940 706 L 1940 1100 Z" fill="#2A3157" stroke="#0B0A14" strokeWidth={8} /><path d="M -20 1100 L -20 930 Q 500 900 1000 985 Q 1400 1050 1940 960 L 1940 1100 Z" fill="#1B1F40" />
          {Array.from({ length: 15 }, (_, i) => {
            const t = i / 14, [x, y, s] = rastro(t), q = P(tp + i * 0.085, 0.25, quica), k = i % 2 ? 1 : -1
            return q > 0 && t < 0.97 ? <ellipse key={i} cx={x} cy={y + k * 15 * s} rx={27 * s * q} ry={11 * s * q} fill="#BFD9FF" opacity={0.85} transform={`rotate(-14 ${x} ${y})`} /> : null
          })}
          {foge > 0 && foge < 1 ? <Boneco x={fx} y={fy - pulo * 16 * fs} s={fs * 1.7} cor="#0B0A14" linha="#BFD9FF" capuz passo={Math.sin(T * 15) * 36} giro={12} o={Math.min(1, foge * 8, (1 - foge) * 6)}><path d={`M -20 -120 Q -90 ${-110 + Math.sin(T * 13) * 16} -118 ${-54 + Math.sin(T * 11) * 18} Q -60 -50 -20 -44 Z`} fill="#0B0A14" stroke="#BFD9FF" strokeWidth={4} /></Boneco> : null}
        </Desenho>
        <Brilho x={430} y={800} r={340} o={arma * (0.6 + 0.15 * Math.sin(T * 4))} />
        <Desenho><g transform={`translate(450 1010) rotate(${-32 + Math.sin(T * 1.4) * 1.2}) scale(1.05)`}><Cimitarra cor={arma > 0.5 ? '#EAF4FF' : '#8E9BB5'} /></g><path d="M 340 1016 Q 440 966 560 1016 Q 450 1046 340 1016 Z" fill="#1B1F40" /></Desenho>
        {dois > 0 ? [[campos.imagem2, b, 0], [campos.imagem3, c, 0.13]].map(([src, arte, d], i) => {
          const [x, y, s] = rastro(Math.max(0, busca * 0.62 - (d as number) * busca)), r = 118 * mix(1, s, 0.55)
          return <Quadro key={i} redondo src={src as string} a={arte as typeof a} x={x - (i ? 330 : 90) * (1 - busca * 0.6) - r} y={mix(1200, y - 130, dois) - r - Math.abs(Math.sin(T * 6 + i)) * 14 * busca} w={r * 2} h={r * 2} />
        }) : null}
      </> : null}
      {fecha > 0 ? <Desenho><path d={`M -10 -10 H 1930 V ${borda} Q 960 ${meio} -10 ${borda} Z M -10 1090 H 1930 V ${1080 - borda} Q 960 ${1080 - meio} -10 ${1080 - borda} Z`} transform={fecha < 1 ? `translate(0 0)` : undefined} fill="#07060E" opacity={Math.min(1, fecha * 4)} /></Desenho> : null}
    </Tela>
  )
}
