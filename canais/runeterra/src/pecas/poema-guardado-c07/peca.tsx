import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, cai, Desenho, mix, num, OURO, pag, Pagina, PAPEL, quica, Quadro, Risca, suave, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Poema guardado',
  descricao: 'Um pergaminho se desenrola ao lado do quadro com o título da obra e versos que se escrevem; depois ele se enrola, cai dentro de um baú, a tampa fecha e os donos aparecem. Para obras antigas guardadas por alguém.',
  motor: 'remotion',
  campos: {
    ...pag, ...arte, obra: txt('Título da obra (use \\n para quebrar)'), tempoObra: num('O pergaminho abre em (s)', 0.6), tempoVersos: num('Os versos se escrevem em (s)', 1.7), tempoGuarda: num('O pergaminho é guardado em (s)', 2.86),
    dono1: txt('Dono 1'), tempoDono1: num('Dono 1 em (s)', 4.1), dono2: txt('Dono 2'), tempoDono2: num('Dono 2 em (s)', 4.78),
  },
}

const X = 1390, TOPO = 190
export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const to = campos.tempoObra ?? 0.6, tv = campos.tempoVersos ?? 1.7, tg = campos.tempoGuarda ?? 2.86
  const entra = P(0, 0.5, quica), desce = P(Math.max(0.05, to - 0.45), 0.45), abre = P(to, 0.6, suave), enrola = P(tg, 0.45, suave), bau = P(tg - 0.1, 0.5, quica), queda = P(tg + 0.45, 0.35, cai), fecha = P(tg + 0.8, 0.22, cai)
  const h = 610 * abre * (1 - enrola), topo = mix(-120, TOPO, desce) + enrola * 170 + queda * 560, enc = 1 - enrola * 0.45, bate = tg + 1.02
  const nomes: [string, number, number, number][] = [[campos.dono1, campos.tempoDono1 ?? 4.1, 1150, -1], [campos.dono2, campos.tempoDono2 ?? 4.78, 1650, 1]]
  const rolo = (y: number) => <g stroke="#111" strokeWidth={8}><rect x={-400} y={y - 26} width={800} height={52} rx={24} fill="#E2D2A8" /><circle cx={-418} cy={y} r={24} fill="#C98A1E" /><circle cx={418} cy={y} r={24} fill="#C98A1E" /></g>
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={120} y={150} w={740} h={870} transform={`translateY(${(1 - entra) * 1000 + abalo(bate, 7)}px) rotate(${Math.sin(T * 1.1) * 0.5}deg)`} />
      <Desenho>
        {bau > 0 ? <g transform={`translate(${X} ${1030 + (1 - bau) * 420}) rotate(${(1 - fecha) * -100} -270 -250)`}><path d="M -276 -246 L -270 -306 Q 0 -372 270 -306 L 276 -246 Z" fill="#8A5A3A" stroke="#111" strokeWidth={10} strokeLinejoin="round" /><path d="M -24 -340 L 24 -340 L 24 -226 L -24 -226 Z" fill={OURO} stroke="#111" strokeWidth={8} /></g> : null}
        {fecha < 1 ? <g transform={`translate(${X} ${topo}) rotate(${Math.sin(T * 1.6) * 0.8 + queda * 10}) scale(${enc} 1)`}>
          {h > 2 ? <path d={`M -370 0 L 370 0 L 364 ${h} L -366 ${h} Z`} fill={PAPEL} stroke="#111" strokeWidth={7} /> : null}
          {[0, 1, 2, 3].map((i) => { const y = 316 + i * 72, w = [520, 460, 540, 380][i]; return y < h - 20 ? <Risca key={i} d={`M ${-w / 2} ${y} ` + Array.from({ length: 10 }, (_, j) => `q ${w / 40} ${j % 2 ? 26 : -26} ${w / 20} 0 t ${w / 20} 0`).join(' ')} q={P(tv + i * 0.2, 0.45)} cor="#5A3A22" w={8} /> : null })}
          {rolo(0)}{rolo(h)}
        </g> : null}
        {bau > 0 ? <g transform={`translate(${X} ${1030 + (1 - bau) * 420 + abalo(bate, 8)})`} stroke="#111" strokeWidth={10} strokeLinejoin="round">
          <path d="M -276 -246 L 276 -250 L 262 0 L -264 4 Z" fill="#A0693F" /><path d="M -180 -246 L -174 2 M 180 -248 L 174 2" stroke="#C98A1E" strokeWidth={24} /><path d="M -270 -150 Q 0 -140 270 -152" fill="none" strokeWidth={6} />
          <circle cy={-196} r={30} fill={OURO} strokeWidth={8} /><circle cy={-200} r={8} fill="#111" stroke="none" />
        </g> : null}
      </Desenho>
      <Texto x={X} y={topo + 158} tam={82} o={P(to + 0.3, 0.3) * (1 - P(tg - 0.35, 0.6, suave))}>{campos.obra}</Texto>
      {nomes.map(([n, t, x, k]) => { const q = P(t, 0.45, quica); return n ? <Texto key={k} x={x} y={560 + Math.sin(T * 2 + k) * 6} tam={128} o={q} dx={(1 - q) * k * 180} giro={k * -3}>{n}</Texto> : null })}
    </Pagina>
  )
}
