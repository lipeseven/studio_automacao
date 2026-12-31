import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AbsoluteFill, Easing } from 'remotion'
import { Desenho, Risca, Tela, Texto, cam, mix, naTela, num, quica, rnd, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Exército de olhos e selo',
  descricao: 'Arte de um portal em tela cheia: olhos se acendem na névoa em ondas, são sugados de volta para a abertura, um selo de runas se fecha sobre ela e depois se desfaz em pó.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcaoArte: num('Proporção da arte (largura ÷ altura)', 1.7778),
    portalX: num('Portal: X na arte (0 a 1)', 0.43), portalY: num('Portal: Y na arte (0 a 1)', 0.75),
    texto1: txt('Texto 1'), tempoTexto1: num('Texto 1 em (s)', 0.5), texto2: txt('Texto 2'), tempoTexto2: num('Texto 2 em (s)', 2.2), tempoTextosSaem: num('Textos 1 e 2 saem em (s)', 3.2),
    tempoOlhos: num('Primeira onda de olhos em (s)', 3.8), tempoOlhos2: num('Segunda onda de olhos em (s)', 4.6),
    texto3: txt('Texto 3'), tempoTexto3: num('Texto 3 em (s)', 5.5), tempoTexto3Sai: num('Texto 3 sai em (s)', 7),
    tempoExpulsa: num('Os olhos são expulsos em (s)', 7.7), tempoSelo: num('O selo se fecha em (s)', 9.5), tempoDesfaz: num('O selo se desfaz em (s)', 10.3),
  },
}

const N = 44, PEDACOS = 26
const suga = Easing.in(Easing.cubic)

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.6)
  const em = naTela(a, campos.proporcaoArte || 1.7778)
  const [px, py] = em(campos.portalX ?? 0.43, campos.portalY ?? 0.75)
  const t1 = campos.tempoOlhos ?? 3.8, t2 = campos.tempoOlhos2 ?? 4.6, te = campos.tempoExpulsa ?? 7.7, ts = campos.tempoSelo ?? 9.5, td = campos.tempoDesfaz ?? 10.3
  const some = P(campos.tempoTextosSaem, 0.7, suave), a1 = P(campos.tempoTexto1, 0.4, quica), a2 = P(campos.tempoTexto2, 0.4, quica)
  const a3 = P(campos.tempoTexto3, 0.4, quica), s3 = P(campos.tempoTexto3Sai, 0.7, suave)
  const fecha = P(te + 0.5, 0.9, suave), selo = P(ts, 0.55, solta), desfaz = P(td, 0.6)
  const R = 235 * a.z
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(te, 10, 4) + abalo(ts, 9)}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${px}px ${py}px, rgba(27,11,46,0.94) ${R * 0.75}px, rgba(27,11,46,0.35) ${R * 1.8}px, rgba(27,11,46,0.15) ${R * 4}px)`, opacity: fecha * (1 - desfaz * 0.35) }} />
      <Desenho>
        {Array.from({ length: N }, (_, i) => {
          const nasce = (i < 14 ? t1 : t2) + rnd(i + 3) * 0.9, n = P(nasce, 0.9, solta), volta = P(te + rnd(i + 40) * 0.35, 0.75, suga)
          if (n <= 0 || volta >= 1) return null
          const longe = i / N, u = 0.04 + rnd(i * 3 + 1) * 0.93, v = 0.1 + rnd(i * 5 + 2) * 0.8
          const [fx, fy] = em(u, v)
          const marcha = Math.sin(T * 5 + i) * 7
          const x = mix(mix(px, fx, n), px, volta), y = mix(mix(py, fy, n), py, volta) + marcha * (1 - volta)
          const s = (0.5 + rnd(i + 17) * 0.75) * (0.75 + 0.25 * longe) * Math.min(1, n * 2) * (1 - volta * 0.7) * a.z
          const pisca = Math.sin(T * 1.7 + i * 2.3) > 0.985 ? 0.15 : 1
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${(rnd(i + 9) - 0.5) * 16 + volta * 160}) scale(${s})`}>
              <ellipse cy={6} rx={92} ry={62} fill="#12061F" opacity={0.42} /><ellipse cy={3} rx={66} ry={40} fill="#12061F" opacity={0.6} />
              {[-1, 1].map((l) => <path key={l} transform={`scale(${l} ${pisca})`} d="M 10 9 Q 24 -16 50 -20 Q 44 9 10 9 Z" fill="#F29BFF" stroke="#7A1FB8" strokeWidth={5} strokeLinejoin="round" />)}
            </g>
          )
        })}
        {selo > 0 ? (
          <g transform={`translate(${px} ${py}) rotate(${T * 22})`}>
            {desfaz <= 0 ? <>
              {[1, 0.72].map((k, i) => { const d = `M ${R * k} 0 ${Array.from({ length: 40 }, (_, j) => { const g = ((j + 1) / 40) * Math.PI * 2, r = R * k * (1 + Math.sin(g * 3 + i) * 0.015); return `L ${(Math.cos(g) * r).toFixed(1)} ${(Math.sin(g) * r).toFixed(1)}` }).join(' ')}`; return <React.Fragment key={k}><Risca d={d} q={selo} w={24} /><Risca d={d} q={selo} cor="#FFE7A3" w={11} /></React.Fragment> })}
              {Array.from({ length: 9 }, (_, i) => { const n = P(ts + i * 0.045, 0.25, quica), d = ['M -14 -22 L 14 0 L -14 22', 'M 0 -24 L 0 24 M -16 -8 L 16 8', 'M -15 20 L 0 -22 L 15 20'][i % 3]; return n > 0 ? <g key={i} transform={`rotate(${i * 40}) translate(${R * 0.86} 0) scale(${n * a.z * 0.8})`} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#111" strokeWidth={17} /><path d={d} stroke="#FFE7A3" strokeWidth={8} /></g> : null })}
            </> : Array.from({ length: PEDACOS }, (_, i) => {
              const g = (i / PEDACOS) * Math.PI * 2, r = R * (i % 2 ? 1 : 0.72) + desfaz * (60 + rnd(i) * 190), o = 1 - desfaz
              return <path key={i} transform={`translate(${Math.cos(g) * r} ${Math.sin(g) * r}) rotate(${(g * 180) / Math.PI + 90 + desfaz * (rnd(i + 6) - 0.5) * 240}) scale(${1 - desfaz * 0.5})`} d={`M ${-R * 0.1} 0 L ${R * 0.1} 3`} stroke="#FFE7A3" strokeWidth={12} strokeLinecap="round" opacity={o} />
            })}
          </g>
        ) : null}
      </Desenho>
      <Texto x={1330} y={400} tam={170} claro o={a1 * (1 - some)} dy={(1 - a1) * -90 - some * 60} giro={-3}>{campos.texto1}</Texto>
      <Texto x={1330} y={570} tam={92} claro o={a2 * (1 - some)} dy={(1 - a2) * 70 - some * 60}>{campos.texto2}</Texto>
      <Texto x={960} y={190} tam={150} claro o={a3 * (1 - s3)} dy={(1 - a3) * -110 - s3 * 60}>{campos.texto3}</Texto>
    </Tela>
  )
}
