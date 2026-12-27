import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Pódio em vídeo com marca do rival cortada',
  descricao: 'Vídeo real da comemoração em tela cheia, com recuo lento; duas tarjas no alto e a marca do rival em letra gigante, cortada por uma linha fina. No fim os textos se recolhem e fica só a comemoração. Sem vídeo, mostra a foto.',
  motor: 'remotion',
  campos: {
    video: { tipo: 'video', rotulo: 'Vídeo do pódio', padrao: '' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    imagem: { tipo: 'imagem', rotulo: 'Foto (enquanto não há vídeo)' },
    local: { tipo: 'texto', rotulo: 'Lugar e data', padrao: 'BARCELONA, JUNHO' },
    feito: { tipo: 'texto', rotulo: 'O feito', padrao: '1ª VITÓRIA DE VERMELHO' },
    dono: { tipo: 'texto', rotulo: 'De quem é a marca', padrao: 'MERCEDES' },
    faixa: { tipo: 'texto', rotulo: 'Marca em letra gigante', padrao: 'INVICTA' },
    tempoLocal: { tipo: 'numero', rotulo: 'Lugar entra', padrao: 1.8 },
    tempoFeito: { tipo: 'numero', rotulo: 'Feito entra', padrao: 4.5 },
    tempoFaixa: { tipo: 'numero', rotulo: 'Marca entra', padrao: 5.35 },
    tempoParte: { tipo: 'numero', rotulo: 'Marca é cortada', padrao: 6.35 },
    tempoLimpa: { tipo: 'numero', rotulo: 'Textos saem', padrao: 7.9 },
    videoZoomDe: { tipo: 'numero', rotulo: 'Vídeo: zoom no começo', padrao: 1.1 },
    videoZoomAte: { tipo: 'numero', rotulo: 'Vídeo: zoom no fim', padrao: 1 },
    videoFocoX: { tipo: 'numero', rotulo: 'Vídeo: foco X', padrao: 0.5 },
    videoFocoY: { tipo: 'numero', rotulo: 'Vídeo: foco Y', padrao: 0.4 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.6 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.95 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
// Linha do corte, em px da tela: altura na borda esquerda e na direita.
const CORTE_E = 905
const CORTE_D = 795
const INCLINA = (CORTE_D - CORTE_E) / 1920

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const lento = Easing.inOut(Easing.cubic)
  const { fundo, texto, destaque } = identidade.paleta

  // O vídeo tem enquadramento próprio: o da foto é fechado demais para ele.
  const clipe: string = c.video || (/\.(mp4|webm)$/i.test(c.imagem ?? '') ? c.imagem : '')
  const daFoto = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.95 })
  const doVideo = enquadre({ zoomDe: c.videoZoomDe ?? 1.1, zoomAte: c.videoZoomAte ?? 1, focoX: c.videoFocoX ?? 0.5, focoY: c.videoFocoY ?? 0.4 }, f, quadros, { zoomAte: 1, focoY: 0.4 })

  const local = p(c.tempoLocal ?? 1.8, 0.5)
  const feito = p(c.tempoFeito ?? 4.5, 0.5)
  const faixa = p(c.tempoFaixa ?? 5.35, 0.6, Easing.out(Easing.exp))
  const tp = c.tempoParte ?? 6.35
  const fio = p(tp - 0.16, 0.28, lento) // a linha passa primeiro, o corte vem com ela
  const parte = p(tp, 0.8, Easing.out(Easing.exp))
  const deriva = interpolate(f, [tp * fps, Math.max(tp * fps + 1, quadros)], [0, 1], K)
  const tl = Math.max(c.tempoLimpa ?? 7.9, tp + 0.8) // nunca antes de o corte ser visto
  const sai = p(tl, 0.55, lento)
  const saiFeito = p(tl + 0.08, 0.5, lento)
  const saiLocal = p(tl + 0.16, 0.5, lento)

  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? "Bahnschrift, 'Arial Narrow', Arial, sans-serif", fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.2 }
  // Entra da esquerda para a direita e se recolhe de volta para a esquerda.
  const mascara = (entra: number, sair: number) => `inset(0 ${(1 - entra * (1 - sair)) * 100}% 0 0)`

  const corpo = Math.min(400, 3300 / Math.max(4, String(c.faixa ?? '').length))
  const palavra = (de = 0, ate = 0) => (
    <div style={{ position: 'absolute', left: 90, top: 640, height: 420, lineHeight: '420px', fontSize: corpo, color: fundo, textTransform: 'uppercase', whiteSpace: 'nowrap', clipPath: `inset(0 ${Math.max(1 - faixa, ate) * 100}% 0 ${de * 100}%)`, transform: `translateX(${(1 - faixa) * -60}px)` }}>{c.faixa}</div>
  )
  // As duas metades são a mesma palavra, recortada pela linha inclinada: escorregam ao longo dela, em sentidos opostos.
  const metade = (cima: boolean) => {
    const s = (cima ? -1 : 1) * (parte * 46 + deriva * 14 + sai * 60)
    return (
      <AbsoluteFill style={{ clipPath: cima ? `polygon(0 0, 100% 0, 100% ${CORTE_D}px, 0 ${CORTE_E}px)` : `polygon(0 ${CORTE_E}px, 100% ${CORTE_D}px, 100% 100%, 0 100%)`, transform: `translate(${s}px, ${s * INCLINA + (cima ? -5 : 5) * parte}px)` }}>{cima ? palavra(0, sai) : palavra(sai, 0)}</AbsoluteFill>
    )
  }

  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      {clipe ? (
        <Video src={staticFile(clipe)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: `scale(${doVideo.z})`, transformOrigin: doVideo.origem }} />
      ) : c.imagem ? (
        <Img src={staticFile(c.imagem)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: daFoto.origem, transform: `scale(${daFoto.z})`, transformOrigin: daFoto.origem }} />
      ) : null}

      {/* Escurecimento só atrás dos textos: chega e vai embora com eles. */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 1150px 460px at 300px 150px, rgba(10,11,13,.55), rgba(10,11,13,0))', opacity: local * (1 - saiLocal) }} />
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,0) 46%, rgba(10,11,13,.6) 64%, rgba(10,11,13,.86) 88%)', opacity: faixa * (1 - sai) }} />

      <div style={{ position: 'absolute', left: 90, top: 80 }}>
        <div style={{ ...dado, width: 'max-content', background: fundo, color: texto, fontSize: 62, padding: '8px 28px', clipPath: mascara(local, saiLocal) }}>{c.local}</div>
        <div style={{ ...dado, width: 'max-content', background: destaque, color: '#fff', fontSize: 88, padding: '8px 28px', clipPath: mascara(feito, saiFeito) }}>{c.feito}</div>
      </div>

      <div style={{ ...dado, position: 'absolute', left: 96, top: 596, color: '#fff', fontSize: 72, textShadow: '0 4px 24px rgba(0,0,0,.5)', clipPath: mascara(faixa, sai) }}>{c.dono}</div>
      {parte > 0 ? <>{metade(true)}{metade(false)}</> : palavra()}

      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="fio-podio-c01" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={1920} y2={0}>
            <stop offset="0" stopColor={destaque} stopOpacity={0} />
            <stop offset="0.12" stopColor={destaque} />
            <stop offset="0.88" stopColor={destaque} />
            <stop offset="1" stopColor={destaque} stopOpacity={0} />
          </linearGradient>
        </defs>
        {fio > 0 && sai < 1 ? <path d={`M 0 ${CORTE_E} L 1920 ${CORTE_D}`} fill="none" stroke="url(#fio-podio-c01)" strokeWidth={8 - parte * 3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - fio} opacity={1 - sai} /> : null}
      </svg>
    </AbsoluteFill>
  )
}
