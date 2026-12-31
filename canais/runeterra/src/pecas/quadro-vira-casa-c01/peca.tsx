import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, rnd, suave, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro que vira casa',
  descricao: 'O quadro sai andando aos pulinhos, se arrepende e volta para o meio; um telhado despenca em cima dele e ele vira uma casa, com fumaça na chaminé. Para quem devia ter ficado em casa.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoSai: num('O quadro sai andando em (s)', 0.6), tempoVolta: num('O quadro volta em (s)', 2.5), tempoTelhado: num('O telhado bate no quadro em (s)', 3.8), corTelhado: { tipo: 'cor', rotulo: 'Cor do telhado', padrao: '#7A1F3D' } },
}

const X = 530, Y = 440, W = 860, H = 510

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = campos.tempoSai ?? 0.6, tv = campos.tempoVolta ?? 2.5, tt = campos.tempoTelhado ?? 3.8
  const chega = P(0, 0.42, quica), vai = P(ts, Math.max(0.3, tv - ts - 0.15), (t) => t), volta = P(tv, 0.65, suave)
  const andando = vai > 0 && vai < 1 ? 1 : 0
  const pulo = andando * Math.abs(Math.sin(vai * Math.PI * 4))
  const dx = mix(-1500, 0, chega) + 330 * vai * (1 - volta)
  const giro = andando * Math.sin(vai * Math.PI * 4) * 2.4 - Math.sin(volta * Math.PI) * 5
  const desce = P(tt - 0.34, 0.34, cai), d = Math.max(0, T - tt)
  const amassa = T > tt ? Math.sin(Math.min(1, d / 0.34) * Math.PI) * 0.07 : 0
  const yTelhado = mix(-560, 0, desce) + amassa * H
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho><Risca d="M 190 958 Q 620 948 1010 962 T 1780 954" q={P(0, 0.7)} w={8} /></Desenho>
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} origem="50% 100%" transform={`translate(${dx}px, ${-pulo * 34}px) rotate(${giro}deg) scale(${1 + amassa * 0.5}, ${1 - amassa})`} />
      {desce > 0 ? <Desenho>
        {/* Fumaça da chaminé, depois que a casa assenta. */}
        {d > 0.25 ? [0, 1, 2, 3].map((i) => { const t = ((d - 0.25) * 0.75 + i * 0.25), k = t % 1; return t >= i * 0.25 + 0.02 ? <circle key={i} cx={1268 + Math.sin(k * 5 + i) * 22 + k * 60} cy={222 - k * 110} r={16 + k * 26} fill="#fff" stroke="#111" strokeWidth={6} opacity={Math.min(1, k * 6) * (1 - k)} /> : null }) : null}
        <g transform={`translate(0 ${yTelhado})`} stroke="#111" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round">
          <path d="M 1226 380 L 1230 236 L 1308 240 L 1306 420 Z" fill="#B9836A" /><path d="M 1214 238 L 1322 242" strokeWidth={20} />
          <path d="M 462 452 L 948 156 Q 962 148 976 157 L 1460 456 Q 960 440 462 452 Z" fill={campos.corTelhado ?? '#7A1F3D'} />
          {[0, 1, 2].map((i) => <path key={i} d={`M ${640 + i * -58 + 90} ${386 + i * 6} m ${i * 190} ${-60 + i * 20} q 34 30 70 0 q 34 30 70 0`} fill="none" strokeWidth={7} opacity={0.65} />)}
          <circle cx={960} cy={272} r={38} fill="#FFE9A8" /><path d="M 960 234 L 960 310 M 922 272 L 998 272" strokeWidth={7} />
        </g>
        {d > 0 && d < 0.6 ? Array.from({ length: 10 }, (_, i) => { const k = i < 5 ? -1 : 1; return <circle key={i} cx={960 + k * (440 + (i % 5) * 26 + d * 190)} cy={948 - rnd(i) * 70 * Math.sin((d / 0.6) * Math.PI)} r={(12 + rnd(i + 3) * 16) * (1 - d / 0.6)} fill="#D9B77A" /> }) : null}
      </Desenho> : null}
    </Pagina>
  )
}
