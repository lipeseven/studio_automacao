import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Foto que empurra a anterior',
  descricao: 'Página contínua: a câmera corre da foto da cena anterior para a nova, com borrão no movimento, e segue andando dentro dela. Para ligar duas fotos vizinhas sem corte seco.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    anterior: { tipo: 'imagem', rotulo: 'Foto da cena anterior', padrao: '' },
    direcao: { tipo: 'opcao', rotulo: 'A nova vem de', padrao: 'direita', opcoes: ['direita', 'esquerda', 'baixo', 'cima'] },
    anteriorZoom: { tipo: 'numero', rotulo: 'Anterior: zoom com que terminou', padrao: 1 },
    anteriorX: { tipo: 'numero', rotulo: 'Anterior: foco X com que terminou', padrao: 0.5 },
    anteriorY: { tipo: 'numero', rotulo: 'Anterior: foco Y com que terminou', padrao: 0.5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.05 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const DURA = 0.75 // segundos do empurrão

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.2, focoY: 0.5 })
  const andar = (q: number) => (c.anterior ? interpolate(q, [0, DURA * fps], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.6, 0, 0.15, 1) }) : 1)
  const k = andar(f)
  const borrao = Math.min(16, Math.abs(andar(f + 1) - andar(f - 1)) * 220) // cresce com a velocidade e some na parada
  const deitado = c.direcao === 'direita' || c.direcao === 'esquerda' || !c.direcao
  const sinal = c.direcao === 'esquerda' || c.direcao === 'cima' ? -1 : 1
  const mover = (parte: number) => (deitado ? `translateX(${parte * 1920}px)` : `translateY(${parte * 1080}px)`)
  const foto = (src: string, zoom: number, foco: string) => <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: foco, transform: `scale(${zoom})`, transformOrigin: foco }} />
  return (
    <AbsoluteFill style={{ background: identidade.paleta.texto, overflow: 'hidden' }}>
      <AbsoluteFill style={{ filter: borrao > 0.2 ? `blur(${borrao}px)` : undefined }}>
        {c.anterior && k < 1 ? <AbsoluteFill style={{ overflow: 'hidden', transform: mover(-k * sinal) }}>{foto(c.anterior, Math.max(1, c.anteriorZoom ?? 1), `${(c.anteriorX ?? 0.5) * 100}% ${(c.anteriorY ?? 0.5) * 100}%`)}</AbsoluteFill> : null}
        <AbsoluteFill style={{ overflow: 'hidden', transform: mover((1 - k) * sinal) }}>{foto(c.imagem, z, origem)}</AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
