import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, cai, Chama, Cidade, Desenho, mix, num, OURO, quica, rnd, Risca, ROXO, Tela, TOPOS, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Fogo embaixo, olhares em cima',
  descricao: 'Bolas de fogo caem sobre uma cidade em silhueta; depois a câmera sobe, a cidade afunda e os olhares das duas rivais se chocam em faíscas. Para o instante antes do confronto.',
  motor: 'remotion',
  campos: { ...arte, tempoFogo: num('O fogo cai em (s)', 0.44), tempoEncara: num('Os olhares se cruzam em (s)', 2.08), olho1X: num('Olhos 1, X (0 a 1)', 0.275), olho1Y: num('Olhos 1, Y (0 a 1)', 0.25), olho2X: num('Olhos 2, X (0 a 1)', 0.705), olho2Y: num('Olhos 2, Y (0 a 1)', 0.27) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tf = campos.tempoFogo ?? 0.44, te = campos.tempoEncara ?? 2.08, foge = P(te, 0.9), olha = P(te + 0.1, 0.45), choque = P(te + 0.5, 0.3, quica)
  const x1 = (campos.olho1X ?? 0.275) * 1920, y1 = (campos.olho1Y ?? 0.25) * 1080, x2 = (campos.olho2X ?? 0.705) * 1920, y2 = (campos.olho2Y ?? 0.27) * 1080, mx = (x1 + x2) / 2, my = (y1 + y2) / 2
  const raio = (k: number) => { const de = k < 0 ? [x1, y1] : [x2, y2]; return `M ${de[0]} ${de[1]} ` + [0.25, 0.5, 0.75, 1].map((t, i) => `L ${mix(de[0], mx, t)} ${mix(de[1], my, t) + (t < 1 ? Math.sin(T * 40 + i * 2 + k) * 16 : 0)}`).join(' ') }
  return (
    <Tela src={campos.imagem} a={a} dy={TOPOS.reduce((s, _, i) => s + abalo(tf + 0.4 + i * 0.12, 4), 0) + abalo(te + 0.5, 10)} filtro={`brightness(${1 - P(tf, 0.8) * 0.12 + foge * 0.12})`}
      preso={<>
        <Brilho x={x1} y={y1} r={150} o={olha * 0.8} /><Brilho x={x2} y={y2} r={150} o={olha * 0.9} cor={VIOLETA} />
        <Desenho>
          <Risca d={raio(-1)} q={olha} cor={OURO} w={11} /><Risca d={raio(1)} q={olha} cor={ROXO} w={11} />
          {choque > 0 ? Array.from({ length: 11 }, (_, i) => { const an = i * 0.571 + Math.floor(T * 14), r = (40 + rnd(i + Math.floor(T * 14)) * 90) * choque; return <path key={i} d={`M ${mx} ${my} L ${mx + Math.cos(an) * r} ${my + Math.sin(an) * r}`} stroke={i % 2 ? '#fff' : '#FFE7A8'} strokeWidth={7} strokeLinecap="round" /> }) : null}
        </Desenho>
        <Brilho x={mx} y={my} r={130 * choque + Math.sin(T * 26) * 14} o={choque} />
      </>}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 620, opacity: P(tf + 0.3, 0.8) * (1 - foge * 0.5) * 0.75, background: 'linear-gradient(0deg, rgba(240,100,15,0.95), rgba(240,100,15,0))' }} />
      <Desenho>
        <g transform={`translate(0 ${foge * 260})`}>
          <Cidade alt={0.6} sobe={P(0, 0.5, quica)} cor="#160D12" />
          {TOPOS.map(([x, h], i) => {
            const t0 = tf + i * 0.12, q = P(t0, 0.4, cai), f = P(t0 + 0.38, 0.5), y = 1090 - h * 0.6
            return <g key={i}>{q > 0 && q < 1 ? <g transform={`translate(${mix(x + 260, x, q)} ${mix(-160, y, q)}) rotate(22)`}><Chama s={1.1} T={T} i={i} /></g> : null}<Chama x={x} y={y + 26} s={f * (0.8 + rnd(i) * 0.6)} T={T} i={i} /></g>
          })}
        </g>
      </Desenho>
    </Tela>
  )
}
