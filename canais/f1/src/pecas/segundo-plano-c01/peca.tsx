import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const r = (t: number, a: number, b: number, c = 0, d = 1) => interpolate(t, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const suave = (t: number, a: number, b: number) => { const x = r(t, a, b); return x * x * (3 - 2 * x) }
const freia = (t: number, a: number, d = 0.6) => 1 - Math.pow(1 - r(t, a, a + d), 4)
const bate = (t: number, a: number, d = 0.6) => { const x = r(t, a, a + d); return 1 - Math.pow(1 - x, 4) * Math.cos(x * Math.PI * 1.5) }
const borda = (n: number) => ({ textShadow: Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * n).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * n).toFixed(1)}px 0 #000`).join(',') + ',0 12px 26px rgba(0,0,0,.6)' })
const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string, padrao: string) => ({ tipo: 'texto' as const, rotulo, padrao })
const cam = (c: any, n = '') => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as any

export const meta: MetaDaPeca = {
  nome: 'Motor em segundo plano',
  descricao: 'O motor domina a tela até um chassi desenhado entrar na frente e empurrá-lo, literalmente, para o segundo plano desfocado; depois um cavalo espia e o escudo vazio despenca. Para prioridade errada seguida de piada do roteiro.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do motor' },
    zoomDe: num('Zoom inicial', 1.55), zoomAte: num('Zoom final', 1.55), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.2), focoXAte: num('Foco X final', -1), focoYAte: num('Foco Y final', -1),
    temposEnquadre: txt('Câmera: instantes', '0.9 4.26'), pontosEnquadre: txt('Câmera: pontos', '1.68,0.5,0.22; 1.02,0.5,0.1'),
    rotulo1: txt('Rótulo da frente', 'CHASSI'), tempoChassi: num('Chassi entra em (s)', 2.5), tempoRotulo1: num('Rótulo da frente em (s)', 3.62),
    rotulo2: txt('Rótulo do fundo', 'motor'), tempoFundo: num('Motor vai para o fundo em (s)', 4.26),
    golpe: txt('Golpe', 'PAGOU POR ISSO'), tempoGolpe: num('Golpe em (s)', 6.24),
    imagem2: { tipo: 'imagem', rotulo: 'Foto do cavalo' },
    zoomDe2: num('Cavalo: zoom inicial', 1.02), zoomAte2: num('Cavalo: zoom final', 1.12), focoX2: num('Cavalo: foco X', 0.4), focoY2: num('Cavalo: foco Y', 0.3), focoXAte2: num('Cavalo: foco X final', -1), focoYAte2: num('Cavalo: foco Y final', -1),
    tempoCavalo: num('Cavalo espia em (s)', 7.56), tempoEscudo: num('Escudo em (s)', 8.52), tempoCrise: num('Escudo pende em (s)', 10.18), frase: txt('Frase da piada', 'CRISE DE IDENTIDADE'),
  },
}
const P = Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao]))

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const frame = useCurrentFrame()
  const t = frame / fps
  const c: any = { ...P, ...campos }
  const { destaque: V, apoio: A } = identidade.paleta
  const q2 = Math.round(c.tempoCavalo * fps)
  const e1 = enquadre(cam(c), frame, q2, { zoomAte: 1.5, focoY: 0.2 })
  const e2 = enquadre(cam(c, '2'), frame, quadros, { zoomAte: 1.12, focoY: 0.3 }, q2)
  const chassi = bate(t, c.tempoChassi, 0.95)
  const fundo = suave(t, c.tempoFundo, c.tempoFundo + 0.9)
  const k = t - c.tempoGolpe
  const abalo = k > 0 ? Math.sin(k * 60) * 16 * Math.exp(-k * 8) : 0
  const espia = freia(t, c.tempoCavalo, 0.9)
  const kc = Math.max(0, t - c.tempoCrise)
  const pende = 34 * bate(t, c.tempoCrise, 0.5) + Math.sin(kc * 6) * 14 * Math.exp(-kc * 1.3) * r(kc, 0, 0.1)
  const est = (e: { z: number; origem: string }) => ({ width: '100%', height: '100%', objectFit: 'cover' as const, objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem })
  const rodas = t * 200 + chassi * 700
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: identidade.paleta.fundo }}>
      <AbsoluteFill style={{ transform: `translateY(${abalo}px) scale(1.03)`, filter: `blur(${fundo * 9}px) brightness(${1.08 - 0.5 * fundo})` }}><Img src={staticFile(c.imagem)} style={est(e1)} /></AbsoluteFill>
      <div style={{ position: 'absolute', left: 960, top: 130, fontSize: 84, fontWeight: 700, whiteSpace: 'nowrap', opacity: suave(t, c.tempoFundo + 0.45, c.tempoFundo + 0.9) * 0.9, transform: `translate(-50%,-50%) scale(${1.5 - 0.5 * fundo})`, ...borda(5) }}>{c.rotulo2}</div>
      <svg width={1920} height={760} viewBox="0 0 1920 760" style={{ position: 'absolute', top: 330, overflow: 'visible', transform: `translate(${(1 - chassi) * -2100}px, ${abalo}px) scale(${0.94 + 0.08 * fundo})`, transformOrigin: '50% 100%', filter: 'drop-shadow(0 24px 24px rgba(0,0,0,.6))' }}>
        <path d="M120 250 L330 236 L360 330 L640 300 C740 210 830 170 930 176 L1010 262 L1190 290 L1240 330 C1450 370 1640 430 1800 500 L1812 545 L1560 560 L1120 590 L420 590 L300 520 L150 470 Z" fill="#B3171B" stroke="#fff" strokeWidth={10} strokeLinejoin="round" />
        <path d="M110 180 H350 V250 H110 Z M960 262 C1010 190 1120 190 1180 286 M1000 300 L1190 330 M640 470 C800 430 980 440 1100 500" fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M415 345 Q560 326 742 332 Q750 420 738 520 Q560 530 420 520 Q408 430 415 345 Z" fill="#14161C" stroke={A} strokeWidth={9} strokeDasharray="30 18" />
        {[[330, 545, 145], [1430, 555, 135]].map(([x, y, rr]) => <g key={x} transform={`translate(${x} ${y}) rotate(${rodas})`}><circle r={rr} fill="#0b0c0f" stroke="#fff" strokeWidth={8} /><circle r={rr * 0.55} fill="#2b2f39" />{[0, 72, 144, 216, 288].map((a) => <rect key={a} x={-9} y={-rr * 0.52} width={18} height={rr * 0.5} fill="#8a90a0" transform={`rotate(${a})`} />)}</g>)}
        <path d="M1640 590 H1860 V622 H1640 Z" fill="#B3171B" stroke="#fff" strokeWidth={8} />
      </svg>
      <div style={{ position: 'absolute', left: 1130, top: 600, transform: `translate(-50%,-50%) scale(${bate(t, c.tempoRotulo1, 0.5)})`, fontSize: 170, fontWeight: 700, whiteSpace: 'nowrap', opacity: 1 - suave(t, c.tempoGolpe - 0.2, c.tempoGolpe + 0.1), ...borda(11) }}>{c.rotulo1}</div>
      <div style={{ position: 'absolute', left: 960, top: 560, transform: `translate(-50%,-50%) rotate(-4deg) scale(${bate(t, c.tempoGolpe, 0.5)})`, fontSize: 176, fontWeight: 700, color: V, whiteSpace: 'nowrap', ...borda(12) }}>{c.golpe}</div>

      <AbsoluteFill style={{ transform: `translateX(${(1 - espia) * -1960}px)`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `rotate(${Math.sin(t * 1.9) * 1.4}deg) translateX(${Math.sin(t * 1.3) * 16}px) scale(1.09)` }}><Img src={staticFile(c.imagem2)} style={est(e2)} /></AbsoluteFill>
        <div style={{ position: 'absolute', left: 1330, top: 130, width: 400, height: 500, transform: `translateY(${(1 - bate(t, c.tempoEscudo, 0.6)) * -760}px) rotate(${pende}deg)`, transformOrigin: '42px 42px' }}>
          <svg width={400} height={500} viewBox="0 0 400 500" style={{ overflow: 'visible', filter: 'drop-shadow(0 18px 20px rgba(0,0,0,.5))' }}>
            <path d="M20 20 H380 V260 C380 390 280 450 200 490 C120 450 20 390 20 260 Z" fill="#F7D21E" stroke="#14161C" strokeWidth={14} strokeLinejoin="round" />
            <path d="M110 330 Q92 220 150 170 Q170 90 240 84 L262 118 Q322 160 306 216 L262 214 Q300 300 280 344 Q190 356 110 330 Z" fill="none" stroke="#14161C" strokeWidth={9} strokeDasharray="24 16" strokeLinejoin="round" />
            <circle cx={42} cy={42} r={14} fill="#8a90a0" stroke="#14161C" strokeWidth={5} />
          </svg>
          <div style={{ position: 'absolute', left: 200, top: 268, transform: 'translate(-50%,-50%)', fontSize: 170, fontWeight: 700, ...borda(9) }}>?</div>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', fontSize: 148, lineHeight: 1.1, fontWeight: 700, whiteSpace: 'nowrap', transform: `rotate(-1.5deg) scale(${bate(t, c.tempoCrise + 0.3, 0.55)})`, ...borda(10) }}>{c.frase}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
