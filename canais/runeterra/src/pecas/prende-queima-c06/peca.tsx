import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Chama, Corrente, Desenho, Midia, num, quica, rnd, suave, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Prende e queima',
  descricao: 'Sobre arte ou cinemática em tela cheia, correntes roxas saem das bordas, cruzam o alvo e apertam; depois o fogo dourado sobe, a cor vai embora e o corpo solta cinza. Para a dupla que derruba um monstro.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), alvoX: num('Alvo, X (0 a 1)', 0.5), alvoY: num('Alvo, Y (0 a 1)', 0.55), tempoPrende: num('As correntes saem em (s)', 0.5), tempoAperta: num('As correntes apertam em (s)', 1.5), tempoQueima: num('O fogo sobe em (s)', 3.6), tempoCinza: num('O corpo vira cinza em (s)', 4.3) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const x = (campos.alvoX ?? 0.5) * 1920, y = (campos.alvoY ?? 0.55) * 1080
  const tp = campos.tempoPrende ?? 0.5, ta = campos.tempoAperta ?? 1.5, tq = campos.tempoQueima ?? 3.6, tz = campos.tempoCinza ?? 4.3
  const aperta = P(ta, 0.3, quica), fogo = P(tq, 0.7), cinza = P(tz, 1.2, suave), luta = Math.sin(T * 18) * 9 * P(tp, 0.5) * (1 - aperta * 0.5) * (1 - cinza)
  // Cada corrente atravessa o alvo de borda a borda, uma depois da outra.
  const LINHAS: [[number, number], [number, number]][] = [[[-60, 160], [1980, y * 2 - 160]], [[1980, 120], [-60, y * 2 - 120]], [[-60, y + 60], [1980, y - 40]], [[x - 420, 1140], [x + 380, -60]]]
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(ta, 18) + abalo(tq, 12)}px, ${abalo(ta, 9)}px) scale(1.04)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro={`grayscale(${cinza * 0.85}) brightness(${1.15 + fogo * 0.35 * (1 - cinza) - cinza * 0.35})`} />
        <AbsoluteFill style={{ opacity: P(tp, 0.8) * 0.6 * (1 - fogo), mixBlendMode: 'screen', background: `radial-gradient(circle at ${x}px ${y}px, rgba(155,77,224,0.65) 0%, rgba(110,40,190,0) 55%)` }} />
        <AbsoluteFill style={{ opacity: fogo * (0.8 + 0.1 * Math.sin(T * 13)), mixBlendMode: 'screen', background: 'linear-gradient(0deg, rgba(255,150,30,0.95) 0%, rgba(255,170,60,0.35) 55%, rgba(255,150,40,0) 100%)' }} />
        <Brilho x={x} y={y} r={520} o={fogo * 0.7 * (1 - cinza * 0.6)} />
        <Desenho>
          {LINHAS.map(([de, ate], i) => {
            const q = P(tp + i * 0.24, 0.5)
            return <g key={i} transform={`translate(${luta} ${luta * (i % 2 ? 1 : -1) * 0.7})`}>
              <Corrente de={de} ate={ate} q={q} arco={(i % 2 ? -1 : 1) * 60 * (1 - aperta)} />
              {q >= 1 ? [0.3, 0.7].map((t, j) => <Chama key={t} roxa T={T} i={i * 2 + j} x={de[0] + (ate[0] - de[0]) * t} y={de[1] + (ate[1] - de[1]) * t} s={(0.5 + aperta * 0.35) * P(tp + i * 0.24 + 0.5, 0.4)} />) : null}
            </g>
          })}
          {fogo > 0 ? Array.from({ length: 13 }, (_, i) => <Chama key={i} T={T} i={i} x={i * 160} y={1120 + (1 - P(tq + (i % 4) * 0.08, 0.6, quica)) * 560} s={2 + (i % 3) * 0.8 + (1 - Math.min(1, Math.abs(i * 160 - x) / 700)) * 1.4} />) : null}
          {cinza > 0 ? Array.from({ length: 40 }, (_, i) => {
            const k = (T - tz) - rnd(i) * 0.7
            return k > 0 ? <path key={i} d="M -14 6 L -2 -14 L 15 -2 L 6 13 Z" transform={`translate(${x + (rnd(i + 20) - 0.5) * 700 + Math.sin(k * 3 + i) * 40 + k * 90} ${y + (rnd(i + 50) - 0.3) * 460 - k * (150 + rnd(i + 5) * 190)}) rotate(${k * 160 + i * 40}) scale(${0.7 + rnd(i + 8) * 1.3})`} fill={i % 3 ? '#3A3436' : '#F07A14'} stroke="#111" strokeWidth={3} opacity={Math.min(1, k * 5)} /> : null
          }) : null}
        </Desenho>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
