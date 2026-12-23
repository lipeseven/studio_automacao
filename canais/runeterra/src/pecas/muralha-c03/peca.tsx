import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Muralha de escudos',
  descricao: 'Arte em tela cheia: silhuetas com tochas invadem pelo pé da tela, a câmera acha a heroína e elas recuam; escudos sobem um a um e se travam numa muralha. Para defesas e linhas de frente.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1.4), zoomAte: num('Zoom final', 1.1), focoX: num('Foco X', 0.2), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    tempoAtaque: num('Os saqueadores invadem em (s)', 0.5),
    tempoRecuo: num('Os saqueadores recuam em (s)', 4),
    quantos: num('Quantos escudos', 12),
    tempoEscudos: num('Os escudos começam a subir em (s)', 5),
    tempoTrava: num('Os escudos travam em (s)', 6.5),
    palavra: txt('Palavra'), tempoPalavra: num('Palavra entra em (s)', 5.5),
  },
}

const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0.5 })
  const ta = campos.tempoAtaque ?? 0.5, tr = campos.tempoRecuo ?? 4, te = campos.tempoEscudos ?? 5, tt = campos.tempoTrava ?? 6.5
  const n = Math.max(1, Math.round(campos.quantos ?? 12))
  const trava = p(tt, 0.2, Easing.in(Easing.quad))
  const q = Math.max(0, T - tt - 0.2)
  const treme = q > 0 ? Math.sin(q * 58) * 13 * Math.exp(-q * 7) : 0
  const passo = 1920 / n
  const w = p(campos.tempoPalavra ?? 5.5, 0.35)

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translateY(${treme}px) scale(1.03)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}><Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem }} /></div>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <defs><radialGradient id="tocha-c03"><stop offset="0" stopColor="#FFE9A0" /><stop offset="0.35" stopColor="#FF9A2E" stopOpacity={0.6} /><stop offset="1" stopColor="#FF5A00" stopOpacity={0} /></radialGradient></defs>
          {Array.from({ length: 9 }, (_, i) => {
            const vem = p(ta + i * 0.13, 1.7, Easing.out(Easing.quad)), foge = p(tr + 0.35 + (8 - i) * 0.05, 1.1, Easing.in(Easing.quad))
            const x = -200 + vem * (1500 - i * 150) - foge * 1950
            const corre = vem < 1 || foge > 0 ? 1 : 0.25
            const y = 1070 + (i % 3) * 14 - Math.abs(Math.sin(T * 10 + i)) * 20 * corre
            const susto = p(tr, 0.2) * (1 - foge)
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${8 * corre * (1 - susto) - 13 * susto}) scale(1.35)`}>
                <circle cx={64} cy={-262} r={150} fill="url(#tocha-c03)" opacity={0.7 + 0.2 * Math.sin(T * 17 + i * 3)} />
                <path d="M -42 40 L -36 -120 Q 0 -160 38 -120 L 44 40 Z M 26 -118 L 58 -192 L 70 -186 L 44 -96 Z" fill="#070608" />
                <circle cy={-172} r={32} fill="#070608" />
                <path d="M 60 -168 L 65 -236" stroke="#070608" strokeWidth={11} strokeLinecap="round" />
                <path d={`M 48 -238 Q 50 -280 ${66 + Math.sin(T * 15 + i) * 9} -308 Q 86 -272 80 -238 Z`} fill="#FFC04A" />
              </g>
            )
          })}
          {Array.from({ length: n }, (_, i) => {
            // Sobem do meio para as pontas, com folga entre eles; ao travar, as folgas somem.
            const ordem = Math.abs(i - (n - 1) / 2)
            const e = p(te + ordem * (Math.max(0.3, tt - te - 0.45) / (n / 2)), 0.38, Easing.out(Easing.back(1.5)))
            if (e <= 0) return null
            const k = (passo / 160) * (0.84 + 0.22 * trava)
            const luz = Math.max(0, 1 - Math.abs(q * 2600 - i * passo) / 330) * (q > 0 ? 1 : 0)
            return (
              <g key={i} transform={`translate(${(i + 0.5) * passo} ${1090 + (1 - e) * 460 - trava * 22}) scale(${k})`}>
                <path d="M 58 0 L 62 -400 M 62 -448 L 46 -392 L 79 -392 Z" stroke="#111" fill="#D9DEE5" strokeWidth={10} strokeLinejoin="round" />
                <path d="M -80 30 L -80 -262 Q 0 -308 80 -262 L 80 30 Z" fill="#B5812F" stroke="#111" strokeWidth={8} />
                <path d="M -62 30 L -62 -248 Q 0 -284 62 -248 L 62 30 Z" fill="#7C2430" stroke="#111" strokeWidth={5} />
                {Array.from({ length: 8 }, (_, r) => <path key={r} d="M -9 -32 L 0 -60 L 9 -32 Z" transform={`translate(0 -140) rotate(${r * 45})`} fill="#F2B544" />)}
                <circle cy={-140} r={26} fill="#F2B544" stroke="#111" strokeWidth={5} />
                <path d="M -80 30 L -80 -262 Q 0 -308 80 -262 L 80 30 Z" fill="#FFF3C4" opacity={luz * 0.75} />
              </g>
            )
          })}
        </svg>
      </AbsoluteFill>
      {campos.palavra ? <div style={{ position: 'absolute', left: 110, top: 500, fontSize: 130, fontWeight: 700, lineHeight: 1.1, whiteSpace: 'nowrap', color: '#fff', textShadow: contorno(8), opacity: w, transform: `translateY(${(1 - w) * 70}px)` }}>{campos.palavra}</div> : null}
    </AbsoluteFill>
  )
}
