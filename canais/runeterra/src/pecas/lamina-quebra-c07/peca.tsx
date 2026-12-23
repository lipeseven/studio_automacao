import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Brilho, C, cai, Desenho, num, rnd, Tela, txt, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Lâminas que se quebram',
  descricao: 'Arte em tela cheia apagada que recebe um golpe por palavra: cada lâmina, uma diferente da outra, bate no mesmo ponto e se parte. Para o que nada consegue cortar.',
  motor: 'remotion',
  campos: { ...arte, temposGolpes: txt('Instantes dos golpes (s, separados por espaço)', '2.38 3.4 4.58 5.18'), tempoCor: num('A cor volta em (s)', 1.86), alvo1X: num('Alvo 1, X (0 a 1)', 0.2), alvo1Y: num('Alvo 1, Y (0 a 1)', 0.3), alvo2X: num('Alvo 2, X (0 a 1)', 0.78), alvo2Y: num('Alvo 2, Y (0 a 1)', 0.4) },
}

// Quatro lâminas: faca, machado, espada larga e serra; cabo e ponta separados.
const ARMAS = [
  { cabo: 'M -20 0 L 20 0 L 24 -120 L 4 -100 L -24 -126 Z', ponta: 'M -24 -126 L 4 -100 L 24 -120 L 18 -240 L -8 -290 Z' },
  { cabo: 'M -13 0 L 13 0 L 12 -190 L 2 -170 L -12 -196 Z', ponta: 'M -12 -196 L 2 -170 L 12 -190 L 16 -230 Q 130 -210 140 -330 Q 60 -300 14 -330 L -14 -330 Q -60 -300 -140 -330 Q -130 -210 -12 -230 Z' },
  { cabo: 'M -34 0 L 34 0 L 36 -170 L 10 -150 L -8 -184 L -36 -160 Z', ponta: 'M -36 -160 L -8 -184 L 10 -150 L 36 -170 L 34 -340 L 0 -400 L -34 -340 Z' },
  { cabo: 'M -40 0 L 40 0 L 40 -180 L 14 -160 L -14 -196 L -40 -176 Z', ponta: 'M -40 -176 L -14 -196 L 14 -160 L 40 -180 L 40 -400 L 56 -416 L -40 -400 L -58 -372 L -40 -350 L -58 -322 L -40 -300 L -58 -272 L -40 -250 L -58 -222 L -40 -200 Z' },
]
export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const ts = String(campos.temposGolpes ?? '').split(/\s+/).filter(Boolean).map(Number), cor = P(campos.tempoCor, 0.6)
  const alvo = (i: number) => (i % 2 ? [(campos.alvo2X ?? 0.78) * 1920, (campos.alvo2Y ?? 0.4) * 1080] : [(campos.alvo1X ?? 0.2) * 1920, (campos.alvo1Y ?? 0.3) * 1080])
  return (
    <Tela src={campos.imagem} a={a} dx={ts.reduce((s, t) => s + abalo(t, 15), 0)} filtro={`grayscale(${1 - cor}) brightness(${0.6 + cor * 0.4 + ts.reduce((s, t) => s + (T > t ? Math.exp(-(T - t) * 6) * 0.35 : 0), 0)})`}>
      <Desenho>{Array.from({ length: 22 }, (_, i) => { const t = (T * (0.1 + rnd(i) * 0.12) + rnd(i + 3)) % 1; return <rect key={i} x={rnd(i + 8) * 1920 + Math.sin(T + i) * 40} y={t * 1160 - 40} width={7 + rnd(i) * 9} height={7 + rnd(i + 1) * 9} transform={`rotate(${T * 60 + i * 40} ${rnd(i + 8) * 1920} ${t * 1160})`} fill="#2C2630" opacity={0.65 * (1 - cor * 0.6)} /> })}</Desenho>
      {ts.map((t0, i) => {
        const [x, y] = alvo(i), k = i % 2 ? -1 : 1, desce = P(t0 - 0.34, 0.34, cai), t = T - t0, arma = ARMAS[i % 4], bat = desce < 1
        if (desce <= 0 || t > 1.8) return null
        return (
          <React.Fragment key={i}>
            <Brilho x={x} y={y} r={300} o={t > 0 ? Math.exp(-t * 5) : 0} cor={VIOLETA} />
            <Desenho>
              <g stroke="#111" strokeWidth={8} strokeLinejoin="round">
                <g transform={`translate(${x + k * (330 + Math.max(0, t) * 260)} ${y + 40 + (t > 0 ? -t * 260 + t * t * 900 : 0)}) rotate(${bat ? k * (60 - desce * 130) : k * (-70 + t * 320)}) scale(1.25)`}>
                  <path d={arma.cabo} fill="#CDD3DE" /><path d="M -15 0 L 15 0 L 13 110 L -13 110 Z" fill="#6B4A2C" /><path d="M -56 -8 L 56 -8 L 54 14 L -54 14 Z" fill="#8A8F9C" />
                  {bat ? <path d={arma.ponta} fill="#E9EDF4" /> : null}
                </g>
                {!bat ? <g transform={`translate(${x + k * (330 - t * 640)} ${y + 40 - t * 620 + t * t * 980}) rotate(${-k * 70}) rotate(${-k * t * 560} 0 -312) scale(1.25)`}><path d={arma.ponta} fill="#E9EDF4" /></g> : null}
              </g>
              {t > 0 && t < 0.35 ? Array.from({ length: 12 }, (_, j) => { const an = j * 0.524 + i, r = 50 + t * 900; return <path key={j} d={`M ${x + Math.cos(an) * r} ${y + Math.sin(an) * r} L ${x + Math.cos(an) * (r + 70)} ${y + Math.sin(an) * (r + 70)}`} stroke={j % 2 ? '#fff' : '#FFD75A'} strokeWidth={10 * (1 - t / 0.35)} strokeLinecap="round" /> }) : null}
            </Desenho>
          </React.Fragment>
        )
      })}
    </Tela>
  )
}
