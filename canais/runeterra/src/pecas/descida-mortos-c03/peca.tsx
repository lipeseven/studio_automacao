import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Descida até os mortos',
  descricao: 'A câmera desce pela arte em tela cheia e encontra, em silhueta, cajados e escudos fincados no chão que tombam um grupo por vez; no fim a cor vai embora. Para massacres e perdas, sem mostrar corpos.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1.2), zoomAte: num('Zoom final', 1.1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    tempoDesce: num('A câmera desce em (s)', 0.8),
    tempoGrupo1: num('Os cajados tombam em (s)', 2),
    tempoGrupo2: num('Os escudos tombam em (s)', 2.8),
    tempoApaga: num('A cor vai embora em (s)', 3.2),
  },
}

const CAJADOS = [240, 610, 1130, 1560], ESCUDOS = [420, 860, 1360, 1760]

export function Peca({ campos, quadros, fps }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.1, focoY: 0 })
  const desce = p(campos.tempoDesce ?? 0.8, 1.1, Easing.inOut(Easing.cubic))
  const apaga = p(campos.tempoApaga ?? 3.2, 0.7)
  const tomba = (t: number, i: number) => {
    const ini = t + i * 0.09
    const c = p(ini, 0.42, Easing.in(Easing.quad)), q = Math.max(0, T - ini - 0.42)
    return (c - (q > 0 ? Math.abs(Math.sin(q * 15)) * 0.07 * Math.exp(-q * 8) : 0)) * (i % 2 ? 1 : -1)
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#05080c' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 1080, transform: `translateY(${-desce * 170}px) scale(1.02)`, transformOrigin: '50% 0%', filter: `grayscale(${apaga}) brightness(${1 - desce * 0.2 - apaga * 0.3})` }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 620, opacity: desce, background: 'linear-gradient(0deg, #05080c 32%, rgba(5,8,12,0))' }} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <g transform={`translate(0 ${(1 - desce) * 760})`}>
          <path d="M -20 930 Q 300 850 620 905 Q 960 860 1280 912 Q 1620 850 1940 925 L 1940 1300 L -20 1300 Z" fill="#141c26" />
          {CAJADOS.map((x, i) => (
            <g key={x} transform={`translate(${x} ${925 - (i % 2) * 12}) rotate(${(i % 2 ? 4 : -5) + tomba(campos.tempoGrupo1 ?? 2, i) * 82})`} stroke="#0A0E14" fill="#0A0E14">
              <path d="M 0 30 L 0 -300" strokeWidth={19} strokeLinecap="round" />
              <circle cy={-352} r={50} fill="none" strokeWidth={17} />
              {Array.from({ length: 8 }, (_, k) => <path key={k} d="M -11 -56 L 0 -92 L 11 -56 Z" transform={`translate(0 -352) rotate(${k * 45})`} stroke="none" />)}
              <circle cy={-352} r={17} stroke="none" fill="#F2B544" opacity={1 - Math.abs(p((campos.tempoGrupo1 ?? 2) + i * 0.09, 0.5))} />
            </g>
          ))}
          <path d="M -20 985 Q 420 925 900 978 Q 1400 920 1940 982 L 1940 1300 L -20 1300 Z" fill="#0A0F16" />
          {ESCUDOS.map((x, i) => (
            <g key={x} transform={`translate(${x} ${1000 - (i % 2) * 10}) rotate(${(i % 2 ? -4 : 3) + tomba(campos.tempoGrupo2 ?? 2.8, i) * 78})`}>
              <path d="M 62 20 L 74 -330 M 75 -372 L 58 -318 L 92 -317 Z" stroke="#020406" fill="#020406" strokeWidth={15} strokeLinecap="round" />
              <path d="M -88 -200 Q 0 -240 88 -200 L 82 -60 Q 60 10 0 40 Q -60 10 -82 -60 Z" fill="#020406" stroke="#3A4656" strokeWidth={5} />
              <circle cy={-108} r={33} fill="none" stroke="#3A4656" strokeWidth={6} />
            </g>
          ))}
        </g>
        {Array.from({ length: 22 }, (_, i) => {
          const k = (i * 0.618) % 1
          return <circle key={i} cx={(k * 1920 + Math.sin(T * 0.9 + i) * 50) % 1920} cy={1100 - ((T * (45 + k * 70) + k * 1150 + i * 30) % 1150)} r={3 + k * 5} fill={i % 3 ? '#9FB0C0' : '#F2B544'} opacity={desce * 0.6 * (i % 3 ? 1 : 1 - apaga)} />
        })}
      </svg>
    </AbsoluteFill>
  )
}
