import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Espera do sol',
  descricao: 'Página branca com uma faixa de arte no alto e, embaixo, um povo desenhado na colina que espera: o lugar vazio do sol fica tracejado, o sol desce e o preenche, e uma sombra enorme se ergue atrás. Para profecias e esperas.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    imagem: { tipo: 'imagem', rotulo: 'Arte da faixa', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    tempoPovo: num('Os guerreiros se erguem em (s)', 1),
    legenda: txt('Nome do povo'),
    tempoLegenda: num('Nome entra em (s)', 1.5),
    tempoCriancas: num('As crianças aparecem em (s)', 2),
    tempoEspera: num('O lugar vazio do sol se desenha em (s)', 2.5),
    tempoSol: num('O sol desce em (s)', 3.5),
    tempoAmeaca: num('A sombra se ergue em (s)', 5),
  },
}

const chao = (x: number) => 850 + Math.pow((x - 960) / 960, 2) * 110

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const apoio = identidade.paleta.apoio ?? '#1B1F4B'
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const leg = p(campos.tempoLegenda ?? 1.5, 0.4)
  const vazio = p(campos.tempoEspera ?? 2.5, 0.9, Easing.inOut(Easing.cubic))
  const sol = p(campos.tempoSol ?? 3.5, 0.9, Easing.bezier(0.16, 1, 0.3, 1))
  const am = p(campos.tempoAmeaca ?? 5, 0.9, Easing.out(Easing.back(1.1)))
  const brilho = (T * 0.32) % 1.6

  const boneco = (x: number, i: number, crianca: boolean) => {
    const e = p((crianca ? campos.tempoCriancas ?? 2 : campos.tempoPovo ?? 1) + (i % 4) * 0.12, 0.42, Easing.out(Easing.back(1.7)))
    if (e <= 0) return null
    const lado = x < 960 ? -1 : 1
    const k = crianca ? 0.72 : 1.15
    const pulo = crianca ? Math.abs(Math.sin(T * 5 + i * 1.3)) * 16 * sol * (1 - am) : 0
    const braco = crianca ? sol * (1 - am) : 0
    return (
      <g key={`${crianca}${i}`} transform={`translate(${x + lado * am * (crianca ? 46 : 14)} ${chao(x) + 8 - pulo}) scale(${k * Math.max(0.01, e)}) rotate(${lado * am * 9 + Math.sin(T * 1.8 + i) * 1.5})`}>
        <path d="M -26 0 Q -30 -78 0 -84 Q 30 -78 26 0 Z" fill={crianca ? '#E8A33D' : apoio} stroke={cor} strokeWidth={5} />
        <circle cx={0} cy={-108} r={27} fill="#F3CFA4" stroke={cor} strokeWidth={5} />
        <path d={`M -22 -58 L ${-46 - 4 * braco} ${-34 - 66 * braco} M 22 -58 L ${46 + 4 * braco} ${-34 - 66 * braco}`} stroke={cor} strokeWidth={7} strokeLinecap="round" />
        {crianca ? null : <path d="M 50 6 L 47 -186 M 47 -206 L 38 -180 L 57 -181 Z" stroke={cor} strokeWidth={6} fill={cor} strokeLinecap="round" />}
      </g>
    )
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', left: 330, top: 150, width: 1260, height: 256 }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#222' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
            <div style={{ position: 'absolute', top: -60, bottom: -60, left: -400 + brilho * 1500, width: 260, transform: 'rotate(14deg)', background: 'linear-gradient(90deg, rgba(255,205,110,0), rgba(255,215,130,0.5), rgba(255,205,110,0))' }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}` }} />
        </div>
      ) : null}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(0 ${(1 - am) * 720 + Math.sin(T * 2) * 8})`}>
          <path d="M 300 1080 Q 380 700 610 640 L 560 470 L 740 590 Q 960 540 1180 590 L 1360 470 L 1310 640 Q 1540 700 1620 1080 Z" fill={apoio} />
          <path d="M 690 720 L 800 760 L 700 775 Z M 1230 720 L 1120 760 L 1220 775 Z" fill="#fff" />
        </g>
        <circle cx={960} cy={650} r={112} fill="none" stroke={cor} strokeWidth={6} strokeDasharray="24 17" strokeDashoffset={-T * 14} opacity={vazio * (1 - sol)} transform={`rotate(${-90 + vazio * 90} 960 650)`} />
        <g transform={`translate(${960 + Math.sin(T * 38) * 5 * am} ${650 - (1 - sol) * 860}) rotate(${T * 9})`}>
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M -16 -122 Q ${i % 2 ? 6 : -5} ${-168 - Math.sin(T * 4 + i) * 9} 3 -182 Q 10 -150 17 -121 Z`} transform={`rotate(${i * 30 + (i % 3) * 2})`} fill="#F2A516" stroke={cor} strokeWidth={4} />)}
          <circle r={108} fill="#FFC93C" stroke={cor} strokeWidth={6} />
        </g>
        <path d={`M -20 1100 L -20 ${chao(-20)} Q 960 ${chao(960) - 105} 1940 ${chao(1940)} L 1940 1100 Z`} fill="#EADBC0" stroke={cor} strokeWidth={6} />
        {[190, 375, 1545, 1730].map((x, i) => boneco(x, i, false))}
        {[545, 690, 1230, 1375].map((x, i) => boneco(x, i, true))}
      </svg>
      {campos.legenda ? <div style={{ position: 'absolute', left: 330, width: 1260, top: 414, textAlign: 'center', fontSize: 72, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: leg * (1 - sol), transform: `translateY(${(1 - leg) * 40}px)` }}>{campos.legenda}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
