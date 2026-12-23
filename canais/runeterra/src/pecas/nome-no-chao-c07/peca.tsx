import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, cai, Cidade, contorno, Desenho, num, quica, rnd, Tela, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Nome cravado na paisagem',
  descricao: 'Paisagem em tela cheia: uma cidade em silhueta se ergue e as letras do nome do lugar caem uma a uma e cravam no chão levantando poeira. Para voltar a um lugar.',
  motor: 'remotion',
  campos: { ...arte, nome: txt('Nome do lugar'), tempoNome: num('A primeira letra crava em (s)', 1.5) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const letras = [...String(campos.nome ?? '')], tn = campos.tempoNome ?? 1.5, sobe = P(0.35, 0.9, quica)
  const treme = letras.reduce((s, _, i) => s + abalo(tn + i * 0.07, 4, 9), 0)
  return (
    <Tela src={campos.imagem} a={a} dy={treme}>
      <Desenho><g transform={`translate(0 ${-150 + treme})`} opacity={0.88}><Cidade sobe={sobe} alt={0.75} cor="#2A3340" /></g><path d="M 0 1080 L 0 900 Q 420 860 960 890 T 1920 872 L 1920 1080 Z" fill="#1A1712" opacity={0.9 * sobe} /></Desenho>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 700, display: 'flex', justifyContent: 'center' }}>
        {letras.map((l, i) => { const q = P(tn - 0.28 + i * 0.07, 0.28, cai), t = T - tn - i * 0.07; return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', fontSize: 230, lineHeight: 1.1, fontWeight: 700, color: '#fff', textShadow: contorno(12), transform: `translateY(${(q - 1) * 1000}px) rotate(${(rnd(i) - 0.5) * 9 + (t > 0 ? Math.sin(t * 30) * 5 * Math.exp(-t * 7) : 0)}deg)` }}>{l}</span> })}
      </div>
      <Desenho>{letras.map((_, i) => { const t = T - tn - i * 0.07, x = 960 + (i - (letras.length - 1) / 2) * 132; return t > 0 && t < 0.8 ? [-1, 1].map((k) => <circle key={`${i}${k}`} cx={x + k * t * 90} cy={940 - t * 40} r={16 + t * 34} fill="#CDBB97" opacity={0.7 * (1 - t / 0.8)} />) : null })}</Desenho>
    </Tela>
  )
}
