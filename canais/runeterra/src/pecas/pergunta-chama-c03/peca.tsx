import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, contorno, Desenho, num, quica, rnd, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { numeros, partes } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Pergunta que queima',
  descricao: 'Citação em até três linhas sobre arte em tela cheia: a personagem brilha na primeira, brasas sobem e as bordas queimam na segunda, e na última tudo se apaga e sobra a pergunta. As palavras escolhidas ficam vermelhas na fala. Para perguntas amargas.',
  motor: 'remotion',
  campos: {
    ...cam(), palavra: txt('Palavra antes da citação'), tempoPalavra: num('Palavra entra em (s)', 3), tempoTarja: num('A tarja da citação sobe em (s)', 4.8),
    linhas: txt('Linhas da citação (até 3, separadas por |; *palavra* fica vermelha na fala)'), temposLinhas: txt('Cada linha entra em (s, separados por espaço)'), temposDestaque: txt('Instante de cada palavra vermelha (s, separados por espaço)'),
    tempoBrilha: num('Ela brilha em (s)', 5.5), tempoQueima: num('Tudo queima em (s)', 7), tempoApaga: num('Tudo se apaga em (s)', 8.4), luzX: num('Brilho, X na tela (0 a 1)', 0.5), luzY: num('Brilho, Y na tela (0 a 1)', 0.5),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tq = campos.tempoQueima ?? 7, tt = campos.tempoTarja ?? 4.8
  const brilha = P(campos.tempoBrilha ?? 5.5, 0.4), queima = P(tq, 0.8, suave), apaga = P(campos.tempoApaga ?? 8.4, 0.7, suave), tarja = P(tt, 0.45), w = P(campos.tempoPalavra ?? 3, 0.4, quica) * (1 - P(tt - 0.5, 0.75, suave))
  const ts = numeros(campos.temposLinhas), td = numeros(campos.temposDestaque), linhas = partes(campos.linhas).slice(0, 3)
  const ardor = queima * (1 - apaga)
  let k = 0
  return (
    <Tela src={campos.imagem} a={a} filtro={`brightness(${(1 + brilha * 0.12 - apaga * 0.72).toFixed(3)}) saturate(${(1 - apaga * 0.8).toFixed(3)})`}>
      <Brilho x={(campos.luzX ?? 0.5) * 1920} y={(campos.luzY ?? 0.5) * 1080} r={620 + Math.sin(T * 7) * 26} o={brilha * (1 - queima) * 0.5} cor="225,170,255" />
      <div style={{ position: 'absolute', inset: 0, opacity: ardor * (0.8 + Math.sin(T * 17) * 0.08 + Math.sin(T * 29) * 0.05), background: 'radial-gradient(ellipse 62% 62% at 50% 40%, rgba(255,120,20,0) 45%, rgba(255,120,20,0.6) 78%, rgba(170,30,5,0.95) 100%)' }} />
      <Desenho>{queima > 0 ? Array.from({ length: 46 }, (_, i) => { const q = ((T - tq) * (0.35 + rnd(i) * 0.4) + rnd(i + 50)) % 1; return <circle key={i} cx={rnd(i + 90) * 1920 + Math.sin(T * 3 + i) * 34} cy={1100 - q * 1200} r={(4 + rnd(i + 7) * 8) * (1 - q * 0.6)} fill={i % 3 ? '#FF9A2E' : '#FFE08A'} opacity={ardor * Math.sin(q * Math.PI)} /> }) : null}</Desenho>
      <Texto x={960} y={860} tam={150} claro o={w} dy={(1 - w) * 50}>{campos.palavra}</Texto>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 690, height: 390, background: 'rgba(8,6,16,0.84)', transform: `translateY(${(1 - tarja) * 400}px)` }} />
      {linhas.map((l, i) => {
        const e = P(ts[i] ?? tt + i, 0.35), ultima = i === linhas.length - 1
        return (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: 706 + i * 112, textAlign: 'center', fontSize: ultima ? 92 : 78, lineHeight: 1.3, fontWeight: 700, whiteSpace: 'pre', opacity: e * (ultima ? 1 : 1 - apaga * 0.5), transform: `translateY(${(1 - e) * 45}px)` }}>
            {l.split(' ').map((p, j, tudo) => { const alvo = p.startsWith('*'), aceso = alvo && T >= (td[k++] ?? Infinity); return <span key={j} style={{ color: aceso ? identidade.paleta.destaque ?? '#D62828' : '#fff', textShadow: aceso ? contorno(3).replace(/#111/g, '#fff') : contorno(4) }}>{p.replace(/\*/g, '')}{j < tudo.length - 1 ? ' ' : ''}</span> })}
          </div>
        )
      })}
    </Tela>
  )
}
