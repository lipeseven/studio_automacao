import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Desenho, Espada, img, num, OURO, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Juízes em marcha',
  descricao: 'Três juízes de elmo dourado despencam ao lado do quadro como peças de xadrez, apontam as espadas e põem fugitivos para correr. Para ordens, tribunais e caçadas.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), nome: txt('Nome da ordem'), tempoNome: num('Nome entra em (s)', 1), tempoJuizes: num('Os juízes caem em (s)', 1), tempoCaca: num('A caçada começa em (s)', 2.2) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tj = campos.tempoJuizes ?? 1, tc = campos.tempoCaca ?? 2.2, nome = P(campos.tempoNome, 0.4, quica), quadro = P(0, 0.5, quica), aponta = P(tc, 0.35, quica)
  const baque = [0, 1, 2].reduce((s, i) => { const k = T - tj - i * 0.17 - 0.3; return k > 0 ? s + Math.sin(k * 60) * 11 * Math.exp(-k * 9) : s }, 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={170} y={150} w={600} h={850} transform={`translate(0, ${(1 - quadro) * 1000 + baque}px)`} />
      <Desenho>
        <g transform={`translate(0 ${baque})`}>
          {[980, 1290, 1600].map((x, i) => {
            const q = P(tj + i * 0.17, 0.3, cai), k = T - tj - i * 0.17 - 0.3, amassa = k > 0 ? Math.exp(-k * 9) * 0.16 : 0
            return q > 0 ? (
              <g key={x} transform={`translate(${x} ${870 - (1 - q) * 1100}) scale(${1 + amassa} ${1 - amassa})`}>
                <Boneco x={0} y={0} s={2.1} cor="#2A2F63">
                  <path d="M -36 -112 L -62 6 L 62 6 L 36 -112 Q 0 -92 -36 -112 Z" fill="#F3F0E6" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
                  <path d="M -31 -150 L -32 -182 Q -28 -210 0 -212 Q 28 -210 32 -182 L 31 -150 L 10 -142 L 8 -170 L -8 -170 L -10 -142 Z" fill={OURO} stroke="#111" strokeWidth={5} strokeLinejoin="round" />
                  <path d="M -30 -196 Q -66 -214 -58 -246 Q -34 -232 -16 -210 Z M 30 -196 Q 66 -214 58 -246 Q 34 -232 16 -210 Z" fill="#fff" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
                </Boneco>
                <g transform={`translate(78 -150) rotate(${168 - aponta * (52 - i * 6)}) scale(0.62)`}><Espada cor="#E7ECF4" /></g>
              </g>
            ) : null
          })}
        </g>
        <path d="M 820 1048 Q 1340 1030 1880 1050" stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" />
        {T > tc - 0.1 ? Array.from({ length: 5 }, (_, i) => {
          const k = Math.max(0, T - tc - i * 0.09), x = 860 + i * 44 + k * (430 + i * 40)
          return <Boneco key={i} x={x} y={1046 - Math.abs(Math.sin(T * 14 + i)) * 12} s={0.62} cor="#6B2A2A" passo={Math.sin(T * 16 + i * 2) * 34 || 1} giro={13} o={P(tc - 0.1, 0.15)} />
        }) : null}
      </Desenho>
      <Texto x={1290} y={240} tam={96} o={nome} dy={(1 - nome) * -80}>{campos.nome}</Texto>
    </Pagina>
  )
}
