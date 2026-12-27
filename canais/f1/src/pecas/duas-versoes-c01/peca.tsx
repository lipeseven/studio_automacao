import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Duas versões, um só número',
  descricao: 'A primeira pessoa ocupa a tela com o número que ela deu; a segunda entra e divide a tela, com um espaço tracejado vazio no lugar do número que não quis dar.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Primeira pessoa' },
    imagem2: { tipo: 'imagem', rotulo: 'Segunda pessoa' },
    nome1: { tipo: 'texto', rotulo: 'Nome da primeira', padrao: '' },
    nome2: { tipo: 'texto', rotulo: 'Nome da segunda', padrao: '' },
    numero: { tipo: 'texto', rotulo: 'Número dado', padrao: '' },
    unidade: { tipo: 'texto', rotulo: 'Unidade', padrao: '' },
    vazio: { tipo: 'texto', rotulo: 'Texto do espaço vazio', padrao: '' },
    tempoNumero: { tipo: 'numero', rotulo: 'Número entra', padrao: 1.5 },
    tempoDivide: { tipo: 'numero', rotulo: 'Tela se divide', padrao: 3.7 },
    tempoVazio: { tipo: 'numero', rotulo: 'Espaço vazio aparece', padrao: 6.2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.12 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Segunda: zoom no começo', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Segunda: zoom no fim', padrao: 1.12 },
    focoX2: { tipo: 'numero', rotulo: 'Segunda: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Segunda: foco Y', padrao: 0.3 },
    focoXAte2: { tipo: 'numero', rotulo: 'Segunda: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Segunda: foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const ALTO = 790 // altura das fotos

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const a = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.3 })
  const b = enquadre({ zoomDe: c.zoomDe2, zoomAte: c.zoomAte2, focoX: c.focoX2, focoY: c.focoY2, focoXAte: c.focoXAte2, focoYAte: c.focoYAte2, temposEnquadre: c.temposEnquadre2, pontosEnquadre: c.pontosEnquadre2 }, f, quadros, { zoomAte: 1.12, focoY: 0.3 }, (c.tempoDivide ?? 3.7) * fps)
  const { fundo, texto, destaque } = identidade.paleta
  const div = p(c.tempoDivide ?? 3.7, 0.8, Easing.inOut(Easing.cubic))
  const num = p(c.tempoNumero ?? 1.5, 0.6)
  const vaz = p(c.tempoVazio ?? 6.2, 0.6)
  const larg = 1920 - 966 * div
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  const foto = (src: string, e: { z: number; origem: string }) => <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
  // Os números ficam numa faixa própria, embaixo das fotos: nada tapa os rostos.
  const faixa: React.CSSProperties = { position: 'absolute', left: 0, right: 0, top: ALTO, height: 1080 - ALTO, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, color: fundo }
  const etiqueta = (t: string): React.ReactNode => <div style={{ ...dado, position: 'absolute', left: 60, top: 60, background: texto, color: fundo, fontSize: 60, padding: '10px 28px' }}>{t}</div>
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: larg, height: 1080, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ALTO, overflow: 'hidden' }}>{foto(c.imagem, a)}</div>
        {etiqueta(c.nome1)}
        <div style={{ ...faixa, opacity: num, transform: `translateY(${(1 - num) * 80}px)` }}>
          <div style={{ fontSize: 180, lineHeight: 1, whiteSpace: 'nowrap' }}>{c.numero}</div>
          <div style={{ ...dado, fontSize: 68 }}>{c.unidade}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: larg + 12, top: 0, width: 954, height: 1080, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ALTO, overflow: 'hidden' }}>{foto(c.imagem2, b)}</div>
        {etiqueta(c.nome2)}
        <div style={{ ...faixa, opacity: vaz }}>
          <svg width={380} height={190}><rect x={5} y={5} width={370} height={180} fill="none" stroke={fundo} strokeWidth={4} strokeLinecap="round" strokeDasharray="16 14" opacity={0.8} /></svg>
          <div style={{ ...dado, fontSize: 68 }}>{c.vazio}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: larg, top: 0, width: 12, height: 1080, background: destaque, opacity: div }} />
    </AbsoluteFill>
  )
}
