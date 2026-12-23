import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.08), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.2), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Puxada pelos dois lados',
  descricao: 'O quadro da personagem fica preso por cordas a dois deveres, um sol desenhado à esquerda e um retrato em círculo à direita, e é puxado de um lado para o outro a cada palavra; no fim o poder do retrato transborda e se acalma. Para dilemas.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Quem está dividida', padrao: '' }, ...cam('', 'Quadro'),
    imagem2: { tipo: 'imagem', rotulo: 'Retrato da direita', padrao: '' }, ...cam('2', 'Retrato'),
    esquerda1: txt('Dever da esquerda'), tempoE1: num('Puxa para a esquerda em (s)', 1),
    direita1: txt('Dever da direita'), tempoD1: num('Puxa para a direita em (s)', 2),
    esquerda2: txt('Motivo da esquerda'), tempoE2: num('Motivo da esquerda entra em (s)', 3),
    direita2: txt('Motivo da direita'), tempoD2: num('Motivo da direita entra em (s)', 4),
    tempoPoder: num('O poder transborda em (s)', 5),
    tempoCalma: num('O poder se acalma em (s)', 6),
  },
}

const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]
const XE = 270, XD = 1650, YI = 420, W = 640, H = 720

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const a1 = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.2 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.05, focoY: 0.3 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const e1 = campos.tempoE1 ?? 1, d1 = campos.tempoD1 ?? 2, e2 = campos.tempoE2 ?? 3, d2 = campos.tempoD2 ?? 4
  const entra = p(0, 0.45, Easing.out(Easing.back(1.2)))
  const mola = Easing.out(Easing.back(2.2))
  const dx = -85 * p(e1 + 0.2, 0.5, mola) + 170 * p(d1 + 0.2, 0.55, mola) - 170 * p(e2, 0.55, mola) + 150 * p(d2, 0.6, mola)
  const pe = p(e1, 0.5, Easing.out(Easing.back(1.5))), pd = p(d1, 0.5, Easing.out(Easing.back(1.5)))
  const poder = p(campos.tempoPoder ?? 5, 0.5) * (1 - 0.8 * p(campos.tempoCalma ?? 6, 0.6, Easing.inOut(Easing.cubic)))
  const cx = 960 + dx
  const corda = (x0: number, x1: number, forca: number) => {
    const y = YI + 60, folga = 10 + 60 * (1 - forca), vib = Math.sin(T * 40) * 5 * forca
    return <><path d={`M ${x0} ${YI} Q ${(x0 + x1) / 2} ${y + folga + vib} ${x1} ${y}`} stroke={cor} strokeWidth={21} fill="none" strokeLinecap="round" /><path d={`M ${x0} ${YI} Q ${(x0 + x1) / 2} ${y + folga + vib} ${x1} ${y}`} stroke="#C99A5B" strokeWidth={11} strokeDasharray="17 7" fill="none" /></>
  }
  const rotulo = (t: string, ini: number, x: number, y: number, tam: number) => {
    const e = p(ini, 0.35)
    return t ? <div style={{ position: 'absolute', left: x - 260, width: 520, top: y, textAlign: 'center', fontSize: tam, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: e, transform: `translateY(${(1 - e) * 50}px)` }}>{t}</div> : null
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {pe > 0 ? <g opacity={Math.min(1, pe * 2)}>{corda(XE + 110 - (1 - pe) * 500, cx - W / 2 + 10, dx < 0 ? 1 : 0.25)}</g> : null}
        {pd > 0 ? <g opacity={Math.min(1, pd * 2)}>{corda(XD - 110 + (1 - pd) * 500, cx + W / 2 - 10, dx > 0 ? 1 : 0.25)}</g> : null}
        <g transform={`translate(${XE - (1 - pe) * 600} ${YI}) rotate(${T * 12})`}>
          {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M -18 -98 L ${i % 2 ? 4 : -3} -148 L 18 -98 Z`} transform={`rotate(${i * 36})`} fill="#F2A516" stroke={cor} strokeWidth={5} strokeLinejoin="round" />)}
          <circle r={96} fill="#FFC93C" stroke={cor} strokeWidth={7} />
        </g>
        {poder > 0 ? <g transform={`translate(${XD} ${YI})`}>{Array.from({ length: 14 }, (_, i) => { const r = 130 + poder * (70 + 45 * Math.sin(T * 11 + i * 2.3)); return <path key={i} d={`M -22 -118 Q ${Math.sin(T * 9 + i) * 18} ${-r} 3 ${-r - 32} Q 20 -140 22 -118 Z`} transform={`rotate(${i * 25.7 + T * 16})`} fill={i % 2 ? '#B9CEF5' : '#7E9FE0'} stroke={cor} strokeWidth={4} opacity={Math.min(1, poder * 3)} /> })}</g> : null}
      </svg>
      {campos.imagem2 ? (
        <div style={{ position: 'absolute', left: XD - 130 + (1 - pd) * 600, top: YI - 130, width: 260, height: 260, transform: `translate(${Math.sin(T * 45) * 7 * poder}px, ${Math.cos(T * 39) * 6 * poder}px)` }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#222' }}><Img src={staticFile(campos.imagem2)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a2.origem, transform: `scale(${a2.z})`, transformOrigin: a2.origem }} /></div>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '8px solid #111' }} />
        </div>
      ) : null}
      {campos.imagem ? (
        <div style={{ position: 'absolute', left: cx - W / 2, top: 190, width: W, height: H, transform: `translateY(${(1 - entra) * 1000}px) rotate(${dx * 0.045}deg)`, transformOrigin: '50% 100%' }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}><Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a1.origem, transform: `scale(${a1.z})`, transformOrigin: a1.origem }} /></div>
          <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
        </div>
      ) : null}
      {rotulo(campos.esquerda1, e1, XE, 610, 78)}
      {rotulo(campos.direita1, d1, XD, 610, 78)}
      {rotulo(campos.esquerda2, e2, XE, 740, 66)}
      {rotulo(campos.direita2, d2, XD, 740, 66)}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
