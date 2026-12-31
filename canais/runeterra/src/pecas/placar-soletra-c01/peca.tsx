import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const parte = (n: number, tempo: number) => ({
  [`valor${n}`]: { tipo: 'texto' as const, rotulo: `Número ${n}`, padrao: '' },
  [`nome${n}`]: { tipo: 'texto' as const, rotulo: `Nome do número ${n}`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Número ${n} salta em (s)`, padrao: tempo },
})

export const meta: MetaDaPeca = {
  nome: 'Número que salta do print',
  descricao: 'Print em tela cheia: a câmera entra num ponto, um círculo à mão o marca e cada número dele salta para fora, grande, com o nome embaixo. Para explicar o que um dado miúdo do print quer dizer.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Print' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.05 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    alvoX: { tipo: 'numero', rotulo: 'Ponto marcado, X no print (0 a 1)', padrao: 0.5 },
    alvoY: { tipo: 'numero', rotulo: 'Ponto marcado, Y no print (0 a 1)', padrao: 0.5 },
    tempoCirculo: { tipo: 'numero', rotulo: 'Círculo se desenha em (s)', padrao: 1 },
    ...parte(1, 1.6), ...parte(2, 2.4), ...parte(3, 3),
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #000`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.05, focoY: 0.5 })
  const [ox, oy] = origem.split(' ').map((v) => parseFloat(v) / 100)
  const ax = (campos.alvoX ?? 0.5) * 1920, ay = (campos.alvoY ?? 0.5) * 1080
  // Onde o ponto marcado está na tela agora: é de lá que os números saem.
  const telaX = ox * 1920 + (ax - ox * 1920) * z, telaY = oy * 1080 + (ay - oy * 1080) * z
  const c = P(campos.tempoCirculo ?? 1, 0.45, Easing.inOut(Easing.quad))
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {c > 0 ? <path d={`M ${ax - 48} ${ay - 22} C ${ax - 20} ${ay - 50} ${ax + 66} ${ay - 42} ${ax + 64} ${ay + 2} C ${ax + 60} ${ay + 44} ${ax - 62} ${ay + 46} ${ax - 66} ${ay + 4} C ${ax - 68} ${ay - 24} ${ax - 30} ${ay - 42} ${ax + 14} ${ay - 45}`} pathLength={1} strokeDasharray={`${c} 1.1`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" /> : null}
        </svg>
      </div>
      {[1, 2, 3].map((n) => {
        const t = campos[`tempo${n}`] ?? 0
        const p = P(t, 0.42, Easing.out(Easing.back(1.25)))
        if (T < t || !campos[`valor${n}`]) return null
        const x = 960 + (n - 2) * 560, y = 670
        const fica = Math.sin((T - t) * 2.4) * 7 * Math.min(1, p)
        return (
          <React.Fragment key={n}>
            {n > 1 ? <div style={{ position: 'absolute', left: x - 280, top: y, transform: 'translate(-50%, -50%)', fontSize: 230, fontWeight: 700, lineHeight: 1.2, color: '#fff', textShadow: contorno(11), opacity: Math.min(1, p) }}>/</div> : null}
            <div style={{ position: 'absolute', left: telaX + (x - telaX) * p, top: telaY + (y - telaY) * p + fica, transform: `translate(-50%, -50%) scale(${0.15 + 0.85 * p})`, fontSize: 320, fontWeight: 700, lineHeight: 1.2, color: '#fff', textShadow: contorno(14) }}>{campos[`valor${n}`]}</div>
            <div style={{ position: 'absolute', left: x, top: 925, transform: `translate(-50%, -50%) translateY(${(1 - p) * 60}px)`, fontSize: 88, fontWeight: 700, lineHeight: 1.3, color: '#fff', textShadow: contorno(7), whiteSpace: 'nowrap', opacity: Math.min(1, p) }}>{campos[`nome${n}`]}</div>
          </React.Fragment>
        )
      })}
    </AbsoluteFill>
  )
}
