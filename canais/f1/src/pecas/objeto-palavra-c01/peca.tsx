import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { embaralhado } from '../../../../../motores/remotion/base/efeitos'

// A palavra sobe com letras erradas e se decifra atrás do objeto.
const erradas = (t: string) => Array.from(t, (x, i) => (/[\s,.]/.test(x) ? x : 'KMRNHS'[i % 6])).join('')

export const meta: MetaDaPeca = {
  nome: 'Objeto recortado e palavra na página',
  descricao: 'Página clara com uma palavra ou número gigante e um objeto de fundo vazado (ou de fundo branco) que entra de lado. O recorte vazado pode cobrir a ponta da palavra.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Objeto (PNG vazado ou foto de fundo branco)' },
    fundoBranco: { tipo: 'booleano', rotulo: 'Foto de fundo branco', padrao: false },
    palavra: { tipo: 'texto', rotulo: 'Palavra ou número', padrao: '' },
    apoio: { tipo: 'texto', rotulo: 'Linha de apoio', padrao: '' },
    corpo: { tipo: 'numero', rotulo: 'Tamanho da palavra', padrao: 640 },
    objetoX: { tipo: 'numero', rotulo: 'Objeto: centro X (px)', padrao: 1400 },
    objetoY: { tipo: 'numero', rotulo: 'Objeto: centro Y (px)', padrao: 540 },
    objetoA: { tipo: 'numero', rotulo: 'Objeto: altura (px)', padrao: 860 },
    tempoObjeto: { tipo: 'numero', rotulo: 'Objeto entra', padrao: 0 },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra', padrao: 0.3 },
    tempoApoio: { tipo: 'numero', rotulo: 'Apoio entra', padrao: 1.4 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (t: number, d: number) => interpolate(f, [t * fps, (t + d) * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.06, focoY: 0.5 })
  const { fundo, texto, destaque } = identidade.paleta
  const obj = p(c.tempoObjeto ?? 0, 0.8)
  const pal = p(c.tempoPalavra ?? 0.3, 0.6)
  const apo = p(c.tempoApoio ?? 1.4, 0.5)
  const corpo = c.corpo ?? 640
  const A = c.objetoA ?? 860
  const topo = 520 - corpo * 0.58
  const deriva = interpolate(f, [0, quadros], [0, -24], K)
  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {c.fundoBranco ? null : <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 90% at 65% 35%, rgba(255,255,255,.6), rgba(0,0,0,.1))' }} />}
      <div style={{ position: 'absolute', left: 90, top: topo, fontSize: corpo, lineHeight: 1.16, color: texto, whiteSpace: 'nowrap', opacity: pal, transform: `translate(${deriva}px, ${(1 - pal) * 150}px)` }}>{embaralhado(erradas(String(c.palavra ?? '')), String(c.palavra ?? ''), interpolate(f, [(c.tempoPalavra ?? 0.3) * fps, ((c.tempoPalavra ?? 0.3) + 0.6) * fps], [0, 1], K), f)}</div>
      {c.apoio ? <div style={{ position: 'absolute', left: 98, top: topo + corpo * 1.14, fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', fontSize: 70, lineHeight: 1.2, padding: '8px 28px', background: destaque, color: '#fff', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - apo) * 100}% 0 0)` }}>{c.apoio}</div> : null}
      <div style={{ position: 'absolute', left: (c.objetoX ?? 1400) - A, top: (c.objetoY ?? 540) - A / 2, width: A * 2, height: A, opacity: obj, transform: `translateX(${(1 - obj) * 420}px) scale(${z})`, transformOrigin: origem, mixBlendMode: c.fundoBranco ? 'multiply' : 'normal', filter: c.fundoBranco ? undefined : 'drop-shadow(0 34px 44px rgba(0,0,0,.35))' }}>
        <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>
    </AbsoluteFill>
  )
}
