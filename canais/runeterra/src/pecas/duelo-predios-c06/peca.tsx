import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cai, cam, Cidade, Desenho, img, Midia, num, OURO, ROXO, suave, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Duelo sobre a cidade',
  descricao: 'Dois rastros de luz se perseguem e se chocam no céu da arte; a cada choque um prédio tomba. Um grito congela tudo, as cores somem e só as ondas do som andam. Para batalhas que custam caro.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), tempoSobe: num('Os rastros sobem em (s)', 0.4), temposChoques: txt('Choques em (s, separados por espaço)', '2 2.6 3.1 3.7'), tempoGrito: num('O grito congela tudo em (s)', 4.8), gritoX: num('Grito, X (0 a 1)', 0.35) },
}

const TOMBAM = [3, 7, 1, 5, 9, 6]

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tg = campos.tempoGrito ?? 4.8, congela = P(tg, 0.35), t = T < tg ? T : tg + (1 - Math.exp(-(T - tg) * 6)) / 6 * 0.5 // a ação freia até parar
  const choques = String(campos.temposChoques ?? '').split(/\s+/).filter(Boolean).map(Number).filter((c) => c < tg)
  const sobe = P(campos.tempoSobe, 1, suave)
  const perto = choques.reduce((m, c) => Math.max(m, Math.exp(-Math.pow((t - c) * 5.5, 2))), 0)
  const pos = (m: number, u: number) => { const g = u * 2.7 + (m > 0 ? Math.PI : 0), junto = choques.reduce((v, c) => Math.max(v, Math.exp(-Math.pow((u - c) * 5.5, 2))), 0), r = 1 - junto * 0.9; return [960 + Math.cos(g) * 600 * r + Math.sin(u * 0.9) * 160, 330 + Math.sin(g * 1.35) * 190 * r + (1 - sobe) * 1000] }
  const rastro = (m: number) => Array.from({ length: 16 }, (_, i) => pos(m, Math.max(0, t - i * 0.028)))
  const abalo = choques.reduce((s, c) => (t > c && T < tg + 0.3 ? s + Math.sin((t - c) * 64) * 17 * Math.exp(-(t - c) * 7) : s), 0)
  const [mx, my] = pos(-1, t), [nx, ny] = pos(1, t), gx = (campos.gritoX ?? 0.35) * 1920
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo}px, ${abalo * 0.7}px) scale(1.04)`, filter: `grayscale(${congela}) brightness(${1 - congela * 0.32})` }}>
        <Midia src={campos.imagem} a={a} />
        <Desenho>
          {[-1, 1].map((m) => rastro(m).map(([x, y], i, l) => i ? <path key={`${m}${i}`} d={`M ${l[i - 1][0]} ${l[i - 1][1]} L ${x} ${y}`} stroke={m < 0 ? OURO : ROXO} strokeWidth={46 * (1 - i / 16)} strokeLinecap="round" opacity={0.85 * (1 - i / 18)} /> : null))}
          {[[mx, my], [nx, ny]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={27} fill="#fff" stroke={i ? ROXO : OURO} strokeWidth={13} />)}
          {choques.map((c) => { const k = t - c; return k > 0 && k < 0.5 ? <g key={c} opacity={1 - k / 0.5}>{Array.from({ length: 12 }, (_, i) => { const [x, y] = pos(-1, c), g = i * 0.524, r = 50 + (1 - Math.exp(-k * 9)) * 250; return <path key={i} d={`M ${x + Math.cos(g) * r} ${y + Math.sin(g) * r} l ${Math.cos(g) * 80} ${Math.sin(g) * 80}`} stroke="#FFF1C4" strokeWidth={15} strokeLinecap="round" /> })}</g> : null })}
          <Cidade queda={(i) => { const j = TOMBAM.indexOf(i); return j >= 0 && j < choques.length ? cai(Math.max(0, Math.min(1, (t - choques[j] - 0.12) / 0.9))) : 0 }} sobe={P(0, 0.6)} />
        </Desenho>
        <Brilho x={(mx + nx) / 2} y={(my + ny) / 2} r={420} o={perto * 0.9} />
      </AbsoluteFill>
      <Desenho>
        {T > tg ? [0, 1, 2].map((i) => { const k = (T - tg - i * 0.2) / 1; return k > 0 && k < 1 ? <ellipse key={i} cx={gx} cy={1000} rx={60 + k * 1300} ry={40 + k * 800} fill="none" stroke="#fff" strokeWidth={17 * (1 - k) + 3} opacity={1 - k} /> : null }) : null}
      </Desenho>
    </AbsoluteFill>
  )
}
