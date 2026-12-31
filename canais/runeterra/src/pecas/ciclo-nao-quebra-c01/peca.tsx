import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Ciclo que não quebra',
  descricao: 'O quadro do personagem arria de cansaço; ao lado, três palavras se ligam por setas à mão e fecham um ciclo. Uma quarta palavra bate no meio para rompê-lo, racha e cai, e o ciclo continua. Para problemas que se repetem sem solução.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoCansa: num('O quadro arria em (s; -1 = não)', 1.3), palavra1: txt('Palavra do alto'), tempo1: num('Palavra do alto entra em (s)', 2.9), palavra2: txt('Palavra da direita'), tempo2: num('Palavra da direita entra em (s)', 4.8), tempoCiclo: num('A última seta fecha o ciclo em (s)', 5.9), palavra3: txt('Palavra da esquerda'), tempo3: num('Palavra da esquerda entra em (s)', 6.4), tentativa: txt('Palavra que tenta quebrar'), tempoTenta: num('Ela bate no meio em (s)', 7.2), tempoRacha: num('Ela racha e cai em (s)', 8.2), tamanho: num('Tamanho das palavras (px)', 68) },
}

const CX = 1400, CY = 560, R = 275
const arco = (g0: number, g1: number) => {
  let d = ''
  for (let i = 0; i <= 20; i++) { const g = ((g0 + ((g1 - g0) * i) / 20) * Math.PI) / 180, r = R + Math.sin(i * 0.9 + g0) * 4; d += `${i ? 'L' : 'M'} ${(CX + Math.cos(g) * r).toFixed(1)} ${(CY + Math.sin(g) * r).toFixed(1)} ` }
  return d
}
const ponta = (g: number) => { const r = (g * Math.PI) / 180; return `translate(${CX + Math.cos(r) * R} ${CY + Math.sin(r) * R}) rotate(${g + 90})` }

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const chega = P(0, 0.45, quica), cansa = P(campos.tempoCansa, 0.9, quica), tam = campos.tamanho ?? 68
  const tq = campos.tempoTenta ?? 7.2, tr = campos.tempoRacha ?? 8.2, tc = campos.tempoCiclo ?? 5.9
  const bate = P(tq, 0.3, cai), racha = P(tr, 0.12), queda = P(tr + 0.08, 0.8, cai)
  const treme = abalo(tq + 0.3, 13, 7)
  const setas = [{ de: -52, ate: 14, t: campos.tempo2 ?? 4.8 }, { de: 64, ate: 114, t: tc }, { de: 166, ate: 232, t: (campos.tempo3 ?? 6.4) + 0.2 }]
  const palavras = [{ t: campos.palavra1, q: campos.tempo1, x: CX, y: 262 }, { t: campos.palavra2, q: campos.tempo2, x: 1690, y: 728 }, { t: campos.palavra3, q: campos.tempo3, x: 1130, y: 728 }]
  const meia = (lado: number) => (
    <div style={{ position: 'absolute', left: CX - 400, top: CY - 80, width: 800, height: 160, clipPath: racha > 0 ? (lado < 0 ? 'polygon(-20% -50%, 52% -50%, 47% 40%, 53% 60%, 48% 150%, -20% 150%)' : 'polygon(52% -50%, 120% -50%, 120% 150%, 48% 150%, 53% 60%, 47% 40%)') : undefined, transform: `translate(${lado * (racha * 14 + queda * 60)}px, ${mix(700, 0, bate) + queda * 620}px) rotate(${lado * queda * 34}deg)`, opacity: 1 - Math.max(0, queda - 0.7) / 0.3, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: tam * 1.3, fontWeight: 700, lineHeight: 1.3, color: '#111', whiteSpace: 'pre' }}>{campos.tentativa}</div>
  )
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={120} y={160} w={740} h={780} origem="0% 100%" transform={`translate(${(1 - chega) * -1000}px, ${cansa * 34}px) rotate(${cansa * 4.5 + Math.sin(T * 1.8) * 0.4 * cansa}deg) scale(1, ${1 - cansa * 0.03})`} />
      <Desenho>
        {setas.map((s, i) => {
          const q = P(s.t, 0.5, suave), fecha = T > (campos.tempo3 ?? 6.4) + 0.7
          const pulso = fecha ? Math.max(0, Math.sin(T * 5 - i * 2.09)) : 0
          return q > 0 ? <g key={i} transform={`translate(${treme * (i - 1)} ${treme})`}>
            <Risca d={arco(s.de, s.ate)} q={q} w={14 + pulso * 11} />
            {q > 0.9 ? <g transform={ponta(s.ate)}><path d="M -34 -34 Q -12 -16 6 0 Q -14 14 -36 32" fill="none" stroke="#111" strokeWidth={14 + pulso * 11} strokeLinecap="round" strokeLinejoin="round" transform={`scale(${Math.min(1, (q - 0.9) * 10)})`} /></g> : null}
          </g> : null
        })}
      </Desenho>
      {palavras.map((p, i) => { const q = p.t ? P(p.q, 0.38, quica) : 0; return <Texto key={i} x={p.x} y={p.y} tam={tam} o={q * 1.5} esc={mix(0.6, 1, q)} dy={(1 - q) * 60}>{p.t}</Texto> })}
      {campos.tentativa && bate > 0 && queda < 1 ? (racha > 0 ? <>{meia(-1)}{meia(1)}</> : meia(0)) : null}
    </Pagina>
  )
}
