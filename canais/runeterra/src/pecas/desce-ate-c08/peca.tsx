import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, Midia, Olhos, Quadro, Texto, Topo, cam, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Desce pela corda até alguém',
  descricao: 'O chão da página branca se abre; o retrato de alguém, pendurado numa corda, desce com a câmera por um poço escuro cheio de olhos até a arte de quem mora no fundo, que toma a tela e o deixa minúsculo. Para anunciar o próximo personagem ou uma descida.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Arte do fundo'), ...cam('2', 'Quem desce'), tempoAbre: num('O chão se abre em (s)', 0.34), tempoDesce: num('A descida começa em (s)', 1.62), tempoChega: num('Chega ao fundo em (s)', 2.5),
    nome: txt('Nome de quem está no fundo'), tempoNome: num('Nome em (s)', 2.46),
  },
}

const FUNDO = 2700
// Parede de rocha do poço, de um dos lados, em coordenadas do mundo.
const parede = (lado: 1 | -1) => {
  const x0 = lado < 0 ? -40 : 1960
  let d = `M ${x0} 1060`
  for (let i = 0; i <= 18; i++) d += ` L ${x0 - lado * (150 + rnd(i + (lado > 0 ? 40 : 0)) * 190)} ${1060 + (i * (FUNDO - 1000)) / 18}`
  return `${d} L ${x0} ${FUNDO + 60} Z`
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.1), b = useArte(campos, frame, quadros, '2', 0)
  const ta = campos.tempoAbre ?? 0.34, td = campos.tempoDesce ?? 1.62, tc = Math.max(td + 0.3, campos.tempoChega ?? 2.5)
  const entra = P(0, 0.5, quica), abre = P(ta, 0.6, quica), desce = P(td, tc - td, suave), n = P(campos.tempoNome, 0.4, quica), longe = P(tc - 0.15, 0.7, suave)
  const cy = desce * FUNDO, meia = mix(0, 620, abre) + desce * 900
  // Borda do buraco no pé da página: alarga para os lados e engole a base inteira na descida.
  const borda = Array.from({ length: 21 }, (_, i) => { const u = i / 10 - 1; return `${960 + u * meia} ${1100 - (1 - u * u) * 270 * abre + (rnd(i + 5) - 0.5) * 46 * abre}` }).join(' L ')
  const pend = Math.sin(T * 2.4) * (5 - 3 * longe), x = mix(960, 270, longe), y = mix(430, 800, longe) + (1 - entra) * -800 + Math.sin(desce * Math.PI) * 60, s = mix(1, 0.42, longe)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${abalo(ta, 12)}px, ${-cy}px)` }}>
        <Topo campos={campos} />
        <Desenho>
          {abre > 0 ? <path d={`M ${borda} L ${960 + meia} 1300 L ${960 - meia} 1300 Z`} fill={ABISMO} stroke="#111" strokeWidth={14} strokeLinejoin="round" /> : null}
          <rect x={-60} y={1100} width={2040} height={FUNDO - 1040} fill={ABISMO} />
          <path d={parede(-1)} fill="#0B0514" stroke="#3A2450" strokeWidth={12} strokeLinejoin="round" /><path d={parede(1)} fill="#0B0514" stroke="#3A2450" strokeWidth={12} strokeLinejoin="round" />
          {[[830, 1000, 0.9], [1120, 1030, 0.7], [560, 1420, 1.5], [1400, 1650, 1.9], [480, 1980, 2.2], [1330, 2280, 2.6]].map(([ox, oy, os], i) => <Olhos key={i} x={ox} y={oy} s={os} q={P(ta + 0.45 + i * 0.1, 0.25) * (Math.sin(T * 2.3 + i * 1.9) > 0.95 ? 0.2 : 1)} />)}
        </Desenho>
        <div style={{ position: 'absolute', left: 0, top: FUNDO, width: 1920, height: 1080, overflow: 'hidden' }}><Midia src={campos.imagem} a={a} /></div>
      </div>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: `${x}px -500px`, transform: `rotate(${pend * 0.6}deg)` }}>
        <Desenho><path d={`M ${x} -900 L ${x} ${y - 165 * s}`} stroke="#111" strokeWidth={18} /><path d={`M ${x} -900 L ${x} ${y - 165 * s}`} stroke="#C9A05F" strokeWidth={9} strokeDasharray="20 7" /></Desenho>
        <Quadro redondo src={campos.imagem2} a={b} x={x - 170} y={y - 170} w={340} h={340} transform={`scale(${s}) rotate(${pend}deg)`} />
      </div>
      <Texto x={1130} y={925} tam={150} claro o={n} dy={(1 - n) * 90}>{campos.nome}</Texto>
    </AbsoluteFill>
  )
}
