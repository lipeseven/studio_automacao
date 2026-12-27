import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Foto que encolhe até a vaga na fila',
  descricao: 'A foto em tela cheia recebe duas tarjas e depois encolhe até ocupar a vaga dela numa fila de posições; as da frente ficam em contorno tracejado.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    tarja1: { tipo: 'texto', rotulo: 'Tarja 1', padrao: '' },
    tarja2: { tipo: 'texto', rotulo: 'Tarja 2', padrao: '' },
    titulo: { tipo: 'texto', rotulo: 'Título da fila', padrao: '' },
    posicao: { tipo: 'numero', rotulo: 'Posição', padrao: 4 },
    tempoTarja1: { tipo: 'numero', rotulo: 'Tarja 1 entra', padrao: 0.3 },
    tempoTarja2: { tipo: 'numero', rotulo: 'Tarja 2 entra', padrao: 0.7 },
    tempoEncolhe: { tipo: 'numero', rotulo: 'Foto encolhe', padrao: 2.5 },
    tempoPosicao: { tipo: 'numero', rotulo: 'Posição acende', padrao: 5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.15 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.6 })
  const { fundo, texto, destaque, apoio } = identidade.paleta
  const te = c.tempoEncolhe ?? 2.5
  const enc = p(te, 0.9, Easing.inOut(Easing.cubic))
  const pos = Math.max(1, Math.min(6, Math.round(c.posicao ?? 4)))
  const acende = p(c.tempoPosicao ?? 5, 0.5)
  const vao = 40
  const lv = (1920 - 200 - vao * (pos - 1)) / pos
  const av = 470
  const topo = 460
  const xv = (i: number) => 100 + i * (lv + vao)
  const m = (de: number, ate: number) => de + (ate - de) * enc
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ ...dado, position: 'absolute', left: 100, top: 76, fontSize: 76, color: texto, opacity: p(te + 0.5, 0.5) }}>{c.titulo}</div>
      {Array.from({ length: pos }, (_, i) => {
        const e = i === pos - 1 ? p(te + 0.4, 0.5) : p(te + 0.45 + i * 0.45, 0.6)
        const nosso = i === pos - 1
        return (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', left: xv(i), width: lv, top: 200, textAlign: 'center', fontSize: 230, lineHeight: 1, color: nosso ? destaque : apoio, opacity: nosso ? acende : e * 0.75, transform: `translateY(${(1 - (nosso ? acende : e)) * 60}px)` }}>{i + 1}º</div>
            {!nosso ? <svg width={lv} height={av} style={{ position: 'absolute', left: xv(i), top: topo, opacity: e }}><rect x={5} y={5} width={lv - 10} height={av - 10} fill="none" stroke={apoio} strokeWidth={4} strokeLinecap="round" strokeDasharray="16 14" /></svg> : null}
          </React.Fragment>
        )
      })}
      <div style={{ position: 'absolute', left: m(0, xv(pos - 1)), top: m(0, topo), width: m(1920, lv), height: m(1080, av), overflow: 'hidden', boxShadow: `0 ${30 * enc}px ${70 * enc}px rgba(0,0,0,.4)` }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        <div style={{ position: 'absolute', inset: 0, border: `10px solid ${destaque}`, opacity: acende }} />
      </div>
      {[c.tarja1, c.tarja2].map((t: string, i: number) => {
        const e = p(i ? c.tempoTarja2 ?? 0.7 : c.tempoTarja1 ?? 0.3, 0.45)
        const sai = p(te - 0.25, 0.45, Easing.inOut(Easing.cubic))
        return t ? <div key={i} style={{ ...dado, position: 'absolute', left: 90, bottom: 90 + (1 - i) * 150, background: i ? destaque : texto, color: '#fff', fontSize: 100, padding: '12px 34px', opacity: 1 - sai, transform: `translateX(${-sai * 160}px)`, clipPath: `inset(0 ${(1 - e) * 100}% 0 0)` }}>{t}</div> : null
      })}
    </AbsoluteFill>
  )
}
