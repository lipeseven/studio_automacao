import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Alter ego atrás do quadro',
  descricao: 'Uma palavra é amassada e cai na lixeira; o quadro do personagem, de birra, bate o pé e chuta a lixeira para longe; de trás dele sai um segundo quadro, com o alter ego. Para rebeldes de duas caras.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Personagem'), ...cam('2', 'Alter ego'),
    nome: txt('Nome do personagem'), tempoNome: num('Nome entra em (s)', 0.28),
    palavra: txt('Palavra que vai para o lixo'), tempoPalavra: num('Palavra entra em (s)', 1.98), tempoLixo: num('Palavra cai no lixo em (s)', 2.7),
    tempoBirra: num('Birra: chuta a lixeira em (s)', 4.56),
    tempoEspia: num('O alter ego espia em (s)', 5.22), tempoSai: num('O alter ego sai inteiro em (s)', 6.16),
    nome2: txt('Nome do alter ego'), tempoNome2: num('Nome do alter ego em (s)', 7.08),
  },
}

const Y = 170, H = 680, W1 = 560, W2 = 830, X1 = 220

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tb = campos.tempoBirra ?? 4.56, tl = campos.tempoLixo ?? 2.7, t2 = campos.tempoNome2 ?? 7.08
  const entra = P(0, 0.45, quica)
  const pal = P(campos.tempoPalavra ?? 1.98, 0.35, quica), amassa = P(tl - 0.12, 0.3, suave), queda = P(tl + 0.12, 0.34, cai)
  const lix = P((campos.tempoPalavra ?? 1.98) - 0.5, 0.45, quica), bate = abalo(tl + 0.46, 7)
  // Birra: dois pisões e o chute.
  const pisa = (t: number) => (T > t && T < t + 0.24 ? Math.sin(((T - t) / 0.24) * Math.PI) * 46 : 0)
  const pulo = pisa(tb - 0.72) + pisa(tb - 0.4)
  const chute = T > tb - 0.12 ? Math.sin(Math.min(1, (T - tb + 0.12) / 0.5) * Math.PI) : 0
  const voa = P(tb + 0.08, 0.75, cai), voo = Math.max(0, T - tb - 0.08)
  const espia = P(campos.tempoEspia ?? 5.22, 0.5, quica), sai = P(campos.tempoSai ?? 6.16, 0.5, quica)
  const x2 = X1 + 20 + espia * 130 + sai * 500
  const n1 = P(campos.tempoNome ?? 0.28, 0.35, quica), n2 = P(t2, 0.35, quica)
  const pulso = 0.5 + 0.5 * Math.sin(T * 6)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {espia > 0 ? (
        <Quadro src={campos.imagem2} a={b} x={x2} y={Y} w={W2 * (0.72 + 0.28 * sai)} h={H} transform={`rotate(${(1 - sai) * 3 + abalo(t2, 1.6)}deg)`} dentro={<div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 40%, rgba(255,40,40,0) 45%, rgba(255,30,30,${0.18 + 0.2 * pulso * sai}) 100%)` }} />} />
      ) : null}
      <Quadro src={campos.imagem} a={a} x={X1} y={Y} w={W1} h={H} origem="50% 100%" transform={`translate(${(1 - entra) * -900 + chute * 210}px, ${-pulo}px) rotate(${chute * 7 + Math.sin(T * 2) * 0.5}deg)`} />
      {lix > 0 && voa < 1 ? (
        <Desenho>
          <g transform={`translate(${1370 + voo * 1500} ${860 + (1 - lix) * 420 - voo * 900 + voo * voo * 900}) rotate(${bate + voo * 300})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
            <ellipse cy={-250} rx={140} ry={26} fill="#4A4F5C" />
          </g>
        </Desenho>
      ) : null}
      {queda < 1 ? <Texto x={1370} y={330} tam={116} o={pal} dy={(1 - pal) * -160 + queda * 380} giro={amassa * 38 + queda * 160} esc={1 - amassa * 0.72}>{campos.palavra}</Texto> : null}
      {lix > 0 && voa < 1 ? (
        <Desenho>
          <g transform={`translate(${1370 + voo * 1500} ${860 + (1 - lix) * 420 - voo * 900 + voo * voo * 900}) rotate(${bate + voo * 300})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round">
            <path d="M -140 -250 Q 0 -206 140 -250 L 108 0 Q 0 26 -108 0 Z" fill="#9AA3B2" />
            <path d="M -76 -200 L -58 -14 M 0 -192 L 2 -4 M 76 -200 L 60 -14" fill="none" strokeWidth={7} />
          </g>
        </Desenho>
      ) : null}
      <Texto x={X1 + W1 / 2} y={915} tam={92} o={n1} dy={(1 - n1) * 80}>{campos.nome}</Texto>
      <Texto x={X1 + 650 + W2 / 2} y={915} tam={92} o={n2} dy={(1 - n2) * 80}>{campos.nome2}</Texto>
    </Pagina>
  )
}
