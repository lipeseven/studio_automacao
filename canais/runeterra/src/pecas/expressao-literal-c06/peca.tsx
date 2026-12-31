import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Lua, Midia, Pagina, Risca, Sol, Texto, cam, limita, mix, num, pag, quica, rnd, solta, suave, txt, useArte, useCena, type C } from './base'

export const meta: MetaDaPeca = {
  nome: 'Expressão ao pé da letra',
  descricao: 'Página branca: o quadro do personagem encolhe, vira um círculo e se encaixa como a última letra de uma palavra gigante; depois sai rolando, empurra as outras letras para fora e dias passam voando no céu.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    linha1: txt('Texto 1 ao lado do quadro'), tempo1: num('Texto 1 em (s)', 1.2), linha2: txt('Texto 2 ao lado do quadro'), tempo2: num('Texto 2 em (s)', 1.74),
    letras: txt('Letras antes do círculo (3)', 'OLH'), tempoLetras: num('As letras caem em (s)', 3.94), tempoEncaixa: num('O círculo se encaixa em (s)', 4.72),
    tempoRola: num('O círculo sai rolando em (s)', 5.54), tempoDias: num('Os dias passam voando em (s)', 6),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.46)
  const tl = campos.tempoLetras ?? 3.94, te = campos.tempoEncaixa ?? 4.72, tr = campos.tempoRola ?? 5.54, td = campos.tempoDias ?? 6
  const entra = P(0, 0.5, quica), vira = P(tl - 0.1, Math.max(0.3, te - tl + 0.1), suave), sai = P(tl - 0.35, 0.7, suave)
  const D = 390, chao = 780, rola = P(tr, 2.2, suave), cx = mix(1500, 560, rola)
  const w = mix(1010, D, vira), h = mix(596, D, vira), x = mix(595, cx, vira), y = mix(500, chao - D / 2, vira) - Math.sin(vira * Math.PI) * 120
  const xs = [430, 765, 1100]
  xs[2] = Math.min(xs[2], cx - D / 2 - 150 - rola * 420); xs[1] = Math.min(xs[1], xs[2] - 300); xs[0] = Math.min(xs[0], xs[1] - 300)
  const letras = String(campos.letras ?? 'OLH').split('')
  const t1 = P(campos.tempo1, 0.35, quica), t2 = P(campos.tempo2, 0.35, quica), giro = ((cx - 1500) / (D / 2)) * 57.3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {T > td ? [0, 1, 2, 3, 4, 5].map((i) => {
          const u = (T - td) / 0.62 - i * 0.5
          if (u <= 0 || u >= 1) return null
          return <g key={i} transform={`translate(${mix(2060, -140, u)} ${430 - Math.sin(u * Math.PI) * 215}) scale(0.72)`}>{i % 2 ? <Lua /> : <Sol T={T} />}</g>
        }) : null}
        <Risca d={`M 90 ${chao + 8} Q 520 ${chao - 4} 960 ${chao + 9} T 1830 ${chao + 5}`} q={P(tl, 0.7)} w={11} />
        {T > td ? Array.from({ length: 20 }, (_, i) => <Risca key={i} d={i % 5 === 4 ? `M ${330 + (i - 4) * 62 - 22} 962 L ${330 + i * 62 - 34} 858` : `M ${330 + i * 62} ${852 + rnd(i) * 10} l ${rnd(i + 4) * 12 - 6} 112`} q={P(td + i * 0.075, 0.14)} w={13} />) : null}
      </Desenho>
      <Texto x={1500} y={430} tam={98} o={t1 * (1 - sai)} dx={(1 - t1) * 300 + sai * 260}>{campos.linha1}</Texto>
      <Texto x={1500} y={570} tam={98} o={t2 * (1 - sai)} dx={(1 - t2) * 300 + sai * 260}>{campos.linha2}</Texto>
      {letras.slice(0, 3).map((l, i) => {
        const c = P(tl + i * 0.13, 0.4, quica), anda = limita((([430, 765, 1100][i]) - xs[i]) / 120)
        return <Texto key={i} x={xs[i]} y={chao - 180} tam={470} o={P(tl + i * 0.13, 0.12, solta)} dy={(1 - c) * -760 - Math.max(0, abalo(te, 34, 6))} giro={-anda * 11 + abalo(te + 0.02 * i, 3)}>{l}</Texto>
      })}
      <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2 + (1 - entra) * 1000, width: w, height: h, transform: `rotate(${(1 - entra) * -5 + giro}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: mix(10, D / 2, vira), background: '#111' }}><Midia src={campos.imagem} a={a} /></div>
        <div style={{ position: 'absolute', inset: 0, border: `${mix(4, 34, vira)}px solid #111`, borderRadius: mix(10, D / 2, vira) }} />
      </div>
    </Pagina>
  )
}
