import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, Brilho, C, Desenho, num, Pena, quica, Risca, rnd, suave, Tela, Texto, txt, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Rastro da pena',
  descricao: 'Sobre uma cinemática em tela cheia, uma pena escura se acende, voa deixando um rastro mágico e para diante de uma figura velada que surge da sombra. Para seguir uma pista até alguém.',
  motor: 'remotion',
  campos: { ...arte, videoInicio: num('Começo no vídeo (s)', 0), nome: txt('Nome da obra'), tempoNome: num('O nome entra em (s)', 0.52), tempoPena: num('A pena surge em (s)', 2.98), tempoSegue: num('A pena voa em (s)', 3.86), tempoEncontra: num('A figura surge em (s)', 5.36), penaX: num('Pena, X (0 a 1)', 0.55), penaY: num('Pena, Y (0 a 1)', 0.62) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPena ?? 2.98, ts = campos.tempoSegue ?? 3.86, te = campos.tempoEncontra ?? 5.36, x0 = (campos.penaX ?? 0.55) * 1920, y0 = (campos.penaY ?? 0.62) * 1080
  const nome = P(campos.tempoNome, 0.5, quica) - P(tp - 0.5, 0.8), surge = P(tp, 0.45, quica), voa = P(ts, Math.max(0.6, te - ts + 0.2), suave), vela = P(te, 0.8), olhos = P(te + 0.45, 0.3)
  const pt = (t: number) => [x0 + (380 - x0) * t + Math.sin(t * Math.PI * 2) * 90, y0 + (640 - y0) * t - Math.sin(t * Math.PI) * 330 + Math.sin(t * Math.PI * 3) * 60]
  const [px, py] = pt(voa), rastro = Array.from({ length: 31 }, (_, i) => { const [u, v] = pt(i / 30); return `${i ? 'L' : 'M'} ${u.toFixed(1)} ${v.toFixed(1)}` }).join(' ')
  return (
    <Tela src={campos.imagem} a={a} videoInicio={campos.videoInicio ?? 0} fps={fps} filtro={`brightness(${1 - P(tp - 0.2, 0.6) * 0.3 - vela * 0.12})`}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '52%', opacity: vela * 0.92, background: 'linear-gradient(90deg, rgba(10,3,20,1) 30%, rgba(10,3,20,0))' }} />
      <Brilho x={300} y={520} r={560} o={vela * 0.55} cor={VIOLETA} />
      <Desenho>
        {vela > 0 ? <g transform={`translate(0 ${(1 - vela) * 160})`} opacity={vela}>
          <Boneco x={300} y={1110} s={3.5} cor="#1A0A2A" asas="#3A1758" abre={0.35 + vela * 0.3 + Math.sin(T * 2) * 0.03} capuz><path d="M -40 -140 Q -50 -60 -36 -20 L 38 -20 Q 50 -60 38 -140 Q 0 -112 -40 -140 Z" fill="rgba(140,90,200,0.55)" />{[-10, 12].map((d) => <path key={d} d={`M ${d - 7} -170 Q ${d} ${-170 - 7 * olhos} ${d + 7} -170 Q ${d} ${-170 + 5 * olhos} ${d - 7} -170 Z`} fill="#E58BFF" />)}</Boneco>
        </g> : null}
        <Risca d={rastro} q={voa} cor="#C98BFF" w={9} />
        {voa > 0 ? Array.from({ length: 34 }, (_, i) => { const t = i / 33; if (t > voa) return null; const [u, v] = pt(t), pisca = 0.5 + 0.5 * Math.sin(T * 9 + i * 1.9); return <path key={i} transform={`translate(${u + (rnd(i) - 0.5) * 54} ${v + (rnd(i + 5) - 0.5) * 54 + Math.sin(T * 2 + i) * 6}) scale(${(0.5 + rnd(i + 2)) * pisca})`} d="M 0 -20 L 5 -5 L 20 0 L 5 5 L 0 20 L -5 5 L -20 0 L -5 -5 Z" fill={i % 3 ? '#F0D9FF' : '#fff'} /> }) : null}
      </Desenho>
      <Brilho x={px} y={py} r={170 + Math.sin(T * 8) * 14} o={surge * 0.8} cor={VIOLETA} />
      <Desenho>{surge > 0 ? <g transform={`translate(${px} ${py + Math.sin(T * 3) * 8}) rotate(${Math.sin(T * 2.6) * 16 - voa * 60}) scale(${1.15 * surge})`}><Pena cor="#5B2A8C" /></g> : null}</Desenho>
      <Texto x={960} y={920} tam={130} claro o={nome} dy={(1 - Math.min(1, nome)) * 50}>{campos.nome}</Texto>
    </Tela>
  )
}
