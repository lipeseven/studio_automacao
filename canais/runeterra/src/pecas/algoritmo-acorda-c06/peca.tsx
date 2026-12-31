import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, Desenho, num, pag, Pagina, quica, rnd, suave, Texto, txt, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Escudo que acorda',
  descricao: 'Um tabuleiro com peças é virado no ar; do pé da página sobe um escudo que rebate setas, ganha a marca de quem o criou e, na palavra, a marca se abre num olho vermelho que olha em volta e encara o espectador. Para sistemas de proteção que ganham vontade própria.',
  motor: 'remotion',
  campos: {
    ...pag, tempoVira: num('O tabuleiro vira em (s)', 0.8), tempoEscudo: num('O escudo sobe em (s)', 1.5), legenda: txt('Legenda'), tempoLegenda: num('Legenda entra em (s)', 1.7),
    tempoSetas: num('As setas batem no escudo em (s)', 2.4), tempoMarca: num('A marca do criador aparece em (s)', 3.9), tempoOlho: num('O olho abre em (s)', 5),
    corEscudo: { tipo: 'cor', rotulo: 'Cor do escudo', padrao: '#6CC4EE' },
  },
}

const ESCUDO = 'M 0 -330 Q 140 -255 280 -262 Q 296 70 0 330 Q -296 70 -280 -262 Q -140 -255 0 -330 Z'
const Peao = ({ cor }: { cor: string }) => <g fill={cor} stroke="#111" strokeWidth={8} strokeLinejoin="round"><path d="M -48 0 Q -44 -34 -20 -48 L -14 -104 L 14 -104 L 20 -48 Q 44 -34 48 0 Z" /><circle cy={-130} r={35} /></g>

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(campos, quadros, fps)
  const tv = campos.tempoVira ?? 0.8, te = campos.tempoEscudo ?? 1.5, ts = campos.tempoSetas ?? 2.4, to = campos.tempoOlho ?? 5
  const chega = P(0, 0.45, quica), k = Math.max(0, T - tv), sobe = P(te, 0.6, quica), leg = P(campos.tempoLegenda ?? 1.7, 0.4, quica)
  const marca = P(campos.tempoMarca ?? 3.9, 0.35, quica), abre = P(to, 0.3, quica), acorda = P(to - 0.05, 0.6)
  const antes = P(tv - 0.25, 0.25) * (1 - P(tv, 0.12)) // antecipação: o tabuleiro abaixa antes de voar
  const batidas = [0, 1, 2, 3].map((i) => ts + i * 0.27)
  const tremor = batidas.reduce((s, t) => (T > t ? s + Math.exp(-(T - t) * 10) * Math.sin((T - t) * 50) * 12 : s), 0) + Math.sin(T * 55) * 7 * Math.sin(P(to - 0.35, 0.7) * Math.PI)
  const olhaX = -58 * P(to + 0.32, 0.18, suave) + 116 * P(to + 0.58, 0.2, suave) - 58 * P(to + 0.88, 0.14, suave)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {k < 1.1 ? (
          <>
            <g transform={`translate(960 ${690 + (1 - chega) * 700 + antes * 34 - 1150 * k + 2700 * k * k}) rotate(${k * 430})`}>
              <path d="M -500 0 L 500 -6 L 520 62 L -516 66 Z" fill="#8A5A2B" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
              {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M ${-490 + i * 123} 4 h 61 v 26 h -61 Z`} fill={i % 2 ? '#F1E3C2' : '#3B2A1C'} />)}
            </g>
            {[-380, -190, 0, 190, 380].map((x, i) => <g key={x} transform={`translate(${960 + x + (rnd(i + 3) - 0.5) * 1500 * k} ${686 + (1 - chega) * 700 + antes * 34 - (1250 + rnd(i) * 500) * k + 2500 * k * k}) rotate(${(rnd(i + 8) - 0.5) * 900 * k})`}><Peao cor={i % 2 ? '#2B2D3A' : '#F4F0E4'} /></g>)}
          </>
        ) : null}
        {sobe > 0 ? (
          <g transform={`translate(${960 + tremor} ${535 + (1 - sobe) * 950 + Math.sin(T * 2.2) * 8}) scale(${1 + acorda * 0.09 + Math.sin(T * 4) * 0.008})`}>
            {acorda > 0 ? Array.from({ length: 14 }, (_, i) => { const g = (i / 14) * Math.PI * 2, r = 390 + Math.sin(T * 8 + i * 2) * 14; return Math.sin(g) > 0.75 ? null : <path key={i} d={`M ${Math.cos(g) * r} ${Math.sin(g) * r} L ${Math.cos(g) * (r + 70 * acorda)} ${Math.sin(g) * (r + 70 * acorda)}`} stroke="#111" strokeWidth={12} strokeLinecap="round" opacity={acorda} /> }) : null}
            <path d={ESCUDO} fill={campos.corEscudo ?? '#6CC4EE'} stroke="#111" strokeWidth={13} strokeLinejoin="round" />
            <path d={ESCUDO} fill="#241B3D" opacity={acorda} />
            <path d={ESCUDO} transform="scale(0.86)" fill="none" stroke={acorda > 0.5 ? '#FF4457' : '#fff'} strokeWidth={9} opacity={0.85} />
            <g fill="none" stroke={acorda > 0.5 ? '#FF4457' : '#fff'} strokeWidth={8} strokeLinecap="round" strokeDasharray="26 14" strokeDashoffset={-T * 60}>
              <path d="M -205 -170 H -120 L -70 -110" /><path d="M 205 -170 H 120 L 70 -110" /><path d="M -170 60 H -110 L -60 120 V 180" /><path d="M 170 60 H 110 L 60 120 V 180" />
            </g>
            {marca > 0 && abre < 1 ? <g transform={`scale(${marca} ${marca * (1 - Math.min(1, abre))})`}><path d="M -104 -76 L 104 -76 L 0 104 Z M -48 -44 L 48 -44 L 0 40 Z" fillRule="evenodd" fill="#fff" stroke="#111" strokeWidth={9} strokeLinejoin="round" /></g> : null}
            {abre > 0 ? (
              <g transform={`scale(1.08 ${abre})`}>
                <path d="M -188 0 Q 0 -190 188 0 Q 0 190 -188 0 Z" fill="#fff" stroke="#111" strokeWidth={13} strokeLinejoin="round" />
                <circle cx={olhaX} r={66} fill="#E3172D" stroke="#111" strokeWidth={8} /><circle cx={olhaX} r={28} fill="#111" /><circle cx={olhaX - 20} cy={-22} r={12} fill="#fff" />
              </g>
            ) : null}
          </g>
        ) : null}
        {batidas.map((t, i) => {
          const m = i % 2 ? 1 : -1, d = T - t, y = 420 + i * 62
          if (d < -0.3 || d > 1.1) return null
          const x = 960 + m * (300 + (d < 0 ? -d * 3600 : d * 420)), Y = d < 0 ? y : y - 260 * d + 1500 * d * d
          return <g key={i} transform={`translate(${x} ${Y}) scale(${m} 1) rotate(${d < 0 ? 0 : d * 420})`} stroke="#111" strokeLinecap="round" strokeLinejoin="round"><path d="M 20 0 H 170" strokeWidth={13} /><path d="M 0 0 L 48 -26 L 48 26 Z" fill="#111" strokeWidth={6} /><path d="M 170 0 L 200 -22 M 150 0 L 180 -22 M 170 0 L 200 22 M 150 0 L 180 22" strokeWidth={8} /></g>
        })}
      </Desenho>
      <Texto x={960} y={985} tam={88} o={leg} dy={(1 - leg) * 80}>{campos.legenda}</Texto>
    </Pagina>
  )
}
