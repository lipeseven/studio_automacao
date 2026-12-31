import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { cai, cam, Desenho, mix, num, PAPEL, quica, Risca, suave, Talho, Tela, Texto, txt, useArte, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Etiqueta cortada ao meio',
  descricao: 'Arte em tela cheia percorrida pela câmera: uma palavra vira outra por uma seta à mão; depois uma etiqueta de coleção, com alfinete, cai para classificar o personagem, e uma garra a corta ao meio. Para dizer que alguém é mais do que o rótulo.',
  motor: 'remotion',
  campos: {
    ...cam(),
    palavra1: txt('Primeira palavra'), tempo1: num('Primeira palavra em (s)', 1.78), palavra2: txt('No que ela vira'), tempo2: num('Segunda palavra em (s)', 2.56), tempoSaem: num('As palavras saem em (s)', 3.9),
    etiqueta: txt('Texto da etiqueta'), tempoEtiqueta: num('A etiqueta cai em (s)', 5.06), tempoCorta: num('A garra corta em (s)', 6.82),
    etiquetaX: num('Etiqueta: centro X (px)', 640), etiquetaY: num('Etiqueta: centro Y (px)', 760), tamanho: num('Tamanho das palavras (px)', 118),
  },
}

const L = 940, A = 220

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), tam = campos.tamanho ?? 118
  const p1 = P(campos.tempo1, 0.35, quica), p2 = P(campos.tempo2, 0.35, quica), seta = P((campos.tempo2 ?? 2.56) - 0.38, 0.4), sai = P(campos.tempoSaem, 0.8, suave)
  const te = campos.tempoEtiqueta ?? 5.06, tc = campos.tempoCorta ?? 6.82, ex = campos.etiquetaX ?? 640, ey = campos.etiquetaY ?? 760
  const desce = P(te, 0.4, quica), queda = P(tc + 0.14, 0.75, cai), golpe = abalo(tc, 13)
  const placa = (
    <div style={{ position: 'absolute', inset: 0, background: PAPEL, border: '7px solid #111', borderRadius: 12 }}>
      <Texto x={L / 2 - 7} y={A / 2 + 4} tam={100}>{campos.etiqueta}</Texto>
      <svg width={60} height={60} style={{ position: 'absolute', left: L / 2 - 37, top: -34, overflow: 'visible' }}><circle cx={30} cy={26} r={21} fill="#8E3BD6" stroke="#111" strokeWidth={6} /><circle cx={23} cy={19} r={6} fill="#fff" /></svg>
    </div>
  )
  const metade = (lado: number) => (
    <div key={lado} style={{ position: 'absolute', left: ex - L / 2, top: ey - A / 2, width: L, height: A, transform: `translate(${lado * queda * 170}px, ${queda * 760}px) rotate(${-3 + lado * queda * 32}deg)`, transformOrigin: lado < 0 ? '25% 50%' : '75% 50%', clipPath: lado < 0 ? `polygon(-60px -60px, ${L / 2 + 90}px -60px, ${L / 2 - 90}px ${A + 60}px, -60px ${A + 60}px)` : `polygon(${L / 2 + 90}px -60px, ${L + 60}px -60px, ${L + 60}px ${A + 60}px, ${L / 2 - 90}px ${A + 60}px)` }}>{placa}</div>
  )
  return (
    <Tela src={campos.imagem} a={a} dx={golpe} dy={golpe * 0.5}>
      <Texto x={430} y={915} tam={tam} claro o={p1 * (1 - sai)} dy={(1 - p1) * 80 + sai * 50}>{campos.palavra1}</Texto>
      <Desenho>
        <g opacity={1 - sai} transform={`translate(0 ${sai * 50})`}>
          {[['#111', 26], ['#fff', 13]].map(([c, w]) => <g key={c}><Risca d="M 730 926 Q 800 878 888 916" q={Math.min(1, seta * 1.5)} cor={c as string} w={w as number} /><Risca d="M 846 872 Q 872 896 890 917 Q 862 930 838 952" q={Math.max(0, seta * 3 - 2)} cor={c as string} w={w as number} /></g>)}
        </g>
      </Desenho>
      <Texto x={1390} y={915} tam={tam} claro o={p2 * (1 - sai)} esc={mix(1.5, 1, p2)} dy={sai * 50}>{campos.palavra2}</Texto>
      {desce > 0 && queda < 1 ? (
        T < tc ? <div style={{ position: 'absolute', left: ex - L / 2, top: ey - A / 2, width: L, height: A, transform: `translateY(${(1 - desce) * -1100}px) rotate(${-3 + abalo(te + 0.2, 3, 5)}deg)` }}>{placa}</div> : [metade(-1), metade(1)]
      ) : null}
      <Desenho>
        {[-1, 0, 1].map((i) => <Talho key={i} de={[ex + 150 + i * 95, ey - 270 + Math.abs(i) * 40]} ate={[ex - 150 + i * 95, ey + 270 - Math.abs(i) * 40]} q={P(tc - 0.04 + (i + 1) * 0.03, 0.13)} w={i ? 26 : 40} s={i + 6} o={1 - P(tc + 0.35, 0.4)} />)}
      </Desenho>
    </Tela>
  )
}
