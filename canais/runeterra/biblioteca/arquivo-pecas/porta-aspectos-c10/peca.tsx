import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Chifruda, Desenho, Estrela, LILAS, mix, num, OURO, pag, Pagina, Quadro, quica, rnd, solta, suave, Texto, Traco, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Porta com placa',
  descricao: 'A arte é a placa pendurada sobre uma porta: estrelas douradas entram, mas a porta fecha na cara da figura de chifre, que quica de volta. Para quem parece do grupo e não é.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoEntram: num('As estrelas entram em (s)', 0.24), palavra1: txt('Palavra da esquerda', 'celestial'), tempoPalavra1: num('Palavra da esquerda em (s)', 0.92), tempoVem: num('A figura vem em (s)', 2.08), palavra2: txt('Palavra da direita', 'celestial'), tempoPalavra2: num('Palavra da direita em (s)', 2.56), tempoFecha: num('A porta fecha em (s)', 3.08) },
}

const VAO = 'M 700 962 L 700 520 Q 700 372 960 366 Q 1220 372 1220 520 L 1220 962 Z'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tf = campos.tempoFecha ?? 3.08, bate = tf + 0.14
  const cai = P(0, 0.55, quica), p1 = P(campos.tempoPalavra1, 0.4, quica), p2 = P(campos.tempoPalavra2, 0.4, quica), vem = P(campos.tempoVem, tf - (campos.tempoVem ?? 2.08) + 0.08, suave), fecha = P(tf, 0.16, suave), volta = P(bate, 0.6), brilha = Math.sin(P(campos.tempoPalavra1, 0.8) * Math.PI)
  const x = mix(mix(1990, 1290, vem), 1590, volta)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <defs><clipPath id="vaoPorta"><path d={VAO} /></clipPath></defs>
        <Traco de={[60, 964]} ate={[1860, 960]} q={P(0, 0.4)} s={5} />
        <g transform={`translate(${abalo(bate, 10)} 0)`}>
          <path d={VAO} fill="#1B1F4B" />
          <g clipPath="url(#vaoPorta)">
            {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={710 + rnd(i) * 500} cy={390 + rnd(i + 30) * 540} r={3 + rnd(i + 7) * 5} fill="#fff" opacity={0.45 + 0.4 * Math.sin(T * 3 + i * 2)} />)}
          </g>
          {[0, 1, 2, 3, 4].map((i) => {
            const q = P((campos.tempoEntram ?? 0.24) + i * 0.13, 0.75, suave), fx = 800 + i * 80, fy = 560 + (i % 2) * 130 + Math.sin(T * 2.4 + i) * 10
            return q > 0 ? <g key={i} transform={`translate(${mix(-90, fx, q)} ${mix(860, fy, q) - Math.abs(Math.sin(q * Math.PI * 3)) * 90 * (1 - q)}) rotate(${q * 360})`}>
              <circle r={52 + brilha * 34} fill="none" stroke={LILAS} strokeWidth={12} opacity={brilha} /><g transform="scale(1.15)"><Estrela cor={OURO} /></g>
            </g> : null
          })}
          <g clipPath="url(#vaoPorta)" stroke="#111" strokeWidth={8}>
            {[-1, 1].map((k) => <g key={k} transform={`translate(${960 + k * 262} 0) scale(${-k * fecha} 1)`}><rect x={0} y={350} width={262} height={620} fill="#8A5A2E" /><path d="M 88 350 V 970 M 176 350 V 970" /><circle cx={226} cy={690} r={17} fill={OURO} /></g>)}
          </g>
          <path d={VAO} fill="none" stroke="#111" strokeWidth={22} strokeLinejoin="round" />
        </g>
        <path d={`M 560 -10 L ${560 + Math.sin(T * 2) * 4} 205 M 1360 -10 L ${1360 + Math.sin(T * 2) * 4} 205`} stroke="#6B4A2C" strokeWidth={11} transform={`translate(0 ${(1 - cai) * -340})`} />
        {vem > 0 ? <Chifruda x={x} y={958 - Math.abs(Math.sin(vem * Math.PI * 3)) * 26 - Math.sin(volta * Math.PI) * 130} s={-1.5} sy={1.5} linha="#111" passo={vem < 1 ? Math.sin(T * 17) * 26 : 0} giro={volta < 1 ? volta * 360 * (volta > 0 ? 1 : 0) : Math.sin(T * 3) * 2} /> : null}
        {volta > 0 && volta < 1 ? Array.from({ length: 7 }, (_, i) => { const g = -1.4 + i * 0.47, r = 60 + solta(volta) * 170; return <path key={i} d={`M ${1240 + Math.cos(g) * r} ${780 + Math.sin(g) * r} l ${Math.cos(g) * 60 * (1 - volta)} ${Math.sin(g) * 60 * (1 - volta)}`} stroke="#111" strokeWidth={13} strokeLinecap="round" opacity={1 - volta} /> }) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={460} y={192} w={1000} h={137} origem="50% -120%" transform={`translateY(${(1 - cai) * -340}px) rotate(${Math.sin(T * 2) * 0.5 + abalo(bate, 1.6, 4)}deg)`} />
      <Texto x={350} y={500} tam={96} o={p1} dx={(1 - p1) * -160} giro={-3}>{campos.palavra1}</Texto>
      <Texto x={1590} y={500} tam={96} o={p2} dx={(1 - p2) * 160} giro={3}>{campos.palavra2}</Texto>
    </Pagina>
  )
}
