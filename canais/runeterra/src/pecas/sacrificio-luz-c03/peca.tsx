import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, Desenho, num, OURO, pag, Pagina, Pt, quica, Risca, rnd, suave, Texto, txt, useCena } from '../nega-pergunta-c09/base'
import { APOIO, Centelha, imagem, noArco, Pena, Solto } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Luz dada até sumir',
  descricao: 'Um personagem manda a própria luz para outro, coberto de rabiscos escuros; os rabiscos se desfazem enquanto quem deu a luz vai ficando transparente, até virar penas e deixar só um contorno tracejado. Para sacrifício.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: imagem('Quem se sacrifica (recorte)'), nome: txt('Nome de quem se sacrifica'), tempoNome: num('Nome entra em (s)', 0.8), imagem2: imagem('Quem é salvo (recorte)'), nome2: txt('Nome de quem é salvo'), tempoNome2: num('Nome do salvo entra em (s)', 3),
    tempoLuz: num('A luz começa a sair em (s)', 1.4), tempoLimpa: num('A escuridão se desfaz em (s)', 2.2), tempoSome: num('Quem deu a luz desaparece em (s)', 4),
  },
}

const A: Pt = [540, 520], B: Pt = [1380, 520]
const rabisco = (s: number) => Array.from({ length: 13 }, (_, i) => { const x = (i / 12 - 0.5) * 400, h = Math.sqrt(Math.max(0, 215 * 215 - x * x)); return `${i ? 'L' : 'M'} ${B[0] + x + rnd(s + i) * 40 - 20} ${B[1] + (i % 2 ? 1 : -1) * h * (0.75 + rnd(s * 3 + i) * 0.35)}` }).join(' ')

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const tl = campos.tempoLuz ?? 1.4, tc = campos.tempoLimpa ?? 2.2, ts = campos.tempoSome ?? 4
  const limpa = P(tc, 1.4, suave), some = P(ts, 0.75, suave), da = P(tl, ts - tl, suave)
  const n1 = P(campos.tempoNome ?? 0.8, 0.35, quica), n2 = P(campos.tempoNome2 ?? 3, 0.35, quica), e1 = P(0, 0.45, quica), e2 = P(0.12, 0.45, quica)
  const vaza = T > tl && T < ts + 0.3
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho><circle cx={A[0]} cy={A[1]} r={215} fill="none" stroke="#8A8894" strokeWidth={8} strokeDasharray="26 22" transform={`rotate(${T * 8} ${A[0]} ${A[1]})`} opacity={P(ts + 0.25, 0.5)} /></Desenho>
      <Solto src={campos.imagem} x={A[0] + P(tl, 0.5, suave) * 40} y={A[1] - some * 70 + Math.sin(T * 2) * 6} w={500} esc={e1 * (1 + da * 0.04)} giro={P(tl, 0.5, suave) * 5} o={(1 - da * 0.45) * (1 - some)} filtro={`brightness(${(1 + da * 0.55).toFixed(2)})`} />
      <Solto src={campos.imagem2} x={B[0] - some * 60} y={B[1] + Math.sin(T * 2 + 1) * 6} w={500} esc={e2} giro={-some * 5 + Math.sin(T * 26) * 1.6 * (1 - limpa)} filtro={`brightness(${(0.38 + limpa * 0.62).toFixed(2)}) saturate(${(0.35 + limpa * 0.65).toFixed(2)})`} />
      <Desenho>
        {[2, 9, 17].map((s, i) => { const q = P(0.1 + i * 0.1, 0.45) * (1 - P(tc + i * 0.3, 0.8, suave)); return <Risca key={s} d={rabisco(s)} q={q} cor={APOIO} w={30 - i * 6} o={0.86} /> })}
        {vaza ? Array.from({ length: 18 }, (_, i) => { const d = T - tl - i * 0.07, c = d % 1.26; if (d < 0 || c >= 1) return null; const [x, y] = noArco([A[0] + 120, A[1] + (rnd(i) - 0.5) * 220], [B[0] - 60, B[1] + (rnd(i + 30) - 0.5) * 260], suave(c), 60 + rnd(i + 7) * 130); return <g key={i} transform={`translate(${x} ${y}) rotate(${T * 140 + i * 40}) scale(${(0.35 + rnd(i + 3) * 0.4) * Math.sin(c * Math.PI) * (1 - P(ts, 0.28))})`}><Centelha cor={i % 3 ? OURO : '#FFF3C4'} w={7} /></g> }) : null}
        {some > 0 ? Array.from({ length: 11 }, (_, i) => { const q = P(ts + i * 0.03, 1.15); return <g key={i} transform={`translate(${A[0] + (rnd(i) - 0.5) * (260 + q * 420)} ${A[1] + (rnd(i + 20) - 0.5) * 260 - q * (120 + rnd(i + 5) * 260)}) rotate(${rnd(i + 9) * 360 + q * 120}) scale(${0.55 + rnd(i + 2) * 0.5})`} opacity={Math.min(1, some * 3) * (1 - q * q)}><Pena cor={i % 3 ? '#C2304A' : OURO} /></g> }) : null}
      </Desenho>
      <Texto x={A[0]} y={850} tam={88} o={n1 * (1 - some)} dy={(1 - n1) * 50}>{campos.nome}</Texto>
      <Texto x={B[0]} y={850} tam={88} o={n2} dy={(1 - n2) * 50}>{campos.nome2}</Texto>
    </Pagina>
  )
}
