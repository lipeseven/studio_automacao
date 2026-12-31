import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Suga a vida',
  descricao: 'Arte em tela cheia: fios de luz saem das bordas e correm para um ponto da arte enquanto a cor vai embora de fora para dentro. No fim, entra o nome de quem recebe tudo. Para quem drena, rouba ou consome a vida dos outros.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.18), focoX: num('Foco X', 0.4), focoY: num('Foco Y', 0.45), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    alvoX: num('Ponto que suga, X (0 a 1)', 0.3), alvoY: num('Ponto que suga, Y (0 a 1)', 0.6),
    tempoAtrai: num('Os primeiros fios chegam em (s)', 0.6), tempoSuga: num('A cor começa a ir embora em (s)', 2.3), duracao: num('Quanto demora para drenar (s)', 1.6),
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' }, tempoNome: num('Nome entra em (s)', 0.3), nomeX: num('Nome: X (0 a 1)', 0.16), nomeY: num('Nome: Y (0 a 1)', 0.2),
    destino: { tipo: 'texto', rotulo: 'Quem recebe', padrao: '' }, tempoDestino: num('Quem recebe entra em (s)', 3.4),
    corVida: { tipo: 'cor', rotulo: 'Cor da vida', padrao: '#FFB37A' },
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 91.3 + 7.7) * 43758.5453; return x - Math.floor(x) }
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.18, focoY: 0.45 })
  const ax = (campos.alvoX ?? 0.3) * 1920, ay = (campos.alvoY ?? 0.6) * 1080
  const ta = campos.tempoAtrai ?? 0.6, ts = campos.tempoSuga ?? 2.3, dur = campos.duracao ?? 1.6
  const cor = campos.corVida ?? '#FFB37A'
  const drena = P(ts, dur, Easing.inOut(Easing.cubic))
  const raio = 2300 - 1950 * drena
  const mascara = `radial-gradient(circle at ${ax}px ${ay}px, transparent ${raio * 0.6}px, #000 ${raio}px)`
  const nome = P(campos.tempoNome ?? 0.3, 0.4), dest = P(campos.tempoDestino ?? 3.4, 0.5)
  const arte: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={arte} />
        {drena > 0 ? (
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: mascara, maskImage: mascara }}>
            <Img src={staticFile(campos.imagem)} style={{ ...arte, filter: 'grayscale(1) brightness(0.42)' }} />
          </div>
        ) : null}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible', mixBlendMode: 'screen' }} fill="none" strokeLinecap="round">
          {Array.from({ length: 26 }, (_, i) => {
            const cedo = i < 7 // os primeiros só atraem; os outros vêm quando ela suga
            const t0 = cedo ? ta + i * 0.16 : ts - 0.1 + rnd(i) * 0.5
            const vivo = P(t0, 0.6)
            if (vivo <= 0) return null
            const ang = (i / 26) * Math.PI * 2 * 3.0 + rnd(i + 9)
            const x0 = 960 + Math.cos(ang) * 1300, y0 = 540 + Math.sin(ang) * 800
            const mx = (x0 + ax) / 2 + Math.sin(T * 1.3 + i) * 90 + (rnd(i + 40) - 0.5) * 260, my = (y0 + ay) / 2 + Math.cos(T * 1.1 + i * 2) * 80
            const k = ((T - t0) * (0.55 + rnd(i + 70) * 0.35)) % 1
            const d = `M ${x0} ${y0} Q ${mx} ${my} ${ax} ${ay}`
            const B = (a: number, b: number, c: number) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c
            return (
              <g key={i} opacity={vivo}>
                <path d={d} stroke={cor} strokeWidth={cedo ? 5 : 8} opacity={0.28} />
                <path d={d} pathLength={1} stroke={cor} strokeWidth={cedo ? 10 : 15} strokeDasharray="0.16 2" strokeDashoffset={-(k * 1.16 - 0.16)} opacity={0.75} />
                <circle cx={B(x0, mx, ax)} cy={B(y0, my, ay)} r={cedo ? 9 : 13} fill="#fff" />
              </g>
            )
          })}
        </svg>
        <div style={{ position: 'absolute', left: ax - 330, top: ay - 330, width: 660, height: 660, mixBlendMode: 'screen', opacity: P(ta, 0.8) * (0.35 + 0.5 * drena) * (0.85 + 0.15 * Math.sin(T * 6)), transform: `scale(${0.7 + 0.4 * drena})`, background: `radial-gradient(circle, #fff 0%, ${cor} 16%, transparent 62%)` }} />
      </div>
      {campos.nome ? <div style={{ position: 'absolute', left: `${(campos.nomeX ?? 0.16) * 100}%`, top: `${(campos.nomeY ?? 0.2) * 100}%`, transform: `translate(-50%, -50%) translateX(${(1 - nome) * -120}px)`, opacity: nome, fontSize: 140, lineHeight: 1.25, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(8) }}>{campos.nome}</div> : null}
      {campos.destino ? <div style={{ position: 'absolute', left: 0, right: 0, top: 875, textAlign: 'center', transform: `translateY(${(1 - dest) * 90}px)`, opacity: dest, fontSize: 116, lineHeight: 1.25, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(7) }}>{campos.destino}</div> : null}
    </AbsoluteFill>
  )
}
