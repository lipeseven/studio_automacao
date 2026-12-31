import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Escolha riscada',
  descricao: 'Um meme de dúvida recortado, solto na página, olha para duas opções com caixinha: uma mão marca a primeira, se arrepende e risca; marca a segunda, risca também; sobra uma interrogação enorme. Para escolhas sem resposta certa.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: true },
    meme: { tipo: 'imagem', rotulo: 'Meme', padrao: '' },
    recorteX: num('Recorte do meme: esquerda (0 a 1)', 0), recorteY: num('Recorte do meme: topo (0 a 1)', 0), recorteL: num('Recorte do meme: largura (0 a 1)', 1), recorteA: num('Recorte do meme: altura (0 a 1)', 1),
    proporcaoMeme: num('Proporção do arquivo do meme (largura ÷ altura)', 1.7778), larguraMeme: num('Largura do meme na tela (px)', 660),
    opcao1: { tipo: 'texto', rotulo: 'Opção 1', padrao: '' }, tempoMarca1: num('Marca a opção 1 em (s)', 0.5), tempoRisca1: num('Risca a opção 1 em (s)', 0.95),
    opcao2: { tipo: 'texto', rotulo: 'Opção 2', padrao: '' }, tempoMarca2: num('Marca a opção 2 em (s)', 1.6), tempoRisca2: num('Risca a opção 2 em (s)', 2.1),
    tempoDuvida: num('Interrogação em (s)', 2.5),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.5))
  const cor = identidade.paleta.texto ?? '#111', destaque = identidade.paleta.destaque ?? '#E3172D'
  const pe = campos.esferaEntra ? P(0, 0.25) : 1
  const W = campos.larguraMeme ?? 660, larg = W / (campos.recorteL || 1), alt = larg / (campos.proporcaoMeme || 1.7778), H = alt * (campos.recorteA || 1)
  const chega = P(0, 0.5, Easing.out(Easing.back(1.1)))
  const duv = P(campos.tempoDuvida ?? 2.5, 0.5, peso)
  // O meme acompanha a mão: inclina para a opção que está sendo marcada.
  const olha = P(campos.tempoMarca1 ?? 0.5, 0.3) - 2 * P(campos.tempoMarca2 ?? 1.6, 0.35) + P(campos.tempoDuvida ?? 2.5, 0.4)
  const aproxima = P(campos.tempoDuvida ?? 2.5, 1.2) * 0.07

  const opcao = (t: string, y: number, tm: number, tr: number, i: number) => {
    const e = P(0.05 + i * 0.12, 0.4, peso)
    const v1 = P(tm, 0.12), v2 = P(tm + 0.12, 0.18), x1 = P(tr, 0.16), x2 = P(tr + 0.17, 0.16)
    const treme = T > tr ? Math.exp(-(T - tr) * 7) * Math.sin((T - tr) * 50) * 8 : 0
    return (
      <div key={i} style={{ position: 'absolute', left: 0, top: y, width: 1200, height: 190, opacity: Math.min(1, e), transform: `translateX(${(1 - e) * -500 + treme}px)` }}>
        <div style={{ position: 'absolute', left: 390, top: 10, fontSize: 124, lineHeight: 1.3, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: 1 - 0.6 * x2 }}>{t}</div>
        <svg width={1200} height={190} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 222 34 Q 290 27 352 36 Q 358 98 350 160 Q 286 166 224 158 Q 217 96 224 30" stroke={cor} strokeWidth={9} />
          {v1 > 0 ? <path d={caminhoDoTraco([246, 92], [283, 134], 5 + i, v1)} stroke={cor} strokeWidth={17} /> : null}
          {v2 > 0 ? <path d={caminhoDoTraco([283, 134], [382, 4], 9 + i, v2)} stroke={cor} strokeWidth={17} /> : null}
          {x1 > 0 ? <path d={caminhoDoTraco([204, 14], [372, 178], 14 + i * 3, x1)} stroke={destaque} strokeWidth={20} /> : null}
          {x2 > 0 ? <path d={caminhoDoTraco([376, 20], [200, 172], 21 + i * 5, x2)} stroke={destaque} strokeWidth={20} /> : null}
        </svg>
      </div>
    )
  }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {opcao(campos.opcao1, 290, campos.tempoMarca1 ?? 0.5, campos.tempoRisca1 ?? 0.95, 0)}
      {opcao(campos.opcao2, 510, campos.tempoMarca2 ?? 1.6, campos.tempoRisca2 ?? 2.1, 1)}
      <div style={{ position: 'absolute', left: 390, width: 500, top: 690, textAlign: 'center', fontSize: 280, lineHeight: 1.25, fontWeight: 700, color: cor, opacity: Math.min(1, duv), transformOrigin: '50% 80%', transform: `translateY(${(1 - duv) * 260}px) rotate(${Math.sin(T * 3.2) * 7}deg)` }}>?</div>
      <div style={{ position: 'absolute', left: 1880 - W, top: 1080 - H, width: W, height: H, overflow: 'hidden', transformOrigin: '60% 100%', transform: `translateX(${(1 - chega) * 900}px) rotate(${olha * 2.2 + Math.sin(T * 2) * 0.7}deg) scale(${1 + aproxima})` }}>
        <Img src={staticFile(campos.meme)} style={{ position: 'absolute', maxWidth: 'none', width: larg, height: alt, left: -(campos.recorteX ?? 0) * larg, top: -(campos.recorteY ?? 0) * alt }} />
      </div>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe }} /> : null}
    </AbsoluteFill>
  )
}
