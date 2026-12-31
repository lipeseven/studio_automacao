import React from 'react'
import { Img, Sequence, staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Risca, Texto, mix, num, pag, quica, rnd, solta, suave, txt, useCena, type C } from '../alinhamento-c08/base'
import { Alma } from '../porta-espiritos-c08/alma'

export const meta: MetaDaPeca = {
  nome: 'A flor do túmulo responde',
  descricao: 'Página branca contínua: num túmulo desenhado, uma flor desabrocha e a alma descansa; a página anda para o lado e, no túmulo seguinte, outra flor murcha em vídeo enquanto a alma não para quieta.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem: { tipo: 'imagem', rotulo: 'Flor aberta (fundo escuro)', padrao: '' },
    video: { tipo: 'video', rotulo: 'Flor murchando (fundo branco)', padrao: '' },
    videoInicio: num('Início no vídeo (s)', 0),
    velocidade: num('Velocidade do vídeo', 2.2),
    tempoAbre: num('Flor desabrocha em (s)', 0.8),
    tempoAlma: num('Alma em paz aparece em (s)', 2.5),
    frase1: txt('Texto do primeiro túmulo'), tempoFrase1: num('Texto 1 entra em (s)', 3.1),
    tempoVira: num('Página anda em (s)', 3.8),
    tempoAlma2: num('Alma inquieta aparece em (s)', 4.6),
    frase2: txt('Texto do segundo túmulo'), tempoFrase2: num('Texto 2 entra em (s)', 5.5),
  },
}

const TOPO = 640, CHAO = 960
const Tumulo = ({ x, q = 1 }: { x: number; q?: number }) => (
  <g transform={`translate(${x} 0)`} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M -176 ${CHAO} L -170 ${TOPO + 92} Q -160 ${TOPO + 4} -4 ${TOPO} Q 158 ${TOPO + 2} 172 ${TOPO + 96} L 178 ${CHAO} Z`} fill="#D9DCE4" stroke="#111" strokeWidth={9} />
    <path d={`M -90 ${TOPO + 130} Q 0 ${TOPO + 118} 92 ${TOPO + 132} M -64 ${TOPO + 186} Q 6 ${TOPO + 178} 66 ${TOPO + 188}`} stroke="#8A8FA0" strokeWidth={9} fill="none" />
    <path d={`M 112 ${TOPO + 34} L 92 ${TOPO + 78} L 116 ${TOPO + 104}`} stroke="#8A8FA0" strokeWidth={6} fill="none" />
    <Risca q={q} w={9} d={`M -250 ${CHAO + 2} Q -120 ${CHAO - 8} 10 ${CHAO + 3} T 256 ${CHAO}`} />
    {[-214, -196, 200, 222].map((g, i) => <path key={g} d={`M ${g} ${CHAO} q ${i % 2 ? 8 : -10} -26 ${i % 2 ? 16 : -14} -44`} stroke="#5E8F55" strokeWidth={8} fill="none" />)}
  </g>
)

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const tv = campos.tempoVira ?? 3.8, ta = campos.tempoAbre ?? 0.8
  const pan = P(tv, 0.75, suave) * 1920
  const abre = P(ta, 0.95, quica), haste = P(ta - 0.55, 0.75, suave)
  const alma = P(campos.tempoAlma, 0.9), alma2 = P(campos.tempoAlma2, 0.4)
  const f1 = P(campos.tempoFrase1, 0.35, quica), f2 = P(campos.tempoFrase2, 0.35, quica)
  // A alma sem descanso dá voltas curtas em torno do túmulo, sempre em movimento contínuo.
  const g = (T - (campos.tempoAlma2 ?? 4.6)) * 3.3
  const VW = 1300, VH = 731
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <filter id="tira-fundo-escuro" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  2.2 2.2 2.2 0 -1.45" /></filter>
      </svg>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 3840, height: 1080, transform: `translateX(${-pan}px)` }}>
        <Desenho>
          <Risca q={haste} w={13} cor="#5E8F55" d={`M 962 ${TOPO + 6} Q 946 ${TOPO - 60} 960 ${TOPO - 190}`} />
          <Tumulo x={960} />
        </Desenho>
        {campos.imagem && abre > 0 ? (
          <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 960 - 340, top: 390 - 265, width: 680, height: 531, filter: 'url(#tira-fundo-escuro)', transform: `scale(${Math.max(0.001, abre)}) rotate(${mix(-70, 0, abre) + Math.sin(T * 1.7) * 2.5}deg)`, transformOrigin: '50% 48%' }} />
        ) : null}
        <Desenho>
          <Alma x={1360} y={mix(900, 560, alma) + Math.sin(T * 1.8) * 12} s={1.5 * alma} o={alma} T={T} />
        </Desenho>
        <Texto x={1500} y={780} tam={118} o={f1} dy={(1 - f1) * 60}>{campos.frase1}</Texto>

        <Desenho><Tumulo x={2880} /></Desenho>
        {campos.video ? (
          <div style={{ position: 'absolute', left: 2880 - VW * 0.508, top: TOPO + 32 - VH, width: VW, height: VH, mixBlendMode: 'multiply', filter: 'brightness(1.04)', clipPath: 'inset(0% 31% 4% 33%)' }}>
            <Sequence from={Math.round(tv * fps)} layout="none">
              <Video src={staticFile(campos.video)} muted playbackRate={campos.velocidade ?? 2.2} trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
            </Sequence>
          </div>
        ) : null}
        <Desenho>
          {[0, 1, 2, 3, 4].map((i) => {
            const q = P(tv + 0.7 + i * 0.36, 1.1, (t) => t * t)
            if (q <= 0) return null
            return <path key={i} transform={`translate(${2880 + (rnd(i) - 0.5) * 250 + Math.sin(q * 7 + i) * 34} ${mix(430, CHAO - 6, q)}) rotate(${q * 260 + i * 60})`} d="M -20 0 Q -6 -20 20 -6 Q 10 16 -20 0 Z" fill="#5A0F24" stroke="#111" strokeWidth={3} opacity={solta(Math.min(1, q * 5))} />
          })}
          <Alma x={2880 + Math.sin(g) * 390} y={600 + Math.sin(g * 1.7) * 120} s={1.5 * alma2} o={alma2} T={T * 2.4} triste cor="#C9C4DA" />
        </Desenho>
        <Texto x={2880 + 560} y={860} tam={108} o={f2} dy={(1 - f2) * 60}>{campos.frase2}</Texto>
      </div>
    </Pagina>
  )
}
