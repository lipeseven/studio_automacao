import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Citacao, num, quica, Tela, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Citação que se parte',
  descricao: 'Citação em duas tarjas encostadas sobre arte em tela cheia; no verbo, as tarjas se partem e se afastam tortas. Para falas sobre ruptura.',
  motor: 'remotion',
  campos: { ...arte, linha1: txt('Primeira metade'), tempos1: txt('Instantes das palavras 1 (s)'), destaque1: txt('Palavras vermelhas 1'), linha2: txt('Segunda metade'), tempos2: txt('Instantes das palavras 2 (s)'), destaque2: txt('Palavras vermelhas 2'), tempoParte: num('A citação se parte em (s)', 3.14), tamanho: num('Tamanho da letra', 84) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoParte ?? 3.14, parte = P(tp, 0.45, quica), tam = campos.tamanho ?? 84, cor = identidade.paleta.destaque ?? '#D62828'
  const t1 = Number(String(campos.tempos1 ?? '0').split(/\s+/)[0]) || 0, t2 = Number(String(campos.tempos2 ?? '0').split(/\s+/)[0]) || 0, deriva = Math.max(0, T - tp) * 5
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tp, 14)}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${-parte * 46 - deriva}px, ${-parte * 26}px) rotate(${-parte * 2.4}deg)`, transformOrigin: '50% 72%' }}><Citacao frase={campos.linha1} tempos={campos.tempos1} destaques={campos.destaque1} T={T} x={960} y={780} w={1120} tam={tam} cor={cor} o={P(t1 - 0.25, 0.25)} /></div>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${parte * 54 + deriva}px, ${parte * 16}px) rotate(${parte * 1.8}deg)`, transformOrigin: '50% 88%' }}><Citacao frase={campos.linha2} tempos={campos.tempos2} destaques={campos.destaque2} T={T} x={960} y={942} w={1240} tam={tam} cor={cor} o={P(t2 - 0.25, 0.25)} /></div>
    </Tela>
  )
}
