import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Apontado e negado',
  descricao: 'Página branca com título e esfera: o personagem num quadro alto no centro, setas à mão apontam o que todo mundo reconhece nele e, na negação, um X enorme cruza o quadro, que recua com o golpe. Para "este que você conhece não é ele".',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    largura: { tipo: 'numero', rotulo: 'Largura do quadro (px)', padrao: 470 },
    rotuloDireita: { tipo: 'texto', rotulo: 'Rótulo da direita', padrao: '' },
    tempoDireita: { tipo: 'numero', rotulo: 'Rótulo da direita entra em (s)', padrao: 0 },
    alvoDireitaX: { tipo: 'numero', rotulo: 'Seta da direita: alvo X no quadro (0 a 1)', padrao: 0.8 },
    alvoDireitaY: { tipo: 'numero', rotulo: 'Seta da direita: alvo Y no quadro (0 a 1)', padrao: 0.2 },
    rotuloEsquerda: { tipo: 'texto', rotulo: 'Rótulo da esquerda', padrao: '' },
    tempoEsquerda: { tipo: 'numero', rotulo: 'Rótulo da esquerda entra em (s)', padrao: 0 },
    alvoEsquerdaX: { tipo: 'numero', rotulo: 'Seta da esquerda: alvo X no quadro (0 a 1)', padrao: 0.2 },
    alvoEsquerdaY: { tipo: 'numero', rotulo: 'Seta da esquerda: alvo Y no quadro (0 a 1)', padrao: 0.55 },
    tempoX: { tipo: 'numero', rotulo: 'X desenhado em (s; -1 = não)', padrao: -1 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho dos rótulos (px)', padrao: 110 },
  },
}

type Campos = Parameters<typeof enquadre>[0] & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; largura?: number
  rotuloDireita?: string; tempoDireita?: number; alvoDireitaX?: number; alvoDireitaY?: number
  rotuloEsquerda?: string; tempoEsquerda?: number; alvoEsquerdaX?: number; alvoEsquerdaY?: number
  tempoX?: number; tamanho?: number
}

const TOPO = 140, ALT = 850

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (ini: number, dur: number, curva: (t: number) => number = Easing.out(Easing.cubic)) => curva(interpolate(T, [ini, ini + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const vermelho = identidade.paleta.destaque ?? '#D62828'
  const w = campos.largura ?? 470
  const left = 960 - w / 2
  const tam = campos.tamanho ?? 110
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.06, focoY: 0.4 })
  const sobe = p(0, 0.45, Easing.out(Easing.back(1.25)))
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1

  const tx = campos.tempoX ?? -1
  const x1 = tx >= 0 ? p(tx, 0.16) : 0
  const x2 = tx >= 0 ? p(tx + 0.18, 0.16) : 0
  const recuo = tx >= 0 && T >= tx ? Math.exp(-(T - tx) * 5) * Math.sin((T - tx) * 26) : 0
  const cinza = x2

  const seta = (de: [number, number], ate: [number, number], t: number, curva: number, chave: string) => {
    const a = p(t + 0.08, 0.35)
    if (a <= 0) return null
    const cx = (de[0] + ate[0]) / 2, cy = (de[1] + ate[1]) / 2 + curva
    const ang = Math.atan2(ate[1] - cy, ate[0] - cx)
    const ponta = p(t + 0.38, 0.12)
    const asa = (d: number, k: number) => `L ${(ate[0] - Math.cos(ang + d) * k * ponta).toFixed(1)} ${(ate[1] - Math.sin(ang + d) * k * ponta).toFixed(1)}`
    const d = `M ${de[0]} ${de[1]} Q ${cx} ${cy} ${ate[0]} ${ate[1]}`
    return (
      <g key={chave} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[{ c: '#fff', e: 20 }, { c: cor, e: 10 }].map((k) => (
          <React.Fragment key={k.e}>
            <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - a} stroke={k.c} strokeWidth={k.e} />
            {ponta > 0 ? <path d={`M ${ate[0]} ${ate[1]} ${asa(0.5, 46)} M ${ate[0]} ${ate[1]} ${asa(-0.62, 40)}`} stroke={k.c} strokeWidth={k.e} /> : null}
          </React.Fragment>
        ))}
      </g>
    )
  }
  const alvoD: [number, number] = [left + w * (campos.alvoDireitaX ?? 0.8), TOPO + ALT * (campos.alvoDireitaY ?? 0.2)]
  const alvoE: [number, number] = [left + w * (campos.alvoEsquerdaX ?? 0.2), TOPO + ALT * (campos.alvoEsquerdaY ?? 0.55)]
  const rotulo = (texto: string | undefined, t: number, centro: number, y: number, lado: number) => {
    if (!texto) return null
    const e = p(t, 0.3)
    return <div style={{ position: 'absolute', left: centro - 330, width: 660, top: y, textAlign: 'center', fontSize: tam, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: e, transform: `translateX(${(1 - e) * 90 * lado}px)` }}>{texto}</div>
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', left, top: TOPO, width: w, height: ALT, transform: `translateY(${(1 - sobe) * 1000}px) rotate(${recuo * 5}deg) scale(${1 - Math.abs(recuo) * 0.05})` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#000' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem, filter: `grayscale(${cinza}) brightness(${1 - cinza * 0.25})` }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: '-22%', top: '-1%', width: '144%', height: '102%', overflow: 'visible' }}>
            {x1 > 0 ? <path d={caminhoDoTraco([4, 6], [96, 95], 4, x1)} fill="none" stroke={vermelho} strokeWidth={36} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null}
            {x2 > 0 ? <path d={caminhoDoTraco([97, 9], [5, 93], 9, x2)} fill="none" stroke={vermelho} strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null}
          </svg>
        </div>
      ) : null}
      {rotulo(campos.rotuloDireita, campos.tempoDireita ?? 0, 1530, 420, 1)}
      {rotulo(campos.rotuloEsquerda, campos.tempoEsquerda ?? 0, 390, 700, -1)}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, opacity: 1 - x2 * 0.6 }}>
        {campos.rotuloDireita ? seta([1500, 400], alvoD, campos.tempoDireita ?? 0, -90, 'd') : null}
        {campos.rotuloEsquerda ? seta([430, 690], alvoE, campos.tempoEsquerda ?? 0, -80, 'e') : null}
      </svg>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
