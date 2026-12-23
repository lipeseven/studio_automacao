import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Aviso com brinde',
  descricao: 'Uma carta se abre e só traz interrogações; o buraco da arte ao lado suga a carta inteira e o quadro ganha laço de presente. Para avisos que ninguém entende e que vêm com desastre junto.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte do desastre' },
    tempoCarta: num('Carta cai em (s)', 0.4), tempoAbre: num('Carta abre em (s)', 1.2), tempoDuvida: num('Mais interrogações em (s)', 2.4),
    tempoTreme: num('Carta treme em (s)', 4.2), tempoSuga: num('É sugada em (s)', 5.1), tempoLaco: num('Laço aparece em (s)', 5.9),
    etiqueta: { tipo: 'texto', rotulo: 'Etiqueta do presente', padrao: 'brinde' },
    buracoX: num('Buraco na arte: X (0 a 1)', 0.652), buracoY: num('Buraco na arte: Y (0 a 1)', 0.55),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.12),
    focoX: num('Foco X', 0.65), focoY: num('Foco Y', 0.55), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const L = 830, A = 320, W = 1000, H = 590

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.55 })
  const tc = campos.tempoCarta ?? 0.4, ta = campos.tempoAbre ?? 1.2, td = campos.tempoDuvida ?? 2.4, tt = campos.tempoTreme ?? 4.2, ts = campos.tempoSuga ?? 5.1, tl = campos.tempoLaco ?? 5.9
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const quadro = P(0, 0.6, Easing.out(Easing.poly(4)))
  const cai = P(tc, 0.6, Easing.out(Easing.bounce))
  const abre = P(ta, 0.3), carta = P(ta + 0.12, 0.45, peso)
  const treme = P(tt, 0.4) * (1 - P(ts, 0.2))
  const suga = P(ts, 0.72, Easing.in(Easing.cubic))
  const abalo = T > ts ? Math.exp(-(T - ts) * 2.6) : 0
  const bx = L + (campos.buracoX ?? 0.652) * W, by = A + (campos.buracoY ?? 0.55) * H
  // Espiral até o buraco.
  const ang = suga * 5.2, r = 1 - suga
  const dx = 415 - bx, dy = 690 - by
  const ex = bx + (dx * Math.cos(ang) - dy * Math.sin(ang) * 0.6) * r, ey = by + (dy * Math.cos(ang) + dx * Math.sin(ang) * 0.6) * r
  const fita = P(tl, 0.3), laco = P(tl + 0.2, 0.35, Easing.out(Easing.back(2)))
  const duvida = (x: number, y: number, t: number, giro: number, tam: number) => <text x={x} y={y} textAnchor="middle" fontSize={tam * P(t, 0.3, peso)} fontWeight={700} fill="#111" stroke="none" transform={`rotate(${giro + Math.sin(T * 3 + x) * 6} ${x} ${y - tam / 3})`} style={{ fontFamily: 'inherit' }}>?</text>

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translate(${Math.sin(T * 71) * 20 * abalo}px, ${(1 - quadro) * -960 + Math.cos(T * 59) * 14 * abalo + Math.sin(T * 1.7) * 6}px) rotate(${1.5 + Math.sin(T * 47) * 1.6 * abalo}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#111' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
            <g transform={`translate(${bx - L} ${by - A})`} fill="none" stroke="#BDF3FF" strokeWidth={6} strokeLinecap="round" opacity={P(tt, 0.5)}>
              {[0, 1, 2, 3].map((i) => {
                const q = 1 - ((T * 0.9 + i / 4) % 1)
                return <ellipse key={i} rx={250 * q} ry={165 * q} strokeDasharray={`${330 * q} ${200 * q}`} strokeDashoffset={-T * 700} opacity={Math.sin(q * Math.PI)} />
              })}
            </g>
          </svg>
          <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: T > ts + 0.7 ? Math.exp(-(T - ts - 0.7) * 9) * 0.8 : 0 }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} stroke={cor} strokeWidth={6} strokeLinejoin="round">
          {fita > 0 ? <><rect x={150} y={-6} width={62} height={(H + 12) * fita} fill="#F2AE2E" /><rect x={-6} y={64} width={(W + 12) * fita} height={62} fill="#F2AE2E" /></> : null}
          {laco > 0 ? (
            <g transform={`translate(181 95) scale(${laco}) rotate(${Math.sin(T * 6) * 3})`}>
              <path d="M -8 10 L -86 122 L -40 112 L -20 152 L 16 20 Z M 8 10 L 74 128 L 34 116 L 8 150 Z" fill="#E09A1A" />
              <path d="M 0 0 C -60 -100 -168 -82 -148 -4 C -138 60 -50 44 0 0 C 56 -104 166 -84 150 -6 C 138 58 52 46 0 0 Z" fill="#FFC93C" /><circle r={27} fill="#F2AE2E" />
            </g>
          ) : null}
        </svg>
        {campos.etiqueta ? <div style={{ position: 'absolute', left: 300, top: H - 150, padding: '10px 34px 14px', background: '#fff', border: `6px solid ${cor}`, fontSize: 92, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, laco * 2), transform: `translateY(${(1 - laco) * -190}px) rotate(${-7 + (1 - laco) * 30}deg)`, transformOrigin: '0 0' }}>{campos.etiqueta}</div> : null}
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {T > tc && suga < 1 ? (
          <g transform={`translate(${ex + Math.sin(T * 60) * 9 * treme} ${ey - (1 - cai) * 1000}) rotate(${-4 + ang * 70 + Math.sin(T * 43) * 5 * treme}) scale(${Math.max(0, r)})`} stroke={cor} strokeWidth={7} strokeLinejoin="round">
            <path d="M -240 -60 L 0 -230 L 240 -60 V 190 H -240 Z" fill="#CDBEF2" />
            {abre > 0 ? (
              <g transform={`translate(0 ${-carta * 190})`}>
                <path d="M -196 -70 H 196 V 170 H -196 Z" fill="#FFFDF3" opacity={Math.min(1, abre * 3)} />
                {duvida(0, 74, ta + 0.35, 0, 170)}{duvida(-118, 50, td, -16, 110)}{duvida(122, 62, td + 0.3, 14, 122)}
              </g>
            ) : null}
            <path d="M -240 -60 L -20 74 Q 0 86 20 74 L 240 -60 V 190 H -240 Z" fill="#E6DCFB" /><path d="M -240 190 L -46 58 M 240 190 L 46 58" fill="none" />
            <path d={`M -240 -60 L 0 ${interpolate(abre, [0, 1], [96, -230])} L 240 -60 Z`} fill="#B9A6E8" opacity={1 - P(ta + 0.2, 0.1)} />
          </g>
        ) : null}
      </svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
