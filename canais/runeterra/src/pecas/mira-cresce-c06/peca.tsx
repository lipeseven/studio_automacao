import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, C, cam, Desenho, img, num, pag, Pagina, quica, Quadro, suave, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'A mira cresce',
  descricao: 'Uma mira riscada à mão fecha sobre uma pessoa; a câmera se afasta, uma cidade inteira aparece em volta dela e a mira cresce até engolir tudo. Para culpas que se espalham.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Quem acusa', padrao: '' }, ...cam(), tempoRaiva: num('A arte esquenta em (s)', 0.8), tempoMira: num('A mira fecha na pessoa em (s)', 2.4), tempoNega: num('A mira solta a pessoa em (s)', 3.4), tempoCidade: num('A cidade vira o alvo em (s)', 4.7) },
}

const CASAS = [[-560, 120, 250], [-430, 150, 360], [-270, 110, 220], [-160, 90, 300], [120, 120, 280], [250, 150, 430], [410, 110, 240], [530, 130, 330]]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tc = campos.tempoCidade ?? 4.7
  const entra = P(0, 0.5, quica), raiva = P(campos.tempoRaiva, 0.9), mira = P(campos.tempoMira, 0.45, quica), solta = P(campos.tempoNega, 0.5, quica), cid = P(tc - 0.45, 0.6, suave), trava = P(tc, 0.45, quica)
  const zoom = 1 - cid * 0.36
  // A mira solta a pessoa, procura e trava na cidade toda.
  const r = 150 + (1 - mira) * 500 + solta * 40 + trava * 260 + Math.sin(T * 5) * 5, mx = 1370 + Math.sin(T * 6) * 34 * solta * (1 - trava), my = 790 - trava * 60 - solta * (1 - trava) * 46
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={170} y={150} w={690} h={850} transform={`translate(${abalo(campos.tempoRaiva ?? 0.8, 9, 3) + abalo(tc, 14)}px, ${(1 - entra) * -1000}px)`} filtro={`saturate(${1 + raiva * 0.5}) sepia(${raiva * 0.28}) hue-rotate(${-raiva * 22}deg)`} dentro={<div style={{ position: 'absolute', inset: 0, opacity: raiva * (0.5 + 0.08 * Math.sin(T * 9)), mixBlendMode: 'multiply', background: 'linear-gradient(0deg, #E0301E 0%, rgba(255,150,90,0.4) 80%)' }} />} />
      <Desenho>
        <g transform={`translate(1370 950) scale(${zoom})`}>
          {CASAS.map(([x, w, h], i) => { const s = P(tc - 0.45 + Math.abs(x) * 0.0005, 0.45, quica); return s > 0 ? <g key={x} transform={`translate(${x} ${(1 - s) * 520})`}><path d={`M ${-w / 2} 0 L ${-w / 2} ${-h} L 0 ${-h - 70} L ${w / 2} ${-h} L ${w / 2} 0 Z`} fill={i % 2 ? '#C9CEE0' : '#B2B8D0'} stroke="#111" strokeWidth={9} strokeLinejoin="round" /><rect x={-14} y={-h * 0.6} width={28} height={46} rx={13} fill="#111" /></g> : null })}
          <path d="M -640 6 Q 0 -10 640 6" stroke="#111" strokeWidth={11} fill="none" strokeLinecap="round" />
          <Boneco x={0} y={(1 - entra) * 400} s={1.35} pose={mira > 0.4 ? 'bracos' : 'pe'} giro={Math.sin(T * 14) * 2 * mira} />
        </g>
        {mira > 0 ? <g transform={`translate(${mx} ${my}) rotate(${Math.sin(T * 1.6) * 5})`} stroke="#D62828" strokeWidth={17 + trava * 7} fill="none" strokeLinecap="round" opacity={Math.min(1, mira)}>
          <path d={`M ${r * 0.12} ${-r} C ${-r * 0.8} ${-r * 1.06} ${-r * 1.12} ${-r * 0.2} ${-r * 0.92} ${r * 0.42} C ${-r * 0.66} ${r * 1.1} ${r * 0.5} ${r * 1.12} ${r * 0.88} ${r * 0.44} C ${r * 1.18} ${-r * 0.3} ${r * 0.72} ${-r * 1.04} ${-r * 0.16} ${-r * 0.98}`} />
          {[0, 90, 180, 270].map((g) => <path key={g} d={`M 0 ${-r * 1.18} L 4 ${-r * 0.74}`} transform={`rotate(${g})`} />)}
        </g> : null}
      </Desenho>
    </Pagina>
  )
}
