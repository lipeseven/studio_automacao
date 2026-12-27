import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'

export const meta: MetaDaPeca = {
  nome: 'Cartão que dá lugar à peça em 3D',
  descricao: 'Palavra gigante, foto em cartão e o carro 3D que entra pela lateral com a câmera indo até a parte citada, que recebe um círculo e uma anotação à mão.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do cartão' },
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    palavra: { tipo: 'texto', rotulo: 'Palavra gigante', padrao: '' },
    nota: { tipo: 'texto', rotulo: 'Anotação à mão', padrao: '' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'claro', opcoes: ['claro', 'escuro'] },
    cartaoFica: { tipo: 'booleano', rotulo: 'Cartão continua na tela', padrao: false },
    larguraDaFoto: { tipo: 'numero', rotulo: 'Largura do cartão', padrao: 1100 },
    alturaDaFoto: { tipo: 'numero', rotulo: 'Altura do cartão', padrao: 680 },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra', padrao: 0.4 },
    tempoModelo: { tipo: 'numero', rotulo: 'Carro entra', padrao: 1.9 },
    tempoNota: { tipo: 'numero', rotulo: 'Anotação entra', padrao: 3 },
    azimuteDe: { tipo: 'numero', rotulo: 'Ângulo no começo', padrao: 125 },
    azimuteAte: { tipo: 'numero', rotulo: 'Ângulo no fim', padrao: 155 },
    aproximacaoAte: { tipo: 'numero', rotulo: 'Aproximação no fim', padrao: 2.2 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.05 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.15, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz === 'escuro'
  const base = escuro ? texto : fundo
  const letra = escuro ? fundo : texto
  const t3 = c.tempoModelo ?? 1.9
  const entra = p(t3, 0.95, Easing.inOut(Easing.cubic))
  const pal = p(c.tempoPalavra ?? 0.4, 0.55)
  const nota = p(c.tempoNota ?? 3, 0.6)
  const lf = c.larguraDaFoto ?? 1100
  const af = c.alturaDaFoto ?? 680
  const camera = entre(
    { azimute: c.azimuteDe ?? 125, elevacao: 9, aproximacao: 1.15, alvo: [0, 0.45, 0], desvio: [0.02, 0.1] },
    { azimute: c.azimuteAte ?? 155, elevacao: 12, aproximacao: c.aproximacaoAte ?? 2.2, alvo: [0, 0.7, -0.4], desvio: [0.06, 0.08] },
    (f - t3 * fps) / Math.max(1, quadros - 1 - t3 * fps),
  )
  // Ficando, o cartão encolhe para o canto; saindo, ele sobe para fora.
  const fica = !!c.cartaoFica
  const cartao = fica ? `translate(${-600 * entra}px, ${130 * entra}px) scale(${1 - entra * 0.5})` : `translateY(${-1100 * entra}px)`
  const corpo = Math.min(560, 3420 / Math.max(3, String(c.palavra ?? '').length))
  return (
    <AbsoluteFill style={{ background: base, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 55% 45%, rgba(255,255,255,.17), rgba(0,0,0,.4))' : 'linear-gradient(rgba(255,255,255,.4), rgba(0,0,0,.1))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 50, textAlign: 'center', fontSize: corpo, lineHeight: 1, color: letra, textTransform: 'uppercase', whiteSpace: 'nowrap', opacity: pal, transform: `translate(${interpolate(f, [0, quadros], [24, -24])}px, ${(1 - pal) * 140}px)` }}>{c.palavra}</div>
      <AbsoluteFill style={{ transform: `translateX(${(1 - entra) * 2100}px)` }}>
        <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: (1920 - lf) / 2, top: 1080 - af - 60, width: lf, height: af, transform: cartao, overflow: 'hidden', border: '12px solid #fff', boxSizing: 'border-box', boxShadow: '0 40px 90px rgba(0,0,0,.4)' }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
      {c.nota ? (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
            <path d="M 1530 910 C 1660 880, 1690 760, 1590 660 M 1590 722 L 1584 652 L 1650 676" fill="none" stroke={destaque} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - nota} opacity={nota > 0 ? 1 : 0} />
          </svg>
          <div style={{ position: 'absolute', right: 410, top: 868, fontFamily: identidade.fontes?.anotacao?.familia ?? "'Segoe Print', cursive", fontSize: 70, lineHeight: 1.3, color: letra, whiteSpace: 'nowrap', background: base, padding: '0 22px', clipPath: `inset(0 ${(1 - nota) * 100}% 0 0)` }}>{c.nota}</div>
        </>
      ) : null}
    </AbsoluteFill>
  )
}
