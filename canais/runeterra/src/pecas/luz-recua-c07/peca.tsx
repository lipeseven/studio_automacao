import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, Chama, Desenho, mix, num, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'A luz recua',
  descricao: 'Uma luz desce do alto até quase tocar o personagem em tela cheia, para e volta para cima; a cena escurece, o fogo sobe pelo pé da tela e a palavra do motivo queima. Para bênçãos e pedidos negados.',
  motor: 'remotion',
  campos: { ...arte, tempoNega: num('A luz para e recua em (s)', 0.88), tempoRaiva: num('O fogo sobe em (s)', 1.72), palavra: txt('Palavra do motivo'), tempoPalavra: num('A palavra queima em (s)', 2.82), rostoX: num('Rosto, X (0 a 1)', 0.26), rostoY: num('Rosto, Y (0 a 1)', 0.2), palavraX: num('Palavra, X (0 a 1)', 0.62), palavraY: num('Palavra, Y (0 a 1)', 0.76) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tn = campos.tempoNega ?? 0.88, tr = campos.tempoRaiva ?? 1.72, tp = campos.tempoPalavra ?? 2.82
  const desce = P(0, Math.max(0.3, tn), suave), nega = P(tn + 0.08, 0.75, suave), raiva = P(tr, 0.9), pal = P(tp, 0.4, quica)
  const x = (campos.rostoX ?? 0.26) * 1920, y = mix(mix(-320, (campos.rostoY ?? 0.2) * 1080 - 130, desce), -420, nega), luz = 1 - nega, px = (campos.palavraX ?? 0.62) * 1920, py = (campos.palavraY ?? 0.76) * 1080
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tp, 14) + Math.sin(T * 34) * 2.5 * raiva} filtro={`brightness(${1 + desce * luz * 0.12 - nega * 0.38}) saturate(${1 - nega * 0.25 + raiva * 0.2})`}>
      <div style={{ position: 'absolute', inset: 0, opacity: desce * luz * 0.7, background: `linear-gradient(180deg, rgba(255,226,140,0.95), rgba(255,226,140,0) 60%)`, clipPath: `polygon(${x - 130}px 0px, ${x + 130}px 0px, ${x + 330}px 1080px, ${x - 330}px 1080px)` }} />
      <Brilho x={x} y={y} r={300 + Math.sin(T * 6) * 16} o={luz} />
      <Desenho>
        <g opacity={luz}>
          <circle cx={x} cy={y} r={46 + Math.sin(T * 7) * 4} fill="#FFF3C9" stroke="#111" strokeWidth={7} />
          {Array.from({ length: 9 }, (_, i) => { const an = i * 0.698 + T * 0.9, r = 68 + Math.sin(T * 6 + i) * 6; return <path key={i} d={`M ${x + Math.cos(an) * r} ${y + Math.sin(an) * r} l ${Math.cos(an) * 30} ${Math.sin(an) * 30}`} stroke="#FFE08A" strokeWidth={11} strokeLinecap="round" /> })}
        </g>
      </Desenho>
      <div style={{ position: 'absolute', inset: 0, opacity: nega * 0.7, background: 'linear-gradient(180deg, rgba(8,5,18,0.95), rgba(8,5,18,0) 55%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 560, opacity: raiva * 0.7, background: 'linear-gradient(0deg, rgba(240,90,15,0.95), rgba(240,90,15,0))' }} />
      <Desenho>
        {raiva > 0 ? Array.from({ length: 15 }, (_, i) => <Chama key={i} x={i * 140 - 20} y={1092} s={raiva * (1.1 + rnd(i) * 1.1 + pal * 0.35)} T={T} i={i} />) : null}
        {pal > 0 ? [0, 1, 2, 3, 4].map((i) => <Chama key={i} x={px - 330 + i * 165} y={py - 48 - (i % 2) * 12} s={pal * (0.6 + rnd(i + 3) * 0.35)} T={T} i={i + 5} />) : null}
      </Desenho>
      <Texto x={px} y={py} tam={190} claro o={pal} esc={0.4 + 0.6 * pal} giro={-4}>{campos.palavra}</Texto>
    </Tela>
  )
}
