import React from 'react'
import { AbsoluteFill, Sequence, staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Risca, mix, num, pag, quica, suave, txt, useArte, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Janela de vídeo que cresce',
  descricao: 'Página branca: um vídeo roda num quadro com o nome embaixo e, na palavra, cresce até tomar a tela. Pode começar como lugar tracejado com uma interrogação à mão, que o vídeo preenche.',
  motor: 'remotion',
  campos: {
    ...pag,
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' },
    videoInicio: num('Início no vídeo (s)', 0),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.04),
    focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5),
    vazioAntes: { tipo: 'booleano', rotulo: 'Começa vazio e tracejado', padrao: false },
    tempoInterroga: num('Interrogação em (s)', 0.4),
    rotulo: txt('Nome embaixo do quadro'), tempoRotulo: num('Nome entra em (s)', 0.5),
    complemento: txt('Continuação do nome'), tempoComplemento: num('Continuação entra em (s)', 1.5),
    tempoCresce: num('Vídeo toma a tela em (s)', 3),
  },
}

const X = 340, Y = 165, W = 1240, H = 698

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const vazio = !!campos.vazioAntes
  const tc = campos.tempoCresce ?? 3
  const entra = P(0, 0.5, quica)
  const k = P(tc, vazio ? 0.7 : 0.55, suave)
  // Vazio: o vídeo nasce no centro do tracejado. Cheio: parte do próprio quadro.
  const de = vazio ? { x: X + W / 2, y: Y + H / 2, w: 0, h: 0 } : { x: X, y: Y, w: W, h: H }
  const r = { x: mix(de.x, 0, k), y: mix(de.y, 0, k), w: mix(de.w, 1920, k), h: mix(de.h, 1080, k) }
  const q = P(campos.tempoInterroga, 0.6, suave)
  const n1 = P(campos.tempoRotulo, 0.3, quica), n2 = P(campos.tempoComplemento, 0.35, quica)
  const filme = <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        {vazio ? (
          <Desenho>
            <rect x={X} y={Y} width={W} height={H} rx={14} fill="none" stroke="#111" strokeWidth={7} strokeDasharray="34 24" strokeDashoffset={-T * 46} />
            <g transform={`rotate(${Math.sin(T * 5) * 4} 960 520)`}>
              <Risca q={q} w={44} d="M 838 416 Q 846 282 968 284 Q 1098 292 1084 410 Q 1074 492 982 530 Q 950 556 956 634" />
              {q >= 1 ? <circle cx={958} cy={728} r={30} fill="#111" /> : null}
            </g>
          </Desenho>
        ) : null}
        {campos.rotulo ? (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 892, textAlign: 'center', whiteSpace: 'pre', fontSize: 88, fontWeight: 700, lineHeight: 1.25, color: '#111' }}>
            <span style={{ display: 'inline-block', opacity: Math.min(1, n1), transform: `translateY(${(1 - n1) * 50}px)` }}>{campos.rotulo}</span>
            {campos.complemento ? <span style={{ display: 'inline-block', whiteSpace: 'pre', opacity: Math.min(1, n2), transform: `translateX(${(1 - n2) * 90}px)` }}>{campos.complemento}</span> : null}
          </div>
        ) : null}
      </Pagina>
      {campos.video && (!vazio || T >= tc) ? (
        <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, transform: vazio ? undefined : `translateX(${(1 - entra) * 1700}px) rotate(${(1 - entra) * 5}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10 * (1 - k), background: '#111' }}>
            <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
              {vazio ? <Sequence from={Math.round(tc * fps)} layout="none">{filme}</Sequence> : filme}
            </div>
          </div>
          {k < 1 ? <div style={{ position: 'absolute', inset: 0, border: '4px solid #111', borderRadius: 10 * (1 - k), opacity: 1 - k }} /> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
