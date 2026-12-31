import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, num, OURO, pag, Pagina, Quadro, quica, rnd, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Briga que vira título',
  descricao: 'Dois quadros se trombam no meio da página; embaixo sobe uma folha onde o título se escreve palavra a palavra e, no verbo, o primeiro quadro salta por cima do segundo. Para rivalidade anunciada em título de obra.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Quem desafia'), ...cam('2', 'Quem é desafiado'),
    temposTromba: txt('Instantes das trombadas (s, separados por espaço)', '1.46 1.96'),
    tempoFolha: num('A folha sobe em (s)', 2.64),
    chamada: txt('Linha pequena da folha'),
    frase: txt('Título (palavras separadas por espaço)'), temposFrase: txt('Instante de cada palavra (s, separados por espaço)'),
    tempoSupera: num('Salta por cima em (s)', 6.1),
  },
}

const W = 720, H = 450, Y = 160

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const bate = String(campos.temposTromba ?? '1.46 1.96').split(/\s+/).filter(Boolean).map(Number)
  const palavras = String(campos.frase ?? '').split(/\s+/).filter(Boolean), tempos = String(campos.temposFrase ?? '').split(/\s+/).filter(Boolean).map(Number)
  const entra = P(0, 0.45, quica), folha = P(campos.tempoFolha ?? 2.64, 0.5, quica), sup = P(campos.tempoSupera ?? 6.1, 0.55, suave)
  const pousou = Math.max(0, T - (campos.tempoSupera ?? 6.1) - 0.5)
  const peso = pousou > 0 ? Math.exp(-pousou * 6) : 0
  // Toma distância, avança e bate; volta quicando.
  const inv = bate.reduce((s, t) => s - Math.sin(P(t - 0.42, 0.3, suave) * Math.PI) * 40 + (T < t ? P(t - 0.13, 0.13, cai) : Math.exp(-(T - t) * 7)) * 80, 0)
  const tremor = bate.reduce((s, t) => s + abalo(t, 9), 0)
  const cor = identidade.paleta.texto ?? '#111'
  const x1 = 190 - (1 - entra) * 1000 + inv + sup * 600, y1 = Y - Math.sin(sup * Math.PI) * 170 + sup * 20
  const x2 = 1010 + (1 - entra) * 1000 - inv + sup * 20
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem2} a={b} x={x2} y={Y} w={W} h={H} origem="50% 100%" filtro={`brightness(${1 - sup * 0.25})`} transform={`translateY(${tremor}px) rotate(${inv * 0.03 + sup * 4}deg) scale(1, ${1 - peso * 0.1})`} />
      <Quadro src={campos.imagem} a={a} x={x1} y={y1} w={W} h={H} origem="50% 100%" transform={`translateY(${-tremor}px) rotate(${-inv * 0.03 - sup * 4}deg) scale(${1 + sup * 0.04}, ${1 + sup * 0.04 - peso * 0.08})`} />
      <Desenho>
        {bate.map((t, k) => {
          const q = P(t, 0.4), o = T >= t ? 1 - q : 0
          return o > 0 ? <g key={k} transform={`translate(960 ${360 + k * 60})`} opacity={o} strokeLinecap="round">{Array.from({ length: 12 }, (_, i) => {
            const g = (i / 12) * Math.PI * 2 + rnd(i + k * 20) * 0.3, r0 = 60 + q * 150, r1 = r0 + 70 + rnd(i + 9) * 80
            return <g key={i}>{[{ c: '#111', w: 26 }, { c: OURO, w: 14 }].map((s) => <line key={s.w} x1={Math.cos(g) * r0} y1={Math.sin(g) * r0} x2={Math.cos(g) * r1} y2={Math.sin(g) * r1} stroke={s.c} strokeWidth={s.w} />)}</g>
          })}</g> : null
        })}
      </Desenho>
      {folha > 0 ? (
        <div style={{ position: 'absolute', left: 170, top: 690, width: 1580, height: 310, boxSizing: 'border-box', background: '#FFFDF4', border: `5px solid ${cor}`, borderRadius: 12, transform: `translateY(${(1 - folha) * 480}px) rotate(${(1 - folha) * 5 - 0.8}deg)` }}>
          <div style={{ marginTop: 26, textAlign: 'center', fontSize: 54, fontWeight: 700, lineHeight: 1.3, color: cor }}>{campos.chamada}</div>
          <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center', gap: 24, fontSize: 82, fontWeight: 700, lineHeight: 1.35, color: cor, whiteSpace: 'nowrap' }}>
            {palavras.map((p, i) => { const e = P(tempos[i] ?? 5 + i * 0.3, 0.28, quica); return <span key={i} style={{ display: 'inline-block', opacity: Math.min(1, e), transform: `translateY(${(1 - e) * 46}px)` }}>{p}</span> })}
          </div>
        </div>
      ) : null}
    </Pagina>
  )
}
