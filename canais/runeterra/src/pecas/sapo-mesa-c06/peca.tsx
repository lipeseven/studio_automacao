import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Filme, PARADO, Pagina, Quadro, Texto, cam, mix, num, pag, quica, solta, suave, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Cobaia na mesa',
  descricao: 'Página branca: um vídeo limpo é empurrado para cima pela foto da cobaia, que é presa por alfinetes nos cantos e ganha linha de corte; embaixo, o nome dela vira uma igualdade com quem está assistindo.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), legenda: txt('Legenda do vídeo'), tempoLegenda: num('Legenda do vídeo em (s)', 1.1),
    ...cam('', 'Foto da cobaia'), tempoTroca: num('A foto empurra o vídeo em (s)', 2.98), tempoAlfinetes: num('Os alfinetes prendem em (s)', 3.4), nome: txt('Nome da cobaia'), tempoNome: num('Nome em (s)', 3.66), igual: txt('Quem ela é'), tempoIgual: num('Revelação em (s)', 4.48),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tt = campos.tempoTroca ?? 2.98, ta = campos.tempoAlfinetes ?? 3.4, ti = campos.tempoIgual ?? 4.48
  const entra = P(0, 0.45, quica), troca = P(tt, 0.42, solta), leg = P(campos.tempoLegenda, 0.35, quica), legSai = P(tt, 0.7, suave)
  const nome = P(campos.tempoNome, 0.3, quica), igual = P(ti, 0.3, quica), W = 1000, H = 680, x = 460, y = 160
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {troca < 1 ? <Quadro a={PARADO} x={370} y={165} w={1180} h={664} transform={`translate(0, ${(1 - entra) * 1000 - troca * 1000}px)`} dentro={<Filme src={campos.video} inicio={campos.videoInicio} fps={fps} a={PARADO} />} /> : null}
      {T >= tt ? (
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '960px 500px', transform: `translate(0, ${(1 - troca) * 1000}px) rotate(${abalo(ti, 2.4, 5)}deg) scale(${1 + igual * 0.03})` }}>
          <Quadro src={campos.imagem} a={a} x={x} y={y} w={W} h={H} />
          <Desenho>
            <path d={`M ${x + 270} ${y + 220} Q ${x + 470} ${y + 330} ${x + 700} ${y + 372}`} pathLength={100} fill="none" stroke="#111" strokeWidth={17} strokeLinecap="round" strokeDasharray={`${P(ta + 0.3, 0.6) * 100} 200`} opacity={0.55} />
            {Array.from({ length: 9 }, (_, i) => { const q = P(ta + 0.3 + i * 0.06, 0.12), t = i / 8, u = 1 - t; return q > 0 ? <path key={i} d={`M ${u * u * (x + 270) + 2 * u * t * (x + 470) + t * t * (x + 700)} ${u * u * (y + 220) + 2 * u * t * (y + 330) + t * t * (y + 372) - 24} l 5 ${48 * q}`} stroke="#fff" strokeWidth={9} strokeLinecap="round" /> : null })}
            {[[x + 26, y + 26, -30], [x + W - 26, y + 28, 24], [x + 28, y + H - 26, -20], [x + W - 28, y + H - 28, 32]].map(([px, py, g], i) => {
              const q = P(ta + i * 0.09, 0.14, solta)
              return q > 0 ? <g key={i} transform={`translate(${px} ${py + (1 - q) * -260}) rotate(${g})`} stroke="#111" strokeWidth={7} strokeLinejoin="round"><path d="M 0 0 L 0 -62" strokeWidth={9} strokeLinecap="round" /><circle cy={-78} r={25} fill="#F2C230" /><path d="M -10 -86 q 5 -9 14 -8" stroke="#FFF3B8" fill="none" strokeLinecap="round" /></g> : null
            })}
          </Desenho>
        </div>
      ) : null}
      <Texto x={960} y={920} tam={100} o={leg * (1 - legSai)} dy={(1 - leg) * 60 + legSai * 70}>{campos.legenda}</Texto>
      <Texto x={mix(960, 690, P(ti - 0.12, 0.3, quica))} y={945} tam={132} o={nome} dy={(1 - nome) * 60}>{campos.nome}</Texto>
      <Texto x={1235} y={945} tam={mix(132, 150, igual)} o={igual} esc={mix(2, 1, igual)} giro={-3}>{campos.igual}</Texto>
    </Pagina>
  )
}
