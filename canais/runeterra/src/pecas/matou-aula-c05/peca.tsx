import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Matou aula',
  descricao: 'Lista de chamada com vistos e uma falta marcada à mão, enquanto o meme balança pendurado como numa rede. Para quem fugiu da obrigação e está ótimo.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Meme' },
    presentes: { tipo: 'texto', rotulo: 'Presentes (separados por vírgula)', padrao: '' },
    faltou: { tipo: 'texto', rotulo: 'Quem faltou', padrao: '' },
    tempoFalta: num('A falta é marcada em (s)', 0.8),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.12),
    focoX: num('Foco X', 0.3), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111', vermelho = identidade.paleta.destaque ?? '#D62828'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.4 })
  const tf = campos.tempoFalta ?? 0.8
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const nomes = String(campos.presentes ?? '').split(',').map((n) => n.trim()).filter(Boolean).slice(0, 4)
  const balanca = Math.cos(T * 3.4) * 24 * Math.exp(-T * 2.6) + Math.sin(T * 2.1) * 2.2
  const papel = P(0, 0.4, Easing.out(Easing.back(1.3)))
  const batida = T > tf ? Math.exp(-(T - tf) * 9) : 0
  const linha = nomes.length

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 130, top: 270, width: 560, height: 720, transform: `translateY(${(1 - papel) * 860}px) rotate(${-4 - batida * 4}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, background: '#FFFDF3', border: `6px solid ${cor}`, boxShadow: '14px 14px 0 rgba(0,0,0,0.12)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 26, textAlign: 'center', fontSize: 74, fontWeight: 700, lineHeight: 1.1, color: cor }}>chamada</div>
        {[...nomes, campos.faltou ?? ''].map((n, i) => <div key={i} style={{ position: 'absolute', left: 44, top: 162 + i * 132, fontSize: 68, fontWeight: 700, lineHeight: 1.1, color: cor }}>{n}</div>)}
        <svg width={560} height={720} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M 34 ${258 + i * 132} Q 280 ${252 + i * 132} 526 ${259 + i * 132}`} stroke="#C9D4E6" strokeWidth={5} />)}
          {nomes.map((_, i) => {
            const y = 206 + i * 132
            const v = P(0.12 + i * 0.13, 0.16)
            return <path key={i} d={`${caminhoDoTraco([430, y], [454, y + 30], i + 2, Math.min(1, v * 2.5))} ${v > 0.4 ? caminhoDoTraco([454, y + 30], [508, y - 40], i + 9, (v - 0.4) / 0.6) : ''}`} stroke="#2E8B57" strokeWidth={13} />
          })}
          {T > tf ? (
            <g stroke={vermelho} strokeWidth={17}>
              <path d={caminhoDoTraco([436, 158 + linha * 132], [430, 262 + linha * 132], 5, P(tf, 0.12))} />
              <path d={caminhoDoTraco([434, 162 + linha * 132], [512, 154 + linha * 132], 12, P(tf + 0.1, 0.1))} />
              <path d={caminhoDoTraco([434, 208 + linha * 132], [494, 204 + linha * 132], 21, P(tf + 0.19, 0.1))} />
              <path d={`M 400 ${210 + linha * 132} C 396 ${108 + linha * 132} 560 ${104 + linha * 132} 556 ${208 + linha * 132} C 550 ${306 + linha * 132} 396 ${304 + linha * 132} 408 ${190 + linha * 132}`} strokeWidth={10} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(tf + 0.3, 0.3)} />
            </g>
          ) : null}
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 820, top: 360, width: 960, height: 520, transform: `rotate(${balanca}deg)`, transformOrigin: '50% -700px' }}>
        <svg width={960} height={520} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d="M 12 12 L -40 -900 M 948 12 L 1000 -900" stroke="#8A5A2B" strokeWidth={13} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
