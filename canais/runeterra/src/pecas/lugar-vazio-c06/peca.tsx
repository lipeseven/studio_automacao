import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, contorno, Desenho, img, Midia, num, rnd, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Lugar vazio e frase gravada',
  descricao: 'Ao lado da personagem surge o contorno tracejado de alguém que deveria estar ali; ninguém vem, o contorno se desfaz e a frase é cravada letra por letra. Para mágoas e ausências.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), lugarX: num('Lugar vazio, X (0 a 1)', 0.82), tempoMagoa: num('A arte esfria em (s)', 1.7), tempoLugar: num('O contorno aparece em (s)', 4), tempoSome: num('O contorno se desfaz em (s)', 6), frase: txt('Frase cravada'), tempoFrase: num('A frase começa a ser cravada em (s)', 5.5), fraseX: num('Frase: X (0 a 1)', 0.35) },
}

const CORPO = ['M 0 -414 A 58 58 0 1 0 1 -414', 'M -62 -286 Q 0 -340 62 -286 L 84 0 L -84 0 Z', 'M 30 -232 C 60 -470 220 -600 420 -540 C 360 -490 390 -450 326 -430 C 346 -372 280 -352 250 -340 C 248 -280 170 -250 62 -214', 'M -30 -232 C -60 -470 -220 -600 -420 -540 C -360 -490 -390 -450 -326 -430 C -346 -372 -280 -352 -250 -340 C -248 -280 -170 -250 -62 -214']

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const frio = P(campos.tempoMagoa, 1.6), lugar = P(campos.tempoLugar, 0.6), some = P(campos.tempoSome, 1.3, cai), tf = campos.tempoFrase ?? 5.5
  const letras = [...String(campos.frase ?? '')], TAM = 118, bate = letras.map((l, i) => ({ l, t: tf + i * 0.055 }))
  const soco = bate.reduce((s, b) => { const k = T - b.t - 0.09; return b.l !== ' ' && k > 0 && k < 0.5 ? s + Math.sin(k * 80) * 3.4 * Math.exp(-k * 13) : s }, 0)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${soco}px, ${soco}px) scale(1.02)` }}>
        <Midia src={campos.imagem} a={a} filtro={`saturate(${1 - frio * 0.65}) brightness(${1 - frio * 0.28})`} />
        <Desenho>
          <g transform={`translate(${(campos.lugarX ?? 0.82) * 1920} 920) scale(1.18)`} fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeDasharray="30 26" strokeDashoffset={-T * 26}>
            {CORPO.map((d, i) => <path key={i} d={d} opacity={lugar * (1 - some) * (0.8 + 0.2 * Math.sin(T * 4))} transform={`translate(${(rnd(i) - 0.5) * 200 * some} ${some * (260 + i * 120)}) rotate(${(rnd(i + 7) - 0.5) * 50 * some})`} />)}
          </g>
        </Desenho>
        <div style={{ position: 'absolute', left: `${(campos.fraseX ?? 0.35) * 100}%`, top: 905, transform: 'translateX(-50%)', whiteSpace: 'pre', fontSize: TAM, lineHeight: 1.2, fontWeight: 700, color: '#fff', textShadow: contorno(8) }}>
          {bate.map((b, i) => { const q = P(b.t, 0.1, cai); return <span key={i} style={{ display: 'inline-block', opacity: q > 0 ? 1 : 0, transform: `translateY(${(1 - q) * -70}px) scale(${1 + (1 - q) * 1.1})` }}>{b.l}</span> })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
