import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Da garagem para a disputa',
  descricao: 'A garagem esquenta em luz vermelha e a câmera corre para a pista, onde dois carros da mesma equipe dividem o quadro. Com foto, uma barra desce entre eles; com vídeo, a ordem se abre no rodapé, entre os dois nomes.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto da garagem' },
    imagem2: { tipo: 'imagem', rotulo: 'Foto dos dois carros' },
    video: { tipo: 'video', rotulo: 'Vídeo dos dois carros (no lugar da foto)' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    nome1: { tipo: 'texto', rotulo: 'Carro da esquerda', padrao: '' },
    nome2: { tipo: 'texto', rotulo: 'Carro da direita', padrao: '' },
    ordem: { tipo: 'texto', rotulo: 'Texto da barra', padrao: '' },
    divisa: { tipo: 'numero', rotulo: 'Lugar da barra (%)', padrao: 50 },
    tempoCalor: { tipo: 'numero', rotulo: 'Luz esquenta', padrao: 0.8 },
    tempoTroca: { tipo: 'numero', rotulo: 'Câmera corre', padrao: 2.1 },
    tempoNome1: { tipo: 'numero', rotulo: 'Nome 1 entra', padrao: 2.4 },
    tempoNome2: { tipo: 'numero', rotulo: 'Nome 2 entra', padrao: 2.9 },
    tempoOrdem: { tipo: 'numero', rotulo: 'Barra desce', padrao: 5.2 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.3 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.9 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.3 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
    zoomDe2: { tipo: 'numero', rotulo: 'Disputa: zoom no começo', padrao: 1.25 },
    zoomAte2: { tipo: 'numero', rotulo: 'Disputa: zoom no fim', padrao: 1 },
    focoX2: { tipo: 'numero', rotulo: 'Disputa: foco X', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Disputa: foco Y', padrao: 0.5 },
    focoXAte2: { tipo: 'numero', rotulo: 'Disputa: foco X no fim', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Disputa: foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: e })
  const tt = c.tempoTroca ?? 2.1
  // A garagem faz o percurso dela só até a troca.
  const a = enquadre(c, f, Math.round((tt + 0.5) * fps), { zoomAte: 1.9, focoY: 0.6 })
  const b = enquadre({ zoomDe: c.zoomDe2, zoomAte: c.zoomAte2, focoX: c.focoX2, focoY: c.focoY2, focoXAte: c.focoXAte2, focoYAte: c.focoYAte2, temposEnquadre: c.temposEnquadre2, pontosEnquadre: c.pontosEnquadre2 }, f, quadros, { zoomAte: 1, focoY: 0.5 }, tt * fps)
  const { fundo, texto, destaque } = identidade.paleta
  const calor = p(c.tempoCalor ?? 0.8, 1.1, Easing.inOut(Easing.cubic))
  const troca = p(tt, 0.6)
  const borrao = Math.sin(Math.PI * troca) * 10
  const ordem = p(c.tempoOrdem ?? 5.2, 0.5)
  const d = c.divisa ?? 50
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', whiteSpace: 'nowrap', lineHeight: 1.1 }
  const disputa = <Img src={staticFile(c.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} />
  const lado = (e: boolean) => <div style={{ position: 'absolute', inset: 0, clipPath: e ? `inset(0 ${100 - d}% 0 0)` : `inset(0 0 0 ${d}%)`, transform: `translateX(${(e ? -46 : 46) * ordem}px)` }}>{disputa}</div>
  const nome = (t: string, tempo: number, esquerda: boolean) => {
    const k = p(tempo, 0.45)
    return <div style={{ ...dado, position: 'absolute', bottom: 80, ...(esquerda ? { left: 80 } : { right: 80 }), background: texto, color: fundo, fontSize: 88, padding: '12px 32px', clipPath: esquerda ? `inset(0 ${(1 - k) * 100}% 0 0)` : `inset(0 0 0 ${(1 - k) * 100}%)` }}>{t}</div>
  }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translateX(${-troca * 1920}px)`, filter: borrao > 0.3 ? `blur(${borrao}px)` : undefined }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem, filter: `contrast(${1 + calor * 0.2}) brightness(${1 - calor * 0.15})` }} />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 45% 60%, rgba(200,20,30,.35), rgba(120,6,12,.85))', mixBlendMode: 'multiply', opacity: calor }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(1 - troca) * 1920}px)`, overflow: 'hidden', background: texto, filter: borrao > 0.3 ? `blur(${borrao}px)` : undefined }}>
        {c.video ? (
          <Sequence from={Math.round(tt * fps)} layout="none">
            <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: `scale(${b.z})`, transformOrigin: b.origem }} />
          </Sequence>
        ) : ordem > 0 ? <>{lado(true)}{lado(false)}</> : disputa}
        {c.video ? <AbsoluteFill style={{ background: 'linear-gradient(rgba(0,0,0,0) 68%, rgba(0,0,0,.6))' }} /> : null}
        {nome(c.nome1, c.tempoNome1 ?? 2.4, true)}
        {nome(c.nome2, c.tempoNome2 ?? 2.9, false)}
        {c.video ? (
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 80, display: 'flex', justifyContent: 'center' }}>
            <div style={{ ...dado, background: destaque, color: '#fff', fontSize: 88, padding: '12px 44px', clipPath: `inset(0 ${(1 - ordem) * 50}% 0 ${(1 - ordem) * 50}%)` }}>{c.ordem}</div>
          </div>
        ) : null}
        {c.video ? null : <div style={{ position: 'absolute', left: `calc(${d}% - 46px)`, top: 0, width: 92, height: 1080, background: destaque, transform: `translateY(${(ordem - 1) * 1080}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ ...dado, color: '#fff', fontSize: 76, letterSpacing: 4, transform: 'rotate(-90deg)' }}>{c.ordem}</div>
        </div>}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
