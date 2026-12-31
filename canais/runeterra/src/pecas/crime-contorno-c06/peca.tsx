import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Rasura } from '../_comum/Rasura'
import { C, cai, cam, contorno, Desenho, img, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Contorno do crime',
  descricao: 'O quadro do acusado leva um carimbo, que é riscado à mão e despenca na negação; depois o quadro é empurrado para o lado e, no chão, um contorno de giz se desenha com uma interrogação que vira o nome da vítima. Para acusações injustas e identidades suspeitas.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: img('Arte do acusado'), ...cam(), carimbo: txt('Carimbo', 'ACUSADO'), tempoCarimbo: num('O carimbo bate em (s)', 1.1), tempoNega: num('O carimbo é riscado em (s)', 2.2),
    tempoChao: num('O quadro abre espaço em (s)', 3.4), tempoContorno: num('O contorno se desenha em (s)', 4.3), vitima: txt('Nome da vítima'), tempoVitima: num('O nome aparece em (s)', 6),
  },
}

const CORPO = 'M 375 462 L 470 400 Q 502 385 514 414 L 432 492 L 520 640 L 640 690 Q 674 712 650 740 L 500 724 L 470 694 L 442 850 Q 420 882 390 862 L 400 684 L 330 562 L 240 642 Q 208 654 203 622 L 302 498 Z'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCarimbo ?? 1.1, tn = campos.tempoNega ?? 2.2, th = campos.tempoChao ?? 3.4, tg = campos.tempoContorno ?? 4.3, tv = campos.tempoVitima ?? 6
  const sobe = P(0, 0.5, quica), bate = P(tc, 0.18, cai), abre = P(th, 0.6, suave), nome = P(tv, 0.35, quica)
  const queda = Math.max(0, T - tn - 0.5)
  const duvida = P(tg + 0.45, 0.35, quica) * (1 - P(tv - 0.05, 0.2))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {abre > 0 ? (
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - abre) * -860}px)` }}>
          <Desenho>
            <path d="M 128 318 Q 400 268 762 312 Q 806 620 772 912 Q 450 962 138 914 Q 96 600 128 318 Z" fill="#30313C" stroke="#111" strokeWidth={8} />
            {[[210, 390], [690, 360], [720, 850], [190, 820], [600, 560], [250, 720], [560, 880]].map(([x, y], i) => <path key={i} d={`M ${x} ${y} l ${14 + i * 2} ${i % 2 ? 8 : -6}`} stroke="#4C4E5C" strokeWidth={9} strokeLinecap="round" />)}
            <g fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
              {P(tg - 0.1, 0.3) > 0 ? <path d="M 372 452 Q 392 420 368 388 Q 330 360 296 390 Q 268 428 298 462 Q 322 482 348 474" pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1 - P(tg - 0.1, 0.3)} /> : null}
              {P(tg + 0.12, 0.75, suave) > 0 ? <path d={CORPO} pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1 - P(tg + 0.12, 0.75, suave)} /> : null}
            </g>
          </Desenho>
          <Texto x={440} y={590} tam={230} claro o={duvida} giro={Math.sin(T * 5) * 7} dy={(1 - duvida) * 40}>?</Texto>
          <Texto x={445} y={600} tam={176} claro o={nome} dy={(1 - nome) * -160} giro={-4}>{campos.vitima}</Texto>
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: 470 + abre * 370, top: 165, width: 940, height: 760, transform: `translate(${abalo(tc + 0.18, 16)}px, ${(1 - sobe) * 1000}px) rotate(${Math.sin(P(th, 0.7) * Math.PI) * 2 + abalo(tc + 0.18, 1.2)}deg)` }}>
        <Quadro src={campos.imagem} a={a} x={0} y={0} w={940} h={760} />
      </div>
      {bate > 0 && queda < 1.2 ? (
        <div style={{ position: 'absolute', left: 940, top: 760, transform: `translate(-50%, -50%) translate(${queda * 60}px, ${queda * queda * 1500}px) rotate(${-7 + queda * 38}deg) scale(${2.2 - 1.2 * bate})`, opacity: Math.min(1, bate * 2) }}>
          <div style={{ position: 'relative', padding: '4px 46px 12px', border: '12px solid #fff', outline: '6px solid #111', background: identidade.paleta.destaque ?? '#E3172D', fontSize: 148, lineHeight: 1.2, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(8) }}>
            {campos.carimbo}
            <Rasura progresso={P(tn, 0.35)} cor="#111" semente={14} espessura={24} />
          </div>
        </div>
      ) : null}
    </Pagina>
  )
}
