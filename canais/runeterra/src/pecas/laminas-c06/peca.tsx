import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Rasura } from '../_comum/Rasura'
import { Brilho, C, cam, Chama, Desenho, Espada, img, Midia, num, pousa, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Duas lâminas',
  descricao: 'Sobre a tela cheia, duas lâminas se encontram: ou se cruzam e o fogo sobe do chão (cruzar), ou são metades que se emendam numa espada só enquanto uma palavra é riscada e queimada (emendar).',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), modo: { tipo: 'opcao', rotulo: 'O que as lâminas fazem', opcoes: ['cruzar', 'emendar'], padrao: 'cruzar' },
    laminaX: num('Encontro, X (0 a 1)', 0.5), tempoEntra: num('Primeira lâmina entra em (s)', 0.2), tempoJunta: num('As lâminas se encontram em (s)', 1), tempoFogo: num('O fogo sobe em (s; -1 = não)', -1), palavra: txt('Palavra abandonada'), tempoPalavra: num('Palavra entra em (s)', 3), tempoRisca: num('Palavra é riscada em (s)', 3.6), palavraX: num('Palavra: X (0 a 1)', 0.7),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const cruzar = (campos.modo ?? 'cruzar') === 'cruzar', x = (campos.laminaX ?? 0.5) * 1920, tj = campos.tempoJunta ?? 1
  const entra = P(campos.tempoEntra, 0.5, pousa), junta = P(tj - 0.3, 0.3, suave), k = T - tj, clarao = k > 0 ? Math.exp(-k * 3) : 0
  const fogo = P(campos.tempoFogo, 0.7), pal = P(campos.tempoPalavra, 0.4, quica), risca = P(campos.tempoRisca, 0.35), queima = P((campos.tempoRisca ?? 3.6) + 0.45, 0.9, suave)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(tj, 18)}px, ${abalo(tj, 10)}px) scale(1.04)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro={`brightness(${1 + clarao * 0.5 + fogo * 0.15})`} />
        <Brilho x={x} y={cruzar ? 700 : 560} r={620} o={clarao + (cruzar ? 0 : junta * 0.3)} />
        <AbsoluteFill style={{ opacity: fogo * (0.8 + 0.1 * Math.sin(T * 13)), mixBlendMode: 'screen', background: 'linear-gradient(0deg, rgba(255,110,10,0.9) 0%, rgba(255,140,40,0.25) 60%, rgba(255,140,40,0) 100%)' }} />
        <Desenho>
          {[-1, 1].map((m, i) => {
            const e = cruzar && i ? P((campos.tempoEntra ?? 0.2) + 0.45, 0.45, pousa) : entra
            if (cruzar) {
              const px = x + m * (560 - junta * 330) + m * (1 - e) * 900, py = 980 + (1 - e) * 200
              return <g key={m} transform={`translate(${px} ${py}) rotate(${m * (-14 - junta * 26)}) scale(1.35)`}>{[-370, -260, -150].map((v, j) => <Chama key={v} T={T} i={j + i * 3} x={m * 22} y={v} s={0.55 + junta * 0.25} roxa={m > 0 && junta < 0.5} />)}<Espada cor={m < 0 ? '#FFE7A8' : '#D9C4FF'} /></g>
            }
            const d = (1 - junta) * 250
            return <g key={m} transform={`translate(${x + m * (d + (1 - e) * 900)} ${880 - junta * 40 + Math.sin(T * 2 + i) * 6}) rotate(${m * (1 - junta) * 16}) scale(1.45)`}><Espada parte={m < 0 ? 'esq' : 'dir'} /></g>
          })}
          {!cruzar && k > 0 ? <path d={`M ${x} 850 L ${x + 6} 640 L ${x - 6} 470 L ${x} 200`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(tj, 0.6)} stroke="#fff" strokeWidth={15} fill="none" strokeLinecap="round" opacity={0.3 + clarao * 0.7} /> : null}
          {k > 0 && k < 0.6 ? Array.from({ length: 12 }, (_, i) => { const g = i * 0.524, r = 90 + (1 - Math.exp(-k * 8)) * 320; return <path key={i} d={`M ${x + Math.cos(g) * r} ${640 + Math.sin(g) * r} l ${Math.cos(g) * 84} ${Math.sin(g) * 84}`} stroke="#FFE08A" strokeWidth={15} strokeLinecap="round" opacity={1 - k / 0.6} /> }) : null}
          {fogo > 0 ? Array.from({ length: 13 }, (_, i) => <Chama key={i} T={T} i={i} x={i * 160} y={1110 + (1 - P((campos.tempoFogo ?? 0) + (i % 4) * 0.08, 0.6, quica)) * 520} s={2 + (i % 3) * 0.75} />) : null}
        </Desenho>
        {campos.palavra ? (
          <Texto x={(campos.palavraX ?? 0.7) * 1920} y={860 - queima * 90} tam={170} o={pal * (1 - queima)} dy={(1 - pal) * 100} giro={risca * -3} claro>
            {campos.palavra}
            <Rasura progresso={risca} cor={identidade.paleta.destaque ?? '#D62828'} semente={3} espessura={20} />
          </Texto>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
