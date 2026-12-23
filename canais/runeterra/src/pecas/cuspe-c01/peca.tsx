import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Cuspe na cara',
  descricao: 'Página branca com título e esfera: dois retratos frente a frente; o da esquerda toma impulso e cospe, a gota faz o arco e estoura na cara do outro, que recua; e uma reação (meme) sobe rindo no meio. Para afronta e deboche.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    ...Object.fromEntries((['', '2', '3'] as const).flatMap((n) => {
      const quem = n === '' ? 'Quem cospe' : n === '2' ? 'Quem leva' : 'Reação'
      return [
        [`imagem${n}`, { tipo: 'imagem' as const, rotulo: quem, padrao: '' }],
        [`zoomDe${n}`, { tipo: 'numero' as const, rotulo: `${quem}: zoom inicial`, padrao: 1 }],
        [`zoomAte${n}`, { tipo: 'numero' as const, rotulo: `${quem}: zoom final`, padrao: 1.05 }],
        [`focoX${n}`, { tipo: 'numero' as const, rotulo: `${quem}: foco X`, padrao: 0.5 }],
        [`focoY${n}`, { tipo: 'numero' as const, rotulo: `${quem}: foco Y`, padrao: 0.4 }],
        [`focoXAte${n}`, { tipo: 'numero' as const, rotulo: `${quem}: foco X no fim`, padrao: -1 }],
        [`focoYAte${n}`, { tipo: 'numero' as const, rotulo: `${quem}: foco Y no fim`, padrao: -1 }],
      ]
    })),
    tempoCospe: { tipo: 'numero', rotulo: 'Cospe em (s)', padrao: 0.8 },
    tempoAcerta: { tipo: 'numero', rotulo: 'Acerta em (s)', padrao: 1.5 },
    tempoReacao: { tipo: 'numero', rotulo: 'Reação sobe em (s)', padrao: 1.5 },
  },
}

type Campos = Record<string, unknown> & { titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; imagem2?: string; imagem3?: string; tempoCospe?: number; tempoAcerta?: number; tempoReacao?: number }
type Enq = Parameters<typeof enquadre>[0]
const daArte = (c: Record<string, unknown>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Enq

const LADO = 600, TOPO = 250

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const pad = { zoomAte: 1.05, focoY: 0.4 }
  const a = [enquadre(daArte(campos, ''), frame, quadros, pad), enquadre(daArte(campos, '2'), frame, quadros, pad), enquadre(daArte(campos, '3'), frame, quadros, pad)]
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const tc = campos.tempoCospe ?? 0.8, ta = campos.tempoAcerta ?? 1.5, tr = campos.tempoReacao ?? 1.5

  const chega = p(0, 0.4, Easing.out(Easing.back(1.2)))
  // Toma impulso para trás e avança na hora do cuspe.
  const impulso = interpolate(T, [tc - 0.3, tc - 0.05, tc + 0.08, tc + 0.5], [0, -1, 1.5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) })
  const recuo = T >= ta ? Math.exp(-(T - ta) * 3.5) * Math.cos((T - ta) * 15) * Math.min(1, (T - ta) / 0.05) : 0
  const voo = p(tc, Math.max(0.1, ta - tc), Easing.linear)
  const gx = 700 + voo * 780, gy = 560 - Math.sin(voo * Math.PI) * 230 - voo * 20
  const splat = p(ta, 0.14, Easing.out(Easing.back(2)))
  const escorre = p(ta + 0.15, 1.6)
  const sobe = p(tr, 0.4, Easing.out(Easing.back(1.4)))
  const ri = Math.sin(T * 24) * sobe

  const quadro = (src: string | undefined, e: { z: number; origem: string }, caixa: React.CSSProperties, extra?: React.ReactNode) => src ? (
    <div style={{ position: 'absolute', width: LADO, height: LADO, ...caixa }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
      {extra}
    </div>
  ) : null

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {quadro(campos.imagem, a[0], { left: 130, top: TOPO, transform: `translate(${(1 - chega) * -900 + impulso * 46}px, 0) rotate(${impulso * 4}deg)`, transformOrigin: '50% 100%' })}
      {quadro(campos.imagem2, a[1], { left: 1190, top: TOPO, transform: `translate(${(1 - chega) * 900 + recuo * 60}px, 0) rotate(${recuo * 9}deg)`, transformOrigin: '50% 100%' }, splat > 0 ? (
        <svg width={LADO} height={LADO} viewBox="0 0 600 600" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <g transform={`translate(290 290) scale(${splat})`} fill="#DDF1FF" stroke={cor} strokeWidth={7} strokeLinejoin="round">
            <path d="M -86 -18 Q -120 -62 -62 -58 Q -58 -112 -8 -74 Q 42 -122 52 -62 Q 116 -72 88 -18 Q 132 18 78 38 Q 62 92 12 62 Q -34 106 -50 48 Q -122 44 -86 -18 Z" />
            <path d={`M -30 52 Q -36 ${70 + escorre * 90} -22 ${92 + escorre * 110} Q -4 ${70 + escorre * 90} -8 54`} />
            <path d={`M 34 50 Q 30 ${64 + escorre * 50} 42 ${80 + escorre * 64} Q 56 ${64 + escorre * 50} 54 44`} />
            <circle cx={-150} cy={-70} r={13} /><circle cx={148} cy={-92} r={16} /><circle cx={138} cy={74} r={11} /><circle cx={-132} cy={98} r={10} />
          </g>
        </svg>
      ) : null)}
      {voo > 0 && voo < 1 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <g transform={`translate(${gx} ${gy}) rotate(${interpolate(voo, [0, 1], [-38, 34])})`} fill="#DDF1FF" stroke={cor} strokeWidth={6}>
            <path d="M 34 0 Q 30 26 0 24 Q -34 14 -92 0 Q -34 -14 0 -24 Q 30 -26 34 0 Z" />
            <circle cx={-118} cy={10} r={9} /><circle cx={-142} cy={-8} r={6} />
          </g>
        </svg>
      ) : null}
      {sobe > 0 ? quadro(campos.imagem3, a[2], { left: 660, top: 440, transform: `translateY(${(1 - sobe) * 760 + Math.abs(ri) * -12}px) rotate(${ri * 2.2}deg)` }) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
