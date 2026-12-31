import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, Desenho, mix, num, pag, Pagina, quica, Risca, Sol, solta, suave, Texto, txt, useCena } from '../nega-pergunta-c09/base'
import { Centelha, Coracao, imagem, Solto } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Reencontro que vira dança',
  descricao: 'Uma linha de horizonte à mão, um sol que nasce atrás dela e, com ele, quem estava perdido; a pessoa recebe uma estrela, descansa e depois os dois giram juntos numa dança, com corações. Para final feliz de um par.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: imagem('Quem esperava (recorte)'), imagem2: imagem('Quem volta (recorte)'),
    tempoSol: num('O sol nasce em (s)', 1.5), palavra: txt('Nome da volta'), tempoVolta: num('Quem volta aparece em (s)', 3), tempoEstrela: num('A estrela pousa em (s)', 5),
    tempoDescansa: num('Descansa em (s)', 7.5), tempoDanca: num('A dança começa em (s)', 9.5), tempoFim: num('A dança termina em (s)', 11.5), voltas: num('Quantas voltas dão', 2),
  },
}

const H = 800

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const tv = campos.tempoVolta ?? 3, tr = campos.tempoDescansa ?? 7.5, td = campos.tempoDanca ?? 9.5, te = campos.tempoEstrela ?? 5
  const anda = P(0.15, 1.3, suave), sol = P(campos.tempoSol ?? 1.5, 1.4, solta), volta = P(tv, 0.8, quica), rest = P(tr, 0.7, suave) * (1 - P(td - 0.3, 0.4, suave)), par = P(td - 0.15, 0.5, suave)
  const th = P(td, (campos.tempoFim ?? 11.5) - td, suave) * Math.PI * 2 * (campos.voltas ?? 2)
  const pulo = (1 - anda) * Math.abs(Math.sin(T * 7)) * 46
  const xa = mix(mix(-220, 430, anda) + P(tv + 0.3, 0.6, quica) * 90, 960 - Math.cos(th) * 215, par), xb = mix(1330, 960 + Math.cos(th) * 215, par)
  const ya = 632 - pulo - par * Math.abs(Math.sin(th * 2)) * 34 + Math.sin(T * 2.4) * 5, yb = 632 + (1 - volta) * 460 + rest * 26 - par * Math.abs(Math.sin(th * 2)) * 34 + Math.sin(T * 2 + 1) * 6
  const fundoB = Math.sin(th) < 0 // quem está atrás no giro
  const estrela = P(te, 0.5, quica), palavra = P(tv + 0.05, 0.4, quica) * (1 - P(tr + 0.2, 0.8, suave))
  const A = <Solto key="a" src={campos.imagem} x={xa} y={ya} w={350} esc={1 + par * Math.sin(th) * -0.09} giro={Math.sin(T * 7) * 4 * (1 - anda) + par * Math.sin(th) * 9} />
  const B = <Solto key="b" src={campos.imagem2} x={xb} y={yb} w={350} esc={1 + par * Math.sin(th) * 0.09} giro={rest * 15 + par * Math.sin(th) * -9} o={volta} />
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <g transform={`translate(960 ${H + 330 - sol * 350}) scale(2.5)`}><Sol T={T} /></g>
      </Desenho>
      {volta < 1 || !fundoB ? [A, B] : [B, A]}
      <Desenho>
        <path d={`M -20 ${H + 5} Q 500 ${H - 8} 960 ${H + 3} T 1940 ${H} V 1100 H -20 Z`} fill={identidade.paleta.fundo ?? '#fff'} />
        <Risca d={`M 40 ${H + 6} Q 500 ${H - 8} 960 ${H + 3} T 1885 ${H}`} q={P(0, 0.7, suave)} w={10} />
        {estrela > 0 ? <g transform={`translate(${xb + 105} ${yb - 135 - (1 - estrela) * 420}) rotate(${(1 - estrela) * 220 + Math.sin(T * 3) * 8}) scale(${1.05 + Math.sin(T * 5) * 0.06})`}><Centelha cor="#FFD84F" w={7} /></g> : null}
        {T > td ? Array.from({ length: 9 }, (_, i) => { const q = (T - td - 0.15 - i * 0.17) / 1.4; return q > 0 && q < 1 ? <g key={i} transform={`translate(${960 + ((i * 5) % 9 - 4) * 105 + Math.sin(T * 4 + i) * 16} ${520 - q * 310}) scale(${(0.65 + (i % 3) * 0.25) * Math.min(1, q * 5)})`} opacity={Math.min(1, (1 - q) * 2.5)}><Coracao /></g> : null }) : null}
      </Desenho>
      <Texto x={1330} y={915} tam={112} o={palavra} dy={(1 - palavra) * 50}>{campos.palavra}</Texto>
    </Pagina>
  )
}
