import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Desenho, mix, naTela, num, Risca, suave, Tela, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Ponte de veneno',
  descricao: 'Arte em tela cheia: fios de veneno descem de quem está no alto até quem está embaixo, os olhos dele acendem e uma luz cai na mão e vira arma. A câmera acompanha pelos pontos de enquadramento. Para vínculos entre dois mundos.',
  motor: 'remotion',
  campos: { ...cam(), proporcao: num('Largura dividida pela altura da arte', 1.693), deX: num('Origem dos fios X', 0.79), deY: num('Origem dos fios Y', 0.24), ateX: num('Chegada dos fios X', 0.55), ateY: num('Chegada dos fios Y', 0.36), olhosX: num('Olhos X', 0.556), olhosY: num('Olhos Y', 0.197), maoX: num('Mão X', 0.78), maoY: num('Mão Y', 0.42), tempoFios: num('Os fios descem em (s)', 1.18), tempoPonte: num('A ponte acende em (s)', 2.68), tempoOlhos: num('Os olhos acendem em (s)', 4.4), tempoArma: num('A luz chega à mão em (s)', 5.98) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const em = naTela(a, campos.proporcao ?? 1.693), de = em(campos.deX ?? 0.79, campos.deY ?? 0.24), ate = em(campos.ateX ?? 0.55, campos.ateY ?? 0.36), olho = em(campos.olhosX ?? 0.556, campos.olhosY ?? 0.197), mao = em(campos.maoX ?? 0.78, campos.maoY ?? 0.42)
  const tz = campos.tempoArma ?? 5.98, desce = P(campos.tempoFios, 1.2, suave), ponte = P(campos.tempoPonte, 0.4), olhos = P(campos.tempoOlhos, 0.4) * (1 - 0.6 * P(tz - 0.5, 0.6)), gota = P(tz - 0.6, 0.6, cai), arma = P(tz, 0.18), queda = P(tz + 0.2, 1.1)
  const fio = (k: number) => { const m = 90 * a.z; return `M ${de[0]} ${de[1]} C ${de[0] - m * 0.4} ${de[1] + m * (1.6 + k)} ${ate[0] + m * 1.5} ${ate[1] + m * (1.1 + k * 1.3) + Math.sin(T * 3 + k * 5) * 14} ${ate[0]} ${ate[1]}` }
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tz, 9)} filtro={`brightness(${1 + 0.35 * arma * (1 - queda)})`}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(90,20,160,0) 45%, rgba(70,10,130,0.6) 100%)', opacity: desce * 0.8 }} />
      <Desenho>{[-0.7, 0, 0.6].map((k, i) => <g key={i} style={{ mixBlendMode: 'screen' }}>
        <Risca d={fio(k)} q={desce} cor="#7A28C8" w={(16 + ponte * 9) * (i === 1 ? 1.2 : 0.7)} o={0.65} /><Risca d={fio(k)} q={desce} cor="#E2B4FF" w={5 + ponte * 4} o={0.95} />
        {ponte > 0 ? <path d={fio(k)} pathLength={1} strokeDasharray="0.05 0.2" strokeDashoffset={-T * 0.7 - i * 0.1} stroke="#fff" strokeWidth={12} strokeLinecap="round" fill="none" opacity={ponte * 0.9} /> : null}
      </g>)}</Desenho>
      <Brilho x={ate[0]} y={ate[1]} r={130 * a.z} o={ponte * (0.45 + 0.15 * Math.sin(T * 6))} cor="180,90,255" />
      {[-1, 1].map((k) => <Brilho key={k} x={olho[0] + k * 26 * a.z} y={olho[1] - k * 3} r={34 * a.z} o={olhos * (0.8 + 0.15 * Math.sin(T * 7))} cor="200,120,255" />)}
      <Brilho x={mix(de[0], mao[0], gota)} y={mix(de[1], mao[1], gota)} r={mix(70, 110, gota) * a.z} o={gota > 0 ? 1 - arma : 0} />
      <Brilho x={mao[0]} y={mao[1]} r={(120 + 260 * queda) * a.z} o={arma * (1 - queda)} />
      <Desenho>{arma > 0 ? Array.from({ length: 9 }, (_, i) => { const g = (i / 9) * 6.28 + 0.3, r0 = (60 + queda * 170) * a.z, r1 = r0 + 60 * (1 - queda) * a.z; return <path key={i} d={`M ${mao[0] + Math.cos(g) * r0} ${mao[1] + Math.sin(g) * r0} L ${mao[0] + Math.cos(g) * r1} ${mao[1] + Math.sin(g) * r1}`} stroke="#EAF4FF" strokeWidth={10} strokeLinecap="round" opacity={1 - queda} /> }) : null}</Desenho>
    </Tela>
  )
}
