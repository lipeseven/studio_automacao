import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, contorno, Desenho, img, Midia, num, quica, suave, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Nome engolido pela luz',
  descricao: 'Arte em tela cheia: fios de luz saem de um ponto da arte, agarram o nome da pessoa letra por letra e o puxam para dentro. Para quem é tomado por um poder.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), nome: txt('Nome engolido'), tempoNome: num('Nome entra em (s)', 0.2), tempoEngole: num('A luz começa a puxar em (s)', 1.2), duracaoPuxa: num('Quanto demora para puxar tudo (s)', 1.8), alvoX: num('Ponto da luz, X (0 a 1)', 0.5), alvoY: num('Ponto da luz, Y (0 a 1)', 0.3), nomeX: num('Nome: X (0 a 1)', 0.5), nomeY: num('Nome: Y (0 a 1)', 0.84) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const letras = [...String(campos.nome ?? '')], TAM = 190, passo = TAM * 0.68
  const ax = (campos.alvoX ?? 0.5) * 1920, ay = (campos.alvoY ?? 0.3) * 1080, ny = (campos.nomeY ?? 0.84) * 1080
  const te = campos.tempoEngole ?? 1.2, dur = campos.duracaoPuxa ?? 1.8
  const ordem = letras.map((_, i) => ({ i, d: Math.abs(i - (letras.length - 1) / 2) })).sort((p, q) => q.d - p.d || p.i - q.i).map((o) => o.i)
  const toma = P(te, dur, suave)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Midia src={campos.imagem} a={a} filtro={`brightness(${0.82 + toma * 0.3})`} />
      <Brilho x={ax} y={ay} r={300 + toma * 520 + Math.sin(T * 5) * 20} o={0.35 + toma * 0.55} />
      <Desenho>
        {letras.map((_, i) => {
          const t0 = te + (ordem.indexOf(i) / letras.length) * dur * 0.6, q = P(t0 - 0.28, 0.35), some = P(t0 + 0.55, 0.35)
          const x = (campos.nomeX ?? 0.5) * 1920 + (i - (letras.length - 1) / 2) * passo
          return q > 0 && some < 1 ? <path key={i} d={`M ${ax} ${ay} Q ${ax + (x - ax) * 1.25 + Math.sin(T * 4 + i) * 26} ${(ay + ny) / 2} ${x} ${ny}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} stroke="#FFE08A" strokeWidth={13} strokeLinecap="round" fill="none" opacity={0.85 * (1 - some)} /> : null
        })}
      </Desenho>
      {letras.map((l, i) => {
        const e = P((campos.tempoNome ?? 0.2) + i * 0.05, 0.4, quica)
        const t0 = te + (ordem.indexOf(i) / letras.length) * dur * 0.6, k = P(t0, Math.max(0.6, dur * 0.4), suave)
        const x = (campos.nomeX ?? 0.5) * 1920 + (i - (letras.length - 1) / 2) * passo
        return <div key={i} style={{ position: 'absolute', left: x + (ax - x) * k - 150, top: ny + (ay - ny) * k - Math.sin(k * Math.PI) * 40 - TAM * 0.6, width: 300, textAlign: 'center', fontSize: TAM, lineHeight: 1.2, fontWeight: 700, color: '#fff', textShadow: contorno(10), opacity: Math.min(1, e) * (1 - Math.pow(k, 3)), transform: `translateY(${(1 - e) * 110}px) rotate(${k * (i % 2 ? 50 : -50)}deg) scale(${1 - k * 0.72})` }}>{l}</div>
      })}
      <AbsoluteFill style={{ opacity: toma * 0.55, mixBlendMode: 'screen', background: `radial-gradient(ellipse at ${ax}px ${ay}px, rgba(255,200,90,0) 30%, rgba(255,190,70,0.75) 100%)` }} />
    </AbsoluteFill>
  )
}
