import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, img, num, OURO, pag, Pagina, quica, Quadro, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Menina das leis',
  descricao: 'Uma criança desenhada cresce, desenrola um pergaminho comprido e empurra três anciãos com ele, ao lado de um quadro alto. Para personagens precoces que discutem com os adultos.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoCresce: num('A menina cresce em (s)', 0.3), palavra: txt('Palavra'), tempoRegras: num('O pergaminho se abre em (s)', 2.2), tempoDiscute: num('O pergaminho empurra os anciãos em (s)', 3.6), tempoLideres: num('Os anciãos recuam de vez em (s)', 4.8) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const entra = P(0, 0.45, quica), cresce = P(campos.tempoCresce, 1.1, suave), abre = P(campos.tempoRegras, 0.7), td = campos.tempoDiscute ?? 3.6
  const cutuca = P(td, 0.35, quica), recua = P(campos.tempoLideres, 0.45, quica)
  const w = 40 + abre * 270 + cutuca * 120 + recua * 60 + (T > td ? Math.sin((T - td) * 7) * 9 : 0)
  const s = 0.45 + cresce * 0.6, x0 = 330, yS = 1030 - 118 * s
  const pal = P(campos.tempoRegras, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={1290} y={150} w={470} h={850} transform={`translateX(${(1 - entra) * 760}px)`} />
      <Desenho>
        <path d="M 130 1040 Q 640 1024 1230 1042" stroke="#111" strokeWidth={9} fill="none" strokeLinecap="round" />
        {[850, 975, 1100].map((x, i) => {
          const e = P(0.35 + i * 0.1, 0.45, quica), tomba = cutuca * (6 - i * 1.6) + recua * (9 - i * 2)
          return (
            <Boneco key={x} x={x + cutuca * 14 + recua * 40} y={1036 + (1 - e) * 560} s={1.7} cor="#4B4E6E" giro={tomba + Math.sin(T * 2 + i) * 1.2}>
              <path d="M -20 -162 Q -18 -92 0 -84 Q 18 -92 20 -162 Q 0 -148 -20 -162 Z" fill="#E9E6DE" stroke="#111" strokeWidth={5} />
              <path d="M -28 -186 Q 0 -218 28 -186 Z" fill="#8A6BB8" stroke="#111" strokeWidth={5} />
            </Boneco>
          )
        })}
        <Boneco x={x0} y={1034} s={s} cor="#B9821F" giro={cutuca * 7 - Math.sin(T * 9) * 2 * abre}><path d="M -30 -182 Q -34 -120 -20 -104 L -14 -170 Z M -29 -178 Q 0 -216 30 -178 Q 0 -190 -29 -178 Z" fill={OURO} stroke="#111" strokeWidth={4} /></Boneco>
        {abre > 0 ? (
          <g transform={`translate(${x0 + 30 * s} ${yS - 90}) rotate(${-2 + Math.sin(T * 5) * 1.2})`}>
            <rect width={w} height={176} fill="#F6E7C1" stroke="#111" strokeWidth={7} />
            {[36, 70, 104, 138].map((y, i) => <path key={y} d={`M 34 ${y} q ${w * 0.2} ${i % 2 ? 8 : -8} ${Math.max(0, w - 76 - (i % 3) * 38)} 0`} stroke="#7A5C36" strokeWidth={9} fill="none" strokeLinecap="round" />)}
            {[0, w].map((x) => <rect key={x} x={x - 17} y={-16} width={34} height={208} rx={16} fill="#B5793C" stroke="#111" strokeWidth={7} />)}
          </g>
        ) : null}
        {cutuca > 0 && T - td < 0.5 ? [0, 1, 2].map((i) => <path key={i} d={`M ${x0 + w + 70} ${yS - 40 + i * 40} l 46 ${(i - 1) * 26}`} stroke="#F2A71B" strokeWidth={12} strokeLinecap="round" opacity={1 - (T - td) / 0.5} />) : null}
      </Desenho>
      <Texto x={690} y={440} tam={150} o={pal} dy={(1 - pal) * 120} giro={-2}>{campos.palavra}</Texto>
    </Pagina>
  )
}
