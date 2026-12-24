import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, img, Midia, num, pag, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Película que cresce',
  descricao: 'A cinemática roda numa tira de filme na página, com o nome dela embaixo, e na palavra cresce até cobrir a tela. Para citar uma cinemática pelo nome.',
  motor: 'remotion',
  campos: { ...pag, imagem: { tipo: 'imagem' as const, rotulo: 'Vídeo da cinemática', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), nome: txt('Nome da cinemática'), tempoNome: num('Nome entra em (s)', 1.9), tempoCresce: num('A tela cresce em (s)', 3.2) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const entra = P(0, 0.5, quica), g = P(campos.tempoCresce, 0.6, suave), nome = P(campos.tempoNome, 0.4, quica)
  const mix = (p: number, q: number) => p + (q - p) * g
  const x = mix(400, 0), y = mix(230, 0), w = mix(1120, 1920), h = mix(630, 1080), fita = 74 * (1 - g)
  const some = 1 - Math.min(1, g * 1.8)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - fita, height: h + fita * 2, background: '#111', transform: `translateX(${(1 - entra) * 1950}px)`, overflow: 'hidden' }}>
        {fita > 1 ? [0, 1].map((l) => Array.from({ length: 27 }, (_, i) => <div key={`${l}${i}`} style={{ position: 'absolute', left: ((i * 80 - T * 90) % 2160 + 2160) % 2160 - 120, top: l ? h + fita + 17 : 17, width: 44, height: Math.max(0, fita - 34), borderRadius: 9, background: '#fff', opacity: some }} />)) : null}
        <div style={{ position: 'absolute', left: x, top: fita, width: w, height: h, overflow: 'hidden' }}><Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} /></div>
      </div>
      <Texto x={960} y={1000} tam={112} o={nome * some} dy={(1 - nome) * 60 + g * 120}>{campos.nome}</Texto>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: identidade.paleta.texto ?? '#111', lineHeight: 1.2, opacity: some * (campos.esferaEntra ? P(0, 0.25) : 1) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: some * (campos.esferaEntra ? P(0, 0.25) : 1) }} /> : null}
    </AbsoluteFill>
  )
}
