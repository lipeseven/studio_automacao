import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AREIA, Desenho, Olhos, Pagina, Quadro, Texto, cam, limita, mix, num, pag, quica, suave, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Disfarce e portão',
  descricao: 'Página branca: um manto com capuz cai em cima do quadro do personagem e só o rosto fica de fora; ele ganha um cajado, sai andando e entra por um portão em ruínas, onde olhos se abrem no escuro. Para infiltrações.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), corManto: { tipo: 'cor', rotulo: 'Cor do manto', padrao: '#8A6A45' }, tempoManto: num('O manto cai em (s)', 0.6), tempoCajado: num('O cajado aparece em (s)', 1.22), tempoEntra: num('Ele entra no portão em (s)', 2.12), lugar: txt('Nome do lugar'), tempoLugar: num('Nome do lugar em (s)', 2.58) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tm = campos.tempoManto ?? 0.6, te = campos.tempoEntra ?? 2.12, manto = P(tm, 0.4, quica), caj = P(campos.tempoCajado, 0.3, quica), vai = P(te, 0.95, suave), entra = P(0, 0.4, quica), nome = P(campos.tempoLugar, 0.35, quica)
  const pulo = Math.abs(Math.sin((T - te) * 13)) * 34 * (vai > 0 && vai < 1 ? 1 : 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d="M -40 940 Q 500 902 1000 934 T 1980 930 L 1980 1140 L -40 1140 Z" fill={AREIA} stroke="#111" strokeWidth={8} />
        <path d="M 1330 960 L 1330 640 Q 1340 500 1470 490 Q 1604 500 1612 640 L 1612 960 Z" fill={ABISMO} />
        <Olhos x={1470} y={620} s={1.1} q={P(te + 0.75, 0.2)} />
      </Desenho>
      <div style={{ position: 'absolute', left: 260, top: 310, width: 470, height: 600, transformOrigin: '50% 100%', opacity: 1 - limita((vai - 0.86) / 0.14), transform: `translate(${(1 - entra) * -900 + vai * 975}px, ${vai * 34 - pulo}px) rotate(${abalo(tm + 0.15, 3) + Math.sin(T * 3) * 1.2}deg) scale(${mix(1, 0.42, vai)})` }}>
        <Quadro src={campos.imagem} a={a} x={0} y={0} w={470} h={600} />
        <svg width={470} height={600} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {manto > 0 ? (
            <g transform={`translate(0 ${(1 - manto) * -1000})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
              <path fillRule="evenodd" d={`M 235 -84 Q 420 -70 452 150 Q 500 330 ${528 + Math.sin(T * 4) * 8} 600 Q 470 626 420 604 Q 360 630 300 606 Q 235 632 170 606 Q 110 630 50 604 Q 0 626 ${-58 + Math.sin(T * 4 + 1) * 8} 600 Q -30 330 18 150 Q 50 -70 235 -84 Z M 235 40 Q 92 52 98 220 Q 112 338 235 346 Q 358 338 372 220 Q 378 52 235 40 Z`} fill={campos.corManto ?? '#8A6A45'} />
              <path d="M 235 350 Q 226 470 236 600 M 100 330 Q 60 450 56 590 M 370 330 Q 410 450 414 590" fill="none" stroke="#5B4327" strokeWidth={8} strokeLinecap="round" />
            </g>
          ) : null}
          {caj > 0 ? <g transform={`translate(560 ${(1 - caj) * -500})`} fill="none" strokeLinecap="round" opacity={limita(caj * 3)}><path d="M 0 606 L 6 40 Q 10 -46 -44 -40 Q -78 -28 -56 4" stroke="#111" strokeWidth={32} /><path d="M 0 606 L 6 40 Q 10 -46 -44 -40 Q -78 -28 -56 4" stroke="#7A4B22" strokeWidth={15} /></g> : null}
        </svg>
      </div>
      <Desenho>
        <path fillRule="evenodd" d="M 1240 962 L 1246 560 L 1220 540 L 1262 440 L 1350 452 L 1372 386 L 1470 400 L 1530 370 L 1610 436 L 1690 430 L 1716 560 L 1700 700 L 1712 962 Z M 1330 962 L 1330 640 Q 1340 500 1470 490 Q 1604 500 1612 640 L 1612 962 Z" fill="#8D8497" stroke="#111" strokeWidth={10} strokeLinejoin="round" />
        <path d="M 1246 640 L 1322 646 M 1250 780 L 1322 776 M 1620 700 L 1698 696 M 1620 830 L 1704 836 M 1400 480 L 1384 410 M 1550 486 L 1566 420" fill="none" stroke="#111" strokeWidth={7} strokeLinecap="round" />
      </Desenho>
      <Texto x={1470} y={280} tam={128} o={nome} dy={(1 - nome) * -60}>{campos.lugar}</Texto>
    </Pagina>
  )
}
