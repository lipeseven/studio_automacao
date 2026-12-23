import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Casa, Desenho, num, pag, Pagina, PAPEL, quica, Quadro, suave, Traco, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Livro da bruxa',
  descricao: 'Um livro salta do quadro, se abre como livro de dobrar e dele sobe uma bruxa de sombra que cresce e assombra as casas em volta. Para lendas que distorcem alguém.',
  motor: 'remotion',
  campos: { ...pag, ...arte, tempoLivro: num('O livro sai do quadro em (s)', 0.8), tempoAbre: num('O livro se abre em (s)', 2.84), tempoBruxa: num('A bruxa sobe em (s)', 4.22), tempoAssombra: num('Ela assombra as casas em (s)', 5.92) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tl = campos.tempoLivro ?? 0.8, ts = campos.tempoAssombra ?? 5.92, entra = P(0, 0.5, quica), sai = P(tl, 0.9, suave), abre = P(campos.tempoAbre, 0.6, quica), bruxa = P(campos.tempoBruxa, 0.8, quica), ass = P(ts, 0.6, quica)
  const bx = 640 + sai * 780, by = 760 + sai * 170 - Math.sin(sai * Math.PI) * 330, medo = Math.sin(T * 38) * 5 * ass
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <Traco de={[960, 1022]} ate={[1880, 1018]} q={P(0.2, 0.5)} s={9} />
        {ass > 0 ? [[1070, 0.95], [1780, 1.05]].map(([x, s], i) => <Casa key={x} x={x + medo * (i ? -1 : 1)} y={1020} s={s * ass} giro={medo * 0.5 + (i ? 4 : -4) * ass} />) : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={110} y={180} w={780} h={820} transform={`translateX(${(1 - entra) * -960}px) rotate(${Math.sin(P(tl, 0.5) * Math.PI) * 3 - ass * 2.5 + abalo(ts, 1)}deg)`} />
      <Desenho>
        {bruxa > 0 ? (
          <g transform={`translate(1420 880) scale(${(1.5 + ass * 0.55) * (0.4 + 0.6 * bruxa) + Math.sin(T * 3) * 0.02} ${(1.5 + ass * 0.4) * bruxa}) rotate(${Math.sin(T * 2.2) * 4})`}>
            <path d={`M -40 0 Q ${-150 + Math.sin(T * 4) * 12} -90 -96 -220 Q -60 -262 0 -262 Q 60 -262 96 -220 Q ${150 + Math.sin(T * 4 + 1) * 12} -90 40 0 Q 0 -26 -40 0 Z`} fill="#2A1040" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
            <path d="M -92 -214 Q -190 -230 -214 -300 L -196 -296 L -200 -326 L -178 -302 L -168 -332 L -156 -290 Q -120 -250 -70 -236 M 92 -214 Q 190 -230 214 -300 L 196 -296 L 200 -326 L 178 -302 L 168 -332 L 156 -290 Q 120 -250 70 -236" fill="#2A1040" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
            <circle cy={-272} r={54} fill="#3E1B5C" stroke="#111" strokeWidth={6} />
            <path d="M -112 -296 Q 0 -340 112 -296 Q 60 -316 46 -340 L 22 -430 L 58 -456 Q -4 -464 -26 -414 L -48 -338 Q -60 -316 -112 -296 Z" fill="#1B0A2B" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
            {[-22, 22].map((d) => <path key={d} d={`M ${d - 15} -282 Q ${d} -296 ${d + 15} -282 Q ${d} ${-270 + ass * 6} ${d - 15} -282 Z`} fill="#E58BFF" />)}
            <path d="M -24 -246 Q -10 -236 0 -246 Q 12 -236 26 -248" stroke="#E58BFF" strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        ) : null}
        {sai > 0 ? (
          <g transform={`translate(${bx} ${by}) rotate(${(1 - sai) * -30 + Math.sin(sai * Math.PI) * 24}) scale(${0.4 + sai * 0.75})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
            {abre > 0.02 ? [-1, 1].map((k) => <g key={k} transform={`scale(${k * abre} 1)`}><path d="M 0 40 Q 130 0 268 26 L 276 78 Q 130 54 0 90 Z" fill="#5B2A8C" /><path d="M 0 20 Q 130 -26 256 4 L 258 52 Q 130 28 0 66 Z" fill={PAPEL} strokeWidth={6} /><path d="M 40 20 Q 130 -6 220 12 M 40 38 Q 130 12 222 30" stroke="#A3947A" strokeWidth={5} fill="none" /></g>) : null}
            {abre < 0.98 ? <g opacity={1 - abre} transform={`scale(${1 - abre * 0.3} 1)`}><path d="M -110 -150 L 104 -156 L 110 72 L -104 78 Z" fill="#5B2A8C" /><path d="M -64 -96 L 60 -100 M -40 -66 L 38 -68" stroke="#FFC23D" strokeWidth={8} strokeLinecap="round" /><path d="M -6 32 L -28 -14 L -4 -34 L 24 -12 Z" fill="#FFC23D" strokeWidth={5} /></g> : null}
          </g>
        ) : null}
      </Desenho>
    </Pagina>
  )
}
