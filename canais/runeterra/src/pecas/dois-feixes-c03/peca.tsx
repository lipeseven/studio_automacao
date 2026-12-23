import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.08), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.2), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Dois feixes do céu',
  descricao: 'Uma coluna de luz prateada desce sobre um quadro, que passa a flutuar; outro quadro sobe para ajudar, estica-se até ele e leva um feixe dourado em cheio. Para poderes que caem do céu sobre duas pessoas.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    imagem: { tipo: 'imagem', rotulo: 'Quem está na coluna de luz', padrao: '' }, ...cam('', 'Coluna'),
    imagem2: { tipo: 'imagem', rotulo: 'Quem leva o feixe', padrao: '' }, ...cam('2', 'Feixe'),
    tempoVe: num('A arte da coluna clareia em (s)', 1.5),
    tempoColuna: num('A coluna de luz desce em (s)', 2.5),
    tempoAjuda: num('O segundo quadro sobe em (s)', 4),
    tempoFeixe: num('O feixe dourado desce em (s)', 6),
  },
}

const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const a1 = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.2 })
  const ta = campos.tempoAjuda ?? 4
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.08, focoY: 0.2 }, Math.round(ta * fps))
  const tc = campos.tempoColuna ?? 2.5, tf = campos.tempoFeixe ?? 6
  // Chegada exausta: sobe em dois arrancos e a vista balança com a respiração, até ver a amiga.
  const s1 = p(0, 0.5), s2 = p(0.6, 0.55, Easing.inOut(Easing.cubic))
  const ve = p(campos.tempoVe ?? 1.5, 0.6)
  const folego = Math.sin(T * 5) * 15 * (1 - ve)
  const col = p(tc, 0.7, Easing.bezier(0.16, 1, 0.3, 1))
  const flutua = col * (-26 + Math.sin(T * 2) * 13)
  const ajuda = p(ta, 0.5, Easing.out(Easing.back(1.3)))
  const estica = p(ta + 0.3, 0.7, Easing.inOut(Easing.cubic))
  const feixe = p(tf, 0.22, Easing.in(Easing.quad))
  const q = Math.max(0, T - tf - 0.22)
  const imp = q > 0 ? 1 - Math.exp(-q * 9) : 0
  const treme = q > 0 ? Math.sin(q * 62) * Math.exp(-q * 5) : 0
  const ALVO = [500, 610]

  const quadro = (src: string, a: { z: number; origem: string }, caixa: React.CSSProperties, luz: string, forca: number, filtro: string) => (
    <div style={{ position: 'absolute', ...caixa }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: filtro }} />
        <div style={{ position: 'absolute', inset: 0, background: luz, opacity: forca, mixBlendMode: 'screen' }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
    </div>
  )

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${treme * 16}px, ${folego + treme * 12}px)` }}>
        <div style={{ position: 'absolute', left: 1000, top: -40, width: 780, height: 1160 * col, background: 'linear-gradient(90deg, rgba(150,180,225,0) 0%, rgba(150,180,225,0.65) 16%, rgba(226,236,250,0.95) 50%, rgba(150,180,225,0.65) 84%, rgba(150,180,225,0) 100%)' }} />
        {col > 0 ? Array.from({ length: 16 }, (_, i) => {
          const k = (i * 0.618) % 1
          const y = 1100 - ((T * (190 + k * 220) + k * 1200) % 1200)
          return <div key={i} style={{ position: 'absolute', left: 1070 + k * 640, top: y, width: 7, height: 50 + k * 70, borderRadius: 6, background: '#7E9CCB', opacity: 0.55 * col }} />
        }) : null}
        {campos.imagem ? quadro(campos.imagem, a1, { left: 1080, top: 175, width: 620, height: 770, transform: `translateY(${(1 - s1) * 640 + (1 - s2) * 330 + flutua}px)` }, 'linear-gradient(90deg, rgba(140,170,255,0) 8%, rgba(225,236,255,0.8) 50%, rgba(140,170,255,0) 92%)', col * (0.55 + 0.12 * Math.sin(T * 6)), `brightness(${0.35 + 0.65 * ve}) grayscale(${0.6 * (1 - ve)})`) : null}
        {campos.imagem2 && ajuda > 0 ? quadro(campos.imagem2, a2, { left: 170 + estica * 130 - imp * 130, top: 330 + imp * 60, width: 680, height: 560, transformOrigin: '20% 100%', transform: `translateY(${(1 - ajuda) * 900}px) rotate(${estica * 5 * (1 - imp) - imp * 8 + treme * 3}deg)` }, 'radial-gradient(circle at 48% 45%, rgba(255,250,215,1) 0%, rgba(255,190,50,0.75) 35%, rgba(255,140,20,0) 78%)', imp * (0.42 + 0.5 * Math.exp(-q * 3)), 'none') : null}
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {feixe > 0 ? [{ w: 170, c: '#FFC22E', o: 0.45 }, { w: 105, c: '#FFD968', o: 0.85 }, { w: 46, c: '#FFF9E0', o: 1 }].map((k) => (
            <line key={k.w} x1={900} y1={-120} x2={900 + (ALVO[0] - 900) * feixe} y2={-120 + (ALVO[1] + 120) * feixe} stroke={k.c} strokeWidth={k.w * (1 + Math.sin(T * 34) * 0.06) * (1 - 0.45 * p(tf + 0.8, 0.8))} strokeLinecap="round" opacity={k.o} />
          )) : null}
          {q > 0 ? Array.from({ length: 14 }, (_, i) => {
            const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.2, r = 120 + (1 - Math.exp(-q * 5)) * (330 + (i % 4) * 70)
            return <line key={i} x1={ALVO[0] + Math.cos(ang) * r} y1={ALVO[1] + Math.sin(ang) * r} x2={ALVO[0] + Math.cos(ang) * (r + 80)} y2={ALVO[1] + Math.sin(ang) * (r + 80)} stroke="#F2A516" strokeWidth={16} strokeLinecap="round" opacity={Math.max(0, 1 - q * 1.5)} />
          }) : null}
        </svg>
      </AbsoluteFill>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
