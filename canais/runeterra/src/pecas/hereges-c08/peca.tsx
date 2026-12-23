import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cam, Desenho, Lua, mix, num, OURO, quica, rnd, Sol, solta, suave, Tela, Texto, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Hereges na montanha',
  descricao: 'Tela cheia: adoradores do sol tomam a encosta com estandartes e empurram um grupo encapuzado para o canto, com o rótulo em cima; um dos expulsos ergue uma lua e derruba o rótulo. Para perseguição e gesto de afronta.',
  motor: 'remotion',
  campos: { ...cam(), tempoSobem: num('Os adoradores sobem em (s)', 1.12), tempoEmpurra: num('Empurram o grupo em (s)', 2.68), palavra: txt('Rótulo', 'hereges'), tempoPalavra: num('Rótulo cai em (s)', 3.86), tempoErgue: num('A lua se ergue em (s)', 4.86) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSobem ?? 1.12, te = campos.tempoEmpurra ?? 2.68, tl = campos.tempoErgue ?? 4.86, tp = campos.tempoPalavra ?? 3.86
  const emp = P(te, 0.7, suave), pal = P(tp, 0.3, quica), lua = P(tl, 0.6, quica), foge = P(tl + 0.15, 0.8, suave), recuo = P(tl + 0.2, 0.5)
  const chao = P(0.1, 0.7)
  return (
    <Tela src={campos.imagem} a={a} dy={abalo(tp, 8)}>
      <Brilho x={1420} y={760} r={620} o={0.4 * P(ts, 0.8)} cor="255,190,80" />
      <Desenho>
        <path d="M -20 1100 L -20 1010 Q 300 965 640 985 Q 1200 940 1940 900 L 1940 1100 Z" transform={`translate(0 ${(1 - chao) * 200})`} fill="#0B0A14" />
        {[0, 1, 2].map((i) => {
          const q = P(0.35 + i * 0.12, 0.45, quica), x = 560 + i * 120 - emp * (330 - i * 25), ergue = i === 1 && lua > 0
          return <Boneco key={i} x={x} y={mix(1300, 1012, q)} s={1.15 - 0.14 * emp * (1 - (i === 1 ? Math.min(1, lua) : recuo))} cor="#20244F" linha="#AFC8FF" capuz pose={ergue ? 'bracos' : 'pe'} giro={-14 * Math.sin(Math.min(1, emp) * Math.PI) - 5 * emp * (1 - recuo)} />
        })}
        {Array.from({ length: 6 }, (_, i) => {
          const q = P(ts + i * 0.13, 0.5, quica), x = 960 + i * 165 - emp * (190 - i * 12) + recuo * 80, anda = q > 0 && q < 1 ? 26 : 0
          return q > 0 ? (
            <Boneco key={i} x={x} y={mix(1330, 985 - i * 12, q) - Math.abs(Math.sin(T * 5 + i)) * 7} s={1.2} cor="#2A1A0C" linha={OURO} passo={anda} giro={-10 * Math.sin(emp * Math.PI) + recuo * 7}>
              {i % 2 ? <path d={`M 40 40 L ${mix(46, -120, emp * (1 - recuo))} ${mix(-300, -160, emp * (1 - recuo))}`} stroke={OURO} strokeWidth={10} strokeLinecap="round" />
                : <g transform={`rotate(${Math.sin(T * 2 + rnd(i) * 6) * 3})`}><path d="M 44 20 L 44 -290" stroke="#8A5A1E" strokeWidth={11} strokeLinecap="round" /><g transform="translate(44 -330) scale(0.62)"><Sol T={T + i} /></g></g>}
            </Boneco>
          ) : null
        })}
      </Desenho>
      <Brilho x={352} y={560 - lua * 40} r={300} o={lua * (0.8 + 0.12 * Math.sin(T * 6))} />
      <Desenho>{lua > 0 ? <g transform={`translate(352 ${mix(860, 580, lua)}) rotate(${Math.sin(T * 2) * 6}) scale(${0.95 * solta(lua > 1 ? 1 : Math.max(0, lua))})`}><Lua cor="#EAF4FF" /></g> : null}</Desenho>
      <Texto x={400} y={690} tam={128} claro o={pal * (1 - foge)} dy={(1 - pal) * -240 - foge * 330} dx={foge * 260} giro={-4 + foge * 22}>{campos.palavra}</Texto>
    </Tela>
  )
}
