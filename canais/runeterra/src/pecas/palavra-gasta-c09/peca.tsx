import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AREIA, Desenho, Sol, Tela, Texto, cam, contorno, limita, mix, num, quica, rnd, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Palavra gasta pelo tempo',
  descricao: 'Paisagem em tela cheia com um nome e o seu significado: dias passam voando no céu, o vento leva o significado letra por letra, como areia, e sobra o nome com uma interrogação. Para sentidos que o povo esqueceu.',
  motor: 'remotion',
  campos: { ...cam(), nome: txt('Nome que fica'), significado: txt('Significado que se perde'), tempoSeculos: num('Os dias passam em (s)', 0.1), tempoEsquece: num('As letras voam em (s)', 1.74), tempoDuvida: num('A interrogação entra em (s)', 3) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const t0 = campos.tempoSeculos ?? 0.1, te = campos.tempoEsquece ?? 1.74, dias = Math.max(0.4, te - t0), u = limita((T - t0) / dias), giro = u * u * (3 - 2 * u) * 4, noite = u > 0 && u < 1 ? (1 - Math.cos(giro * Math.PI * 2)) / 2 : 0
  const letras = [...String(campos.significado ?? '')], duvida = P(campos.tempoDuvida, 0.4, quica), nome = P(0, 0.35, quica), tam = Math.min(104, 1560 / Math.max(1, letras.length * 0.6)), vento = P(te, 0.3) * (1 - P(te + 1.6, 0.6))
  return (
    <Tela src={campos.imagem} a={a}>
      <AbsoluteFill style={{ background: '#0D0B2A', opacity: noite * 0.62 }} />
      <Desenho>
        {u > 0 && u < 1 ? (() => { const f = giro % 1; return <g transform={`translate(${mix(-160, 2080, f)} ${330 - Math.sin(f * Math.PI) * 230}) scale(0.95)`}><Sol T={T * 4} /></g> })() : null}
        {vento > 0 ? Array.from({ length: 46 }, (_, i) => { const v = (T * (0.9 + rnd(i) * 0.8) + rnd(i + 50)) % 1; return <path key={i} d={`M ${-120 + v * 2200} ${430 + rnd(i + 9) * 420 + Math.sin(v * 9 + i) * 30} q 40 -10 ${70 + rnd(i + 4) * 80} 0`} fill="none" stroke={AREIA} strokeWidth={5 + rnd(i + 2) * 6} strokeLinecap="round" opacity={vento * 0.85} /> }) : null}
      </Desenho>
      <Texto x={960} y={470} tam={210} claro o={nome}>{campos.nome}</Texto>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', fontSize: tam, fontWeight: 700, lineHeight: 1.3, color: '#fff', textShadow: contorno(6) }}>
        {letras.map((l, i) => { const ordem = (letras.length - 1 - i) / letras.length, v = P(te + ordem * 0.75 + rnd(i) * 0.12, 0.75, (t) => t * t); return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: P(0.05, 0.3) * (1 - v), transform: `translate(${v * (420 + rnd(i + 3) * 260)}px, ${-v * (60 + rnd(i + 6) * 190)}px) rotate(${v * (rnd(i + 8) - 0.3) * 220}deg) scale(${1 - v * 0.6})` }}>{l}</span> })}
      </div>
      <Texto x={960} y={735} tam={230} claro o={duvida} esc={mix(0.4, 1, duvida)} giro={Math.sin(T * 2.4) * 4}>{campos.tempoDuvida == null || campos.tempoDuvida >= 0 ? '?' : ''}</Texto>
    </Tela>
  )
}
