import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, img, Midia, num, Pena, rnd, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Asas que brotam',
  descricao: 'Arte ou cinemática em tela cheia: um clarão quando ela agarra o poder e, na palavra, uma explosão de penas que sai das costas dela e flutua até o fim. Para transformações aladas.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Imagem ou vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), ...cam(), pontoX: num('De onde saem, X (0 a 1)', 0.5), pontoY: num('De onde saem, Y (0 a 1)', 0.5), tempoAgarra: num('Clarão em (s)', 0.3), tempoPenas: num('Penas explodem em (s)', 2.5), quantas: num('Quantas penas', 34) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const x0 = (campos.pontoX ?? 0.5) * 1920, y0 = (campos.pontoY ?? 0.5) * 1080
  const ta = campos.tempoAgarra ?? 0.3, tp = campos.tempoPenas ?? 2.5, k = T - tp
  const carga = P(ta, tp - ta), clarao = T > ta ? Math.exp(-(T - ta) * 3.5) : 0
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${abalo(ta, 16) + abalo(tp, 22, 5)}px, ${abalo(tp, 14, 5)}px) scale(1.04)` }}>
        <Midia src={campos.imagem} a={a} videoInicio={campos.videoInicio} fps={fps} filtro={`brightness(${1 + clarao * 0.6 + (k > 0 ? Math.exp(-k * 3) * 0.6 : 0)})`} />
        <Brilho x={x0} y={y0} r={240 + carga * 260} o={clarao * 0.9 + carga * 0.35 + (k > 0 ? Math.exp(-k * 2) : 0)} />
        <Desenho>
          {k > 0 ? Array.from({ length: Math.round(campos.quantas ?? 34) }, (_, i) => {
            // Metade para cada lado, em leque de asa; freia no ar e desce balançando.
            const m = i % 2 ? 1 : -1, ang = -0.95 + rnd(i) * 1.5, v = 420 + rnd(i + 60) * 780, freio = (1 - Math.exp(-k * 3.2))
            const x = x0 + m * Math.cos(ang) * v * freio + Math.sin(T * 2 + i) * 26, y = y0 + Math.sin(ang) * v * freio + 46 * k * k + Math.cos(T * 1.7 + i) * 10
            return <g key={i} transform={`translate(${x} ${y}) rotate(${m * (60 + ang * 40) + Math.sin(T * 2.4 + i * 1.3) * 26}) scale(${(0.65 + rnd(i + 30) * 0.9) * Math.min(1, k * 6)})`} opacity={0.96}><Pena cor={i % 3 ? '#FFF6DC' : '#FFD678'} /></g>
          }) : null}
        </Desenho>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
