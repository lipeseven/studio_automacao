import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

const campoFoto = (n: number, x: number, y: number) => ({
  [`foto${n}`]: { tipo: 'imagem' as const, rotulo: `Foto ${n}`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n} entra em (s)`, padrao: 0 },
  [`legenda${n}`]: { tipo: 'texto' as const, rotulo: `Foto ${n}: legenda`, padrao: '' },
  [`x${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n}: centro X (0 a 1)`, padrao: x },
  [`y${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n}: centro Y (0 a 1)`, padrao: y },
  [`largura${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n}: largura (px)`, padrao: 820 },
  [`altura${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n}: altura da imagem (px)`, padrao: 480 },
  [`inclinacao${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n}: inclinação fixa (graus)`, padrao: 0 },
  [`entrada${n}`]: { tipo: 'opcao' as const, rotulo: `Foto ${n}: entrada`, opcoes: direcoes, padrao: 'baixo' },
  [`focoX${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n}: foco X`, padrao: 0.5 },
  [`focoY${n}`]: { tipo: 'numero' as const, rotulo: `Foto ${n}: foco Y`, padrao: 0.4 },
})

export const meta: MetaDaPeca = {
  nome: 'Fotos de evidência',
  descricao: 'Página branca com título e esfera onde até três fotos de arquivo (cartão branco com borda fina e legenda preta na faixa de baixo) caem na fala, uma sobre a outra, pela borda escolhida. Cada foto tem deriva lenta interna. Para acumular provas de um mesmo assunto sem trocar de tela.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    ...campoFoto(1, 0.36, 0.55),
    ...campoFoto(2, 0.64, 0.5),
    ...campoFoto(3, 0.5, 0.58),
    tamanhoLegenda: { tipo: 'numero', rotulo: 'Tamanho das legendas (px)', padrao: 48 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = Record<string, unknown> & { titulo?: string; esfera?: string; esferaEntra?: boolean; tamanhoLegenda?: number }

const forte = Easing.bezier(0.16, 1, 0.3, 1)

function desloc(dir: Dir | undefined, p: number) {
  const r = (1 - p) * 1400
  if (dir === 'esquerda') return `translate(${-r}px, 0)`
  if (dir === 'direita') return `translate(${r}px, 0)`
  if (dir === 'baixo') return `translate(0, ${r}px)`
  if (dir === 'cima') return `translate(0, ${-r}px)`
  return 'none'
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const prog = (ini: number, dur = 0.26) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tamL = campos.tamanhoLegenda ?? 48
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1
  const num = (k: string, p: number) => (typeof campos[k] === 'number' ? (campos[k] as number) : p)
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : '')

  const fotos = [1, 2, 3]
    .map((n) => ({
      src: txt(`foto${n}`), q: Math.round(num(`tempo${n}`, 0) * fps), legenda: txt(`legenda${n}`),
      n, x: num(`x${n}`, 0.5), y: num(`y${n}`, 0.5), w: num(`largura${n}`, 820), h: num(`altura${n}`, 480),
      inc: Math.max(-8, Math.min(8, num(`inclinacao${n}`, 0))), ent: (txt(`entrada${n}`) || 'baixo') as Dir,
    }))
    .filter((f) => f.src)
    // enquadramento de cada foto (os campos de sempre com o número dela), calculado para todas antes de qualquer corte
    .map((f) => {
      const c = Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, campos[k + f.n]]))
      return { ...f, arte: enquadre(c as Parameters<typeof enquadre>[0], frame, quadros, { zoomAte: 1.04, focoY: 0.4 }, f.q) }
    })

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {fotos.map((f, i) => {
        if (frame < f.q) return null
        const p = f.ent === 'nenhuma' ? 1 : prog(f.q)
        const { z, origem } = f.arte
        const pad = 16
        const faixa = f.legenda ? Math.round(tamL * 1.7) : pad
        const W = f.w + pad * 2, H = f.h + pad + faixa
        return (
          <div key={i} style={{ position: 'absolute', left: f.x * 1920 - W / 2, top: f.y * 1080 - H / 2, width: W, height: H, transform: `${desloc(f.ent, p)} rotate(${f.inc}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, background: fundo, borderRadius: 8, boxShadow: '0 14px 34px rgba(0,0,0,0.22)' }} />
            <div style={{ position: 'absolute', left: pad, top: pad, width: f.w, height: f.h, overflow: 'hidden', background: '#ddd' }}>
              <Img src={staticFile(f.src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
            </div>
            <div style={{ position: 'absolute', left: pad, top: pad, width: f.w, height: f.h, border: `2px solid ${cor}` }} />
            {f.legenda ? (
              <div style={{ position: 'absolute', left: pad, right: pad, top: pad + f.h, height: faixa, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: tamL, fontWeight: 700, color: cor, whiteSpace: 'nowrap' }}>{f.legenda}</div>
            ) : null}
            <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 8 }} />
          </div>
        )
      })}

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
