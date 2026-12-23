import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const daArte = (c: Record<string, any>, s: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + s]])) as CamposEnquadre

export const meta: MetaDaPeca = {
  nome: 'Plaquinha de cachorro',
  descricao: 'Cinemática grandiosa em tela cheia que ganha uma plaquinha de coleira em forma de osso e uma bola jogada na direção da criatura; no fim, ela sacode tudo para fora. Para apelidos que diminuem algo imenso.',
  motor: 'remotion',
  campos: {
    midia: { tipo: 'imagem', rotulo: 'Imagem ou vídeo (img/... ou vid/...)' }, videoInicio: num('Início no vídeo (s)', 0),
    tempoDespreza: num('A tela estremece em (s)', 1.5),
    linha1: { tipo: 'texto', rotulo: 'Plaquinha: linha 1', padrao: '' }, linha2: { tipo: 'texto', rotulo: 'Plaquinha: linha 2', padrao: '' }, tempoPlaca: num('A plaquinha cai em (s)', 3.9),
    imagem2: { tipo: 'imagem', rotulo: 'Foto da bola (recortada em círculo)' }, tempoBola: num('A bola é jogada em (s)', 4.6),
    tempoSacode: num('Sacode tudo para fora em (s)', 5.5),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    zoomDe2: num('Bola: zoom', 1.165), zoomAte2: num('Bola: zoom final', 1.165), focoX2: num('Bola: foco X', 0.38), focoY2: num('Bola: foco Y', 0.47), focoXAte2: num('Bola: foco X no fim', -1), focoYAte2: num('Bola: foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const D = 190

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const b = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.165, focoY: 0.47 })
  const td = campos.tempoDespreza ?? 1.5, tp = campos.tempoPlaca ?? 3.9, tb = campos.tempoBola ?? 4.6, ts = campos.tempoSacode ?? 5.5
  const ronco = T > td ? Math.sin(Math.min(1, (T - td) / 0.9) * Math.PI) : 0
  const raiva = T > ts ? Math.exp(-(T - ts) * 3.4) : 0
  const abalo = ronco * 7 + raiva * 24
  const cai = P(tp, 0.55, Easing.out(Easing.back(1.4)))
  const pendulo = T > tp ? Math.sin((T - tp) * 5.2) * 13 * Math.exp(-(T - tp) * 0.9) : 0
  const fora = Math.max(0, T - ts)
  const qb = Math.max(0, (T - tb) / 0.3)
  // Três quiques da esquerda para a direita, cada vez mais longe da câmera; ao sacudir, a bola volta voando.
  const k = Math.min(3, Math.floor(qb)), f = Math.min(1, qb - k)
  const bx = -120 + Math.min(3, qb) * 420 - fora * 1500, by = 930 - (k < 3 ? Math.sin(f * Math.PI) * (330 - k * 80) : 0) - Math.min(3, qb) * 40 - fora * 1100 + fora * fora * 1400
  const ehVideo = /^vid\//.test(campos.midia ?? '')

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${Math.sin(T * 67) * abalo}px, ${Math.cos(T * 53) * abalo * 0.7}px) scale(${1.05 + ronco * 0.03 + raiva * 0.04})` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
          {ehVideo ? <Video src={staticFile(campos.midia)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
            : <Img src={staticFile(campos.midia)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />}
        </div>
      </div>
      {T > tb && fora < 1.2 && campos.imagem2 ? (
        <div style={{ position: 'absolute', left: bx - D / 2, top: by - D / 2, width: D, height: D, transform: `scale(${1.25 - Math.min(3, qb) * 0.13}) rotate(${bx * 0.5}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden' }}><Img src={staticFile(campos.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} /></div>
          <div style={{ position: 'absolute', inset: -2, borderRadius: '50%', border: '5px solid #111' }} />
        </div>
      ) : null}
      {T > tp ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <g transform={`translate(${fora * 620} ${-fora * 520 + fora * fora * 2300}) rotate(${pendulo} 960 -260) translate(960 ${750 - (1 - cai) * 1150}) rotate(${fora * 130}) scale(0.88)`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
            {Array.from({ length: 15 }, (_, i) => <ellipse key={i} cy={-172 - i * 44} rx={i % 2 ? 9 : 19} ry={29} fill="none" stroke="#D9DEE8" strokeWidth={11} opacity={fora > 0 && i > 4 ? Math.max(0, 1 - fora * 6) : 1} />)}
            <circle cy={-136} r={30} fill="none" stroke="#D9DEE8" strokeWidth={14} />
            <path d="M -330 -112 H 330 C 344 -206 480 -190 462 -92 C 540 -60 540 60 462 92 C 480 190 344 206 330 112 H -330 C -344 206 -480 190 -462 92 C -540 60 -540 -60 -462 -92 C -480 -190 -344 -206 -330 -112 Z" fill="#FFC93C" />
            <path d="M -300 -84 H 250" stroke="#FFF1B8" strokeWidth={12} strokeLinecap="round" />
            <text textAnchor="middle" y={8} fontSize={112} fontWeight={700} fill="#111" stroke="none" style={{ fontFamily: 'inherit' }}>{campos.linha1}</text>
            <text textAnchor="middle" y={92} fontSize={84} fontWeight={700} fill="#111" stroke="none" style={{ fontFamily: 'inherit' }}>{campos.linha2}</text>
          </g>
        </svg>
      ) : null}
    </AbsoluteFill>
  )
}
