import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, Desenho, mix, num, OURO, rnd, solta, suave, useCena } from '../nega-pergunta-c09/base'
import { APOIO, Centelha, imagem, Pena, Solto } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Cruza o universo atrás de alguém',
  descricao: 'Espaço em tela cheia que corre para trás em camadas; o recorte de quem procura dispara deixando rastro de luz e segue penas soltas até a sombra translúcida de quem sumiu, que se afasta. Para buscas e perseguições no espaço.',
  motor: 'remotion',
  campos: { imagem: imagem('Quem procura (recorte)'), imagem2: imagem('Quem sumiu (recorte)'), tempoDispara: num('Dispara em (s)', 0.8), tempoSombra: num('A sombra de quem sumiu aparece em (s)', 1.6) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const td = campos.tempoDispara ?? 0.8, fim = quadros / fps
  const corre = T * 160 + Math.max(0, T - td) ** 1.6 * 900, veloz = P(td, 0.4)
  const x = mix(-250, 640, P(0, 0.75, solta)) + veloz * 130 + Math.sin(T * 3) * 14, y = 560 + Math.sin(T * 2.6) * 38
  const s = P(campos.tempoSombra ?? 1.6, 0.4), gx = 1480 + suave(Math.min(1, T / fim)) * 130
  const volta = (v: number, total: number) => ((v % total) + total) % total
  return (
    <AbsoluteFill style={{ background: identidade.paleta.apoio ?? APOIO, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -300 - corre * 0.05, top: -300, width: 2900, height: 1700, background: 'radial-gradient(ellipse at 30% 40%, rgba(122,79,208,0.55), rgba(122,79,208,0) 45%), radial-gradient(ellipse at 75% 65%, rgba(214,84,160,0.4), rgba(214,84,160,0) 42%)' }} />
      <Desenho>
        {Array.from({ length: 90 }, (_, i) => { const f = 0.15 + rnd(i) * 0.85, px = volta(rnd(i + 200) * 2200 - corre * f, 2200) - 140, py = rnd(i + 400) * 1080, c = veloz * f * 170; return <path key={i} d={`M ${px} ${py} h ${c + 0.1}`} stroke={i % 7 ? '#fff' : '#FFD9F2'} strokeWidth={2 + f * 6} strokeLinecap="round" opacity={0.35 + f * 0.6} /> })}
        <g transform={`translate(${volta(1700 - corre * 0.35, 2800) - 300} 250)`} stroke="#111" strokeWidth={8}><circle r={105} fill="#E88AB8" /><path d="M -170 40 Q 0 100 170 -40" fill="none" stroke="#111" strokeWidth={32} strokeLinecap="round" /><path d="M -170 40 Q 0 100 170 -40" fill="none" stroke={OURO} strokeWidth={18} strokeLinecap="round" /></g>
        {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${x - 40} ${y + (k - 1.5) * 34} Q ${x - 420} ${y + (k - 1.5) * 60 + Math.sin(T * 5 + k) * 30} ${x - 1100} ${y + (k - 1.5) * 26 + 90}`} fill="none" stroke={['#fff', OURO, '#E88AB8', '#B79BF5'][k]} strokeWidth={16} strokeLinecap="round" opacity={0.35 + veloz * 0.45} />)}
        {Array.from({ length: 6 }, (_, i) => <g key={i} transform={`translate(${mix(x + 260, gx - 120, volta(i / 6 - T * 0.12, 1))} ${540 + Math.sin(T * 2.2 + i * 1.9) * 95}) rotate(${T * 70 + i * 60}) scale(${0.7 + rnd(i) * 0.4})`} opacity={Math.sin(volta(i / 6 - T * 0.12, 1) * Math.PI)}><Pena cor={i % 3 ? '#C2304A' : OURO} /></g>)}
        <g transform={`translate(${gx} ${330 + Math.sin(T * 4) * 10}) scale(${0.7 + Math.sin(T * 7) * 0.12})`} opacity={s}><Centelha borda={OURO} w={4} /></g>
      </Desenho>
      <Brilho x={x} y={y} r={330} o={0.35 + veloz * 0.25} cor="240,150,210" />
      <Solto src={campos.imagem2} x={gx} y={540 + Math.sin(T * 2.2) * 20} w={400} o={s * (0.34 + Math.sin(T * 9) * 0.07)} filtro="brightness(1.6) saturate(0.3)" />
      <Solto src={campos.imagem} x={x} y={y} w={470} giro={-4 + veloz * 11 + Math.sin(T * 3) * 2} />
    </AbsoluteFill>
  )
}
