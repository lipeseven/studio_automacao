import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, num, pag, Pagina, Quadro, quica, rnd, suave, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Rivais na plateia',
  descricao: 'Um microfone de entrevista passa pela página; a arte dos veteranos vira palco e, embaixo, os rostos do outro grupo sobem como plateia, balançam bastões de luz e soltam corações. Para rivais que na verdade são fãs.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quem está no palco'),
    tempoMicrofone: num('O microfone entra em (s)', 0.3), tempoMicSai: num('O microfone sai em (s)', 1.6),
    plateia: { tipo: 'imagem', rotulo: 'Arte de onde saem os rostos' },
    proporcao: num('Arte da plateia: largura ÷ altura', 1.942), ampliacao: num('Arte da plateia: altura em px', 830),
    rostos: txt('Rostos na arte da plateia (x,y de 0 a 1, separados por ;)'),
    tempoPlateia: num('A plateia sobe em (s)', 2.16), tempoLuzes: num('Os bastões de luz sobem em (s)', 3.28), tempoAdmira: num('Corações em (s)', 5.3),
  },
}

const D = 210
const LUZES = ['#7CF3FF', '#FF8BE0', '#FFE27A']
const CORACAO = 'M 0 38 C -60 -4 -44 -46 -18 -42 C -6 -40 0 -28 1 -20 C 4 -32 14 -42 26 -40 C 50 -34 52 2 0 38 Z'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.1)
  const tp = campos.tempoPlateia ?? 2.16, tl = campos.tempoLuzes ?? 3.28, ta = campos.tempoAdmira ?? 5.3
  const rostos = String(campos.rostos ?? '').split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite))
  const Ih = campos.ampliacao ?? 830, Iw = Ih * (campos.proporcao ?? 1.942)
  const entra = P(0, 0.5, quica), mic = P(campos.tempoMicrofone ?? 0.3, 0.45, quica) - P(campos.tempoMicSai ?? 1.6, 0.5, suave)
  const passo = 1480 / Math.max(1, rostos.length - 1), prende = (v: number, min: number) => Math.min(0, Math.max(min, v))
  const pos = (i: number) => {
    const e = P(tp + i * 0.1, 0.45, quica), pula = T > ta ? Math.abs(Math.sin((T - ta) * 9 + i)) * 26 : 0
    return { x: 220 + i * passo, y: 915 + (1 - e) * 420 + Math.sin(T * 3.4 + i * 1.3) * 9 - pula, e }
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={230} y={140} w={1460} h={650} transform={`translateY(${(1 - entra) * -950}px) rotate(${Math.sin(T * 1.6) * 0.35}deg)`} dentro={[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: 180 + i * 440, top: -40, width: 240, height: 800, transformOrigin: '50% 0%', transform: `rotate(${Math.sin(T * 1.5 + i * 2) * 20}deg)`, clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)', background: 'linear-gradient(180deg, rgba(255,235,255,0.6), rgba(255,220,255,0) 90%)', mixBlendMode: 'screen', opacity: P(tl, 0.5) * 0.7 }} />)} />
      <Desenho>
        {rostos.map((_, i) => {
          const { x, y } = pos(i), l = P(tl + i * 0.07, 0.4, quica)
          return l > 0 ? (
            <g key={i} transform={`translate(${x + 78} ${y - 20}) rotate(${Math.sin(T * 5 + i * 0.5) * 22 + 10})`} strokeLinecap="round">
              <line y2={-170 * l} stroke="#111" strokeWidth={32} /><line y2={-170 * l} stroke={LUZES[i % 3]} strokeWidth={20} /><line y1={-20} y2={-160 * l} stroke="#fff" strokeWidth={6} />
            </g>
          ) : null
        })}
      </Desenho>
      {rostos.map(([u, v], i) => {
        const { x, y } = pos(i)
        return (
          <div key={i} style={{ position: 'absolute', left: x - D / 2, top: y - D / 2, width: D, height: D }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#111' }}>
              {campos.plateia ? <Img src={staticFile(campos.plateia)} style={{ position: 'absolute', width: Iw, height: Ih, maxWidth: 'none', left: prende(D / 2 - u * Iw, D - Iw), top: prende(D / 2 - v * Ih, D - Ih) }} /> : null}
            </div>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '9px solid #111' }} />
          </div>
        )
      })}
      <Desenho>
        {rostos.flatMap((_, i) => [0, 1, 2].map((k) => {
          const t = T - ta - k * 0.16 - rnd(i * 5 + k) * 0.12
          if (t <= 0) return null
          return <path key={`${i}-${k}`} d={CORACAO} transform={`translate(${pos(i).x + Math.sin(t * 6 + k) * 34 + (k - 1) * 30} ${790 - t * 380}) scale(${Math.min(1, t * 6) * (0.75 + rnd(i + k * 7) * 0.5)})`} fill={identidade.paleta.destaque ?? '#E3172D'} stroke="#fff" strokeWidth={7} strokeLinejoin="round" />
        }))}
        {mic > 0 ? (
          <g transform={`translate(960 ${1270 - mic * 520}) rotate(${-14 + Math.sin(T * 4) * 5})`} stroke="#111" strokeWidth={10} strokeLinejoin="round">
            <path d="M -40 20 L -26 420 L 26 420 L 40 20 Z" fill="#3A3F4D" /><path d="M -92 -60 Q -92 -170 0 -170 Q 92 -170 92 -60 Q 80 26 0 30 Q -80 26 -92 -60 Z" fill="#B9BECB" />
            <path d="M -88 -92 Q 0 -66 88 -92 M -88 -40 Q 0 -12 88 -40 M -40 -160 Q -56 -70 -34 24 M 40 -160 Q 56 -70 34 24" fill="none" strokeWidth={6} />
          </g>
        ) : null}
      </Desenho>
    </Pagina>
  )
}
