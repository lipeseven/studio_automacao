import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, rnd, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { Centelha, numeros, partes } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Letra miúda do contrato',
  descricao: 'Ao lado de um quadro que treme e racha, um contrato se desenrola; a lupa desce até a letra miúda e mostra, na fala, a cláusula escondida; no fim o selo de estrela e a arte se apagam. Para acordos com preço escondido.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), tempoAbala: num('O quadro treme e racha em (s)', 1.7), cabecalho: txt('Título do contrato', 'Juramento'), tempoContrato: num('O contrato se desenrola em (s)', 3.1), tempoLupa: num('A lupa desce em (s)', 3.7),
    linhas: txt('Letra miúda (até 5 linhas curtas, separadas por |)'), temposLinhas: txt('Cada linha aparece em (s, separados por espaço)', '5 6 6.5 7 8'), tempoApaga: num('A luz se apaga em (s)', 8),
  },
}

const TRINCA = [[640, 240], [560, 350], [610, 440], [470, 540], [520, 650], [400, 740], [430, 890]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tb = campos.tempoAbala ?? 1.7, tk = campos.tempoContrato ?? 3.1, tl = campos.tempoLupa ?? 3.7, tz = campos.tempoApaga ?? 8, ts = numeros(campos.temposLinhas)
  const chega = P(0, 0.5, quica), abre = P(tk, 0.75, suave), lupa = P(tl, 0.9, suave), apaga = P(tz, 0.4)
  const louco = P(tb, 0.3) * (1 - P(tk + 0.4, 0.8, suave)), alt = 40 + abre * 820
  const lx = mix(2150, 1330, lupa) + Math.sin(T * 1.7) * 7, ly = mix(260, 745, lupa) + Math.sin(T * 2.1) * 6
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={140} y={225} w={640} h={690} filtro={`grayscale(${(apaga * 0.9).toFixed(2)}) brightness(${(1 - apaga * 0.6).toFixed(2)})`} transform={`translate(${(1 - chega) * -900 + Math.sin(T * 51) * 8 * louco}px, 0) rotate(${-1 + Math.sin(T * 13) * 2.4 * louco}deg)`}
        dentro={<svg width={640} height={690} viewBox="140 225 640 690" style={{ position: 'absolute', inset: 0 }}>{TRINCA.slice(1).map((p, i) => { const q = P(tb + i * 0.08, 0.1); return <g key={i}><Traco de={TRINCA[i] as [number, number]} ate={p as [number, number]} q={q} s={i + 2} cor="#fff" w={15} /><Traco de={TRINCA[i] as [number, number]} ate={p as [number, number]} q={q} s={i + 2} w={7} /></g> })}</svg>} />
      {abre > 0 ? <Desenho>
        <defs><clipPath id="papel-c03"><rect x={960} y={150} width={800} height={alt} /></clipPath></defs>
        <g transform={`translate(0 ${(1 - P(tk, 0.25)) * -900})`}>
          <rect x={960} y={150} width={800} height={alt} fill="#FBF3DC" stroke="#111" strokeWidth={7} />
          <g clipPath="url(#papel-c03)">
            {Array.from({ length: 7 }, (_, i) => <path key={i} d={Array.from({ length: 15 }, (_, k) => `${k ? 'L' : 'M'} ${1030 + k * (40 + rnd(i) * 6)} ${335 + i * 40 + (k % 2 ? -8 : 8) * rnd(i * 20 + k)}`).join(' ')} fill="none" stroke="#6C6473" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />)}
            {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M 1030 ${640 + i * 19} h ${500 + rnd(i + 60) * 150}`} stroke="#8E8797" strokeWidth={4} strokeDasharray="14 5 22 6 8 5" />)}
          </g>
          <path d={`M 940 ${150 + alt} h 840`} stroke="#111" strokeWidth={46} strokeLinecap="round" /><path d={`M 940 ${150 + alt} h 840`} stroke="#E5D3A2" strokeWidth={32} strokeLinecap="round" />
        </g>
        <g transform={`translate(1640 250) scale(${P(tk + 0.35, 0.35, quica) * (1 + Math.sin(T * 5) * 0.07 * (1 - apaga))})`}><Centelha cor="#FFD84F" /><g opacity={apaga}><Centelha cor="#77737F" /></g></g>
      </Desenho> : null}
      <Texto x={1290} y={245} tam={84} o={P(tk + 0.25, 0.3)}>{campos.cabecalho}</Texto>
      {lupa > 0 ? <Desenho>
        <path d={`M ${lx + 195} ${ly + 190} l 125 125`} stroke="#111" strokeWidth={62} strokeLinecap="round" /><path d={`M ${lx + 205} ${ly + 200} l 112 112`} stroke="#8A5A2B" strokeWidth={42} strokeLinecap="round" />
        <circle cx={lx} cy={ly} r={264} fill="#FFFDF4" stroke="#111" strokeWidth={34} /><circle cx={lx} cy={ly} r={264} fill="none" stroke="#F2B632" strokeWidth={18} />
        <path d={`M ${lx - 205} ${ly - 95} Q ${lx - 165} ${ly - 180} ${lx - 85} ${ly - 212}`} fill="none" stroke="#fff" strokeWidth={15} strokeLinecap="round" />
      </Desenho> : null}
      {partes(campos.linhas).slice(0, 5).map((l, i, todas) => { const e = P(ts[i] ?? 5 + i * 0.6, 0.3, quica); return <Texto key={i} x={lx} y={ly + (i - (todas.length - 1) / 2) * 74 + abalo(tz, 5)} tam={i === todas.length - 1 ? 72 : 58} o={e} esc={0.6 + e * 0.4}>{l}</Texto> })}
    </Pagina>
  )
}
