import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { arte, Boneco, Brilho, C, Chama, cai, Corrente, Desenho, Espada, mix, num, quica, rnd, Tela, Texto, txt, useArte, useCena, VIOLETA } from '../nasce-depois-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Investida acorrentada',
  descricao: 'Um cavaleiro em silhueta investe pela tela, correntes em chamas saem da mão da personagem, o freiam no meio do golpe e ele tomba. Para defesas que acabam em morte.',
  motor: 'remotion',
  campos: { ...arte, nome: txt('Nome de quem ataca'), tempoNome: num('O nome entra em (s)', 0.38), tempoCorre: num('Ele investe em (s)', 0.8), tempoCorrentes: num('As correntes saem em (s)', 3.08), tempoFogo: num('O fogo sobe em (s)', 3.7), tempoCai: num('Ele tomba em (s)', 5.02), maoX: num('Mão, X (0 a 1)', 0.84), maoY: num('Mão, Y (0 a 1)', 0.4) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tr = campos.tempoCorre ?? 0.8, tk = campos.tempoCorrentes ?? 3.08, tq = campos.tempoCai ?? 5.02
  const chega = P(0.1, 0.5, quica), corre = P(tr, Math.max(0.5, tk - tr + 0.2), (t) => t * (0.5 + 0.5 * t)), prende = P(tk, 0.35), fogo = P(campos.tempoFogo, 0.7), tomba = P(tq, 0.5, cai), nome = P(campos.tempoNome, 0.4, quica) - P(tk - 0.4, 0.7)
  const x = mix(150, 640, corre) - prende * 70 + abalo(tk + 0.3, 14), passo = corre > 0 && prende < 0.5 ? Math.sin(T * 15) * 34 || 1 : 0
  const mx = (campos.maoX ?? 0.84) * 1920, my = (campos.maoY ?? 0.4) * 1080
  return (
    <Tela src={campos.imagem} a={a} dy={abalo(tk + 0.3, 9) + abalo(tq + 0.48, 14)}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(8,5,14,0.8) 0%, rgba(8,5,14,0) 38%)' }} />
      <Brilho x={mx} y={my} r={180 + P(tk - 0.6, 0.6) * 200 + Math.sin(T * 18) * 12} o={P(tk - 0.6, 0.5)} cor={VIOLETA} />
      <Desenho>
        <Boneco x={x - (1 - chega) * 420} y={1066} s={2.05} cor={tomba > 0.6 ? '#39303F' : '#0B0910'} passo={passo} giro={(corre > 0 ? 10 : 2) - prende * 16 - tomba * 72}>
          <path d="M -30 -150 L -32 -196 Q 0 -222 32 -196 L 30 -150 L 12 -160 L 12 -178 L -12 -178 L -12 -160 Z" fill="#7F8796" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <path d="M -14 -204 Q -44 -250 -60 -196" stroke="#E0A92E" strokeWidth={12} fill="none" strokeLinecap="round" />
          <g transform={`translate(46 -106) rotate(${40 - corre * 62 + prende * 20 + tomba * 90}) scale(0.42)`}><Espada cor="#E4E8F0" /></g>
        </Boneco>
        {tomba < 0.4 ? [[-150, 0], [-290, 1], [-60, 2]].map(([dy, i]) => <Corrente key={i} de={[mx, my]} ate={[x - 60 + i * 26, 1040 + dy]} q={P(tk + i * 0.09, 0.32)} arco={prende > 0.9 ? 8 : 60} cor="#7A35BF" s={1.15} />) : null}
        {fogo > 0 ? Array.from({ length: 7 }, (_, i) => <Chama key={i} x={x - 120 + i * 42} y={1066 - rnd(i) * 180 * (1 - tomba)} s={fogo * (0.7 + rnd(i + 3) * 0.7) * (1 - tomba * 0.35)} T={T} i={i} roxa />) : null}
        {tomba > 0.8 ? Array.from({ length: 16 }, (_, i) => { const t = (T - tq) * (0.5 + rnd(i) * 0.6); return <circle key={i} cx={x - 320 + rnd(i + 5) * 420 + Math.sin(t * 3 + i) * 20} cy={1040 - t * 260} r={5 + rnd(i) * 7} fill={i % 3 ? '#8E8899' : '#B678F0'} opacity={Math.max(0, 0.9 - t * 0.7)} /> }) : null}
      </Desenho>
      <Texto x={330} y={530} tam={110} claro o={nome} dy={(1 - Math.min(1, nome)) * 40}>{campos.nome}</Texto>
    </Tela>
  )
}
