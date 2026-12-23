import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Pergunta esmagada',
  descricao: 'O personagem solta uma pergunta num balão e um bloco de pedra com um sol cai em cima, amassa o balão e faz a página tremer. Para perguntas castigadas.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem pergunta' },
    pergunta: { tipo: 'texto', rotulo: 'Pergunta no balão', padrao: '' },
    tempoPergunta: { tipo: 'numero', rotulo: 'Balão aparece em (s)', padrao: 0.5 },
    castigo: { tipo: 'texto', rotulo: 'Palavra na pedra', padrao: '' },
    tempoPedra: { tipo: 'numero', rotulo: 'Pedra cai em (s)', padrao: 1.6 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.15 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.2 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
const CHAO = 930, ALTO = 350

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.15, focoY: 0.2 })
  const tp = campos.tempoPedra ?? 1.6
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const quadro = P(0, 0.45, Easing.out(Easing.back(1.2)))
  const nasce = P(campos.tempoPergunta ?? 0.5, 0.35, Easing.out(Easing.back(1.8)))
  const base = -80 + P(tp - 0.06, 0.24, Easing.in(Easing.quad)) * (CHAO - 14 + 80)
  const amassa = Math.max(0.04, Math.min(1, (CHAO - base) / ALTO))
  const k = T - (tp + 0.18)
  const abalo = k > 0 ? Math.exp(-6 * k) : 0
  const sombra = P(tp - 0.35, 0.4)

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translateY(${Math.sin(k * 60) * 16 * abalo}px)` }}>
        <div style={{ position: 'absolute', left: 1040, top: 150, width: 800, height: 800, transform: `translateY(${(1 - quadro) * 950}px) rotate(${(1 - Math.exp(-5 * Math.max(0, k))) * 3.5}deg)`, transformOrigin: '100% 100%' }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}` }} />
        </div>
        <div style={{ position: 'absolute', left: 190, top: CHAO - 8, width: 800, height: 26, borderRadius: '50%', background: '#111', opacity: 0.22 * sombra }} />
        <div style={{ position: 'absolute', left: 150, top: CHAO - ALTO, width: 860, height: ALTO, transformOrigin: '50% 100%', transform: `scale(${1 + (1 - amassa) * 0.16}, ${amassa})` }}>
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${nasce}) rotate(${Math.sin(T * 5) * 1.2 * amassa}deg)`, transformOrigin: '100% 40%', opacity: Math.min(1, nasce * 2) }}>
            <svg width={860} height={ALTO} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <path d="M 60 30 Q 400 -6 720 26 Q 772 34 776 90 L 872 74 L 780 158 Q 786 270 730 300 Q 400 338 70 304 Q 22 296 20 170 Q 16 40 60 30 Z" fill="#fff" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
            </svg>
            <div style={{ position: 'absolute', left: 20, width: 760, top: 0, height: 330, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 150, fontWeight: 700, color: cor }}>{campos.pergunta}</div>
          </div>
        </div>
        <div style={{ position: 'absolute', left: 170, top: base - 460, width: 800, height: 460, transform: `rotate(${-3 * (1 - P(tp, 0.2))}deg)` }}>
          <svg width={800} height={460} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <path d="M 22 18 L 380 4 L 784 20 L 796 240 L 780 452 L 410 460 L 14 448 L 2 220 Z" fill="#A79E8E" stroke={cor} strokeWidth={9} strokeLinejoin="round" />
            <path d="M 60 120 l 70 40 l -20 60 M 720 330 l -60 -30 l 10 -70 M 640 60 l 40 50" fill="none" stroke="#6F675A" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            <g transform="translate(400 160)" stroke={cor} strokeWidth={8} strokeLinecap="round">
              <circle r={66} fill="#F2AE2E" />
              {Array.from({ length: 12 }, (_, i) => { const a = i * 0.5236 + 0.1; return <line key={i} x1={Math.cos(a) * 84} y1={Math.sin(a) * 84} x2={Math.cos(a) * (112 + (i % 3) * 8)} y2={Math.sin(a) * (112 + (i % 3) * 8)} /> })}
            </g>
          </svg>
          {campos.castigo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 292, textAlign: 'center', fontSize: 116, lineHeight: 1.1, fontWeight: 700, color: '#fff', textShadow: contorno(7) }}>{campos.castigo}</div> : null}
        </div>
        {k > 0 ? (
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: Math.max(0, 1 - k * 1.7) }}>
            {Array.from({ length: 10 }, (_, i) => { const e = i < 5 ? -1 : 1, n = i % 5; const q = 1 - Math.exp(-6 * k); return <circle key={i} cx={570 + e * (410 + q * (40 + n * 34))} cy={CHAO - q * (20 + n * 26)} r={(18 + n * 6) * (0.4 + q)} fill="#d9d4c9" stroke={cor} strokeWidth={4} /> })}
          </svg>
        ) : null}
      </AbsoluteFill>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
