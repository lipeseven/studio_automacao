import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, mix, naTela, num, Pt, quica, rnd, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Ordens em raios',
  descricao: 'Citação sobre arte em tela cheia: cada ordem é um raio que sai da mão do personagem e bate na palavra, que fica vermelha na fala; a frase final se acumula embaixo, palavra a palavra. Para falas imponentes.',
  motor: 'remotion',
  campos: {
    ...cam(), proporcao: num('Largura ÷ altura da arte', 1.695), maoX: num('Mão X (0 a 1 da arte)', 0.285), maoY: num('Mão Y (0 a 1 da arte)', 0.55),
    ordem1: txt('Ordem 1'), ordem2: txt('Ordem 2'), ordem3: txt('Ordem 3'), temposOrdens: txt('Instantes das ordens (s)', '1.68 2.64 3.44'),
    frase: txt('Frase final'), temposFrase: txt('Instante de cada palavra da frase (s)', '4.48 5.02 5.18 5.82'),
  },
}

const LUGARES: [number, number, number][] = [[330, 250, 150], [1590, 270, 150], [960, 745, 170]]
const lista = (s: unknown) => String(s ?? '').trim().split(/\s+/).map(Number)

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [mx, my] = naTela(a, campos.proporcao ?? 1.695)(campos.maoX ?? 0.285, campos.maoY ?? 0.55)
  const ts = lista(campos.temposOrdens ?? '1.68 2.64 3.44'), tf = lista(campos.temposFrase ?? '4.48 5.02 5.18 5.82')
  const ordens = [campos.ordem1, campos.ordem2, campos.ordem3]
  const abalos = ts.reduce((s, t) => s + abalo(t, 18, 6), 0), clarao = ts.reduce((m, t) => Math.max(m, P(t, 0.05) * (1 - P(t + 0.05, 0.4))), 0)
  const raio = (ate: Pt, i: number) => {
    const muda = Math.floor(T * 18), n = 9
    return Array.from({ length: n + 1 }, (_, j) => { const k = j / n, d = j && j < n ? (rnd(j * 7 + i * 31 + muda) - 0.5) * 110 : 0; return `${j ? 'L' : 'M'} ${(mix(mx, ate[0], k) + d * 0.6).toFixed(0)} ${(mix(my, ate[1], k) + d).toFixed(0)}` }).join(' ')
  }
  return (
    <Tela src={campos.imagem} a={a} dx={abalos} dy={abalos * 0.5} filtro={`brightness(${0.82 + clarao * 0.5})`}>
      <Brilho x={mx} y={my} r={300 + Math.sin(T * 8) * 40 + clarao * 260} o={0.45 + Math.sin(T * 15) * 0.12 + clarao * 0.4} cor="110,150,255" />
      <Desenho>
        {ts.map((t, i) => { const o = P(t - 0.05, 0.05) * (1 - P(t + 0.16, 0.35)); return o > 0 && LUGARES[i] ? <g key={i} fill="none" opacity={o} strokeLinejoin="round" strokeLinecap="round"><path d={raio([LUGARES[i][0], LUGARES[i][1]], i)} stroke="#5B7BFF" strokeWidth={26} opacity={0.6} /><path d={raio([LUGARES[i][0], LUGARES[i][1]], i)} stroke="#fff" strokeWidth={10} /></g> : null })}
        {Array.from({ length: 22 }, (_, i) => { const k = (T * (0.12 + rnd(i) * 0.12) + rnd(i + 20)) % 1; return <circle key={i} cx={rnd(i + 5) * 1920 + Math.sin(T + i) * 30} cy={1100 - k * 1150} r={3 + rnd(i + 8) * 5} fill="#CFE0FF" opacity={Math.sin(k * Math.PI) * 0.8} /> })}
      </Desenho>
      {ordens.map((w, i) => {
        const [x, y, tam] = LUGARES[i], q = P(ts[i], 0.3, quica), v = P(ts[i], 0.12)
        return <Texto key={i} x={x} y={y} tam={tam} claro o={Math.min(1, q * 2)} esc={1.55 - q * 0.55} cor={`rgb(${mix(255, 235, v)}, ${mix(255, 45, v)}, ${mix(255, 45, v)})`}>{w}</Texto>
      })}
      <div style={{ position: 'absolute', left: 60, right: 60, top: 890, display: 'flex', justifyContent: 'center', gap: 28 }}>
        {String(campos.frase ?? '').split(/\s+/).filter(Boolean).map((w, i) => { const q = P(tf[i] ?? tf[tf.length - 1], 0.4, quica); return <div key={i} style={{ position: 'relative', width: 'max-content', height: 110 }}><span style={{ visibility: 'hidden', fontSize: 92, fontWeight: 700, whiteSpace: 'pre' }}>{w}</span><div style={{ position: 'absolute', left: '50%', top: 55 }}><Texto x={0} y={0} tam={92} claro o={q} dy={(1 - q) * 70}>{w}</Texto></div></div> })}
      </div>
    </Tela>
  )
}
