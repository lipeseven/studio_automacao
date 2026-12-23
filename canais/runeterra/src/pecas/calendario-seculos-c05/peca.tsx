import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Calendário que dispara',
  descricao: 'Um calendário mostra o tempo que o personagem acha que passou; as folhas disparam, voam contra o quadro da arte, que envelhece e ganha teia, até cair o tempo de verdade. Para enganos sobre a passagem do tempo.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    antes: { tipo: 'texto', rotulo: 'Folha inicial', padrao: 'hoje' },
    achava: { tipo: 'texto', rotulo: 'Tempo que ele achava', padrao: '' }, tempoAchava: num('Folha vira em (s)', 1.4),
    tempoDispara: num('Folhas disparam em (s)', 2.1),
    verdade: { tipo: 'texto', rotulo: 'Tempo de verdade', padrao: '' }, tempoVerdade: num('Tempo de verdade cai em (s)', 3.1),
    zoomDe: num('Zoom inicial', 1.05), zoomAte: num('Zoom final', 1.25),
    focoX: num('Foco X', 0.6), focoY: num('Foco Y', 0.4), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const CW = 620, CH = 560

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.25, focoY: 0.4 })
  const ta = campos.tempoAchava ?? 1.4, td = campos.tempoDispara ?? 2.1, tv = campos.tempoVerdade ?? 3.1
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const N = 10, passo = Math.max(0.05, (tv - td) / N)
  const anos = Array.from({ length: N }, (_, i) => (i === 0 ? campos.achava ?? '' : `${[7, 19, 42, 88, 130, 175, 230, 310, 390][i - 1]} anos`))
  const folhas = [{ t: ta, txt: campos.antes ?? 'hoje' }, ...anos.map((txt, i) => ({ t: td + i * passo, txt }))]
  const visivel = T < ta ? campos.antes : T < td ? campos.achava : T < tv ? anos[Math.min(N - 1, Math.floor((T - td) / passo) + 1)] ?? anos[N - 1] : campos.verdade
  const velho = P(td, tv - td + 0.4, Easing.inOut(Easing.quad))
  const cai = P(tv, 0.32, peso)
  const baque = T > tv ? Math.exp(-(T - tv) * 6) : 0
  const pancada = T > td ? Math.sin((T - td) * 31) * velho * (1 - P(tv, 0.4)) : 0
  const chega = P(0, 0.45, peso)
  const face = (txt: string, grande = false): React.ReactNode => (
    <div style={{ position: 'absolute', inset: 0, background: '#FFFDF3', border: `6px solid ${cor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: grande ? 136 : 116, fontWeight: 700, lineHeight: 1, color: cor, whiteSpace: 'nowrap' }}>{txt}</div>
  )

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 930, top: 300, width: 880, height: 560, transform: `translate(${(1 - chega) * 1100 + pancada * 9}px, ${baque * 12}px) rotate(${2 + pancada * 1.1 + cai * 5}deg)`, transformOrigin: '100% 0%' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `sepia(${velho * 0.85}) saturate(${1 - velho * 0.35}) brightness(${1 - velho * 0.12})` }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `6px solid ${cor}` }} />
        <svg width={880} height={560} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round">
          {['M 6 6 L 230 40', 'M 6 6 L 190 160', 'M 6 6 L 50 230', 'M 80 18 Q 78 58 66 58 Q 40 58 20 84', 'M 150 28 Q 134 96 118 102 Q 70 104 34 156', 'M 214 38 Q 186 134 168 142 Q 100 146 46 214'].map((d, i) => <path key={i} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - P(tv - 0.5 + i * 0.09, 0.3)} opacity={T > tv - 0.5 + i * 0.09 ? 0.95 : 0} />)}
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 170, top: 340, width: CW, height: CH, transform: `translateY(${(1 - chega) * 800 + baque * 26}px) rotate(${-3 + baque * -3}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: 'translate(16px, 16px)', background: '#E2DCCF', border: `6px solid ${cor}` }} />
        {face(T >= tv ? '' : String(visivel ?? ''))}
        {T >= tv ? <div style={{ position: 'absolute', inset: 0, transform: `scale(${1.7 - 0.7 * cai})`, opacity: Math.min(1, cai * 2) }}>{face(String(campos.verdade ?? ''), true)}</div> : null}
        {folhas.map((f, i) => {
          const q = (T - f.t) / 0.75
          if (q < 0 || q > 1) return null
          return (
            <div key={i} style={{ position: 'absolute', inset: 0, transformOrigin: '50% 0%', opacity: Math.min(1, (1 - q) * 3), transform: `translate(${q * q * (1050 + (i % 3) * 170)}px, ${-Math.sin(q * 2.4) * (230 + (i % 4) * 60) + q * q * 330}px) rotate(${q * (90 + (i % 3) * 60) * (i % 2 ? 1 : -1)}deg) scale(${1 - q * 0.45})` }}>{face(f.txt)}</div>
          )
        })}
        <div style={{ position: 'absolute', left: -14, right: -14, top: -52, height: 82, background: '#6B4FC0', border: `6px solid ${cor}`, borderRadius: 14 }} />
        {[0.22, 0.5, 0.78].map((k) => <div key={k} style={{ position: 'absolute', left: k * CW - 15, top: -84, width: 30, height: 78, borderRadius: 16, background: '#fff', border: `6px solid ${cor}`, boxSizing: 'border-box' }} />)}
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
