import React from 'react'
import { AbsoluteFill, Easing, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Janela de vistoria sobre o vídeo',
  descricao: 'Um dado parece explicar o vídeo; a imagem escurece e uma janela nítida percorre o quadro como lupa de vistoria até parar no ponto suspeito, enquanto o dado se apaga.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 1.5 },
    velocidade: { tipo: 'numero', rotulo: 'Velocidade', padrao: 0.9 },
    rotulo: { tipo: 'texto', rotulo: 'Rótulo da tarja', padrao: 'Volta da pole' },
    dado: { tipo: 'texto', rotulo: 'Dado da tarja', padrao: '1:16,514' },
    tempoTarja: { tipo: 'numero', rotulo: 'Tarja entra', padrao: 0.15 },
    tempoJanela: { tipo: 'numero', rotulo: 'Imagem escurece e janela abre', padrao: 1.3 },
    tempoPercurso: { tipo: 'numero', rotulo: 'Janela começa a andar', padrao: 1.75 },
    tempoPara: { tipo: 'numero', rotulo: 'Janela para', padrao: 3.2 },
    tempoApaga: { tipo: 'numero', rotulo: 'Dado se apaga', padrao: 3.36 },
    brilho: { tipo: 'numero', rotulo: 'Brilho fora da janela', padrao: 0.45 },
    ampliacao: { tipo: 'numero', rotulo: 'Ampliação dentro da janela', padrao: 1.15 },
    janelaLargura: { tipo: 'numero', rotulo: 'Largura da janela', padrao: 520 },
    janelaAltura: { tipo: 'numero', rotulo: 'Altura da janela', padrao: 320 },
    janelaX1: { tipo: 'numero', rotulo: 'Parada 1: X', padrao: 0.5 },
    janelaY1: { tipo: 'numero', rotulo: 'Parada 1: Y', padrao: 0.76 },
    janelaX2: { tipo: 'numero', rotulo: 'Parada 2: X', padrao: 0.74 },
    janelaY2: { tipo: 'numero', rotulo: 'Parada 2: Y', padrao: 0.52 },
    janelaX3: { tipo: 'numero', rotulo: 'Parada final: X', padrao: 0.52 },
    janelaY3: { tipo: 'numero', rotulo: 'Parada final: Y', padrao: 0.23 },
    corTarja: { tipo: 'cor', rotulo: 'Cor da tarja', padrao: '#E6E3DC' },
    corTexto: { tipo: 'cor', rotulo: 'Cor do texto', padrao: '#17191C' },
    corJanela: { tipo: 'cor', rotulo: 'Borda enquanto procura', padrao: '#F4F1EA' },
    corAchado: { tipo: 'cor', rotulo: 'Borda quando para', padrao: '#C8102E' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.07 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.25 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const MARGEM = 60
const BORDA = 5

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const { width: W, height: H } = useVideoConfig()
  const c: any = { ...Object.fromEntries(Object.entries(meta.campos).map(([k, v]) => [k, v.padrao])), ...campos }
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.07, focoY: 0.25 })
  const passo = (t: number, d: number, easing = Easing.inOut(Easing.cubic)) =>
    interpolate(f, [t * fps, (t + Math.max(0.05, d)) * fps], [0, 1], { ...K, easing })

  const tarja = passo(c.tempoTarja, 0.45, Easing.out(Easing.cubic))
  const escuro = passo(c.tempoJanela, 0.5)
  const abre = passo(c.tempoJanela, 0.5, Easing.out(Easing.cubic))
  const apaga = passo(c.tempoApaga, 0.45)
  const achou = passo(c.tempoPara, 0.35)

  // Dois trechos com partida macia e uma parada curta no meio, como quem examina e segue.
  const total = Math.max(0.3, c.tempoPara - c.tempoPercurso)
  const a = passo(c.tempoPercurso, total * 0.45)
  const b = passo(c.tempoPercurso + total * 0.52, total * 0.48)
  const caminho = (p1: number, p2: number, p3: number) => p1 + (p2 - p1) * a + (p3 - p2) * b

  const lw = c.janelaLargura
  const lh = c.janelaAltura
  const dentro = (v: number, meio: number, lado: number) => Math.min(lado - MARGEM - meio, Math.max(MARGEM + meio, v))
  const cx = dentro(caminho(c.janelaX1, c.janelaX2, c.janelaX3) * W, lw / 2, W)
  const cy = dentro(caminho(c.janelaY1, c.janelaY2, c.janelaY3) * H, lh / 2, H)
  const alt = lh * abre
  const topo = cy - alt / 2
  const esq = cx - lw / 2
  const lupa = 1 + (c.ampliacao - 1) * abre

  const filme = (
    <div style={{ width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }}>
      <Video src={staticFile(c.video)} muted playbackRate={c.velocidade || 1} trimBefore={Math.round(c.videoInicio * fps)} objectFit="cover" style={{ width: '100%', height: '100%', objectPosition: origem }} />
    </div>
  )

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ filter: `grayscale(${0.9 * escuro}) brightness(${1 - (1 - c.brilho) * escuro}) blur(${3 * escuro}px)` }}>{filme}</AbsoluteFill>

      {/* O mesmo quadro do vídeo, em cor e nítido, visto só pela janela. Fica montado desde o começo para não carregar no meio da cena. */}
      <AbsoluteFill style={{ clipPath: `inset(${topo}px ${W - esq - lw}px ${H - topo - alt}px ${esq}px)`, opacity: abre > 0 ? 1 : 0 }}>
        <AbsoluteFill style={{ transform: `scale(${lupa})`, transformOrigin: `${cx}px ${cy}px` }}>{filme}</AbsoluteFill>
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute', left: esq, top: topo, width: lw, height: alt, boxSizing: 'border-box',
          border: `${BORDA}px solid ${interpolateColors(achou, [0, 1], [c.corJanela, c.corAchado])}`,
          boxShadow: '0 18px 60px rgba(0,0,0,.45)', opacity: Math.min(1, abre * 4),
        }}
      />

      <div
        style={{
          position: 'absolute', left: 90, bottom: 90, padding: '16px 34px 10px', background: c.corTarja, color: c.corTexto,
          fontFamily: identidade.fontes?.dado?.familia ?? "Bahnschrift, 'Arial Narrow', Arial, sans-serif", fontWeight: 700, fontStretch: '75%',
          whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - tarja) * 100}% 0 0)`, opacity: 1 - apaga,
        }}
      >
        {c.rotulo ? <div style={{ fontSize: 46, lineHeight: 1.25 }}>{c.rotulo}</div> : null}
        <div style={{ fontSize: 120, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>{c.dado}</div>
      </div>
    </AbsoluteFill>
  )
}
