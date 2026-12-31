import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, num, pag, Pagina, quica, Quadro, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Fuga pelo mar',
  descricao: 'Um pai treme sob a faixa de arte, duas meninas pulam no barco e os três atravessam o mar desenhado enquanto a arte encolhe para trás e uma terra nova se ergue. Para fugas e travessias.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Arte de quem fica para trás', padrao: '' }, ...cam(), tempoMeninas: num('As meninas pulam no barco em (s)', 0.8), tempoFoge: num('O barco parte em (s)', 1.7), tempoTerra: num('A terra nova se ergue em (s)', 3), lugar: txt('Nome da terra'), tempoLugar: num('Nome da terra entra em (s)', 3.8) },
}

const onda = (y: number, t: number, alt: number) => {
  let d = `M -80 1120 L -80 ${y}`
  for (let x = -80; x <= 2000; x += 40) d += ` L ${x} ${(y + Math.sin(x / 95 + t) * alt + Math.sin(x / 41 - t * 1.4) * alt * 0.3).toFixed(1)}`
  return `${d} L 2000 1120 Z`
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tm = campos.tempoMeninas ?? 0.8, tf = campos.tempoFoge ?? 1.7, fim = quadros / fps
  const entra = P(0, 0.45, quica), vai = P(tf, Math.max(1.5, fim - tf), suave), terra = P(campos.tempoTerra, 0.8, quica), nome = P(campos.tempoLugar, 0.4, quica)
  const longe = P(tf, 1.8, suave), medo = Math.sin(T * 40) * 3 * (1 - longe)
  const bx = 400 + vai * 850, by = 872 + Math.sin(bx / 95 + T * 3) * 16, giro = Math.sin(T * 3.1) * 4 - Math.sin(vai * Math.PI) * 5
  const menina = (t0: number, x: number, cor: string, i: number) => {
    const q = P(t0, 0.5, suave)
    return q > 0 ? <Boneco key={i} x={x - (1 - q) * 330} y={-22 - Math.sin(q * Math.PI) * 150} s={0.56} cor={cor} /> : null
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(0 ${(1 - terra) * 560})`}>
          <path d="M 1370 1100 L 1410 880 L 1500 842 L 1580 850 L 1660 800 L 1930 780 L 1930 1100 Z" fill="#8FB56A" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          {[[1600, 130, 58], [1700, 190, 74], [1810, 150, 62]].map(([x, h, w]) => (
            <g key={x} stroke="#111" strokeWidth={7} strokeLinejoin="round"><rect x={x - w / 2} y={830 - h} width={w} height={h} fill="#F3F0E6" /><path d={`M ${x - w / 2 - 10} ${830 - h} L ${x} ${768 - h} L ${x + w / 2 + 10} ${830 - h} Z`} fill="#2C4C9C" /></g>
          ))}
        </g>
        <path d={onda(850, T * 2.2, 13)} fill="#7FB4DC" stroke="#111" strokeWidth={7} opacity={entra} />
        <g transform={`translate(${bx + medo} ${by + (1 - entra) * 420}) rotate(${giro})`}>
          <path d="M 6 -30 L 6 -290" stroke="#111" strokeWidth={13} strokeLinecap="round" />
          <path d={`M 14 -282 Q ${130 + longe * 60} -190 14 -92 Z`} fill="#F6E7C1" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
          <Boneco x={-62} y={-18} s={0.88} cor="#5A3A22" />
          {menina(tm, 62, '#C98A1E', 0)}
          {menina(tm + 0.35, 118, '#6A28B0', 1)}
          <path d="M -190 -50 L 200 -50 Q 170 44 90 52 L -96 52 Q -166 40 -190 -50 Z" fill="#B5793C" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
          <path d="M -166 -10 Q 0 6 178 -12" stroke="#7A5C36" strokeWidth={8} fill="none" />
        </g>
        <path d={onda(925, -T * 2.6 + 2, 17)} fill="#4F8FC4" stroke="#111" strokeWidth={7} opacity={entra} />
        <path d={onda(1010, T * 3 + 4, 15)} fill="#2F6BA3" stroke="#111" strokeWidth={7} opacity={entra} />
      </Desenho>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '170px 150px', transform: `translateY(${(1 - entra) * -700}px) scale(${1 - longe * 0.34})` }}>
        <Quadro src={campos.imagem} a={a} x={170} y={150} w={1580} h={400} filtro={`brightness(${1.1 - longe * 0.2}) saturate(${1 - longe * 0.35})`} />
      </div>
      <Texto x={1690} y={490} tam={96} o={nome} dy={(1 - nome) * 60}>{campos.lugar}</Texto>
    </Pagina>
  )
}
