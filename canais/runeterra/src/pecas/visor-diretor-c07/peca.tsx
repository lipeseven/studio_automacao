import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Midia, mix, num, quica, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Visor que não cabe na tela',
  descricao: 'Arte em tela cheia vista pelo visor de uma câmera que grava; na palavra, o enquadramento cresce, se multiplica e estoura as bordas da tela. Para diretores e para ambição grande demais.',
  motor: 'remotion',
  campos: {
    ...cam(),
    nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 0.4),
    tempoVisor: num('O visor fecha em (s)', 1.22), tempoCresce: num('O visor começa a crescer em (s)', 3.02), tempoEstoura: num('O visor estoura a tela em (s)', 4.4),
    visorX: num('Centro do visor, X (0 a 1)', 0.53), visorY: num('Centro do visor, Y (0 a 1)', 0.45),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVisor ?? 1.22, tc = campos.tempoCresce ?? 3.02, te = campos.tempoEstoura ?? 4.4
  const cx = (campos.visorX ?? 0.53) * 1920, cy = (campos.visorY ?? 0.45) * 1080
  const fecha = P(tv, 0.45, quica), cresce = P(tc, Math.max(0.3, te - tc), suave), estoura = P(te, 0.4, suave)
  const n = P(campos.tempoNome ?? 0.4, 0.35, quica), rec = fecha * (1 - estoura)
  const treme = cresce * (1 - estoura) * 5
  // Um canto do visor: dois riscos em L.
  const visor = (k: number) => {
    const c = Math.max(0, Math.min(1, cresce * 1.5 - k * 0.25))
    const e = mix(mix(1.6, 1, fecha), 1.08 + k * 0.3, c) + estoura * 1.5
    const w = 430 * e, h = 330 * e, l = 90 * e
    const o = k === 0 ? Math.min(1, fecha * 2) : c
    return o > 0 ? (
      <g key={k} transform={`translate(${cx + Math.sin(T * 47 + k * 2) * treme} ${cy + Math.cos(T * 41 + k) * treme})`} opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[{ s: '#111', p: 22 }, { s: '#fff', p: 11 }].map((q) => (
          <path key={q.p} stroke={q.s} strokeWidth={q.p} d={[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => `M ${i * w} ${j * (h - l)} L ${i * w} ${j * h} L ${i * (w - l)} ${j * h}`).join(' ')} />
        ))}
      </g>
    ) : null
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Midia src={campos.imagem} a={a} />
      <Desenho>
        {[0, 1, 2, 3].map(visor)}
        {rec > 0 ? <circle cx={170} cy={130} r={30} fill={identidade.paleta.destaque ?? '#E3172D'} stroke="#111" strokeWidth={7} opacity={rec * (0.55 + 0.45 * Math.sin(T * 6))} /> : null}
      </Desenho>
      <Texto x={300} y={130} tam={84} claro o={rec}>REC</Texto>
      <Texto x={cx} y={950} tam={130} claro o={n} dy={(1 - n) * 120} giro={abalo(te, 2)}>{campos.nome}</Texto>
    </AbsoluteFill>
  )
}
