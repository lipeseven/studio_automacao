import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Buraco no texto',
  descricao: 'Ao lado da arte, um pergaminho se escreve sozinho linha a linha, cheio de sóis; na palavra, um buraco em forma de lua se abre no meio do texto. Para omissões descobertas na leitura.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem lê' },
    tempoEscreve: { tipo: 'numero', rotulo: 'Texto começa a se escrever em (s)', padrao: 1 },
    tempoBuraco: { tipo: 'numero', rotulo: 'Buraco se abre em (s)', padrao: 4 },
    legenda: { tipo: 'texto', rotulo: 'Legenda', padrao: '' },
    tempoLegenda: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 5 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.2 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.3 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & Record<string, any>
const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 2.1) * 43758.5453; return x - Math.floor(x) }
const LINHAS = 9
const linha = (n: number) => {
  let d = `M 130 ${92 + n * 64}`
  for (let x = 130, i = 0; x < 720; i++) {
    const p = 12 + rnd(n * 60 + i) * 12, h = 10 + rnd(n * 31 + i) * 20
    d += rnd(n * 17 + i * 3) > 0.86 ? ` m ${p + 6} 0` : ` q ${p / 2} ${i % 2 ? h : -h} ${p} 0`
    x += p
  }
  return d
}
const RISCOS = Array.from({ length: LINHAS }, (_, n) => linha(n))
const LUA = 'M -40 -170 C 90 -190 190 -90 185 20 C 180 130 80 200 -50 172 C 40 130 82 70 80 0 C 78 -70 40 -130 -40 -170 Z'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.4))
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.3 })
  const te = campos.tempoEscreve ?? 1, tb = campos.tempoBuraco ?? 4
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const folha = P(0.15, 0.6, peso)
  const escrito = interpolate(T, [te, tb - 0.25], [0, LINHAS], lim)
  const atual = Math.min(LINHAS - 1, Math.floor(escrito))
  const fura = P(tb, 0.5, peso)
  const leg = P(campos.tempoLegenda ?? 5, 0.45, peso)
  // Quem lê se inclina para o papel quando descobre o buraco.
  const chega = P(tb, 0.7)

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 1020, top: 160, width: 800, height: 690, transform: `translateY(${(1 - folha) * 1000}px) rotate(${1.6 + Math.sin(T * 1.4) * 0.5 - fura * 2.4}deg)` }}>
        <svg width={800} height={690} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d="M 8 14 Q 210 -6 400 10 T 794 6 Q 806 200 790 350 T 798 682 Q 600 698 390 680 T 4 686 Q -8 500 10 340 T 8 14 Z" fill="#EFDDB4" stroke={cor} strokeWidth={6} strokeLinejoin="round" />
          {escrito > 0 && escrito < LINHAS ? <rect x={62} y={58 + atual * 64} width={interpolate(escrito - atual, [0, 1], [60, 680], lim)} height={60} rx={14} fill="#FFC94A" opacity={0.5} /> : null}
          {RISCOS.map((d, n) => {
            const q = Math.max(0, Math.min(1, escrito - n))
            if (q <= 0) return null
            const y = 92 + n * 64
            return (
              <g key={n} fill="none" stroke="#4A3318" strokeLinecap="round">
                <g stroke="#C77F12" strokeWidth={5}>
                  <circle cx={92} cy={y} r={11 * Math.min(1, q * 5)} fill="#F2AE2E" />
                  {q > 0.15 ? Array.from({ length: 8 }, (_, r) => <line key={r} x1={92 + Math.cos(r * 0.785) * 17} y1={y + Math.sin(r * 0.785) * 17} x2={92 + Math.cos(r * 0.785) * 24} y2={y + Math.sin(r * 0.785) * 24} />) : null}
                </g>
                <path d={d} strokeWidth={6} style={{ clipPath: `inset(-40px ${(1 - q) * 100}% -40px -10px)` }} />
              </g>
            )
          })}
          {fura > 0 ? (
            <g transform={`translate(400 345) rotate(${(1 - fura) * -50}) scale(${fura * 1.25})`}>
              <path d={LUA} fill="#8A5A22" stroke="#8A5A22" strokeWidth={26} strokeLinejoin="round" opacity={0.55} />
              <path d={LUA} fill={fundo} stroke="#3B2409" strokeWidth={8} strokeLinejoin="round" />
            </g>
          ) : null}
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 110, top: 150, width: 820, height: 800, transform: `translateX(${chega * 34}px) rotate(${chega * 2.2}deg)`, transformOrigin: '50% 100%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `5px solid ${cor}` }} />
      </div>
      {campos.legenda ? <div style={{ position: 'absolute', left: 980, width: 900, top: 892, textAlign: 'center', fontSize: 84, fontWeight: 700, color: cor, opacity: Math.min(1, leg), transform: `translateY(${(1 - leg) * 60}px)` }}>{campos.legenda}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
