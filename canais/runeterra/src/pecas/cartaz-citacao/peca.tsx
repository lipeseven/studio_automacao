import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

export const meta: MetaDaPeca = {
  nome: 'Cartaz com citação',
  descricao: 'Página branca com título e esfera: arte num quadro (faixa larga no topo ou coluna à esquerda) e texto que se acumula ao lado ou embaixo, terminando numa citação cujas palavras ficam vermelhas uma a uma, sincronizadas com a fala. Opcional: aproximação seca (rápida) num ponto da arte num instante escolhido. Para convites e falas oficiais, etimologias e conclusões.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    layout: { tipo: 'opcao', rotulo: 'Disposição', opcoes: ['imagem-topo', 'imagem-esquerda'], padrao: 'imagem-topo' },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada da arte', opcoes: direcoes, padrao: 'cima' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.04 },
    secoTempo: { tipo: 'numero', rotulo: 'Aproximação seca em (s; -1 = não)', padrao: -1 },
    secoZoom: { tipo: 'numero', rotulo: 'Aproximação seca: zoom', padrao: 1.8 },
    secoX: { tipo: 'numero', rotulo: 'Aproximação seca: ponto X', padrao: 0.5 },
    secoY: { tipo: 'numero', rotulo: 'Aproximação seca: ponto Y', padrao: 0.3 },
    linha1: { tipo: 'texto', rotulo: 'Linha 1', padrao: '' },
    tempoL1: { tipo: 'numero', rotulo: 'Linha 1 entra em (s)', padrao: 0 },
    linha2: { tipo: 'texto', rotulo: 'Linha 2', padrao: '' },
    tempoL2: { tipo: 'numero', rotulo: 'Linha 2 entra em (s)', padrao: 0 },
    linha3: { tipo: 'texto', rotulo: 'Linha 3', padrao: '' },
    tempoL3: { tipo: 'numero', rotulo: 'Linha 3 entra em (s)', padrao: 0 },
    citacao: { tipo: 'texto', rotulo: 'Citação (última linha)', padrao: '' },
    citacaoTempo: { tipo: 'numero', rotulo: 'Citação entra em (s)', padrao: 0 },
    destaque: { tipo: 'texto', rotulo: 'Trecho da citação que fica vermelho', padrao: '' },
    temposDestaque: { tipo: 'texto', rotulo: 'Instante de cada palavra do trecho (s, separados por espaço)', padrao: '' },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho do texto (px)', padrao: 70 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean; layout?: 'imagem-topo' | 'imagem-esquerda'
  imagem?: string; entradaImagem?: Dir; focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number
  secoTempo?: number; secoZoom?: number; secoX?: number; secoY?: number
  linha1?: string; tempoL1?: number; linha2?: string; tempoL2?: number; linha3?: string; tempoL3?: number
  citacao?: string; citacaoTempo?: number; destaque?: string; temposDestaque?: string; tamanho?: number
}

const X0 = 170, X1 = 1750, Y0 = 150
const forte = Easing.bezier(0.16, 1, 0.3, 1)

function desloc(dir: Dir | undefined, p: number) {
  const r = (1 - p) * 1300
  if (dir === 'esquerda') return `translate(${-r}px, 0)`
  if (dir === 'direita') return `translate(${r}px, 0)`
  if (dir === 'baixo') return `translate(0, ${r}px)`
  if (dir === 'cima') return `translate(0, ${-r}px)`
  return 'none'
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const corDestaque = identidade.paleta.destaque ?? '#D7262E'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tam = campos.tamanho ?? 70
  const topo = (campos.layout ?? 'imagem-topo') === 'imagem-topo'

  const caixaI = topo ? { left: X0, top: Y0, width: X1 - X0, height: 470 } : { left: X0, top: Y0, width: Math.round((X1 - X0) * 0.46), height: 780 }
  const caixaT = topo ? { left: X0, top: Y0 + 490, width: X1 - X0, height: 1080 - (Y0 + 490) - 20 } : { left: X0 + caixaI.width + 50, top: Y0, width: X1 - X0 - caixaI.width - 50 + 120, height: 860 }

  const pI = campos.entradaImagem && campos.entradaImagem !== 'nenhuma' ? prog(0, 0.26) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.4 })
  const temSeco = (campos.secoTempo ?? -1) >= 0
  const zs = temSeco ? 1 + (Math.max(1, campos.secoZoom ?? 1.8) - 1) * prog(s(campos.secoTempo), 0.3) : 1
  const origemSeco = `${(campos.secoX ?? 0.5) * 100}% ${(campos.secoY ?? 0.3) * 100}%`
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1

  const linhas = [
    { t: campos.linha1, q: s(campos.tempoL1) },
    { t: campos.linha2, q: s(campos.tempoL2) },
    { t: campos.linha3, q: s(campos.tempoL3) },
  ].filter((l) => l.t)

  // Citação: palavras como spans fixos (só a cor muda, sem reflow).
  const citacao = campos.citacao ?? ''
  const dest = campos.destaque ?? ''
  const iDest = dest ? citacao.indexOf(dest) : -1
  const tempos = (campos.temposDestaque ?? '').split(/\s+/).filter(Boolean).map((t) => s(parseFloat(t)))
  const antes = iDest >= 0 ? citacao.slice(0, iDest) : citacao
  const palavrasDest = iDest >= 0 ? dest.split(/(\s+)/) : []
  const depois = iDest >= 0 ? citacao.slice(iDest + dest.length) : ''
  const pCit = citacao ? prog(s(campos.citacaoTempo), 0.24) : 0
  let k = 0

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', ...caixaI, transform: desloc(campos.entradaImagem, pI) }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <div style={{ position: 'absolute', inset: 0, transform: `scale(${zs})`, transformOrigin: origemSeco }}>
              <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
            </div>
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
        </div>
      ) : null}

      <div style={{ position: 'absolute', ...caixaT, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: topo ? 'center' : 'flex-start', gap: tam * 0.32 }}>
        {linhas.map((l, i) => {
          const p = prog(l.q, 0.22)
          return <div key={i} style={{ fontSize: tam, fontWeight: 700, color: cor, lineHeight: 1.15, textAlign: topo ? 'center' : 'left', opacity: p, transform: `translateY(${(1 - p) * 26}px)` }}>{l.t}</div>
        })}
        {citacao ? (
          <div style={{ fontSize: tam * 1.08, fontWeight: 700, color: cor, lineHeight: 1.15, textAlign: topo ? 'center' : 'left', opacity: pCit, transform: `translateY(${(1 - pCit) * 26}px)` }}>
            {antes}
            {palavrasDest.map((w, i) => {
              if (/^\s+$/.test(w)) return <span key={i}>{w}</span>
              const q = tempos[k] ?? tempos[tempos.length - 1] ?? s(campos.citacaoTempo)
              k++
              return <span key={i} style={{ color: frame >= q ? corDestaque : cor }}>{w}</span>
            })}
            {depois}
          </div>
        ) : null}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
