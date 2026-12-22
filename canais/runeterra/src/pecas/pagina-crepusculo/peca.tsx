import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Página do crepúsculo',
  descricao: 'A única página escura do vídeo: a página branca escurece para a cor de apoio (índigo) no começo do trecho, o título passa a branco, a esfera fica no canto e a arte entra num quadro à esquerda; à direita, linhas em branco se acumulam na fala, com uma palavra destacada sincronizada. Para quando a fala toca o vazio, o cosmos ou o que está além do entendimento.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    escurecer: { tipo: 'numero', rotulo: 'Tempo para escurecer a página (s; 0 = já escura)', padrao: 0.3 },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    entrada: { tipo: 'opcao', rotulo: 'Entrada da arte', opcoes: ['nenhuma', 'esquerda', 'baixo'], padrao: 'esquerda' },
    divisao: { tipo: 'numero', rotulo: 'Largura da arte (0 a 1)', padrao: 0.55 },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.45 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.04 },
    linha1: { tipo: 'texto', rotulo: 'Linha 1', padrao: '' },
    tempoL1: { tipo: 'numero', rotulo: 'Linha 1 entra em (s)', padrao: 0 },
    linha2: { tipo: 'texto', rotulo: 'Linha 2', padrao: '' },
    tempoL2: { tipo: 'numero', rotulo: 'Linha 2 entra em (s)', padrao: 0 },
    linha3: { tipo: 'texto', rotulo: 'Linha 3', padrao: '' },
    tempoL3: { tipo: 'numero', rotulo: 'Linha 3 entra em (s)', padrao: 0 },
    tamanhoTexto: { tipo: 'numero', rotulo: 'Tamanho do texto (px)', padrao: 72 },
    destaque: { tipo: 'texto', rotulo: 'Palavra destacada (sincronizada)', padrao: '' },
    tempoDestaque: { tipo: 'numero', rotulo: 'Destaque entra em (s)', padrao: 0 },
  },
}

type Campos = {
  titulo?: string; esfera?: string; escurecer?: number
  imagem?: string; entrada?: 'nenhuma' | 'esquerda' | 'baixo'; divisao?: number
  focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number
  linha1?: string; tempoL1?: number; linha2?: string; tempoL2?: number; linha3?: string; tempoL3?: number
  tamanhoTexto?: number; destaque?: string; tempoDestaque?: number
}

const X0 = 170, X1 = 1750, Y0 = 150, Y1 = 930
const forte = Easing.bezier(0.16, 1, 0.3, 1)

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '')
  const n = h.length === 3 ? h.split('').map((x) => x + x).join('') : h
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)]
}
function mistura(a: string, b: string, t: number) {
  const A = hex(a), B = hex(b)
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`
}
const contorno = (r: number) => {
  const s: string[] = []
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a / 16) * Math.PI * 2) * r).toFixed(1)}px ${(Math.sin((a / 16) * Math.PI * 2) * r).toFixed(1)}px 0 #111`)
  return s.join(', ')
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const fundo = identidade.paleta.fundo ?? '#FFFFFF'
  const texto = identidade.paleta.texto ?? '#111111'
  const apoio = identidade.paleta.apoio ?? '#17142B'
  const corDestaque = identidade.paleta.destaque ?? '#D7262E'

  const esc = (campos.escurecer ?? 0.3) > 0 ? prog(0, campos.escurecer ?? 0.3) : 1
  const corFundo = mistura(fundo, apoio, esc)
  const corTitulo = mistura(texto, '#FFFFFF', esc)

  const W = X1 - X0, H = Y1 - Y0
  const wa = Math.round(W * (campos.divisao ?? 0.55))
  const pA = campos.entrada && campos.entrada !== 'nenhuma' ? prog(0, 0.28) : 1
  const desl = campos.entrada === 'esquerda' ? `translate(${-(1 - pA) * (X0 + wa + 200)}px, 0)` : campos.entrada === 'baixo' ? `translate(0, ${(1 - pA) * 1200}px)` : 'none'
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.45 })
  const tam = campos.tamanhoTexto ?? 72
  const vermelho = !!campos.destaque && frame >= s(campos.tempoDestaque)

  const linhas = [
    { t: campos.linha1, q: s(campos.tempoL1) },
    { t: campos.linha2, q: s(campos.tempoL2) },
    { t: campos.linha3, q: s(campos.tempoL3) },
  ].filter((l) => l.t)

  const render = (t: string) => {
    const d = campos.destaque
    const i = d ? t.indexOf(d) : -1
    if (i < 0) return t
    return (
      <>
        {t.slice(0, i)}
        <span style={{ color: vermelho ? corDestaque : '#FFFFFF' }}>{d}</span>
        {t.slice(i + (d as string).length)}
      </>
    )
  }

  return (
    <AbsoluteFill style={{ background: corFundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', left: X0, top: Y0, width: wa, height: H, transform: desl }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#000' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${corTitulo}`, borderRadius: 10, pointerEvents: 'none' }} />
        </div>
      ) : null}

      <div style={{ position: 'absolute', left: X0 + wa + 30, top: Y0, width: W - wa - 30, height: H, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: tam * 0.4 }}>
        {linhas.map((l, i) => {
          const p = prog(l.q, 0.22)
          return (
            <div key={i} style={{ fontSize: tam, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', lineHeight: 1.15, opacity: p, transform: `translateY(${(1 - p) * 30}px)`, textShadow: contorno(Math.max(3, tam * 0.045)) }}>
              {render(l.t as string)}
            </div>
          )
        })}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: corTitulo, lineHeight: 1.2 }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
