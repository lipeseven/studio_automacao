import React from 'react'
import { staticFile } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Pagina, Quadro, cai, num, pag, quica, txt, useArte, useCena, type C } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Quadro que come a palavra',
  descricao: 'Página branca: o vídeo roda limpo num quadro e, embaixo, uma palavra grande é puxada letra por letra para trás dele; a cada letra engolida o quadro incha.',
  motor: 'remotion',
  campos: {
    ...pag,
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' },
    videoInicio: num('Início no vídeo (s)', 0),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.05), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5),
    palavra: txt('Palavra devorada'), tempoPalavra: num('Palavra entra em (s)', 0.9),
    tempoCome: num('Começa a ser comida em (s)', 1.8),
    tamanho: num('Tamanho da palavra (px)', 190),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const letras = Array.from(String(campos.palavra ?? ''))
  const tc = campos.tempoCome ?? 1.8
  const entra = P(0, 0.45, quica), n = P(campos.tempoPalavra, 0.35, quica)
  const incha = letras.reduce((s, _, i) => s + P(tc + i * 0.15 + 0.3, 0.3, quica) * 0.014, 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {/* a palavra fica atrás do quadro: as letras somem por baixo dele */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 818, textAlign: 'center', whiteSpace: 'nowrap', fontSize: campos.tamanho ?? 190, lineHeight: 1.25, fontWeight: 700, color: '#111', opacity: Math.min(1, n), transform: `translateY(${(1 - n) * 80}px)` }}>
        {letras.map((l, i) => {
          const q = P(tc + i * 0.15, 0.38, cai)
          return <span key={i} style={{ display: 'inline-block', transform: `translate(${q * (letras.length / 2 - i - 0.5) * 60}px, ${-q * 430}px) rotate(${q * (i % 2 ? 40 : -40)}deg) scale(${1 - q * 0.45})` }}>{l}</span>
        })}
      </div>
      <Quadro a={{ z: 1, origem: '50% 50%' }} x={385} y={160} w={1150} h={647} transform={`translateY(${(1 - entra) * -900}px) scale(${1 + incha})`} origem="50% 20%" dentro={campos.video ? (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem }}>
          <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
        </div>
      ) : null} />
    </Pagina>
  )
}
