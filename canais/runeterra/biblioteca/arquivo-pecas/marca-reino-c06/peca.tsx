import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cai, cam, Desenho, img, num, OURO, pag, Pagina, quica, Quadro, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Marca no reino',
  descricao: 'Pergaminho e estandarte recebem o mesmo carimbo de asas; depois a arte sobe num pedestal como estátua e uma tropa ergue as lanças para ela. Para legados que ainda mandam.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte que vira estátua', padrao: '' }, ...cam(), item1: txt('Item da esquerda'), tempo1: num('Item da esquerda entra em (s)', 0.4), item2: txt('Item da direita'), tempo2: num('Item da direita entra em (s)', 1), tempoMarca: num('O carimbo de asas cai em (s)', 2.7), tempoEstatua: num('A arte sobe no pedestal em (s)', 4.7), tempoInspira: num('A tropa ergue as lanças em (s)', 6) },
}

const Asas = () => <g fill={OURO} stroke="#111" strokeWidth={6} strokeLinejoin="round">{[1, -1].map((m) => <path key={m} transform={`scale(${m} 1)`} d="M 4 30 C 10 -40 60 -78 118 -66 C 100 -48 108 -38 88 -32 C 92 -16 70 -12 62 -8 C 60 10 40 22 4 30 Z" />)}<path d="M -9 -40 L 0 -64 L 9 -40 L 9 34 L 0 58 L -9 34 Z" fill="#fff" /></g>

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tm = campos.tempoMarca ?? 2.7, ti = campos.tempoInspira ?? 6
  const entra = P(0, 0.5, quica), e1 = P(campos.tempo1, 0.45, quica), e2 = P(campos.tempo2, 0.45, quica), est = P(campos.tempoEstatua, 0.7, quica), lanca = P(ti, 0.45, quica)
  const carimbo = (t: number) => { const q = P(t, 0.16, cai); return { o: q, s: 2.4 - q * 1.4 } }
  const m1 = carimbo(tm), m2 = carimbo(tm + 0.4)
  const balanca = Math.sin(T * 2.2) * 3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <path d={`M 560 ${1010 - est * 130} L 1360 ${1010 - est * 130} L 1410 1100 L 510 1100 Z`} fill="#C9CCD4" stroke="#111" strokeWidth={9} strokeLinejoin="round" opacity={est > 0 ? 1 : 0} />
        <g transform={`translate(${290 + abalo(tm + 0.14, 8)} ${520 + (1 - e1) * 800}) rotate(${-3 + balanca * 0.4})`} opacity={Math.min(1, e1)}>
          <rect x={-150} y={-190} width={300} height={370} fill="#F6E7C1" stroke="#111" strokeWidth={8} />
          {[-190, 180].map((y) => <rect key={y} x={-178} y={y - 20} width={356} height={40} rx={20} fill="#B5793C" stroke="#111" strokeWidth={8} />)}
          {[-130, -90, 90, 130].map((y, i) => <path key={y} d={`M -110 ${y} q 90 ${i % 2 ? 8 : -8} ${220 - (i % 3) * 40} 0`} stroke="#7A5C36" strokeWidth={10} fill="none" strokeLinecap="round" />)}
          {m1.o > 0 ? <g transform={`scale(${m1.s}) rotate(-7)`} opacity={m1.o}><Asas /></g> : null}
        </g>
        <g transform={`translate(${1630 + abalo(tm + 0.54, 8)} ${330 - (1 - e2) * 700}) rotate(${balanca})`} opacity={Math.min(1, e2)}>
          <path d={`M -140 0 L 140 0 L 140 330 Q 70 ${290 + balanca * 6} 0 390 Q -70 ${290 - balanca * 6} -140 330 Z`} fill="#2C4C9C" stroke="#111" strokeWidth={8} strokeLinejoin="round" /><rect x={-176} y={-20} width={352} height={32} rx={16} fill="#B5793C" stroke="#111" strokeWidth={8} />
          {m2.o > 0 ? <g transform={`translate(0 160) scale(${m2.s}) rotate(5)`} opacity={m2.o}><Asas /></g> : null}
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={590} y={170} w={740} h={700} transform={`translateY(${(1 - entra) * 1000 + (1 - est) * 60}px)`} filtro={`grayscale(${est * 0.85}) brightness(${1.2 + est * 0.15})`} />
      <Desenho>
        {[90, 215, 340, 465, 1455, 1580, 1705, 1830].map((x, i) => {
          const s = P((campos.tempoEstatua ?? 4.7) + 0.1 + (i % 4) * 0.07, 0.5, quica)
          return s > 0 ? <g key={x} transform={`translate(${x} ${1130 + (1 - s) * 400 - Math.abs(Math.sin(Math.max(0, T - ti) * 6 + i * 0.4)) * 16 * lanca})`}><path d="M 46 40 L 46 -250 M 46 -300 L 32 -246 L 60 -246 Z" transform={`translate(0 ${-lanca * 70})`} stroke="#111" fill="#D5DAE4" strokeWidth={10} strokeLinejoin="round" /><Boneco x={0} y={0} s={1.05} cor="#2A3568" pose={lanca > 0.4 ? 'bracos' : 'pe'} /></g> : null
        })}
      </Desenho>
      <Texto x={290} y={775} tam={76} o={e1 * (1 - est)}>{campos.item1}</Texto>
      <Texto x={1630} y={775} tam={76} o={e2 * (1 - est)}>{campos.item2}</Texto>
    </Pagina>
  )
}
