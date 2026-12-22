import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

export const meta: MetaDaPeca = {
  nome: 'Balão de fala',
  descricao: 'Página branca com título e esfera: a arte do personagem de um lado (num quadro ou recortada, solta na página) e, do outro, um balão de fala ou de pensamento com a frase dele. Palavras escolhidas ficam vermelhas uma a uma, sincronizadas com a fala. Um segundo balão pode substituir o primeiro (o primeiro sobe e some devagar). Para citações do próprio personagem e pensamentos que mudam de rumo.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte do personagem', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado da arte', opcoes: ['esquerda', 'direita'], padrao: 'esquerda' },
    largura: { tipo: 'numero', rotulo: 'Largura da arte (0 a 1 da página)', padrao: 0.42 },
    emQuadro: { tipo: 'booleano', rotulo: 'Arte num quadro (desligado = recorte solto na página)', padrao: true },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada da arte', opcoes: direcoes, padrao: 'esquerda' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.04 },
    rotulo: { tipo: 'texto', rotulo: 'Legenda embaixo da arte', padrao: '' },
    rotuloTempo: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 0 },
    tipo: { tipo: 'opcao', rotulo: 'Balão', opcoes: ['fala', 'pensamento'], padrao: 'fala' },
    fala1: { tipo: 'texto', rotulo: 'Balão 1: frase', padrao: '' },
    fala1Tempo: { tipo: 'numero', rotulo: 'Balão 1 entra em (s)', padrao: 0 },
    destaque1: { tipo: 'texto', rotulo: 'Balão 1: palavras em vermelho (separadas por |, na ordem)', padrao: '' },
    temposDestaque1: { tipo: 'texto', rotulo: 'Balão 1: instante de cada palavra (s, separados por espaço)', padrao: '' },
    fala2: { tipo: 'texto', rotulo: 'Balão 2: frase (substitui o 1)', padrao: '' },
    fala2Tempo: { tipo: 'numero', rotulo: 'Balão 2 entra em (s)', padrao: 0 },
    destaque2: { tipo: 'texto', rotulo: 'Balão 2: palavras em vermelho (separadas por |, na ordem)', padrao: '' },
    temposDestaque2: { tipo: 'texto', rotulo: 'Balão 2: instante de cada palavra (s, separados por espaço)', padrao: '' },
    tamanho: { tipo: 'numero', rotulo: 'Tamanho do texto (px)', padrao: 70 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; lado?: 'esquerda' | 'direita'; largura?: number; emQuadro?: boolean; entradaImagem?: Dir
  focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number; rotulo?: string; rotuloTempo?: number
  tipo?: 'fala' | 'pensamento'
  fala1?: string; fala1Tempo?: number; destaque1?: string; temposDestaque1?: string
  fala2?: string; fala2Tempo?: number; destaque2?: string; temposDestaque2?: string
  tamanho?: number
}

const X0 = 170, X1 = 1750, Y0 = 150, Y1 = 930
const forte = Easing.bezier(0.16, 1, 0.3, 1)
const suave = Easing.inOut(Easing.cubic)

function desloc(dir: Dir | undefined, p: number) {
  const r = (1 - p) * 1300
  if (dir === 'esquerda') return `translate(${-r}px, 0)`
  if (dir === 'direita') return `translate(${r}px, 0)`
  if (dir === 'baixo') return `translate(0, ${r}px)`
  if (dir === 'cima') return `translate(0, ${-r}px)`
  return 'none'
}
const limpa = (w: string) => w.toLowerCase().replace(/[.,!?;:"“”'‘’…()]/g, '')

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25, curva = forte) => curva(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const corDestaque = identidade.paleta.destaque ?? '#D7262E'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tam = campos.tamanho ?? 70
  const pensamento = campos.tipo === 'pensamento'

  const W = X1 - X0
  const wi = Math.round(W * Math.min(0.6, Math.max(0.25, campos.largura ?? 0.42)))
  const artDir = campos.lado === 'direita'
  const caixaI = { left: artDir ? X1 - wi : X0, top: Y0, width: wi, height: Y1 - Y0 }
  const caixaB = { left: artDir ? X0 : X0 + wi + 70, top: Y0 + 20, width: W - wi - 70, height: Y1 - Y0 - 120 }

  const pI = campos.entradaImagem && campos.entradaImagem !== 'nenhuma' ? prog(0, 0.26) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.4 })
  const emQuadro = campos.emQuadro !== false
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1
  const pRot = campos.rotulo ? prog(s(campos.rotuloTempo), 0.22) : 0

  const q2 = campos.fala2 ? s(campos.fala2Tempo) : -1

  const texto = (fala: string, destaque?: string, tempos?: string) => {
    const alvos = (destaque ?? '').split('|').map((w) => limpa(w.trim())).filter(Boolean)
    const qs = (tempos ?? '').split(/\s+/).filter(Boolean).map((t) => s(parseFloat(t)))
    let k = 0
    return fala.split(/(\s+)/).map((w, i) => {
      if (/^\s*$/.test(w)) return <span key={i}>{w}</span>
      let vermelho = false
      if (k < alvos.length && limpa(w) === alvos[k]) {
        const q = qs[k] ?? qs[qs.length - 1] ?? 0
        vermelho = frame >= q
        k++
      }
      return <span key={i} style={{ color: vermelho ? corDestaque : cor }}>{w}</span>
    })
  }

  // Rabo do balão: aponta para o lado da arte.
  const rabo = pensamento ? (
    <div style={{ position: 'absolute', top: '100%', [artDir ? 'right' : 'left']: 40, width: 160, height: 140 } as React.CSSProperties}>
      {[{ d: 50, x: 70, y: 18 }, { d: 32, x: 30, y: 78 }, { d: 18, x: 0, y: 118 }].map((c, i) => (
        <div key={i} style={{ position: 'absolute', [artDir ? 'right' : 'left']: c.x, top: c.y, width: c.d, height: c.d, borderRadius: '50%', background: fundo, border: `5px solid ${cor}` } as React.CSSProperties} />
      ))}
    </div>
  ) : (
    <svg width={130} height={120} viewBox="0 0 130 120" style={{ position: 'absolute', top: 'calc(100% - 6px)', [artDir ? 'right' : 'left']: 70, overflow: 'visible', transform: artDir ? 'scaleX(-1)' : 'none' } as React.CSSProperties}>
      <polygon points="30,0 100,0 0,116" fill={fundo} />
      <line x1={30} y1={0} x2={0} y2={116} stroke={cor} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      <line x1={100} y1={0} x2={0} y2={116} stroke={cor} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )

  const balao = (conteudo: React.ReactNode, opacidade: number, dy: number, key: string) => (
    <div key={key} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: opacidade, transform: `translateY(${dy}px)` }}>
      <div style={{ position: 'relative', width: '100%', boxSizing: 'border-box', padding: pensamento ? '56px 70px' : '46px 60px', background: fundo, border: `5px solid ${cor}`, borderRadius: pensamento ? 120 : 56 }}>
        <div style={{ fontSize: tam, fontWeight: 700, color: cor, lineHeight: 1.2, textAlign: 'center' }}>{conteudo}</div>
        {rabo}
      </div>
    </div>
  )

  const q1 = s(campos.fala1Tempo)
  const e1 = prog(q1, 0.26)
  const sai1 = q2 >= 0 ? prog(q2, 0.7, suave) : 0
  const e2 = q2 >= 0 ? prog(q2 + Math.round(0.35 * fps), 0.26) : 0

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', ...caixaI, transform: desloc(campos.entradaImagem, pI) }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: emQuadro ? 10 : 0, background: emQuadro ? '#ddd' : 'transparent' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: emQuadro ? 'cover' : 'contain', objectPosition: emQuadro ? origem : '50% 100%', transform: `scale(${z})`, transformOrigin: emQuadro ? origem : '50% 100%' }} />
          </div>
          {emQuadro ? <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} /> : null}
        </div>
      ) : null}
      {campos.rotulo ? (
        <div style={{ position: 'absolute', left: caixaI.left, width: caixaI.width, top: Y1 + 14, textAlign: 'center', fontSize: Math.max(34, Math.min(54, caixaI.width / (campos.rotulo.length * 0.5))), lineHeight: 1.12, whiteSpace: caixaI.width / (campos.rotulo.length * 0.5) >= 34 ? 'nowrap' : 'normal', fontWeight: 700, color: cor, opacity: pRot, transform: `translateY(${(1 - pRot) * 20}px)` }}>{campos.rotulo}</div>
      ) : null}

      <div style={{ position: 'absolute', ...caixaB }}>
        {campos.fala1 && frame >= q1 && sai1 < 1 ? balao(texto(campos.fala1, campos.destaque1, campos.temposDestaque1), e1 * (1 - sai1), (1 - e1) * 30 - sai1 * 60, 'b1') : null}
        {campos.fala2 && q2 >= 0 && e2 > 0 ? balao(texto(campos.fala2, campos.destaque2, campos.temposDestaque2), e2, (1 - e2) * 30, 'b2') : null}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
