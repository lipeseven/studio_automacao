import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, naTela, num, quica, Risca, rnd, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Risco da caneta',
  descricao: 'Foto de um contrato sendo assinado em tela cheia; a tinta escapa da ponta da caneta, corre até a palavra escrita embaixo e a risca à mão. Para contratos que tiram alguma coisa de quem assina.',
  motor: 'remotion',
  campos: {
    ...cam('', 'Foto'), proporcao: num('Proporção da foto (largura ÷ altura)', 1.5), pontaX: num('Ponta da caneta na foto: X (0 a 1)', 0.5), pontaY: num('Ponta da caneta na foto: Y (0 a 1)', 0.47),
    palavra: txt('O que o contrato tira'), tempoPalavra: num('A palavra aparece em (s)', 3.6), tempoTinta: num('A tinta escapa e risca em (s)', 4.1), tamanho: num('Tamanho da palavra (px)', 130),
    corTinta: { tipo: 'cor', rotulo: 'Cor da tinta', padrao: '#1B2C9C' },
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const [px, py] = naTela(a, campos.proporcao || 1.5)(campos.pontaX ?? 0.5, campos.pontaY ?? 0.47)
  const tam = campos.tamanho ?? 130, tt = campos.tempoTinta ?? 4.1, entra = P(campos.tempoPalavra ?? 3.6, 0.3, quica)
  const meia = Math.min(860, String(campos.palavra ?? '').length * tam * 0.3 + 40), y = 880
  const cor = campos.corTinta || '#1B2C9C'
  const fio = P(tt, 0.2, (t) => t), risca = P(tt + 0.18, 0.5, (t) => t), cede = P(tt + 0.6, 0.5)
  // Vaivém torto por cima da palavra, da esquerda para a direita.
  const n = 13
  const zigue = Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'} ${(960 - meia + (i / n) * meia * 2 + (rnd(i) - 0.5) * 46).toFixed(0)} ${(y + (i % 2 ? 1 : -1) * tam * (0.24 + rnd(i + 20) * 0.2)).toFixed(0)}`).join(' ')
  const caminho = `M ${px} ${py} Q ${px - 330} ${py + 70} ${960 - meia + 60} ${y - 190} T ${960 - meia} ${y - tam * 0.3}`
  return (
    <AbsoluteFill>
      <Tela src={campos.imagem} a={a} dy={abalo(tt + 0.18, 5)} />
      <Texto claro x={960} y={y} tam={tam} o={entra} dy={(1 - entra) * 80 + cede * 26} giro={cede * -2}>{campos.palavra}</Texto>
      <Desenho>
        <Risca d={caminho} q={fio} w={14} cor={cor} />
        <g transform={`translate(0 ${cede * 26}) rotate(${cede * -2} 960 ${y})`}><Risca d={zigue} q={risca} w={30} cor={cor} /></g>
        {[0, 1, 2, 3, 4].map((i) => { const s = P(tt + 0.25 + i * 0.09, 0.15, quica); return <circle key={i} cx={960 - meia + (i + 0.6) * meia * 0.42} cy={y + (i % 2 ? 105 : -112)} r={(9 + rnd(i) * 13) * s} fill={cor} /> })}
      </Desenho>
    </AbsoluteFill>
  )
}
