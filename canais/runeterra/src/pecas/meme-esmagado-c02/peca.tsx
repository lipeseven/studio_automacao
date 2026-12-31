import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })

export const meta: MetaDaPeca = {
  nome: 'Meme esmagado',
  descricao: 'Um meme recortado sobe do pé da página branca e reage; na ressalva séria, uma arte enorme desce devagar do alto, achata o meme até sumir e toma a tela. Para piada interrompida por má notícia.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: true },
    meme: { tipo: 'imagem', rotulo: 'Meme', padrao: '' },
    recorteX: num('Recorte do meme: esquerda (0 a 1)', 0), recorteY: num('Recorte do meme: topo (0 a 1)', 0), recorteL: num('Recorte do meme: largura (0 a 1)', 1), recorteA: num('Recorte do meme: altura (0 a 1)', 1),
    proporcaoMeme: num('Proporção do arquivo do meme (largura ÷ altura)', 1.7778),
    larguraMeme: num('Largura do meme na tela (px)', 900),
    tracoLimpo: { tipo: 'booleano', rotulo: 'Limpar traço de desenho em preto e branco', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte que desce', padrao: '' },
    tempoDesce: num('A arte desce em (s)', 0.82), duracaoDesce: num('Quanto demora para descer (s)', 1.1),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.2), focoX: num('Foco X', 0.4), focoY: num('Foco Y', 0.5), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const cor = identidade.paleta.texto ?? '#111'
  const td = campos.tempoDesce ?? 0.82, dd = campos.duracaoDesce ?? 1.1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.2, focoY: 0.5 }, Math.round(td * fps))
  const rl = campos.recorteL || 1, ra = campos.recorteA || 1
  const W = campos.larguraMeme ?? 900
  const larg = W / rl, alt = larg / (campos.proporcaoMeme || 1.7778)
  const H = alt * ra
  const sobe = P(0, 0.4, Easing.out(Easing.back(1.4)))
  const desce = P(td, dd, Easing.inOut(Easing.quad))
  const base = desce * 1080 // borda de baixo da arte que desce
  const livre = Math.max(0, Math.min(1, (1080 - base) / H))
  const pe = campos.esferaEntra ? P(0, 0.25) : 1
  const assenta = T > td + dd ? Math.exp(-(T - td - dd) * 7) * Math.sin((T - td - dd) * 45) * 12 : 0

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {livre > 0 ? (
        <div style={{ position: 'absolute', left: 960 - W / 2, top: 1080 - H, width: W, height: H, overflow: 'hidden', filter: campos.tracoLimpo ? 'grayscale(1) contrast(5)' : undefined, transformOrigin: '50% 100%', transform: `translateY(${(1 - sobe) * (H + 80)}px) rotate(${Math.sin(T * 9) * 1.6 * (1 - desce)}deg) scale(${1 + (1 - livre) * 0.55}, ${livre})` }}>
          <Img src={staticFile(campos.meme)} style={{ position: 'absolute', maxWidth: 'none', width: larg, height: alt, left: -(campos.recorteX ?? 0) * larg, top: -(campos.recorteY ?? 0) * alt }} />
        </div>
      ) : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pe }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pe }} /> : null}
      {desce > 0 ? (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: base, height: 170, opacity: 1 - desce, background: 'linear-gradient(180deg, rgba(23,19,43,0.55), rgba(23,19,43,0))' }} />
          <div style={{ position: 'absolute', left: 0, top: base - 1080, width: 1920, height: 1080, overflow: 'hidden', background: '#000' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `translateY(${assenta}px) scale(${z * 1.03})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: base - 5, height: 10, background: cor }} />
        </>
      ) : null}
    </AbsoluteFill>
  )
}
