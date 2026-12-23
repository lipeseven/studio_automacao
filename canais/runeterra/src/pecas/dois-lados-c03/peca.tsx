import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.08), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Sol que torra e cartão de dois lados',
  descricao: 'Um sol desenhado aquece o quadro, depois cresce e chamusca as bordas da arte; em seguida o quadro gira como um cartão e mostra o outro lado. Para comparações com o sol e histórias de duas faces.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Frente do cartão', padrao: '' }, ...cam('', 'Frente'),
    imagem2: { tipo: 'imagem', rotulo: 'Verso do cartão', padrao: '' }, ...cam('2', 'Verso'),
    tempoSol: num('O sol desce em (s)', 0.5),
    palavra1: txt('Palavra do calor'), tempo1: num('Palavra do calor entra em (s)', 1),
    palavra2: txt('Palavra da queima'), tempo2: num('A arte chamusca em (s)', 2),
    tempoSaem: num('As palavras saem em (s)', 2.8),
    tempoVira: num('O cartão vira em (s)', 4),
  },
}

const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]
const W = 1480, H = 740

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const a1 = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.08, focoY: 1 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const entra = p(0, 0.45, Easing.out(Easing.back(1.1)))
  const desce = p(campos.tempoSol ?? 0.5, 0.8, Easing.bezier(0.16, 1, 0.3, 1))
  const t2 = campos.tempo2 ?? 2
  const torra = p(t2, 0.6, Easing.out(Easing.back(1.6)))
  const vira = p(campos.tempoVira ?? 4, 0.8, Easing.inOut(Easing.cubic))
  const queima = Math.max(0, p(t2, 0.9)) * (1 - p((campos.tempoVira ?? 4) + 0.35, 0.1))
  const sai = p(campos.tempoSaem ?? 2.8, 0.8, Easing.inOut(Easing.cubic))
  const larg = Math.cos(vira * Math.PI)
  const verso = larg < 0
  const arte = verso ? { src: campos.imagem2 || campos.imagem, a: a2 } : { src: campos.imagem, a: a1 }
  const palavra = (t: string, ini: number, x: number) => {
    const e = p(ini, 0.35, Easing.out(Easing.back(1.6)))
    return t ? <div style={{ position: 'absolute', left: x - 400, width: 800, top: 925, textAlign: 'center', fontSize: 100, fontWeight: 700, lineHeight: 1.15, color: cor, opacity: Math.min(1, e) * (1 - sai), transform: `translateY(${(1 - e) * 60 + sai * 50}px)` }}>{t}</div> : null
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 220, top: 165, width: W, height: H, transform: `translateY(${(1 - entra) * 1000 - Math.sin(vira * Math.PI) * 24}px) scaleX(${Math.max(0.012, Math.abs(larg))}) skewY(${Math.sin(vira * Math.PI * 2) * 5}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#222' }}>
          {arte.src ? <Img src={staticFile(arte.src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: arte.a.origem, transform: `scale(${arte.a.z})`, transformOrigin: arte.a.origem }} /> : null}
          {verso ? null : <div style={{ position: 'absolute', inset: 0, opacity: desce * (0.55 + 0.1 * Math.sin(T * 5)) + torra * 0.3, mixBlendMode: 'screen', background: 'radial-gradient(circle at 92% 6%, rgba(255,225,130,0.95) 0%, rgba(255,150,40,0.5) 40%, rgba(255,120,20,0) 85%)' }} />}
          <div style={{ position: 'absolute', inset: 0, opacity: Math.min(1, queima), boxShadow: `inset 0 0 ${60 + 130 * queima}px ${20 + 55 * queima}px rgba(30,12,4,0.95), inset 0 0 ${150 + 160 * queima}px ${60 + 60 * queima}px rgba(214,80,12,0.75)` }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
      </div>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {queima > 0 ? Array.from({ length: 18 }, (_, i) => {
          const k = (i * 0.618) % 1, t = (T * (0.5 + k * 0.4) + k) % 1
          return <circle key={i} cx={240 + k * 1440 + Math.sin(T * 3 + i) * 22} cy={905 - t * 760} r={(1 - t) * (6 + k * 8)} fill={i % 2 ? '#F07A14' : '#FFC93C'} opacity={Math.min(1, queima)} />
        }) : null}
        <g transform={`translate(1690 ${205 - (1 - desce) * 520}) scale(${1 + torra * 0.42 + Math.sin(T * 6) * 0.015}) rotate(${T * 16})`}>
          {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M -20 -108 Q ${Math.sin(T * 5 + i) * 11} -146 ${i % 2 ? 5 : -4} ${-164 - Math.sin(T * 7 + i * 2) * 10} Q 14 -138 21 -107 Z`} transform={`rotate(${i * 32.7 + (i % 3) * 2})`} fill={torra > 0.3 ? '#EE6A12' : '#F2A516'} stroke={cor} strokeWidth={5} strokeLinejoin="round" />)}
          <circle r={104} fill="#FFC93C" stroke={cor} strokeWidth={7} /><circle r={98} fill="#F58A1F" opacity={Math.min(1, torra)} />
        </g>
      </svg>
      {palavra(campos.palavra1, campos.tempo1 ?? 1, 620)}
      {palavra(campos.palavra2, t2, 1300)}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
