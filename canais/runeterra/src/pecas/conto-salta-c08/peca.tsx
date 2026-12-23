import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Estrela, LUAR, mix, num, pag, Pagina, Quadro, quica, rnd, solta, suave, Texto, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Conto que salta do livro',
  descricao: 'Um livro cai, se abre e a arte se ergue das páginas como livro de dobradura, soltando estrelas. Para citar um conto e entrar na ação dele.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), texto: txt('Texto nas páginas', 'Conto oficial'), tempoAbre: num('O livro se abre em (s)', 0.2), tempoErgue: num('A arte se ergue em (s)', 0.5), tempoSalta: num('A arte salta em (s)', 1.42), tempoEstrelas: num('As estrelas saltam em (s)', 1.86) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const chega = P(0, 0.3, quica), abre = P(campos.tempoAbre, 0.45, suave), ergue = P(campos.tempoErgue, 0.6), salta = P(campos.tempoSalta, 0.45, quica), te = campos.tempoEstrelas ?? 1.86
  const giro = mix(mix(88, 34, ergue), 0, salta) + Math.sin(T * 3) * 1.2 * salta
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(960 ${mix(1500, 0, chega)})`} stroke="#111" strokeWidth={8} strokeLinejoin="round">
          {[-1, 1].map((k) => <g key={k} transform={`scale(${k * Math.max(0.03, abre)} 1)`}>
            <path d="M 0 800 Q 330 760 640 792 L 800 1038 Q 380 1004 0 1056 Z" fill="#1B1F4B" />
            {[14, 0].map((d) => <path key={d} d={`M 0 ${790 + d} Q 320 ${742 + d} 622 ${776 + d} L 764 ${1006 + d} Q 370 ${972 + d} 0 ${1026 + d} Z`} fill="#F4EAD2" strokeWidth={5} />)}
            {[0, 1, 2].map((i) => <path key={i} d={`M ${70 + i * 6} ${842 + i * 22} Q 330 ${808 + i * 22} ${590 + i * 14} ${828 + i * 22}`} stroke="#A99B7C" strokeWidth={6} fill="none" strokeLinecap="round" />)}
          </g>)}
        </g>
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={430} y={160} w={1060} h={650} origem="50% 100%" o={P(campos.tempoErgue, 0.12)} transform={`perspective(1900px) translateY(${-Math.sin(Math.min(1, salta) * Math.PI) * 26}px) rotateX(${giro}deg) scale(${mix(0.86, 1, salta)})`} filtro={`brightness(${mix(0.6, 1, salta)})`} />
      <Desenho>{T > te ? Array.from({ length: 12 }, (_, i) => {
        const q = solta(Math.min(1, (T - te) / (0.7 + rnd(i) * 0.4))), g = -Math.PI * (0.02 + (i / 11) * 0.96)
        return <g key={i} transform={`translate(${960 + Math.cos(g) * mix(200, 860, q)} ${760 + Math.sin(g) * mix(120, 600, q) + q * q * 60}) rotate(${T * 200 + i * 40}) scale(${(0.5 + rnd(i + 3) * 0.6) * (0.4 + 0.6 * q)})`}><Estrela cor={i % 2 ? LUAR : '#C39BFF'} /></g>
      }) : null}</Desenho>
      <Texto x={960} y={948} tam={84} o={abre * chega}>{campos.texto}</Texto>
    </Pagina>
  )
}
