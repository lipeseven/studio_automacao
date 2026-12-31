import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ACIDO, ACIDO_CLARO, Desenho, Mancha, Midia, Texto, cai, cam, num, quica, rnd, solta, tempos, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Tomba e explode',
  descricao: 'Arte em tela cheia que tomba e perde a cor quando é derrotada; pulsa cada vez mais forte e estoura numa mancha que voa para a câmera.',
  motor: 'remotion',
  campos: {
    ...cam(),
    tempoTomba: num('Tomba em (s)', 1.2), temposPulso: txt('Pulsos (s, separados por espaço)', '1.9 2.2 2.5'), tempoExplode: num('Explode em (s)', 2.8),
    centroX: num('Centro da explosão: X (0 a 1)', 0.62), centroY: num('Centro da explosão: Y (0 a 1)', 0.55),
    palavra: txt('Palavra'), tempoPalavra: num('Palavra em (s)', 3.2),
    corMancha: { tipo: 'cor', rotulo: 'Cor das manchas', padrao: ACIDO },
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const te = campos.tempoExplode ?? 2.8, cor = campos.corMancha ?? ACIDO
  const cx = (campos.centroX ?? 0.62) * 1920, cy = (campos.centroY ?? 0.55) * 1080
  const morto = P(campos.tempoTomba, 0.55, cai), acende = P(te, 0.25)
  const pulso = tempos(campos.temposPulso).reduce((s, t, i) => { const k = T - t; return s + (k > 0 && k < 0.6 ? Math.sin((k / 0.6) * Math.PI) * (0.03 + i * 0.022) : 0) }, 0)
  const cinza = morto * (1 - acende), n = P(campos.tempoPalavra, 0.4, quica), estouro = P(te, 0.42, solta), voa = P(te, 0.6, solta)
  const k = Math.max(0, T - te), clarao = k > 0 ? Math.min(1, k * 24) * Math.exp(-k * 5) : 0
  return (
    <AbsoluteFill style={{ background: '#050805', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: -90, transformOrigin: `${cx + 90}px ${cy + 90}px`, transform: `translate(${abalo(te, 24, 5)}px, ${morto * 22}px) rotate(${morto * -3}deg) scale(${1 + pulso + estouro * 0.08})`, filter: `grayscale(${cinza}) brightness(${1 - cinza * 0.5 + pulso * 4})` }}>
        <Midia src={campos.imagem} a={a} />
      </div>
      <AbsoluteFill style={{ opacity: pulso * 5, mixBlendMode: 'screen', background: `radial-gradient(circle at ${cx}px ${cy}px, ${cor} 0%, transparent 45%)` }} />
      <AbsoluteFill style={{ opacity: clarao, background: ACIDO_CLARO }} />
      {k > 0 ? (
        <Desenho>
          <Mancha x={cx} y={cy} r={400 * estouro + k * 14} s={3} cor={cor} contorno={13} />
          <Mancha x={cx - 40} y={cy - 30} r={210 * estouro} s={21} cor={ACIDO_CLARO} contorno={0.1} />
          {Array.from({ length: 16 }, (_, i) => {
            const g = (i / 16) * Math.PI * 2 + rnd(i) * 0.4, d = (520 + rnd(i + 5) * 720) * voa
            return <Mancha key={i} x={cx + Math.cos(g) * d} y={cy + Math.sin(g) * d * 0.72 + k * k * 26} r={(46 + rnd(i + 30) * 92) * voa} s={i * 5 + 40} cor={cor} />
          })}
        </Desenho>
      ) : null}
      <Texto x={960} y={880} tam={140} claro o={n} dy={(1 - n) * 110}>{campos.palavra}</Texto>
    </AbsoluteFill>
  )
}
