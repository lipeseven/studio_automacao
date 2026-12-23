import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Câmera do céu ao chão',
  descricao: 'Duas artes em tela cheia empilhadas como um lugar só, o céu em cima e o chão embaixo: a câmera levanta os olhos para o céu e volta. Um cometa pode cair de um ponto do céu até um ponto do chão, com a câmera atrás dele. Para o alto contra o que existe embaixo e para quedas do céu.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte do chão', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Chão: zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Chão: zoom final', padrao: 1.08 },
    focoX: { tipo: 'numero', rotulo: 'Chão: foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Chão: foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Chão: foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Chão: foco Y no fim', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte do céu', padrao: '' },
    zoomDe2: { tipo: 'numero', rotulo: 'Céu: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Céu: zoom final', padrao: 1.05 },
    focoX2: { tipo: 'numero', rotulo: 'Céu: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Céu: foco Y', padrao: 0 },
    focoXAte2: { tipo: 'numero', rotulo: 'Céu: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Céu: foco Y no fim', padrao: -1 },
    comeca: { tipo: 'opcao', rotulo: 'A câmera começa', opcoes: ['chao', 'ceu'], padrao: 'chao' },
    tempoSobe: { tipo: 'numero', rotulo: 'A câmera sobe ao céu em (s; -1 = não)', padrao: -1 },
    tempoDesce: { tipo: 'numero', rotulo: 'A câmera desce ao chão em (s; -1 = não)', padrao: -1 },
    tempoCometa: { tipo: 'numero', rotulo: 'O cometa cai em (s; -1 = sem cometa)', padrao: -1 },
    tempoImpacto: { tipo: 'numero', rotulo: 'O cometa bate no chão em (s)', padrao: 2 },
    cometaX: { tipo: 'numero', rotulo: 'Cometa: de onde sai no céu, X (0 a 1)', padrao: 0.7 },
    cometaY: { tipo: 'numero', rotulo: 'Cometa: de onde sai no céu, Y (0 a 1)', padrao: 0.2 },
    impactoX: { tipo: 'numero', rotulo: 'Impacto no chão, X (0 a 1)', padrao: 0.5 },
    impactoY: { tipo: 'numero', rotulo: 'Impacto no chão, Y (0 a 1)', padrao: 0.4 },
  },
}

type Campos = Record<string, unknown> & {
  imagem?: string; imagem2?: string; comeca?: 'chao' | 'ceu'; tempoSobe?: number; tempoDesce?: number
  tempoCometa?: number; tempoImpacto?: number; cometaX?: number; cometaY?: number; impactoX?: number; impactoY?: number
}
type Enq = Parameters<typeof enquadre>[0]
const daArte = (c: Record<string, unknown>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Enq

const DESNIVEL = 880 // o chão começa aqui; a sobra é a faixa em que as duas artes se misturam

export function Peca({ campos, quadros, fps }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number | undefined, dur: number, curva: (t: number) => number = Easing.inOut(Easing.cubic)) =>
    (ini ?? -1) < 0 ? 0 : curva(interpolate(T, [ini as number, (ini as number) + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const chao = enquadre(campos as Enq, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const ceu = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.05, focoY: 0 })

  // 0 = céu, 1 = chão. Os movimentos se somam na ordem em que acontecem.
  let alt = campos.comeca === 'ceu' ? 0 : 1
  const movs = [{ t: campos.tempoSobe ?? -1, para: 0 }, { t: campos.tempoDesce ?? -1, para: 1 }].filter((m) => m.t >= 0).sort((a, b) => a.t - b.t)
  for (const m of movs) alt += (m.para - alt) * p(m.t, 1.05)

  const tc = campos.tempoCometa ?? -1, ti = Math.max(tc + 0.2, campos.tempoImpacto ?? 2)
  const cai = tc >= 0 ? p(tc, ti - tc, Easing.in(Easing.quad)) : 0
  const depois = tc >= 0 && T >= ti ? T - ti : -1
  const abalo = depois >= 0 ? Math.exp(-depois * 5) : 0
  const [x0, y0] = [(campos.cometaX ?? 0.7) * 1920, (campos.cometaY ?? 0.2) * 1080]
  const [x1, y1] = [(campos.impactoX ?? 0.5) * 1920, DESNIVEL + (campos.impactoY ?? 0.4) * 1080]
  const cx = x0 + (x1 - x0) * cai, cy = y0 + (y1 - y0) * cai
  const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI
  const cauda = 120 + cai * 520
  const clarao = depois >= 0 ? Math.exp(-depois * 2.2) : 0

  const arte = (src: string | undefined, e: { z: number; origem: string }, estilo: React.CSSProperties) => src ? (
    <div style={{ position: 'absolute', left: 0, width: 1920, height: 1080, overflow: 'hidden', ...estilo }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.origem, transform: `scale(${e.z})`, transformOrigin: e.origem }} />
    </div>
  ) : null
  const mascara = 'linear-gradient(to bottom, transparent 0px, #000 200px)'

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: DESNIVEL + 1080, transform: `translate(${Math.sin(T * 70) * 16 * abalo}px, ${-alt * DESNIVEL + Math.cos(T * 58) * 18 * abalo}px) scale(${1 + abalo * 0.025})`, transformOrigin: `50% ${DESNIVEL + 540}px` }}>
        {arte(campos.imagem2, ceu, { top: 0 })}
        {arte(campos.imagem, chao, { top: DESNIVEL, WebkitMaskImage: mascara, maskImage: mascara })}
        {tc >= 0 && T >= tc && depois < 0 ? (
          <div style={{ position: 'absolute', left: cx, top: cy, width: 0, height: 0, opacity: Math.min(1, (T - tc) / 0.15), transform: `rotate(${ang}deg)` }}>
            <div style={{ position: 'absolute', left: -cauda, top: -34, width: cauda + 20, height: 68, borderRadius: '100% 40px 40px 100%', background: 'linear-gradient(to right, rgba(255,120,20,0) 0%, rgba(255,140,30,0.75) 55%, #FFE9A8 100%)' }} />
            <div style={{ position: 'absolute', left: -170, top: -170, width: 340, height: 340, background: 'radial-gradient(circle, #fff 0%, #fff 13%, rgba(255,206,100,0.85) 26%, rgba(255,130,30,0) 68%)' }} />
          </div>
        ) : null}
        {clarao > 0.01 ? <div style={{ position: 'absolute', left: x1 - 1100, top: y1 - 1100, width: 2200, height: 2200, opacity: Math.min(1, clarao), transform: `scale(${1.1 - clarao * 0.5})`, background: 'radial-gradient(circle, #fff 0%, rgba(255,240,200,0.95) 18%, rgba(255,190,70,0.5) 40%, rgba(255,150,30,0) 68%)' }} /> : null}
      </div>
    </AbsoluteFill>
  )
}
