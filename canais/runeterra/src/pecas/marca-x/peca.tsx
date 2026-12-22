import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

const campoPalavra = (n: number) => ({
  [`palavra${n}`]: { tipo: 'texto' as const, rotulo: `Palavra ${n}`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Palavra ${n} entra em (s)`, padrao: 0 },
  [`marca${n}`]: { tipo: 'numero' as const, rotulo: `Palavra ${n}: X desenhado em (s; -1 = não)`, padrao: -1 },
  [`novo${n}`]: { tipo: 'texto' as const, rotulo: `Palavra ${n}: o que fica no lugar (ao lado)`, padrao: '' },
  [`novoTempo${n}`]: { tipo: 'numero' as const, rotulo: `Palavra ${n}: valor novo entra em (s)`, padrao: 0 },
})

export const meta: MetaDaPeca = {
  nome: 'Marca no registro',
  descricao: 'Página branca com título e esfera: arte num quadro (à esquerda, à direita ou em faixa no topo) e, ao lado ou embaixo, até três palavras que entram na fala. Cada palavra pode receber um X vermelho desenhado à mão (o que não aconteceu, o que foi negado) e ganhar um valor novo ao lado (troca de estado: torre → poeira). Carimbo grande opcional (INÉDITA, NEGADO). Para negações, consequências e registros marcados.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Disposição da arte', opcoes: ['esquerda', 'direita', 'topo'], padrao: 'esquerda' },
    largura: { tipo: 'numero', rotulo: 'Tamanho da arte (fração da largura; no topo, da altura)', padrao: 0.5 },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada da arte', opcoes: direcoes, padrao: 'esquerda' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.04 },
    rotulo: { tipo: 'texto', rotulo: 'Legenda embaixo da arte (só nas laterais)', padrao: '' },
    rotuloTempo: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 0 },
    ...campoPalavra(1),
    ...campoPalavra(2),
    ...campoPalavra(3),
    carimbo: { tipo: 'texto', rotulo: 'Carimbo', padrao: '' },
    carimboTempo: { tipo: 'numero', rotulo: 'Carimbo em (s)', padrao: 0 },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho das palavras (px)', padrao: 96 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; lado?: 'esquerda' | 'direita' | 'topo'; largura?: number; entradaImagem?: Dir
  focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number; rotulo?: string; rotuloTempo?: number
  carimbo?: string; carimboTempo?: number; tamanho?: number
}

const X0 = 170, X1 = 1750, Y0 = 150, Y1 = 930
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
  const tam = campos.tamanho ?? 96
  const num = (k: string, p: number) => (typeof campos[k] === 'number' ? (campos[k] as number) : p)
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : '')

  const lado = campos.lado ?? 'esquerda'
  const W = X1 - X0
  let caixaI: { left: number; top: number; width: number; height: number }
  let caixaT: { left: number; top: number; width: number; height: number }
  if (lado === 'topo') {
    const hi = Math.round(880 * Math.min(0.7, Math.max(0.3, campos.largura ?? 0.5)))
    caixaI = { left: X0, top: Y0, width: W, height: hi }
    caixaT = { left: X0, top: Y0 + hi + 20, width: W, height: 1060 - (Y0 + hi + 20) }
  } else {
    const wi = Math.round(W * Math.min(0.7, Math.max(0.3, campos.largura ?? 0.5)))
    const dir = lado === 'direita'
    caixaI = { left: dir ? X1 - wi : X0, top: Y0, width: wi, height: Y1 - Y0 }
    caixaT = { left: dir ? X0 : X0 + wi + 40, top: Y0, width: W - wi - 40, height: Y1 - Y0 + 60 }
  }

  const pI = campos.entradaImagem && campos.entradaImagem !== 'nenhuma' ? prog(0, 0.26) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1
  const pRot = campos.rotulo ? prog(s(campos.rotuloTempo), 0.22) : 0

  const palavras = [1, 2, 3]
    .map((n) => ({ t: txt(`palavra${n}`), q: s(num(`tempo${n}`, 0)), m: num(`marca${n}`, -1), novo: txt(`novo${n}`), qn: s(num(`novoTempo${n}`, 0)) }))
    .filter((p) => p.t)

  const esp = Math.max(8, tam * 0.11)
  const pCar = campos.carimbo ? prog(s(campos.carimboTempo), 0.2) : 0

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', ...caixaI, transform: desloc(campos.entradaImagem, pI) }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
        </div>
      ) : null}
      {campos.rotulo && lado !== 'topo' ? (
        <div style={{ position: 'absolute', left: caixaI.left, width: caixaI.width, top: Y1 + 14, textAlign: 'center', fontSize: Math.max(34, Math.min(54, caixaI.width / (campos.rotulo.length * 0.5))), lineHeight: 1.12, whiteSpace: caixaI.width / (campos.rotulo.length * 0.5) >= 34 ? 'nowrap' : 'normal', fontWeight: 700, color: cor, opacity: pRot, transform: `translateY(${(1 - pRot) * 20}px)` }}>{campos.rotulo}</div>
      ) : null}

      {/* Palavras: o lugar de cada uma é reservado desde o começo (sem reflow); só opacidade e posição mudam. */}
      <div style={{ position: 'absolute', ...caixaT, display: 'flex', flexDirection: lado === 'topo' ? 'row' : 'column', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', alignContent: 'center', gap: lado === 'topo' ? `${tam * 0.3}px ${tam * 0.7}px` : tam * 0.45 }}>
        {palavras.map((p, i) => {
          const e = prog(p.q, 0.22)
          const temMarca = p.m >= 0
          const a = temMarca ? prog(s(p.m), 0.13) : 0
          const b = temMarca ? prog(s(p.m) + Math.round(0.13 * fps), 0.13) : 0
          const pn = p.novo ? prog(p.qn, 0.24) : 0
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: tam * 0.4, opacity: e, transform: `translateY(${(1 - e) * 26}px)` }}>
              <div style={{ position: 'relative', fontSize: tam, fontWeight: 700, color: cor, whiteSpace: 'nowrap', lineHeight: 1.15 }}>
                {p.t}
                {temMarca ? (
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: '-6%', top: '-8%', width: '112%', height: '116%', overflow: 'visible' }}>
                    {a > 0 ? <path d={caminhoDoTraco([2, 4], [98, 96], i * 11 + (p.t?.length ?? 1), a)} fill="none" stroke={corDestaque} strokeWidth={esp} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null}
                    {b > 0 ? <path d={caminhoDoTraco([97, 2], [3, 97], i * 13 + (p.t?.length ?? 1) + 5, b)} fill="none" stroke={corDestaque} strokeWidth={esp} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null}
                  </svg>
                ) : null}
              </div>
              {p.novo ? (
                <div style={{ fontSize: tam, fontWeight: 700, color: cor, whiteSpace: 'nowrap', lineHeight: 1.15, opacity: pn, transform: `translateX(${(1 - pn) * 30}px)` }}>→ {p.novo}</div>
              ) : null}
            </div>
          )
        })}
        {campos.carimbo ? (
          <div style={{ fontSize: Math.round(tam * 1.05), fontWeight: 700, color: cor, border: `9px double ${cor}`, borderRadius: 14, padding: '6px 34px', letterSpacing: 6, whiteSpace: 'nowrap', opacity: pCar, transform: `rotate(-7deg) scale(${1.25 - 0.25 * pCar})` }}>{campos.carimbo}</div>
        ) : null}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
