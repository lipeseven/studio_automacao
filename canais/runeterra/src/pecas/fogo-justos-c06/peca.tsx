import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Chama, Desenho, img, Midia, num, quica, rnd, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Fogo que escolhe',
  descricao: 'Uma onda de fogo varre uma fila de silhuetas na tela cheia: os culpados viram cinza e, em volta dos justos, as chamas se abrem numa redoma. Para castigos seletivos.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoFogo: num('O fogo se espalha em (s)', 0.8), tempoQueima: num('Os culpados viram cinza em (s)', 1.8), tempoPoupa: num('As chamas poupam os justos em (s)', 3.1) },
}

const JUSTOS = [1, 4, 6]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tf = campos.tempoFogo ?? 0.8, tq = campos.tempoQueima ?? 1.8, poupa = P(campos.tempoPoupa, 0.6, quica), calor = P(tf, 1)
  const xs = Array.from({ length: 8 }, (_, i) => 130 + i * 237)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Midia src={campos.imagem} a={a} filtro={`brightness(${1 - calor * 0.15})`} />
      <AbsoluteFill style={{ opacity: calor * (0.75 + 0.08 * Math.sin(T * 12)), mixBlendMode: 'screen', background: 'linear-gradient(0deg, rgba(255,110,10,0.85) 0%, rgba(255,140,40,0.1) 60%)' }} />
      <Desenho>
        {Array.from({ length: 16 }, (_, i) => { const q = P(tf + i * 0.055, 0.4, quica); return q > 0 ? <Chama key={i} T={T} i={i} x={i * 128} y={1120 + (1 - q) * 300} s={1.5 + (i % 3) * 0.55} /> : null })}
        {xs.map((x, i) => {
          const justo = JUSTOS.includes(i), s = P(0.05 + i * 0.05, 0.45, quica)
          if (!justo) {
            const t0 = tq + i * 0.09, brasa = P(t0 - 0.25, 0.3), cinza = P(t0 + 0.25, 0.9, cai)
            return (
              <g key={i}>
                <Boneco x={x + Math.sin(T * 24 + i) * 6 * brasa * (1 - cinza)} y={1066 + (1 - s) * 500 + cinza * 60} s={1.6 * (1 - cinza * 0.25)} cor={brasa > 0.5 ? '#E2521A' : '#14121C'} pose={brasa > 0.5 ? 'bracos' : 'pe'} o={1 - cinza} />
                {brasa > 0 ? <g opacity={1 - cinza}><Chama T={T} i={i} x={x} y={1066} s={2.1 * brasa} /></g> : null}
                {cinza > 0 ? Array.from({ length: 11 }, (_, j) => <circle key={j} cx={x + (rnd(i * 11 + j) - 0.5) * (110 + cinza * 230) + cinza * 60} cy={1000 - rnd(j + i) * 260 - cinza * (90 + rnd(j * 3) * 260)} r={12 - cinza * 7} fill="#211C1C" opacity={1 - cinza * 0.75} />) : null}
              </g>
            )
          }
          return (
            <g key={i}>
              {poupa > 0 ? <><ellipse cx={x} cy={1000} rx={145 * poupa} ry={300 * poupa} fill="#FFF3C8" opacity={0.42} /><ellipse cx={x} cy={1000} rx={145 * poupa + Math.sin(T * 5 + i) * 4} ry={300 * poupa} fill="none" stroke="#FFE08A" strokeWidth={13} /></> : null}
              <Boneco x={x + Math.sin(T * 19 + i) * 4 * calor * (1 - poupa)} y={1066 + (1 - s) * 500} s={1.6} cor={poupa > 0.4 ? '#7A4A10' : '#14121C'} pose={poupa > 0.6 ? 'pe' : calor > 0.5 ? 'joelho' : 'pe'} />
            </g>
          )
        })}
        {Array.from({ length: 13 }, (_, i) => { const q = P(tf + 0.1 + i * 0.07, 0.4, quica), x = 40 + i * 155, abre = xs.some((v, j) => JUSTOS.includes(j) && Math.abs(v - x) < 120) ? poupa : 0; return q > 0 ? <Chama key={i} T={T} i={i + 5} x={x} y={1130 + (1 - q) * 250 + abre * 240} s={0.95} /> : null })}
      </Desenho>
    </AbsoluteFill>
  )
}
