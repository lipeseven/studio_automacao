import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, Tela, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Fio solto',
  descricao: 'Um tricô escuro cobre a arte em tela cheia; alguém puxa o fio solto e ele se desmancha carreira por carreira, de baixo para cima, até revelar o rosto. Para pontas soltas de uma história.',
  motor: 'remotion',
  campos: { ...cam(), carreirasSoltas: num('Carreiras já desfeitas no começo', 3), tempoPuxa: num('O fio é puxado com força em (s)', 0.7), duracaoPuxa: num('Tempo até desfazer tudo (s)', 0.85) },
}

const N = 9, H = 120

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ini = campos.carreirasSoltas ?? 3, tp = campos.tempoPuxa ?? 0.7
  // Quantas carreiras já se desfizeram: devagar até a palavra, depois de uma vez.
  const feitas = 1e-6 + ini + P(0.05, Math.max(0.1, tp - 0.05), (t) => t) * 1.4 + P(tp, campos.duracaoPuxa ?? 0.85, (t) => t * t * (3 - 2 * t)) * (N - ini - 1.4)
  const n = Math.min(N - 1, Math.floor(feitas)), parte = feitas >= N ? 1 : feitas - n, dir = n % 2 ? 1 : -1
  const px = dir > 0 ? parte * 1920 : (1 - parte) * 1920, py = 1080 - n * H - H / 2, solto = feitas >= N ? P(tp + (campos.duracaoPuxa ?? 0.85), 0.5) : 0
  const v = Math.sin(T * 9) * 60
  return (
    <Tela src={campos.imagem} a={a}>
      <Desenho>
        {Array.from({ length: N }, (_, i) => {
          if (i < n || feitas >= N) return null
          const y = 1080 - (i + 1) * H, x0 = i === n && dir > 0 ? px : 0, x1 = i === n && dir < 0 ? px : 1920
          const pontos: React.ReactNode[] = []
          for (let k = Math.ceil(x0 / 60); k * 60 < x1; k++) pontos.push(<path key={k} d={`M ${k * 60} ${y + 12} L ${k * 60 + 30} ${y + 74} L ${k * 60 + 60} ${y + 12}`} />)
          return <g key={i}><rect x={x0 - 1} y={y - 1} width={x1 - x0 + 2} height={H + 2} fill="#1B1F4B" /><g fill="none" stroke={i % 2 ? '#3B4390' : '#323982'} strokeWidth={24} strokeLinejoin="round" strokeLinecap="round">{pontos}</g></g>
        })}
        {solto < 1 ? [22, 11].map((w) => <path key={w} transform={`translate(${solto * 500} ${solto * 1100})`} d={`M ${px} ${py} C ${px + v} ${mix(py, 1100, 0.35)} ${mix(px, 1500, 0.6) - v * 2} ${mix(py, 1100, 0.5)} ${1500 + v * 0.4} 1130`} stroke={w > 15 ? '#111' : '#7C88E8'} strokeWidth={w} fill="none" strokeLinecap="round" />) : null}
      </Desenho>
    </Tela>
  )
}
