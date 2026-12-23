import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, Citacao, Desenho, num, suave, Tela, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Última página à luz de vela',
  descricao: 'A câmera sobe da escrita até a chama numa arte alta em tela cheia; a citação aparece palavra a palavra e, no fim, a vela apaga, sobra fumaça e o escuro. Para a última linha de um diário.',
  motor: 'remotion',
  campos: { ...arte, frase: txt('Citação'), temposFrase: txt('Instantes das palavras (s)'), destaques: txt('Palavras vermelhas'), tempoApaga: num('A vela apaga em (s)', 3.72), chamaX: num('Chama, X (0 a 1)', 0.605), chamaY: num('Chama, Y (0 a 1)', 0.33), tamanho: num('Tamanho da letra', 86) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoApaga ?? 3.72, apaga = P(ta, 0.55, suave), x = (campos.chamaX ?? 0.605) * 1920, y = (campos.chamaY ?? 0.33) * 1080, t1 = Number(String(campos.temposFrase ?? '0').split(/\s+/)[0]) || 0
  const treme = 0.5 + 0.5 * Math.sin(T * 13) * Math.sin(T * 7.3)
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${1 + treme * 0.05 - apaga * 0.62}) saturate(${1 - apaga * 0.6})`}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at ${x}px ${y}px, rgba(8,5,14,0) ${34 - apaga * 30}%, rgba(8,5,14,${0.35 + apaga * 0.4}) 100%)` }} />
      <Brilho x={x} y={y} r={300 + treme * 40} o={P(0.9, 0.5) * 0.4 * (1 - apaga)} cor="255,190,90" />
      <Brilho x={x} y={y} r={90} o={0} />
      {apaga > 0 ? <>
        <div style={{ position: 'absolute', left: x - 70, top: y - 110, width: 140, height: 200, opacity: apaga, background: 'radial-gradient(ellipse, rgba(40,28,20,1) 0%, rgba(40,28,20,0.85) 45%, rgba(40,28,20,0) 72%)' }} />
        <Desenho>{[0, 1, 2].map((i) => { const t = T - ta - i * 0.12; return t > 0 ? <path key={i} d={`M ${x} ${y + 40} q ${Math.sin(T * 3 + i) * 34} ${-90 * Math.min(1, t * 1.4)} ${Math.sin(T * 2 + i) * 24} ${-190 * Math.min(1, t * 1.4)} t ${Math.sin(T * 2.4 + i) * 40} ${-170 * Math.min(1, t * 1.4)}`} stroke="#D9D4CC" strokeWidth={9 - i * 2} fill="none" strokeLinecap="round" opacity={0.5 * Math.min(1, t * 3)} /> : null })}</Desenho>
      </> : null}
      <Citacao frase={campos.frase} tempos={campos.temposFrase} destaques={campos.destaques} T={T} x={960} y={850} w={1320} tam={campos.tamanho ?? 86} cor={identidade.paleta.destaque ?? '#D62828'} o={P(t1 - 0.35, 0.35)} />
    </Tela>
  )
}
