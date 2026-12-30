import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Duas partes que mudam de tamanho',
  descricao: 'A foto da primeira parte ocupa a tela e o valor dela muda; a segunda entra e divide a tela. No fim as duas viram um conjunto só, e a linha da divisão anda conforme a porcentagem.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da primeira parte' },
    imagem2: { tipo: 'imagem', rotulo: 'Foto da segunda parte' },
    imagem3: { tipo: 'imagem', rotulo: 'Foto do conjunto' },
    nome1: { tipo: 'texto', rotulo: 'Nome da primeira (direita)', padrao: '' },
    nome2: { tipo: 'texto', rotulo: 'Nome da segunda (esquerda)', padrao: '' },
    unidade: { tipo: 'texto', rotulo: 'Unidade', padrao: '' },
    de1: { tipo: 'numero', rotulo: 'Primeira: valor antigo', padrao: 0 },
    ate1: { tipo: 'numero', rotulo: 'Primeira: valor novo', padrao: 0 },
    de2: { tipo: 'numero', rotulo: 'Segunda: valor antigo', padrao: 0 },
    ate2: { tipo: 'numero', rotulo: 'Segunda: valor novo', padrao: 0 },
    parteDe: { tipo: 'numero', rotulo: 'Primeira: % antiga', padrao: 50 },
    parteAte: { tipo: 'numero', rotulo: 'Primeira: % nova', padrao: 50 },
    tempoValor1: { tipo: 'numero', rotulo: 'Primeiro valor entra', padrao: 1 },
    tempoMuda1: { tipo: 'numero', rotulo: 'Primeiro valor muda', padrao: 2 },
    tempoLado: { tipo: 'numero', rotulo: 'Segunda parte entra', padrao: 4 },
    tempoValor2: { tipo: 'numero', rotulo: 'Segundo valor entra', padrao: 5 },
    tempoMuda2: { tipo: 'numero', rotulo: 'Segundo valor muda', padrao: 7 },
    tempoConjunto: { tipo: 'numero', rotulo: 'Conjunto entra', padrao: 9 },
    tempoParte: { tipo: 'numero', rotulo: 'Divisão anda', padrao: 12 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.6 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CLARO = '#F4F1EA'

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const vaiVem = Easing.inOut(Easing.cubic)
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.15, focoY: 0.5 })
  const { texto, destaque } = identidade.paleta
  const v1 = p(c.tempoValor1 ?? 1, 0.45)
  const m1 = p(c.tempoMuda1 ?? 2, 0.6, vaiVem)
  const lado = p(c.tempoLado ?? 4, 0.8, vaiVem)
  const v2 = p(c.tempoValor2 ?? 5, 0.45)
  const m2 = p(c.tempoMuda2 ?? 7, 0.6, vaiVem)
  const junto = p(c.tempoConjunto ?? 9, 0.7, vaiVem)
  const anda = p(c.tempoParte ?? 12, 1.1, vaiVem)
  const parte = (c.parteDe ?? 50) + ((c.parteAte ?? 50) - (c.parteDe ?? 50)) * anda
  const x = lado * 1920 * (1 - parte / 100) // linha da divisão: a segunda parte fica à esquerda dela
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.2 }
  const foto = (src: string) => <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
  const sombra = <AbsoluteFill style={{ background: 'linear-gradient(rgba(10,11,13,.12) 30%, rgba(10,11,13,.88) 88%)' }} />
  const bloco = (nome: string, valor: number, pct: number, luz: number, muda: number, cor: string) => (
    <>
      <div style={{ ...dado, width: 'max-content', fontSize: 62, padding: '6px 26px', background: cor, color: '#fff' }}>{nome}</div>
      <div style={{ position: 'relative', height: 292, width: 760 }}>
        <div style={{ position: 'absolute', left: 0, top: 0, display: 'flex', alignItems: 'baseline', gap: 20, color: CLARO, opacity: luz * (1 - junto) }}>
          <span style={{ fontSize: 250, lineHeight: 1.16, fontVariantNumeric: 'tabular-nums', transform: `translateY(${Math.sin(muda * Math.PI) * -14}px)`, display: 'inline-block' }}>{Math.round(valor)}</span><span style={{ ...dado, fontSize: 80 }}>{c.unidade}</span>
        </div>
        <div style={{ position: 'absolute', left: 0, top: 0, fontSize: 250, lineHeight: 1.16, color: CLARO, opacity: junto, fontVariantNumeric: 'tabular-nums' }}>{Math.round(pct)}%</div>
      </div>
    </>
  )
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: x, top: 0, width: 1920 - x, height: 1080, overflow: 'hidden' }}>{foto(c.imagem)}</div>
      {x > 0 ? <div style={{ position: 'absolute', left: 0, top: 0, width: x, height: 1080, overflow: 'hidden' }}><div style={{ position: 'absolute', right: 0, top: 0, width: 1020, height: 1080, overflow: 'hidden' }}>{foto(c.imagem2)}</div></div> : null}
      {junto > 0 ? (
        <AbsoluteFill style={{ opacity: junto }}>
          <Img src={staticFile(c.imagem3)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>
      ) : null}
      {sombra}
      <div style={{ position: 'absolute', left: 0, top: 0, width: x, height: 1080, background: '#0c0d0f', opacity: 0.35 * anda }} />
      <div style={{ position: 'absolute', left: x - 4, top: 0, width: 8, height: 1080, background: CLARO, opacity: lado }} />
      <div style={{ position: 'absolute', left: x + 70, bottom: 60 }}>{bloco(c.nome1, c.de1 + (c.ate1 - c.de1) * m1, parte, v1, m1, destaque)}</div>
      <div style={{ position: 'absolute', left: 70, bottom: 60, opacity: interpolate(lado, [0.7, 1], [0, 1], K) }}>{bloco(c.nome2, c.de2 + (c.ate2 - c.de2) * m2, 100 - parte, v2, m2, '#5E6B73')}</div>
    </AbsoluteFill>
  )
}
