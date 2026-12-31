import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Solto } from '../bote-rasga-c03/base'
import { Desenho, Pagina, Texto, mix, num, pag, quebra, quica, txt, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Contrato no anzol',
  descricao: 'Página branca: um meme solto leva um susto quando desce, pendurada num anzol, a ficha do emprego; o cargo só é carimbado na palavra. Para empregos e papéis absurdos.',
  motor: 'remotion',
  campos: { ...pag, meme: { tipo: 'imagem', rotulo: 'Meme (fundo branco)', padrao: '' }, alturaMeme: num('Altura do meme (px)', 820), memeX: num('Centro do meme (px)', 640), tempoDesce: num('A ficha desce em (s)', 0.56), cabecalho: txt('Cabeçalho da ficha (linhas com |)'), cargo: txt('Cargo'), tempoCargo: num('O cargo é carimbado em (s)', 1.64) },
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const tc = campos.tempoCargo ?? 1.64, td = campos.tempoDesce ?? 0.56
  const desce = P(td, 0.55, quica), bate = P(tc, 0.26, quica), chega = P(0, 0.4, quica)
  const pend = (Math.sin(T * 3) * 2 + abalo(tc, 2.4, 4)) * desce
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Solto src={campos.meme} x={(campos.memeX ?? 640) + abalo(tc, 16, 3)} y={1082 + (1 - chega) * 900} h={campos.alturaMeme ?? 820} esc={1 + bate * 0.05 + Math.abs(Math.sin(T * 4)) * 0.008} />
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '1540px -300px', transform: `rotate(${pend}deg) translate(0px, ${(1 - desce) * -1150}px)` }}>
        <Desenho>
          <path d="M 1270 330 Q 1540 316 1812 334 L 1804 900 Q 1540 914 1276 896 Z" fill="#FBF6E8" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
          <path d="M 1330 610 q 105 -10 210 0 t 210 -2" fill="none" stroke="#B7AD96" strokeWidth={8} strokeLinecap="round" />
          <path d="M 1540 -900 L 1540 250 L 1540 330 Q 1536 392 1486 380 Q 1448 364 1460 316 L 1488 340" fill="none" stroke="#111" strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 1540 -900 L 1540 250 L 1540 330 Q 1536 392 1486 380 Q 1448 364 1460 316" fill="none" stroke="#C6CCD6" strokeWidth={12} strokeLinecap="round" />
        </Desenho>
        <Texto x={1540} y={490} tam={84}>{quebra(campos.cabecalho)}</Texto>
        <Texto x={1540} y={750} tam={176} o={bate * 2} esc={mix(2.2, 1, bate)} giro={-7}>{campos.cargo}</Texto>
      </div>
    </Pagina>
  )
}
