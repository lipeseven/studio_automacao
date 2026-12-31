import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Portal para o cume',
  descricao: 'O personagem em círculo cai num portal ao pé da montanha e sai por outro no cume; a trilha se apaga e a palavra da subida é riscada. Para atalhos.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte de quem viaja' },
    tempoAdora: num('Pulo de alegria em (s)', 0.9), tempoPortal: num('Portal abre em (s)', 1.8), tempoCai: num('Cai no portal em (s)', 2.4), tempoCume: num('Sai no cume em (s)', 3.1),
    palavra: { tipo: 'texto', rotulo: 'Palavra riscada', padrao: '' }, tempoPalavra: num('Palavra entra em (s)', 3.6), tempoRisco: num('Palavra é riscada em (s)', 4.1),
    zoomDe: num('Zoom inicial', 1.15), zoomAte: num('Zoom final', 1.3),
    focoX: num('Foco X', 0.4), focoY: num('Foco Y', 0.35), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const D = 430, AX = 400, AY = 930, BX = 1400, BY = 680

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.inOut(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111', vermelho = identidade.paleta.destaque ?? '#D62828'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.3, focoY: 0.35 })
  const ta = campos.tempoAdora ?? 0.9, tp = campos.tempoPortal ?? 1.8, tc = campos.tempoCai ?? 2.4, tu = campos.tempoCume ?? 3.1, tw = campos.tempoPalavra ?? 3.6, tr = campos.tempoRisco ?? 4.1
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const chega = P(0, 0.5, peso)
  const pulo = T > ta ? Math.abs(Math.sin((T - ta) * 7.4)) * 105 * Math.exp(-(T - ta) * 1.9) : 0
  const cai = P(tc, 0.42, Easing.in(Easing.back(1.6)))
  const sai = P(tu, 0.5, Easing.out(Easing.back(1.4)))
  const abreA = P(tp, 0.35, peso) * (1 - P(tc + 0.55, 0.3)), abreB = P(tc + 0.15, 0.4, peso)
  const some = P(tr, 0.5)
  const circulo = (cy: number, giro: number) => (
    <div style={{ position: 'absolute', left: 0, top: cy - D / 2, width: D, height: D, transform: `rotate(${giro}deg)` }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#ddd' }}>
        <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `11px solid ${cor}` }} />
    </div>
  )
  const portal = (x: number, y: number, e: number, k: number, frente: boolean) => e <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${Math.max(0, e)})`}>
      {frente ? (
        <path d="M -272 0 A 272 62 0 0 0 272 0" fill="none" stroke="#FFC93C" strokeWidth={20} />
      ) : (
        <>
          <ellipse rx={272} ry={62} fill="#6B2FA8" stroke="#FFC93C" strokeWidth={20} />
          {[0, 1, 2].map((i) => <ellipse key={i} rx={((T * 0.55 + i / 3 + k) % 1) * 250} ry={((T * 0.55 + i / 3 + k) % 1) * 54} fill="none" stroke="#F08CF0" strokeWidth={7} opacity={0.8} />)}
        </>
      )}
      {frente ? [0, 1, 2, 3, 4, 5].map((i) => {
        const q = (T * 0.8 + i * 0.17 + k) % 1
        return <path key={i} d="M 0 -17 l 5 12 l 12 5 l -12 5 l -5 12 l -5 -12 l -12 -5 l 12 -5 Z" fill="#F08CF0" stroke={cor} strokeWidth={3} opacity={Math.sin(q * Math.PI)} transform={`translate(${-230 + i * 92} ${-q * 150}) scale(${1.3})`} />
      }) : null}
    </g>
  )

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d="M 640 1100 L 790 950 L 900 965 L 1080 800 L 1170 780 Q 1260 690 1330 684 L 1480 684 Q 1560 700 1620 790 L 1730 850 L 1950 1010 V 1100 Z" fill="#E2DCCF" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
        <path d="M 1170 780 Q 1260 690 1330 684 L 1480 684 Q 1560 700 1620 790 L 1540 766 L 1480 810 L 1410 758 L 1330 806 L 1260 766 Z" fill="#fff" stroke={cor} strokeWidth={7} strokeLinejoin="round" />
        {Array.from({ length: 17 }, (_, i) => {
          const q = i / 16
          const x = 800 + q * 530 + Math.sin(q * 17) * 46, y = 1040 - q * 330
          const voa = Math.max(0, some * 1.6 - q * 0.6)
          return <circle key={i} cx={x + voa * 40} cy={y + voa * voa * 260} r={9} fill={cor} opacity={P(0.2 + i * 0.03, 0.15) * Math.max(0, 1 - voa)} />
        })}
        {portal(AX, AY, abreA, 0, false)}
        {portal(BX, BY, abreB, 0.4, false)}
      </svg>
      <div style={{ position: 'absolute', left: AX - D / 2, top: 0, width: D, height: AY + 8, overflow: 'hidden' }}>
        {cai < 1 ? circulo(AY - 30 - D / 2 - pulo + (1 - chega) * 900 + cai * (D + 70), Math.sin(T * 3) * 4 + cai * 20) : null}
      </div>
      <div style={{ position: 'absolute', left: BX - D / 2, top: 0, width: D, height: BY + 8, overflow: 'hidden' }}>
        {sai > 0 ? circulo(BY + D / 2 + 20 - sai * (D + 42) + Math.sin(T * 3) * 7, (1 - sai) * -24 + Math.sin(T * 2.6) * 4) : null}
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {portal(AX, AY, abreA, 0, true)}
        {portal(BX, BY, abreB, 0.4, true)}
      </svg>
      {campos.palavra ? (
        <div style={{ position: 'absolute', left: 100, width: 660, top: 520, textAlign: 'center', opacity: Math.min(1, P(tw, 0.3)), transform: `translateY(${(1 - P(tw, 0.4, peso)) * 160}px)` }}>
          <span style={{ position: 'relative', display: 'inline-block', fontSize: 136, fontWeight: 700, lineHeight: 1.15, color: cor }}>{campos.palavra}<Rasura progresso={P(tr, 0.35)} cor={vermelho} semente={11} espessura={16} /></span>
        </div>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
