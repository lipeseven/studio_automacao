import React, { useEffect, useState } from 'react'
import { AbsoluteFill, continueRender, delayRender, Img, interpolate, Easing, Sequence, staticFile, useCurrentFrame } from 'remotion'
import type { PropsDoCapitulo } from './tipos'
import { SemImagem } from './SemImagem'
import { Imagem } from './Imagem'
import { VideoSimples } from './VideoSimples'
import { CameraCapa } from './CameraCapa'
import { comInicios } from './inicios' // fora-da-chave: não muda o que já foi renderizado

// Cria a composição de um capítulo a partir da linha do tempo (dados) e do registro de peças do canal.
export function criarCapitulo(registro: Record<string, { Peca: React.ComponentType<any> }>) {
  const pecas: Record<string, React.ComponentType<any>> = { 'sem-imagem': SemImagem, imagem: Imagem, video: VideoSimples, ...Object.fromEntries(Object.entries(registro).map(([id, p]) => [id, p.Peca])) }
  for (const id in pecas) pecas[id] = comInicios(pecas[id]) // fora-da-chave
  return function Capitulo({ capitulo, identidade, fps, anterior, camera }: PropsDoCapitulo) {
    const frame = useCurrentFrame()
    const [fonteCarregada] = useState(() => delayRender('fonte'))
    useEffect(() => {
      const face = new FontFace(identidade.fonte.familia, `url(${staticFile(identidade.fonte.arquivo)})`)
      face.load().then((f) => { document.fonts.add(f); continueRender(fonteCarregada) }, () => continueRender(fonteCarregada))
    }, [])
    const ordenadas = [...capitulo.cenas].sort((a, b) => (a.camada ?? 0) - (b.camada ?? 0) || a.inicio - b.inicio)
    // Entrada do capítulo: o último quadro do anterior sai enquanto este entra (tudo por quadro, sem emenda recodificada).
    const ent = !camera && anterior && capitulo.entrada ? capitulo.entrada : null
    const durEnt = Math.max(1, Math.round((ent?.duracao ?? 0.7) * fps))
    const p = ent ? Easing.bezier(0.22, 0.61, 0.36, 1)(interpolate(frame, [0, durEnt], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) : 1
    const emEntrada = ent != null && frame < durEnt
    const dir = ent?.de ?? 'direita'
    const eixo = dir === 'direita' || dir === 'esquerda' ? 'X' : 'Y'
    const sinal = dir === 'direita' || dir === 'baixo' ? 1 : -1
    const novo = ent?.tipo === 'fusao' ? { opacity: p } : { transform: `translate${eixo}(${(1 - p) * 100 * sinal}%)` }
    const velho = ent?.tipo === 'fusao' ? { opacity: 1 } : { transform: `translate${eixo}(${-p * 100 * sinal}%)` }
    const conteudo = (
      <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#000', fontFamily: `'${identidade.fonte.familia}', sans-serif`, color: identidade.paleta.texto ?? '#fff' }}>
        {ordenadas.map((cena) => {
          const Peca = pecas[cena.peca]
          const de = Math.round(cena.inicio * fps)
          const quadros = Math.max(1, Math.round(cena.fim * fps) - de)
          return (
            <Sequence key={cena.id} from={de} durationInFrames={quadros} layout="none">
              <AbsoluteFill>{Peca ? <Peca campos={cena.props} quadros={quadros} fps={fps} identidade={identidade} cena={cena} /> : <SemImagem campos={{ texto: `[peça "${cena.peca}" não existe]` }} quadros={quadros} fps={fps} identidade={identidade} cena={cena} />}</AbsoluteFill>
            </Sequence>
          )
        })}
        {camera ? <CameraCapa camera={camera} fps={fps} /> : null}
      </AbsoluteFill>
    )
    if (!emEntrada) return conteudo
    return (
      <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#000', overflow: 'hidden' }}>
        <AbsoluteFill style={velho}><Img src={staticFile(anterior!)} style={{ width: '100%', height: '100%' }} /></AbsoluteFill>
        <AbsoluteFill style={novo}>{conteudo}</AbsoluteFill>
      </AbsoluteFill>
    )
  }
}

export const quadrosDoCapitulo = (c: PropsDoCapitulo) => Math.max(1, Math.ceil(c.capitulo.duracao * c.fps))
