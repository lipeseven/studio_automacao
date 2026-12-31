import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cam, mix, num, pag, quica, solta, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Fichas da aposta',
  descricao: 'Página branca: dois personagens entram rolando como fichas de aposta, uma de cada lado, e batem no meio com uma interrogação; depois um carimbo grande cai embaixo e faz as duas pularem. Para retomar uma aposta e abrir uma prova.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Ficha da esquerda'), ...cam('2', 'Ficha da direita'), tempoBate: num('As fichas se batem em (s)', 0.5), carimbo: txt('Texto do carimbo'), tempoCarimbo: num('O carimbo cai em (s)', 1.28) },
}

const Y = 480, R = 235

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0), b = useArte(campos, frame, quadros, '2', 0)
  const tb = campos.tempoBate ?? 0.5, tk = campos.tempoCarimbo ?? 1.28
  const rola = Math.min(1, T / Math.max(0.2, tb)), k = T < tb ? rola * rola : 1, volta = T > tb ? Math.sin(Math.min(1, (T - tb) / 0.45) * Math.PI) * 46 : 0
  const s = P(tk, 0.2, solta), salto = T > tk + 0.12 ? Math.abs(Math.sin(Math.min(1, (T - tk - 0.12) / 0.5) * Math.PI)) * 58 : 0, perg = P(tb, 0.35, quica)
  const ficha = (d: number, arte: typeof a, src: string, cor: string) => {
    const x = 960 + d * (mix(1350, R + 4, k) + volta), giro = d * (1 - k) * 260 + d * volta * 0.3 + Math.sin(T * 2 + d) * 2
    return (
      <div style={{ position: 'absolute', left: x - R, top: Y - R - salto, width: 2 * R, height: 2 * R, transform: `rotate(${giro}deg)` }}>
        <svg width={2 * R} height={2 * R} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <circle cx={R} cy={R} r={R - 5} fill={cor} stroke="#111" strokeWidth={9} />
          {Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i * 45 + 6} ${R} ${R})`} d={`M ${R - 27} 8 L ${R + 25} 6 L ${R + 20} 46 L ${R - 21} 47 Z`} fill="#fff" stroke="#111" strokeWidth={5} strokeLinejoin="round" />)}
        </svg>
        <Quadro redondo src={src} a={arte} x={48} y={48} w={2 * R - 96} h={2 * R - 96} />
      </div>
    )
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {ficha(-1, a, campos.imagem, '#7B45B8')}
      {ficha(1, b, campos.imagem2, '#2F6E8E')}
      <Texto x={960} y={Y - 60} tam={260} claro o={perg} esc={0.4 + 0.6 * perg} giro={-6 + Math.sin(T * 5) * 5} dy={-salto}>{'?'}</Texto>
      {s > 0 ? (
        <div style={{ position: 'absolute', left: 520, top: 765, width: 880, height: 220, opacity: Math.min(1, s * 2), transform: `translate(${abalo(tk + 0.12, 9)}px, 0) rotate(-4deg) scale(${mix(1.9, 1, s)})` }}>
          <Desenho><path d="M 14 18 Q 440 -4 868 10 L 874 204 Q 420 226 8 208 Z" fill="none" stroke="#111" strokeWidth={13} strokeLinejoin="round" /><path d="M 36 40 Q 440 20 846 34 L 850 182 Q 430 200 32 186 Z" fill="none" stroke="#111" strokeWidth={5} strokeLinejoin="round" /></Desenho>
          <Texto x={440} y={110} tam={98}>{campos.carimbo}</Texto>
        </div>
      ) : null}
    </Pagina>
  )
}
