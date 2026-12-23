import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { AZUL, Brilho, C, cai, cam, Desenho, mix, num, OURO, pag, Pagina, pousa, Quadro, quica, rnd, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Olho que julga e toma',
  descricao: 'Um olho celeste desce sobre o quadro, abre e joga um facho lá dentro; ao lado, riscos à mão contam as derrotas e um carimbo dá a sentença; então o olho mergulha na arte e a cobre de estrelas. Para julgamento seguido de posse.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), tempoOlha: num('O olho abre em (s)', 0.72), tempoDentro: num('O facho entra no quadro em (s)', 1.18), tempoRiscos: num('Os riscos começam em (s)', 2.1), riscos: num('Quantos riscos', 10), contagem: txt('O que os riscos contam'), tempoContagem: num('Texto dos riscos em (s)', 3.14),
    sentenca: txt('Sentença'), tempoSentenca: num('Sentença em (s)', 4.84), tempoToma: num('O olho mergulha e toma em (s)', 5.72), alvoX: num('Onde o olho mergulha, X no quadro (0 a 1)', 0.32), alvoY: num('Onde o olho mergulha, Y no quadro (0 a 1)', 0.28),
  },
}

const X = 570, Y = 385, W = 780, H = 560

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const to = campos.tempoOlha ?? 0.72, ts = campos.tempoSentenca ?? 4.84, tt = campos.tempoToma ?? 5.72, n = Math.max(1, Math.round(campos.riscos ?? 10))
  const chega = P(0, 0.45, quica), desce = P(0.1, 0.8, pousa), abre = P(to, 0.35, quica), facho = P(campos.tempoDentro ?? 1.18, 0.5) * (1 - P(ts - 0.1, 0.5)), cont = P(campos.tempoContagem ?? 3.14, 0.4, quica), sent = P(ts, 0.22, cai), mergulha = P(tt, 0.45, cai), toma = P(tt + 0.38, 0.75, suave), saem = P(tt, 0.85, suave)
  const pisca = Math.sin(T * 2.7) > 0.985 ? 0.15 : 1
  const vao = abre * mix(1, 0.42, P(ts - 0.1, 0.25)) * pisca + mergulha * 0.55
  const ax = X + (campos.alvoX ?? 0.32) * W, ay = Y + (campos.alvoY ?? 0.28) * H
  const ox = mix(960, ax, mergulha), oy = mix(mix(-200, 262, desce), ay, mergulha) + Math.sin(T * 1.8) * 7 * (1 - mergulha)
  const olhar = Math.sin(T * 1.1) * 10
  const tq = campos.tempoRiscos ?? 2.1
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} transform={`translate(${abalo(ts + 0.2, 8) + abalo(tt + 0.42, 16)}px, ${(1 - chega) * 800 - toma * 26 + Math.sin(T * 2) * 5 * toma}px)`} filtro={`saturate(${1 + toma * 0.8}) brightness(${1 - facho * 0.25 + toma * 0.15})`}
        dentro={<>
          {toma > 0 ? <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
            <circle cx={ax - X} cy={ay - Y} r={toma * 980} fill={AZUL} opacity={0.62} />
            {Array.from({ length: 46 }, (_, i) => { const x = rnd(i) * W, y = rnd(i + 60) * H, vis = Math.hypot(x - ax + X, y - ay + Y) < toma * 980; return vis ? <circle key={i} cx={x} cy={y} r={2 + rnd(i + 30) * 5} fill="#fff" opacity={0.45 + 0.45 * Math.sin(T * 5 + i)} /> : null })}
          </svg> : null}
          <Brilho x={ax - X} y={ay - Y} r={330} o={toma * (0.8 + 0.12 * Math.sin(T * 8))} />
        </>} />
      <Desenho>
        {facho > 0 ? <path d={`M ${ox - 34} ${oy + 20} L ${ox + 34} ${oy + 20} L ${ax + 190 + olhar * 2} ${Y + H - 8} L ${ax - 150 + olhar * 2} ${Y + H - 8} Z`} fill={OURO} opacity={0.4 * facho} /> : null}
        <g opacity={1 - saem} transform={`translate(${-saem * 420} 0)`}>
          {Array.from({ length: n }, (_, i) => {
            const g = Math.floor(i / 5), k = i % 5, x0 = 130 + g * 210, q = P(tq + i * (1.7 / n), 0.16)
            return k < 4 ? <Traco key={i} de={[x0 + k * 34, 540]} ate={[x0 + k * 34 + 5, 690]} q={q} s={i + 2} w={13} /> : <Traco key={i} de={[x0 - 28, 672]} ate={[x0 + 134, 556]} q={q} s={i + 2} w={13} />
          })}
        </g>
        {desce > 0 ? <g transform={`translate(${ox} ${oy}) scale(${mix(1, 0.42, mergulha)})`} opacity={1 - P(tt + 0.42, 0.18)} strokeLinejoin="round" strokeLinecap="round">
          <path d={`M -200 0 Q 0 ${-190 * vao - 6} 200 0 Q 0 ${190 * vao + 6} -200 0 Z`} fill={AZUL} stroke="#111" strokeWidth={11} />
          <g transform={`translate(${olhar} 0) scale(1 ${Math.min(1, vao * 1.15)})`}><circle r={66} fill={OURO} stroke="#111" strokeWidth={8} /><ellipse rx={mix(30, 13, P(ts - 0.1, 0.25))} ry={44} fill="#111" /><circle cx={-20} cy={-24} r={10} fill="#fff" /></g>
          {[-2, -1, 1, 2].map((k) => <path key={k} d={`M ${k * 62} ${-104 * vao + Math.abs(k) * 22 - 14} L ${k * 84} ${-150 * vao + Math.abs(k) * 26 - 26}`} stroke="#111" strokeWidth={10} />)}
        </g> : null}
      </Desenho>
      <Texto x={290} y={790} tam={88} o={cont * (1 - saem)} dx={-saem * 420} dy={(1 - cont) * 80}>{campos.contagem}</Texto>
      {sent > 0 ? <div style={{ position: 'absolute', left: 1640, top: 640, transform: `translate(-50%, -50%) translateX(${saem * 420}px) rotate(-9deg) scale(${2 - sent})`, opacity: sent * (1 - saem), fontSize: 108, fontWeight: 700, lineHeight: 1.1, color: '#111', border: '10px double #111', borderRadius: 16, padding: '10px 26px', whiteSpace: 'nowrap' }}>{campos.sentenca}</div> : null}
    </Pagina>
  )
}
