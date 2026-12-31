import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { imagem } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Troca de lado e volta',
  descricao: 'Três retratos em círculo: o do meio larga o aliado, vai para o lado do rival e ataca o antigo amigo; uma ampulheta corre enquanto o time chega, e então ele se vira e acerta o rival. Para falsa traição.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quem troca de lado'), nome: txt('Nome de quem troca de lado'), ...cam('2', 'Rival (esquerda)'), nome2: txt('Nome do rival'), ...cam('3', 'Amigo (direita)'), nome3: txt('Nome do amigo'),
    imagemTime: imagem('Arte de onde sai o time'), rostosTime: txt('Rostos do time (x,y na arte 16:9 de 0 a 1, separados por ;)'),
    tempoLarga: num('Larga o amigo em (s)', 0.7), tempoJunta: num('Encosta no rival em (s)', 2), tempoAtaca: num('Ataca o amigo em (s)', 3.6), tempoAmpulheta: num('A ampulheta aparece em (s)', 5.5), tempoTime: num('O time chega em (s)', 6.9), tempoVira: num('Vira contra o rival em (s)', 9),
  },
}

const LUGARES = [[1085, 880], [1300, 905], [1515, 880], [1730, 905]]
// Foco que põe o ponto (u, v) de uma arte 16:9 no centro de um círculo com zoom z.
const focoNo = (u: number, v: number, z: number) => ({ z, origem: `${((1.778 * u * z - 0.5) / (1.778 * z - 1)) * 100}% ${((v * z - 0.5) / (z - 1)) * 100}%` })

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo, golpe } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), c = useArte(campos, frame, quadros, '3')
  const tl = campos.tempoLarga ?? 0.7, tj = campos.tempoJunta ?? 2, tk = campos.tempoAtaca ?? 3.6, th = campos.tempoAmpulheta ?? 5.5, tt = campos.tempoTime ?? 6.9, tv = campos.tempoVira ?? 9
  const chega = P(0, 0.5, quica), g1 = golpe(tk, 0.28, 0.6), g2 = golpe(tv, 0.32, 0.75), amp = P(th, 0.45, quica) * (1 - P(tv - 0.45, 0.7, suave))
  const base = mix(mix(mix(1230, 960, P(tl, 0.6, suave)), 690, P(tj, 0.5, quica)), 960, P(tk + 0.5, 0.7, suave))
  const x = base + g1 * 420 - g2 * 300, y = 520 - (g1 + g2) * 25 + Math.sin(T * 2.3) * 7 - Math.sin(P(tl, 0.6) * Math.PI) * 40
  const areia = P(th + 0.3, Math.max(0.5, tv - th - 0.6), (t) => t)
  const queda = P(tv, 0.6, quica)
  const time = String(campos.rostosTime ?? '').split(';').map((s) => s.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)).slice(0, 4)
  const corte = (t0: number, cx: number, s: number) => { const q = P(t0 - 0.04, 0.14), o = 1 - P(t0 + 0.2, 0.45); return q > 0 && o > 0 ? <g opacity={o}><Risca d={`M ${cx - 150 * s} 330 Q ${cx + 60 * s} 480 ${cx + 130 * s} 730`} q={q} w={34} /><Risca d={`M ${cx - 150 * s} 330 Q ${cx + 60 * s} 480 ${cx + 130 * s} 730`} q={q} cor="#B79BF5" w={17} /></g> : null }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro redondo src={campos.imagem2} a={b} x={170 - (1 - chega) * 700 - queda * 40 + abalo(tv, 22, 5)} y={320 + queda * 35} w={400} h={400} transform={`rotate(${queda * -17}deg)`} />
      <Quadro redondo src={campos.imagem3} a={c} x={1350 + (1 - chega) * 700 + g1 * 60 + abalo(tk, 22, 5)} y={300} w={400} h={400} transform={`rotate(${g1 * 13}deg)`} />
      <Texto x={370 - queda * 40} y={790} tam={78} o={P(tj + 0.2, 0.35, quica)}>{campos.nome2}</Texto>
      <Texto x={1550} y={755} tam={78} o={P(0.35, 0.35, quica)}>{campos.nome3}</Texto>
      <Desenho>
        {amp > 0 ? <g transform={`translate(960 235) rotate(${(1 - amp) * -180 + Math.sin(T * 6) * 2}) scale(${amp * 0.92})`} strokeLinejoin="round" strokeLinecap="round">
          <path d="M -58 -88 H 58 Q 56 -34 9 0 Q 56 34 58 88 H -58 Q -56 34 -9 0 Q -56 -34 -58 -88 Z" fill="#EAF4FA" stroke="#111" strokeWidth={8} />
          <path d={`M ${-50 + areia * 40} ${-62 + areia * 52} H ${50 - areia * 40} Q 30 -22 0 -4 Q -30 -22 ${-50 + areia * 40} ${-62 + areia * 52} Z`} fill="#F2B632" />
          <path d={`M -50 82 Q 0 ${80 - areia * 92} 50 82 Z`} fill="#F2B632" />{areia < 1 && areia > 0 ? <path d="M 0 -4 V 78" stroke="#F2B632" strokeWidth={6} /> : null}
          <path d="M -72 -92 H 72 M -72 92 H 72" stroke="#111" strokeWidth={20} />
        </g> : null}
      </Desenho>
      {time.map(([u, v], i) => { const q = P(tt + i * 0.22, 0.5, quica); return q > 0 ? <Quadro key={i} redondo src={campos.imagemTime || campos.imagem} a={focoNo(u, v, 5 + (T - tt) * 0.05)} x={LUGARES[i][0] - 92 + (1 - q) * 1100} y={LUGARES[i][1] - 92 - Math.abs(Math.sin(T * 4 + i)) * 10} w={184} h={184} transform={`rotate(${(1 - q) * 120}deg)`} /> : null })}
      <Quadro redondo src={campos.imagem} a={a} x={x - 170} y={y - 170 + (1 - chega) * 800} w={340} h={340} transform={`rotate(${g1 * 16 - g2 * 18}deg) scale(${1 + (g1 + g2) * 0.08})`} />
      <Texto x={x} y={y + 215} tam={78} claro o={P(0.3, 0.35, quica)}>{campos.nome}</Texto>
      <Desenho>{corte(tk, 1530, 1)}{corte(tv, 380, -1)}</Desenho>
    </Pagina>
  )
}
