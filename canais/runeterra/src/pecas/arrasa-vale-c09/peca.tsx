import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Coleira, Desenho, Guerreira, mix, naTela, num, quica, Sol, suave, Tela, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Estrela que arrasa o vale',
  descricao: 'Cinemática em tela cheia: a coleira afrouxa no pescoço, uma estrela pequena nasce na mão, cai no vale em silhueta e o achata, levando junto a guerreira. Para revoltas devastadoras.',
  motor: 'remotion',
  campos: {
    ...cam(), videoInicio: num('Início no vídeo (s)', 0), pescocoX: num('Pescoço X (0 a 1 da arte)', 0.72), pescocoY: num('Pescoço Y (0 a 1 da arte)', 0.66), maoX: num('Mão X (0 a 1 da arte)', 0.31), maoY: num('Mão Y (0 a 1 da arte)', 0.39),
    tempoFrouxa: num('A coleira afrouxa em (s)', 1.6), tempoEstrela: num('A estrela nasce em (s)', 2.78), tempoArrasa: num('Arrasa em (s)', 4.26), tempoLeva: num('Leva a guerreira em (s)', 5.48),
  },
}

const MORROS = ['M -60 1100 L 140 800 L 300 900 L 480 740 L 700 1100 Z', 'M 1180 1100 L 1420 790 L 1560 880 L 1750 730 L 1990 1100 Z', 'M 420 1100 L 640 930 L 860 1010 L 1080 1000 L 1300 920 L 1500 1100 Z']

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const p = naTela(a, 16 / 9), [nx, ny] = p(campos.pescocoX ?? 0.72, campos.pescocoY ?? 0.66), [mx, my] = p(campos.maoX ?? 0.31, campos.maoY ?? 0.39)
  const tf = campos.tempoFrouxa ?? 1.6, te = campos.tempoEstrela ?? 2.78, ta = campos.tempoArrasa ?? 4.26, tl = campos.tempoLeva ?? 5.48
  const frouxa = P(tf, 0.5, quica), pendulo = Math.sin((T - tf) * 6) * 9 * frouxa * Math.exp(-Math.max(0, T - tf) * 0.6), nasce = P(te, 0.45, quica), queda = P(ta - 0.45, 0.45, cai), vale = P(te + 0.35, 0.6, quica), bum = P(ta, 1.5), leva = Math.max(0, T - tl)
  const X = mix(mx + 250, 960, queda), Y = mix(my - 130, 960, queda) - Math.sin(queda * Math.PI) * 60, resiste = P(ta, 0.3) * (leva > 0 ? 0 : 1)
  return (
    <Tela src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} dx={abalo(ta, 30, 2.6)} dy={abalo(ta + 0.02, 20, 2.6)}>
      <Desenho><g transform={`translate(${nx} ${ny + frouxa * 62}) rotate(${-6 + pendulo + frouxa * 10}) scale(${a.z * mix(0.56, 0.74, frouxa)})`}><Coleira /></g></Desenho>
      <Brilho x={960} y={960} r={bum * 1900} o={bum > 0 ? 1.1 * (1 - bum * 0.62) : 0} />
      <Desenho>
        {MORROS.map((d, i) => <g key={i} transform={`translate(0 ${(1 - vale) * 420}) translate(0 1100) scale(1 ${1 - P(ta + 0.08 + i * 0.1, 0.45) * 0.74}) translate(0 -1100)`}><path d={d} fill={['#1B1F4B', '#1B1F4B', '#14121C'][i]} stroke={bum > 0 ? '#FFC23D' : '#5663C8'} strokeWidth={7} strokeLinejoin="round" /></g>)}
        <g opacity={vale > 0 ? 1 : 0} transform={`translate(${1290 + resiste * 30 + leva * 900} ${mix(1400, 960, vale) + P(ta + 0.1, 0.45) * 95 - leva * 780 + leva * leva * 260}) rotate(${resiste * (14 + Math.sin(T * 40) * 3) + leva * 520})`}><Guerreira x={0} y={0} s={1.15} linha="#FFE79A" /></g>
        {[0, 0.12, 0.28].map((d) => { const q = P(ta + d, 1.3); return q > 0 && q < 1 ? <ellipse key={d} cx={960} cy={1000} rx={q * 1500} ry={q * 420} fill="none" stroke="#FFF3C0" strokeWidth={mix(46, 6, q)} opacity={1 - q} /> : null })}
      </Desenho>
      {nasce > 0 && queda < 1 ? <><Brilho x={X} y={Y} r={260 + Math.sin(T * 14) * 26} o={nasce} /><Desenho><g transform={`translate(${X} ${Y}) scale(${nasce * (0.52 + Math.sin(T * 11) * 0.04)})`}><Sol T={T * 6} /></g></Desenho></> : null}
      <div style={{ position: 'absolute', inset: 0, background: '#FFF6DA', opacity: P(ta, 0.1) * (1 - P(ta + 0.1, 0.7, suave)) * 0.85 }} />
    </Tela>
  )
}
