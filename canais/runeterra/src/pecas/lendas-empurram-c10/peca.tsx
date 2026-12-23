import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, rnd, suave, Texto, txt, useArte, useCena } from '../gente-montanha-c10/base'

export const meta: MetaDaPeca = {
  nome: 'Lendas que se empurram',
  descricao: 'Um painel largo é espremido por um segundo e depois por um terceiro; cada um ganha a cor e o clima de um lugar (neve, fumaça, pétalas) com o nome embaixo. Para a mesma pessoa contada de três jeitos.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Painel 1'), nome1: txt('Lugar 1', 'Freljord'), tempoClima1: num('A neve começa em (s)', 1.4), tempoNome1: num('Lugar 1 em (s)', 2.96), ...cam('2', 'Painel 2'), nome2: txt('Lugar 2', 'Zaun'), tempoPainel2: num('Painel 2 empurra em (s)', 3.64), tempoNome2: num('Lugar 2 em (s)', 5.54), ...cam('3', 'Painel 3'), nome3: txt('Lugar 3', 'Ionia'), tempoPainel3: num('Painel 3 empurra em (s)', 6.34), tempoNome3: num('Lugar 3 em (s)', 7.18) },
}

const H = 660
function Clima({ tipo, T, o, w }: { tipo: 0 | 1 | 2; T: number; o: number; w: number }) {
  const fundo = ['linear-gradient(180deg, rgba(120,190,255,0.42), rgba(220,240,255,0.3))', 'linear-gradient(0deg, rgba(90,220,60,0.5), rgba(40,120,60,0.22))', 'linear-gradient(180deg, rgba(255,150,200,0.38), rgba(255,220,180,0.2))'][tipo]
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, background: fundo }} />
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: tipo === 1 ? 16 : 34 }, (_, i) => {
          const t = (T * (0.12 + rnd(i) * 0.16) + rnd(i + 50)) % 1, x = rnd(i + 20) * w + Math.sin(T * 1.6 + i) * 34
          if (tipo === 0) return <circle key={i} cx={x} cy={-20 + t * (H + 40)} r={4 + rnd(i + 5) * 8} fill="#fff" />
          if (tipo === 1) return <circle key={i} cx={x} cy={H + 60 - t * (H + 160)} r={16 + rnd(i + 5) * 46} fill="#B8FF7A" opacity={0.3 * Math.sin(t * Math.PI)} />
          return <path key={i} d="M 0 -15 Q 15 -4 0 15 Q -13 -2 0 -15 Z" transform={`translate(${x + t * 120} ${-20 + t * (H + 40)}) rotate(${T * 90 + i * 47}) scale(${0.8 + rnd(i + 5) * 0.9})`} fill="#FFC0DC" />
        })}
      </svg>
    </div>
  )
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = [useArte(campos, frame, quadros), useArte(campos, frame, quadros, '2'), useArte(campos, frame, quadros, '3')]
  const t2 = campos.tempoPainel2 ?? 3.64, t3 = campos.tempoPainel3 ?? 6.34
  const e1 = P(0, 0.5, quica), q2 = P(t2, 0.5, quica), q3 = P(t3, 0.5, quica)
  const w1 = mix(mix(1680, 825, q2), 540, q3), w2 = mix(825, 540, q3), w3 = 540
  const x1 = 120, x2 = x1 + w1 + 30 + (1 - Math.min(1, q2)) * 130, x3 = x2 + w2 + 30 + (1 - Math.min(1, q3)) * 130
  const tremor = (t: number, k: number) => Math.sin(P(t + 0.1, 0.5) * Math.PI) * k
  const paineis = [
    { x: x1, w: w1, src: campos.imagem, clima: P(campos.tempoClima1, 1), nome: campos.nome1, n: P(campos.tempoNome1, 0.4, quica), giro: tremor(t2, -1.4) + tremor(t3, -1), dy: (1 - e1) * 950, on: true },
    { x: x2, w: w2, src: campos.imagem2, clima: P(t2 + 0.5, 1), nome: campos.nome2, n: P(campos.tempoNome2, 0.4, quica), giro: tremor(t3, -1.6), dy: 0, on: q2 > 0 },
    { x: x3, w: w3, src: campos.imagem3, clima: P(t3 + 0.25, 0.8), nome: campos.nome3, n: P(campos.tempoNome3, 0.4, quica), giro: 0, dy: 0, on: q3 > 0 },
  ]
  const onda = P(0.46, 0.9, suave)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {paineis.map((p, i) => p.on ? <React.Fragment key={i}>
        <Quadro src={p.src} a={a[i]} x={p.x} y={235} w={p.w} h={H} transform={`translateY(${p.dy}px) rotate(${p.giro}deg)`} dentro={<Clima tipo={i as 0 | 1 | 2} T={T} o={p.clima} w={p.w} />} />
        <Texto x={p.x + p.w / 2} y={968} tam={106} o={p.n} dy={(1 - p.n) * 90}>{p.nome}</Texto>
      </React.Fragment> : null)}
      <Desenho>{onda > 0 && onda < 1 ? [0, 1, 2].map((i) => <path key={i} d={`M ${1500 + i * 46} ${330 - i * 10} q 40 60 0 ${130 + i * 26}`} stroke="#fff" strokeWidth={13} fill="none" strokeLinecap="round" opacity={Math.sin(Math.min(1, Math.max(0, onda * 1.6 - i * 0.2)) * Math.PI)} />) : null}</Desenho>
    </Pagina>
  )
}
