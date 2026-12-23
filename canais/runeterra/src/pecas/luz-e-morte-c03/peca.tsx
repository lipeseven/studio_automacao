import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })

export const meta: MetaDaPeca = {
  nome: 'Luz de um lado, morte do outro',
  descricao: 'Citação sobre arte em tela cheia: na primeira palavra-chave metade da arte se ilumina e brasas sobem; na segunda a outra metade vira cinza e escuridão, com a divisa rasgada no meio. As palavras-chave ficam vermelhas na fala.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.12), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.2), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    citacao: txt('Citação'), tempoCitacao: num('Citação entra em (s)', 1),
    destaque1: txt('Palavra da luz'), tempoLuz: num('A luz acende em (s)', 2),
    destaque2: txt('Palavra da morte'), tempoMorte: num('A sombra cai em (s)', 3),
    divisa: num('Divisa na tela, X (0 a 1)', 0.5),
  },
}

const contorno = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const vermelho = identidade.paleta.destaque ?? '#D62828'
  const a = enquadre(campos, frame, quadros, { zoomAte: 1.12, focoY: 0.2 })
  const tl = campos.tempoLuz ?? 2, tm = campos.tempoMorte ?? 3
  const luz = p(tl, 0.5), morte = p(tm, 0.55, Easing.inOut(Easing.cubic))
  const cit = p(campos.tempoCitacao ?? 1, 0.45)
  const X = (campos.divisa ?? 0.5) * 1920
  // Divisa rasgada, que desce como um corte.
  const borda = Array.from({ length: 13 }, (_, i) => [X + 110 - i * 18 + (i % 2 ? 24 : -20) + Math.sin(i * 5.3) * 12, i * 90] as const)
  const poli = (dir: boolean) => `polygon(${dir ? '1920px 0px' : '0px 0px'}, ${borda.map(([x, y]) => `${x}px ${y}px`).join(', ')}, ${dir ? '1920px 1080px' : '0px 1080px'})`
  const arte = (filtro: string) => <div style={{ position: 'absolute', inset: 0, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: filtro }}><Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem }} /></div>
  const palavras = String(campos.citacao ?? '').split(' ')
  const limpa = (s: unknown) => String(s ?? '').replace(/[.,;:"“”]/g, '').toLowerCase()

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      {arte(`brightness(${0.85 + luz * 0.05})`)}
      <div style={{ position: 'absolute', inset: 0, clipPath: poli(false), opacity: luz }}>
        {arte('brightness(1.25) saturate(1.25)')}
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 40% 45%, rgba(255,225,140,0.5), rgba(255,170,60,0.12) 60%, rgba(255,150,40,0) 100%)', opacity: 0.8 + 0.2 * Math.sin(T * 5) }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 ${(1 - morte) * 100}% 0)` }}>
        <div style={{ position: 'absolute', inset: 0, clipPath: poli(true) }}>{arte('grayscale(1) brightness(0.33) contrast(1.15)')}</div>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}><path d={borda.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ')} fill="none" stroke="#fff" strokeWidth={9} strokeLinejoin="round" /></svg>
      </div>
      {Array.from({ length: 34 }, (_, i) => {
        const k = (i * 0.618) % 1, dir = i % 2 === 1
        const anda = (T * (90 + k * 150) + k * 1100 + i * 40) % 1140
        const x = dir ? X + 130 + k * (1920 - X - 130) : k * (X - 130)
        return <div key={i} style={{ position: 'absolute', left: x + Math.sin(T * 1.6 + i) * 30, top: dir ? anda - 30 : 1110 - anda, width: 7 + k * 11, height: 7 + k * 11, borderRadius: '50%', background: dir ? '#8b8b8b' : '#FFD98A', opacity: (dir ? morte : luz) * 0.8 }} />
      })}
      {campos.citacao ? (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, padding: '26px 60px 32px', background: 'rgba(8,8,14,0.72)', textAlign: 'center', fontSize: 92, fontWeight: 700, lineHeight: 1.15, color: '#fff', opacity: cit, transform: `translateY(${(1 - cit) * 130}px)` }}>
          {palavras.map((w, i) => {
            const l = limpa(w)
            const aceso = (l === limpa(campos.destaque1) && T >= tl) || (l === limpa(campos.destaque2) && T >= tm)
            return <span key={i} style={{ color: aceso ? vermelho : '#fff', textShadow: aceso ? contorno(3).replace(/#111/g, '#fff') : contorno(5) }}>{w}{i < palavras.length - 1 ? ' ' : ''}</span>
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
