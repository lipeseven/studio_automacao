import React from 'react'
import { staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Quadro, Texto, cai, mix, num, pag, quica, rnd, suave, txt, useArte, useCena, type C, type Pt } from '../alinhamento-c08/base'
import { Alma } from '../porta-espiritos-c08/alma'

export const meta: MetaDaPeca = {
  nome: 'Almas desviadas e trancadas',
  descricao: 'Página branca: almas desenhadas sobem em fila rumo à luz, até uma lanterna sair de trás do quadro do vilão, entortar o caminho delas e trancar todas com um cadeado. O vídeo do quadro fica limpo.',
  motor: 'remotion',
  campos: {
    ...pag,
    video: { tipo: 'video', rotulo: 'Vídeo do vilão', padrao: '' },
    videoInicio: num('Início no vídeo (s)', 0),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.05), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5),
    rotulo: txt('Nome embaixo do quadro'), tempoRotulo: num('Nome entra em (s)', 3.4),
    tempoLanterna: num('Lanterna aparece em (s)', 3),
    tempoDesvia: num('Almas são desviadas em (s)', 5),
    tempoTranca: num('Lanterna tranca em (s)', 6.7),
  },
}

const N = 7
const LX = 700, LY = 690
const curva = (a: Pt, b: Pt, c: Pt, u: number): Pt => [0, 1].map((k) => (1 - u) * (1 - u) * a[k] + 2 * (1 - u) * u * b[k] + u * u * c[k]) as Pt

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const tt = campos.tempoTranca ?? 6.7
  const entra = P(0, 0.5, quica), lant = P(campos.tempoLanterna, 0.7, quica), n = P(campos.tempoRotulo, 0.35, quica)
  const desvia = P(campos.tempoDesvia, 0.9, suave), suga = P(tt - 0.45, 0.5, cai), fecha = P(tt, 0.22, cai)
  const luz = 1 - desvia * 0.85
  const lx = mix(1180, LX, lant) + abalo(tt + 0.2, 13), giro = Math.sin(T * 2.6) * 5 * (1 - fecha)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform="translate(470 270)" opacity={luz}>
          {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30 + T * 12})`} d={`M 0 -78 L ${rnd(i) * 6 - 3} ${-112 - rnd(i + 4) * 22}`} stroke="#111" strokeWidth={8} strokeLinecap="round" />)}
          <circle r={60} fill="#FFE9A8" stroke="#111" strokeWidth={8} />
        </g>
        <path d="M 60 980 Q 160 640 440 360" stroke="#9AA0B2" strokeWidth={8} strokeDasharray="4 30" strokeLinecap="round" fill="none" opacity={1 - desvia} />
        <path d={`M 60 980 Q 300 560 ${LX - 100} ${LY - 60}`} stroke="#2F9E77" strokeWidth={8} strokeDasharray="4 30" strokeLinecap="round" fill="none" opacity={desvia * (1 - fecha)} />

        {/* lanterna: o vidro atrás, as almas no meio, a armação na frente */}
        <g transform={`translate(${lx} ${LY}) rotate(${giro} 0 -190)`} opacity={Math.min(1, lant * 3)} strokeLinejoin="round" strokeLinecap="round">
          <path d="M -112 -96 L 112 -96 L 134 148 L -134 148 Z" fill="#BFF3DC" fillOpacity={0.75} stroke="#111" strokeWidth={9} />
        </g>
        {Array.from({ length: N }, (_, i) => {
          const u = (T * 0.17 + i / N) % 1
          const p1 = curva([60, 980], [160, 640], [440, 360], u), p2 = curva([60, 980], [300, 560], [LX - 60, LY], u)
          const dx = (i % 3 - 1) * 66, dy = (Math.floor(i / 3) - 1) * 66 + 30
          const x = mix(mix(p1[0], p2[0], desvia), lx + dx, suga), y = mix(mix(p1[1], p2[1], desvia), LY + dy, suga)
          const vis = Math.min(1, Math.sin(u * Math.PI) * 3)
          return <Alma key={i} x={x} y={y + Math.sin(T * 4 + i) * 6} s={mix(0.95, 0.6, suga)} o={mix(vis, 1, suga)} T={T} i={i} triste={T >= (campos.tempoDesvia ?? 5) + 0.3} cor={desvia > 0.5 ? '#A9E8CC' : '#CFE9FF'} />
        })}
        <g transform={`translate(${lx} ${LY}) rotate(${giro} 0 -190)`} opacity={Math.min(1, lant * 3)} strokeLinejoin="round" strokeLinecap="round">
          <path d="M -40 -96 L -46 148 M 42 -96 L 48 148" stroke="#111" strokeWidth={9} fill="none" />
          <path d="M -150 148 L 150 148 L 126 196 L -126 196 Z" fill="#2B3A3A" stroke="#111" strokeWidth={9} />
          <g transform={`translate(0 ${mix(-74, 0, fecha)}) rotate(${mix(-16, 0, fecha)} -120 -96)`}>
            <path d="M -134 -92 L -82 -168 L 82 -168 L 134 -92 Z" fill="#2B3A3A" stroke="#111" strokeWidth={9} />
            <path d="M -40 -170 Q 0 -246 42 -170" fill="none" stroke="#111" strokeWidth={13} />
          </g>
          {fecha > 0 ? (
            <g transform={`translate(0 ${mix(-160, 40, fecha)}) scale(${mix(1.5, 1, fecha)})`} opacity={fecha}>
              <path d="M -30 -20 L -30 -52 Q 0 -96 32 -52 L 32 -20" fill="none" stroke="#111" strokeWidth={16} />
              <path d="M -54 -20 L 54 -22 L 52 58 L -52 60 Z" fill="#F2B632" stroke="#111" strokeWidth={9} />
              <path d="M 0 6 L 0 34" stroke="#111" strokeWidth={14} />
            </g>
          ) : null}
        </g>
      </Desenho>
      <Quadro a={{ z: 1, origem: '50% 50%' }} x={960} y={190} w={860} h={600} transform={`translateX(${(1 - entra) * 1000}px)`} dentro={campos.video ? (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
          <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
        </div>
      ) : null} />
      <Texto x={1390} y={870} tam={80} o={n} dy={(1 - n) * 50}>{campos.rotulo}</Texto>
    </Pagina>
  )
}
