import React from 'react'
import { staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Risca, Texto, mix, num, pag, quica, rnd, solta, txt, useArte, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Volta de debaixo da terra',
  descricao: 'Página branca com uma linha de chão: a terra racha, torrões voam e o quadro do personagem sobe de baixo dela, aos trancos, com o vídeo limpo rodando dentro.',
  motor: 'remotion',
  campos: {
    ...pag,
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' },
    videoInicio: num('Início no vídeo (s)', 0),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.05), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5),
    tempoSobe: num('Quadro rompe o chão em (s)', 0.6),
    rotulo: txt('Texto embaixo do chão'), tempoRotulo: num('Texto entra em (s)', 1.6),
  },
}

const CHAO = 850, X = 370, W = 1180, H = 664

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const ts = campos.tempoSobe ?? 0.6
  // Dois trancos: força para fora até a metade e, na palavra, rompe de vez.
  const s1 = P(0, 0.4), s2 = P(ts, 0.55, quica)
  const y = mix(H + 30, H * 0.62, s1) * (1 - s2)
  const n = P(campos.tempoRotulo, 0.35, quica)
  const tr = abalo(0.05, 6, 5) + abalo(ts, 10, 6)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: CHAO, overflow: 'hidden' }}>
        <Quadro a={{ z: 1, origem: '50% 50%' }} x={X} y={CHAO - H - 14} w={W} h={H} transform={`translate(${tr}px, ${y}px) rotate(${(1 - s2) * -5}deg)`} dentro={campos.video ? (
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
            <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
          </div>
        ) : null} />
      </div>
      <Desenho>
        <path d={`M 60 ${CHAO + 4} Q 200 ${CHAO - 8} 330 ${CHAO} L 380 ${CHAO - 26} L 450 ${CHAO + 2} L 540 ${CHAO - 20} L 640 ${CHAO + 4} Q 960 ${CHAO - 12} 1280 ${CHAO + 3} L 1370 ${CHAO - 22} L 1450 ${CHAO + 2} L 1540 ${CHAO - 28} L 1590 ${CHAO} Q 1740 ${CHAO + 8} 1864 ${CHAO - 2} L 1864 ${CHAO + 30} Q 960 ${CHAO + 44} 60 ${CHAO + 32} Z`} fill="#8A6A4F" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
        <Risca q={s1} w={7} d={`M 420 ${CHAO + 34} l -26 34 l 22 26 M 1480 ${CHAO + 34} l 30 30 l -16 30`} />
        {[0, ts].flatMap((t0, k) => Array.from({ length: 9 + k * 7 }, (_, i) => {
          const d = T - t0, v = 420 + rnd(i + k * 20) * 620
          const x = (rnd(i * 3 + k) < 0.5 ? X + rnd(i) * 200 : X + W - rnd(i) * 200) + (rnd(i + 7) - 0.5) * 620 * d
          const py = CHAO - v * d + 1500 * d * d
          return d > 0 && py < CHAO + 6 ? <path key={`${k}-${i}`} transform={`translate(${x} ${py}) rotate(${d * 300 + i * 50}) scale(${solta(Math.min(1, d * 10)) * (0.7 + rnd(i) * 0.8)})`} d="M -18 -8 L 2 -19 L 20 -2 L 8 16 L -14 13 Z" fill="#8A6A4F" stroke="#111" strokeWidth={6} strokeLinejoin="round" /> : null
        }))}
      </Desenho>
      <Texto x={960} y={972} tam={92} o={n} dy={(1 - n) * 50}>{campos.rotulo}</Texto>
    </Pagina>
  )
}
