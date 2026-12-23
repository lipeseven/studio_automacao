import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const txt = (rotulo: string) => ({ tipo: 'texto' as const, rotulo, padrao: '' })
const cam = (s: string, r: string) => ({ [`zoomDe${s}`]: num(`${r}: zoom inicial`, 1), [`zoomAte${s}`]: num(`${r}: zoom final`, 1.08), [`focoX${s}`]: num(`${r}: foco X`, 0.5), [`focoY${s}`]: num(`${r}: foco Y`, 0.2), [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1) })

export const meta: MetaDaPeca = {
  nome: 'Duelo sem golpe final',
  descricao: 'Dois quadros se chocam com faíscas; uma lâmina em lua crescente fica erguida sobre o da esquerda, hesita, recua e vai embora com o da direita, e quem sobra desliza sozinho para o centro. Para lutas que ninguém termina.',
  motor: 'remotion',
  campos: {
    titulo: txt('Título do capítulo'),
    esfera: txt('Esfera do capítulo (arquivo em public/)'),
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Quem fica (esquerda)', padrao: '' }, ...cam('', 'Esquerda'),
    imagem2: { tipo: 'imagem', rotulo: 'Quem vai embora (direita)', padrao: '' }, ...cam('2', 'Direita'),
    tempoLuta: num('Os quadros se chocam em (s)', 0.8),
    tempoVai: num('A da direita vai embora em (s)', 1.7),
    tempoSozinha: num('A que ficou vai ao centro em (s)', 2.4),
  },
}

const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const p = (i: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [i, i + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const a1 = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.2 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.08, focoY: 0.3 })
  const pEsf = campos.esferaEntra ? p(0, 0.25) : 1
  const tl = campos.tempoLuta ?? 0.8, tv = campos.tempoVai ?? 1.7
  const entra = p(0, 0.45, Easing.out(Easing.back(1.2)))
  const golpes = [tl, tl + 0.36]
  // Avanço: recua para tomar impulso, bate no meio e é repelido.
  const avanco = golpes.reduce((s, g) => s + interpolate(T, [g - 0.24, g - 0.13, g, g + 0.2], [0, -36, 74, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), 0)
  const desde = golpes.filter((g) => T >= g).map((g) => T - g).pop() ?? -1
  const treme = desde >= 0 ? Math.sin(desde * 70) * 13 * Math.exp(-desde * 8) : 0
  const vai = p(tv, 1, Easing.inOut(Easing.cubic))
  const so = p(campos.tempoSozinha ?? 2.4, 1, Easing.inOut(Easing.cubic))
  const lamina = p(tl + 0.4, 0.3, Easing.out(Easing.back(1.5)))
  const recua = p(tv, 0.45, Easing.inOut(Easing.cubic))

  const quadro = (src: string, a: { z: number; origem: string }, left: number, transform: string) => (
    <div style={{ position: 'absolute', left, top: 165, width: 765, height: 790, transform, transformOrigin: '50% 100%' }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}><Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} /></div>
      <div style={{ position: 'absolute', inset: 0, border: `4px solid ${cor}`, borderRadius: 10 }} />
    </div>
  )

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${treme}px, ${treme * 0.7}px)` }}>
        {campos.imagem ? quadro(campos.imagem, a1, 170 + avanco + so * 407, `translateX(${(1 - entra) * -1100}px) rotate(${avanco * 0.03 - lamina * (1 - recua) * 3}deg)`) : null}
        {campos.imagem2 ? quadro(campos.imagem2, a2, 985 - avanco + vai * 1150, `translateX(${(1 - entra) * 1100}px) rotate(${-avanco * 0.03 + Math.sin(vai * Math.PI) * 4}deg)`) : null}
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {desde >= 0 && desde < 0.6 ? Array.from({ length: 16 }, (_, i) => {
            const ang = (i / 16) * Math.PI * 2 + 0.15, r = 40 + (1 - Math.exp(-desde * 9)) * (260 + (i % 4) * 60)
            return <line key={i} x1={960 + Math.cos(ang) * r} y1={540 + Math.sin(ang) * r} x2={960 + Math.cos(ang) * (r + 95)} y2={540 + Math.sin(ang) * (r + 95)} stroke={i % 2 ? '#FFC93C' : '#C9DBFF'} strokeWidth={17} strokeLinecap="round" opacity={1 - desde / 0.6} />
          }) : null}
          {lamina > 0 ? (
            <g transform={`translate(${1010 + recua * 90 + vai * 1150} ${430 - (1 - lamina) * 850}) rotate(${-32 + Math.sin(T * 44) * 1.6 * (1 - recua) + recua * 75})`}>
              <path d="M 60 210 C -250 190 -330 -90 -120 -260 C -190 -70 -90 70 80 110 Z" fill="#DCE8F7" stroke={cor} strokeWidth={8} strokeLinejoin="round" />
              <path d="M -160 -160 C -210 -20 -120 110 20 150" fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" />
              <path d="M 60 160 L 250 215" stroke={cor} strokeWidth={42} strokeLinecap="round" /><path d="M 60 160 L 250 215" stroke="#3E5C7E" strokeWidth={27} strokeLinecap="round" />
            </g>
          ) : null}
        </svg>
      </AbsoluteFill>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
