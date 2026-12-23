import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, C, Desenho, num, quica, Riscado, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Grito que vira silêncio',
  descricao: 'Ondas saem da boca da personagem e uma palavra enorme é gritada; outra é negada com risco à mão. Depois tudo emudece, a cor some e uma voz fraca chega do canto. Para gritos interrompidos.',
  motor: 'remotion',
  campos: { ...arte, tempoGrita: num('O grito começa em (s)', 1.04), palavra: txt('Palavra gritada'), tempoPalavra: num('Palavra gritada em (s)', 2.06), negada: txt('Palavra negada'), tempoNegada: num('Palavra negada em (s)', 3.24), tempoEscuta: num('Tudo silencia em (s)', 4.24), tempoVoz: num('A voz chega em (s)', 4.58), bocaX: num('Boca, X (0 a 1)', 0.49), bocaY: num('Boca, Y (0 a 1)', 0.18) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoGrita ?? 1.04, tj = campos.tempoPalavra ?? 2.06, tn = campos.tempoNegada ?? 3.24, ts = campos.tempoEscuta ?? 4.24, tv = campos.tempoVoz ?? 4.58
  const mudo = P(ts, 0.7, suave), grita = P(tg, 0.4) * (1 - mudo), jus = P(tj - 0.05, 0.35, quica), neg = P(tn - 0.05, 0.35, quica), bx = (campos.bocaX ?? 0.49) * 1920, by = (campos.bocaY ?? 0.18) * 1080
  return (
    <Tela src={campos.imagem} a={a} dx={abalo(tj, 18)} dy={Math.sin(T * 40) * 2.5 * grita} filtro={`grayscale(${mudo * 0.85}) brightness(${1 - mudo * 0.4})`}>
      <Desenho>
        {Array.from({ length: 7 }, (_, i) => { const t = T - tg - i * 0.42; return t > 0 && t < 1.3 ? <ellipse key={i} cx={bx} cy={by} rx={60 + t * 880} ry={40 + t * 560} fill="none" stroke="#BFEFFF" strokeWidth={22 * (1 - t / 1.3)} opacity={0.75 * (1 - t / 1.3) * (1 - mudo)} /> : null })}
      </Desenho>
      <div style={{ position: 'absolute', left: 960, top: 610, transform: `translate(-50%, -50%) translateY(${mudo * 60}px) scale(${0.3 + 0.7 * jus})`, opacity: Math.min(1, jus) * (1 - mudo), display: 'flex' }}>
        {[...String(campos.palavra ?? '')].map((l, i) => <div key={i} style={{ position: 'relative', width: 142, height: 270, transform: `translate(${(rnd(i + Math.floor(T * 20)) - 0.5) * 9 * grita}px, ${(rnd(i + 9 + Math.floor(T * 20)) - 0.5) * 9 * grita}px)` }}><Texto x={71} y={135} tam={250} claro>{l}</Texto></div>)}
      </div>
      <Texto x={960} y={870} tam={150} claro o={Math.min(1, neg) * (1 - mudo)} dy={(1 - neg) * 90 + P(tn + 0.55, 0.5) * 34 + mudo * 60} giro={P(tn + 0.55, 0.5, quica) * 5}><Riscado q={P(tn + 0.18, 0.35)} semente={7}>{campos.negada}</Riscado></Texto>
      <Desenho>
        {Array.from({ length: 5 }, (_, i) => { const t = T - tv - i * 0.32; return t > 0 && t < 1.6 ? <path key={i} d={`M ${40 + t * 330} ${1080 - t * 60} Q ${90 + t * 340} ${930 - t * 170} ${-10 + t * 60} ${860 - t * 260}`} fill="none" stroke="#FFE2A0" strokeWidth={11 * (1 - t / 1.8)} strokeLinecap="round" opacity={0.95 * (1 - t / 1.6)} /> : null })}
      </Desenho>
    </Tela>
  )
}
