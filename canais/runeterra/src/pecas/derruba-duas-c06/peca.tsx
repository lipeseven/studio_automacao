import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Brilho, C, cai, cam, Desenho, img, Midia, num, OURO, quica, ROXO, solta, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Derruba as duas e segue',
  descricao: 'Duas figuras aladas mergulham sobre o inimigo da tela cheia, são rebatidas e despencam; portões se fecham e tremem com as pancadas. Para um inimigo que supera todo mundo.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), pontoX: num('Onde rebatem, X (0 a 1)', 0.5), pontoY: num('Onde rebatem, Y (0 a 1)', 0.4), tempoAtaca: num('As duas atacam em (s)', 1.2), tempoSupera: num('São rebatidas em (s)', 2), tempoPortoes: num('Os portões fecham em (s)', 3.6) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const cx = (campos.pontoX ?? 0.5) * 1920, cy = (campos.pontoY ?? 0.4) * 1080
  const ta = campos.tempoAtaca ?? 1.2, ts = campos.tempoSupera ?? 2, tp = campos.tempoPortoes ?? 3.6
  const vem = P(ta, ts - ta, cai), k = T - ts, porta = P(tp - 0.25, 0.4, solta), kp = T - tp - 0.2
  const pancada = kp > 0 ? Math.exp(-((kp % 0.55) * 9)) * 30 : 0
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(ts, 26, 6) + Math.sin(T * 60) * pancada * 0.35}px, ${abalo(ts, 18, 6)}px) scale(1.04)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro="brightness(1.25)" />
        <Brilho x={cx} y={cy} r={520} o={k > 0 ? Math.exp(-k * 4) : 0} cor="255,70,30" />
        <Desenho>
          {[-1, 1].map((m) => {
            const x = k > 0 ? cx + m * (130 + 760 * (1 - Math.exp(-k * 2.2))) : cx + m * (130 + (1 - vem) * 1000), y = k > 0 ? cy - 330 * k + 900 * k * k : cy - (1 - vem) * 620
            const cor = m < 0 ? OURO : ROXO
            return vem > 0 && y < 1500 ? (
              <g key={m}>
                <path d={k > 0 ? `M ${x - m * 30} ${y} Q ${x - m * 160} ${y - 120} ${cx + m * 130} ${cy}` : `M ${x} ${y} L ${x + m * 330} ${y - 205}`} stroke={cor} strokeWidth={26} strokeLinecap="round" opacity={k > 0 ? Math.max(0, 0.6 - k * 0.6) : 0.65} fill="none" />
                <g transform={`translate(${x} ${y}) rotate(${k > 0 ? m * k * 420 : -m * 118}) translate(0 90)`}><Boneco x={0} y={0} s={0.95} asas={cor} abre={k > 0 ? 0.7 : 1 + 0.08 * Math.sin(T * 24)} pose="bracos" /></g>
              </g>
            ) : null
          })}
          {k > 0 && k < 0.6 ? Array.from({ length: 14 }, (_, i) => { const g = i * 0.449, r = 70 + (1 - Math.exp(-k * 8)) * 330; return <path key={i} d={`M ${cx + Math.cos(g) * r} ${cy + Math.sin(g) * r} l ${Math.cos(g) * 90} ${Math.sin(g) * 90}`} stroke={i % 2 ? '#FF5A2A' : '#FFE08A'} strokeWidth={17} strokeLinecap="round" opacity={1 - k / 0.6} /> }) : null}
        </Desenho>
      </AbsoluteFill>
      <Desenho>
        {[-1, 1].map((m) => (
          <g key={m} transform={`translate(${m < 0 ? porta * 560 - pancada - 10 : 1930 - porta * 560 + pancada} 0) scale(${-m} 1)`}>
            <g transform="translate(-780 0)">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * 156} y={-20} width={156} height={1120} fill={i % 2 ? '#5E4024' : '#6E4C2C'} stroke="#111" strokeWidth={8} />)}{[170, 540, 910].map((y) => <rect key={y} x={0} y={y - 34} width={780} height={68} fill="#3A3F4C" stroke="#111" strokeWidth={8} />)}{[170, 540, 910].map((y) => [80, 300, 520, 700].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={14} fill="#A9B0BF" stroke="#111" strokeWidth={5} />))}</g>
          </g>
        ))}
      </Desenho>
    </AbsoluteFill>
  )
}
