import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Vídeo que viraliza',
  descricao: 'Um vídeo da internet na página: o botão de tocar é apertado, o vídeo roda e, na palavra, ele cresce até tomar a tela com corações subindo. Para o que viralizou.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    video: { tipo: 'video', rotulo: 'Vídeo' },
    videoInicio: { tipo: 'numero', rotulo: 'Início no vídeo (s)', padrao: 0 },
    proporcao: { tipo: 'numero', rotulo: 'Proporção útil do vídeo (largura ÷ altura)', padrao: 1.78 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    tempoToca: { tipo: 'numero', rotulo: 'O vídeo começa a tocar em (s)', padrao: 0.35 },
    nome: { tipo: 'texto', rotulo: 'Nome', padrao: '' },
    tempoNome: { tipo: 'numero', rotulo: 'Nome entra em (s)', padrao: 0.5 },
    detalhe: { tipo: 'texto', rotulo: 'Detalhe ao lado do nome', padrao: '' },
    tempoDetalhe: { tipo: 'numero', rotulo: 'Detalhe entra em (s)', padrao: 2.1 },
    tempoViraliza: { tipo: 'numero', rotulo: 'Viraliza em (s)', padrao: 4.3 },
  },
}

type Campos = CamposEnquadre & { titulo?: string; esfera?: string; video: string; videoInicio?: number; proporcao?: number; tempoToca?: number; nome?: string; tempoNome?: number; detalhe?: string; tempoDetalhe?: number; tempoViraliza?: number }
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.3))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#000'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const tt = campos.tempoToca ?? 0.35, tv = campos.tempoViraliza ?? 4.3
  const entra = P(0, 0.32, Easing.out(Easing.cubic)), g = P(tv, 0.6, Easing.inOut(Easing.cubic))
  const m = (a: number, b: number) => a + (b - a) * g
  const prop = campos.proporcao ?? 1.78
  const w = m(1400, 1920), h = m(1400 / 2.33, 1080)
  // Só a parte útil do vídeo aparece: as faixas pretas de cima e de baixo ficam fora do quadro.
  const vw = Math.max(w, h * prop), vh = Math.max(vw * (9 / 16), h)
  const fx = parseFloat(origem) / 100
  const aperta = P(tt - 0.12, 0.12, Easing.linear), some = P(tt, 0.2, Easing.linear)
  const nome = P(campos.tempoNome ?? 0.5, 0.35), det = P(campos.tempoDetalhe ?? 2.1, 0.35)
  const deToca = Math.round(tt * fps)
  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 850, display: 'flex', justifyContent: 'center', gap: 34, fontSize: 104, fontWeight: 700, lineHeight: 1.3, color: cor, whiteSpace: 'nowrap', opacity: 1 - Math.min(1, g * 2) }}>
        <div style={{ opacity: Math.min(1, nome), transform: `translateY(${(1 - nome) * 90}px)` }}>{campos.nome}</div>
        <div style={{ opacity: Math.min(1, det), transform: `translateX(${(1 - det) * 160}px)` }}>{campos.detalhe}</div>
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor }}>{campos.titulo}</div> : null}
      <div style={{ position: 'absolute', left: m(260, 0), top: m(195, 0), width: w, height: h, transform: `translateX(${(1 - entra) * 1700}px) scale(${1 - Math.sin(aperta * Math.PI) * 0.025})` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: m(10, 0), background: '#17132B' }}>
          <Sequence from={deToca} layout="none">
            <div style={{ position: 'absolute', left: (w - vw) * fx, top: (h - vh) / 2, width: vw, height: vh, transform: `scale(${z})`, transformOrigin: origem }}>
              <Video src={staticFile(campos.video)} muted trimBefore={Math.round((campos.videoInicio ?? 0) * fps)} objectFit="cover" style={{ width: '100%', height: '100%' }} />
            </div>
          </Sequence>
          {some < 1 ? (
            <svg width="100%" height="100%" viewBox="0 0 1400 600" style={{ position: 'absolute', inset: 0, opacity: 1 - some, background: '#17132B' }}>
              <g transform={`translate(700 300) scale(${1 - aperta * 0.18 + some * 0.7})`}><path d="M -62 -92 Q -66 -100 -54 -95 L 96 -6 Q 104 0 95 6 L -52 96 Q -66 101 -64 88 Z" fill="#fff" /></g>
            </svg>
          ) : null}
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: m(10, 0), opacity: 1 - g }} />
      </div>
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: 1 - g }} /> : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {Array.from({ length: 26 }, (_, i) => {
          const t = T - tv - rnd(i) * 0.5
          if (t <= 0) return null
          const s = 0.7 + rnd(i + 40) * 1.3
          const x = (i % 2 ? 1420 + rnd(i + 9) * 440 : 60 + rnd(i + 9) * 380) + Math.sin(t * 6 + i) * 26
          return <path key={i} transform={`translate(${x} ${1150 - t * (900 + rnd(i + 70) * 500)}) rotate(${Math.sin(t * 5 + i) * 16}) scale(${s * Math.min(1, t * 6)})`} d="M 0 38 C -60 -4 -44 -46 -18 -42 C -6 -40 0 -28 1 -20 C 4 -32 14 -42 26 -40 C 50 -34 52 2 0 38 Z" fill={identidade.paleta.destaque ?? '#E3172D'} stroke="#fff" strokeWidth={6} strokeLinejoin="round" />
        })}
      </svg>
    </AbsoluteFill>
  )
}
