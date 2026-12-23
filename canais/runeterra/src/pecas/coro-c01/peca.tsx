import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Grito e coro',
  descricao: 'Arte em tela cheia que se ergue de baixo; um nome é gritado em letras enormes e o coro o repete ao redor, cada voz no seu instante, até que uma luz acende num ponto da arte. Para gritos de guerra, nomes repetidos e coragem que contagia.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1.15 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    doBranco: { tipo: 'booleano', rotulo: 'Começa saindo do branco', padrao: false },
    nome: { tipo: 'texto', rotulo: 'Nome gritado', padrao: '' },
    tempoGrito: { tipo: 'numero', rotulo: 'Grito em (s)', padrao: 1 },
    temposCoro: { tipo: 'texto', rotulo: 'Instantes do coro (s, separados por espaço; até 6)', padrao: '' },
    tempoLuz: { tipo: 'numero', rotulo: 'A luz acende em (s; -1 = não)', padrao: -1 },
    luzX: { tipo: 'numero', rotulo: 'Ponto da luz, X (0 a 1)', padrao: 0.9 },
    luzY: { tipo: 'numero', rotulo: 'Ponto da luz, Y (0 a 1)', padrao: 0.1 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho do grito (px)', padrao: 210 },
  },
}

type Campos = Parameters<typeof enquadre>[0] & { imagem: string; doBranco?: boolean; nome?: string; tempoGrito?: number; temposCoro?: string; tempoLuz?: number; luzX?: number; luzY?: number; tamanho?: number }
const contorno = (r: number) =>
  Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #111`).join(', ')
// Vozes ao redor do grito: posição (0 a 1), tamanho relativo e inclinação fixa.
const VOZES = [[0.14, 0.17, 0.42, -6], [0.37, 0.2, 0.5, 4], [0.11, 0.72, 0.52, 5], [0.34, 0.74, 0.4, -4], [0.19, 0.9, 0.46, -3], [0.42, 0.9, 0.5, 6]]

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1, focoY: 0.5 })
  const ergue = p(0, 0.95, Easing.out(Easing.back(1.1)))
  const tg = campos.tempoGrito ?? 1
  const grito = campos.nome ? p(tg, 0.28, Easing.out(Easing.back(2))) : 0
  const coro = String(campos.temposCoro ?? '').split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite).slice(0, VOZES.length)
  // Cada voz empurra a arte um pouco.
  const abalo = [tg, ...coro].reduce((s, t, i) => (T >= t ? s + Math.exp(-(T - t) * 8) * (i ? 0.45 : 1) : s), 0)
  const luz = (campos.tempoLuz ?? -1) >= 0 ? p(campos.tempoLuz as number, 0.4) : 0
  const tam = campos.tamanho ?? 210
  const texto = (x: number, y: number, t: number, giro: number, e: number, chave: string) => (
    <div key={chave} style={{ position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%, -50%) rotate(${giro}deg) scale(${0.55 + 0.45 * e})`, opacity: Math.min(1, e * 1.5), fontSize: t, fontWeight: 700, lineHeight: 1, color: '#fff', whiteSpace: 'nowrap', textShadow: contorno(Math.max(4, t * 0.055)) }}>{campos.nome}</div>
  )
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#0b0608' }}>
      <div style={{ position: 'absolute', inset: -30, transform: `translate(${Math.sin(T * 74) * 13 * abalo}px, ${(1 - ergue) * 330 + Math.cos(T * 61) * 11 * abalo}px)` }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: origem }}>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem }} />
          {luz > 0 ? <div style={{ position: 'absolute', left: `${(campos.luzX ?? 0.9) * 100}%`, top: `${(campos.luzY ?? 0.1) * 100}%`, width: 1100, height: 1100, marginLeft: -550, marginTop: -550, opacity: luz * (0.9 + 0.1 * Math.sin(T * 7)), transform: `scale(${0.3 + 0.7 * luz})`, mixBlendMode: 'screen', background: 'radial-gradient(circle, #fff 0%, rgba(255,225,140,0.85) 14%, rgba(255,150,40,0.35) 38%, rgba(255,120,20,0) 68%)' }} /> : null}
        </div>
      </div>
      {campos.nome ? coro.map((t, i) => {
        const e = p(t, 0.24, Easing.out(Easing.back(1.8)))
        return e > 0 ? texto(VOZES[i][0], VOZES[i][1], tam * VOZES[i][2], VOZES[i][3], e, `v${i}`) : null
      }) : null}
      {grito > 0 ? texto(0.265, 0.46, tam, -2, grito, 'grito') : null}
      {campos.doBranco ? <AbsoluteFill style={{ background: '#fff', opacity: 1 - p(0, 0.7, Easing.inOut(Easing.quad)) }} /> : null}
    </AbsoluteFill>
  )
}
