import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, num, pag, Pagina, Quadro, quica, Risca, rnd, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

const { imagem: _fora, ...camera } = cam('', 'Vídeo')

export const meta: MetaDaPeca = {
  nome: 'Muro que vira som',
  descricao: 'Vídeo limpo num quadro da página; em volta dele um muro de tijolos se desenha à mão e, na palavra, barras de som pintadas a spray saltam dos dois lados e escorrem. Para artistas de rua.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...camera,
    nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 0.3), tempoMuro: num('O muro se desenha em (s)', 1.66), tempoSom: num('As barras de som saltam em (s)', 2.8), tempoAuge: num('O som cresce em (s)', 3.4),
  },
}

const X = 380, Y = 165, W = 1160, H = 690
const CORES = ['#7A2BD0', '#19A9C4', '#F0489B', '#F2AE2E', '#7A2BD0']
// Tijolos dos dois lados do quadro, longe da esfera e do título.
const TIJOLOS = Array.from({ length: 7 }, (_, l) => [-1, 1].flatMap((lado) => [0, 1, 2].map((c) => ({ lado, l, x: 960 + lado * (660 + c * 128 + (l % 2 ? 50 : 0)), y: 270 + l * 88, d: c * 0.07 + l * 0.045 })))).flat()

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const ts = campos.tempoSom ?? 2.8, tm = campos.tempoMuro ?? 1.66
  const chega = P(0, 0.45, quica), nome = P(campos.tempoNome ?? 0.3, 0.35, quica), auge = P(campos.tempoAuge ?? 3.4, 0.35)
  const batida = P(ts, 0.3) * Math.abs(Math.sin((T - ts) * 7))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {TIJOLOS.map((t, i) => {
          const w = 108 + rnd(i) * 10, h = 70, j = (k: number) => (rnd(i * 9 + k) - 0.5) * 9
          return <Risca key={i} q={P(tm + t.d, 0.4)} w={5} cor="#B9B2A6" d={`M ${t.x - w / 2 + j(1)} ${t.y - h / 2 + j(2)} Q ${t.x} ${t.y - h / 2 + j(3)} ${t.x + w / 2 + j(4)} ${t.y - h / 2 + j(5)} L ${t.x + w / 2 + j(6)} ${t.y + h / 2 + j(7)} Q ${t.x} ${t.y + h / 2 + j(8)} ${t.x - w / 2 + j(1)} ${t.y + h / 2 + j(2)} L ${t.x - w / 2 + j(1)} ${t.y - h / 2 - 4}`} />
        })}
        {[-1, 1].map((lado) => CORES.map((cor, i) => {
          const sai = P(ts + i * 0.05, 0.32, quica)
          if (sai <= 0) return null
          const x = 960 + lado * (640 + i * 68), meia = (70 + (0.5 + 0.5 * Math.sin(T * (7 + i) + i * 1.9 + lado)) * 120) * (0.75 + auge * 0.45) * sai
          const pinga = P(ts + 0.35 + rnd(i + lado * 7) * 0.4, 1.2) * (50 + rnd(i * 3 + lado) * 80)
          return (
            <g key={`${lado}${i}`} strokeLinecap="round" fill="none">
              <path d={`M ${x} ${550 - meia} Q ${x + 7} 550 ${x - 4} ${550 + meia}`} stroke={cor} strokeWidth={62} opacity={0.22} />
              <path d={`M ${x} ${550 - meia} Q ${x + 7} 550 ${x - 4} ${550 + meia}`} stroke={cor} strokeWidth={44} />
              <path d={`M ${x + 9} ${550 + meia} l 1 ${pinga}`} stroke={cor} strokeWidth={9} />
            </g>
          )
        }))}
      </Desenho>
      <Quadro src={campos.video} videoInicio={campos.videoInicio} fps={fps} a={a} x={X} y={Y} w={W} h={H} transform={`translate(${abalo(ts, 5)}px, ${(1 - chega) * 1000}px) rotate(${(1 - chega) * 9 - 0.8}deg) scale(${1 + batida * 0.014})`} />
      <Texto x={960} y={960} tam={112} o={nome} dy={(1 - nome) * 70} giro={-2} esc={1 + batida * 0.04}>{campos.nome}</Texto>
    </Pagina>
  )
}
