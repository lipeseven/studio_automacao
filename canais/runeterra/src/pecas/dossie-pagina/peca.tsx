import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

export const meta: MetaDaPeca = {
  nome: 'Dossiê: página de slots',
  descricao: 'Página branca com o título do capítulo no topo e a esfera no canto superior esquerdo. Layouts: retrato (uma arte grande com legenda preta embaixo), dupla (âncora à esquerda e slot à direita que se preenche na palavra com arte ou texto, empurrando o conteúdo anterior) e texto (linhas que se acumulam no centro). Deriva interna lenta em toda arte parada.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    layout: { tipo: 'opcao', rotulo: 'Layout', opcoes: ['retrato', 'dupla', 'texto'], padrao: 'retrato' },
    divisao: { tipo: 'numero', rotulo: 'Largura da âncora na dupla (0 a 1)', padrao: 0.52 },
    entradaA: { tipo: 'opcao', rotulo: 'Entrada da arte principal', opcoes: direcoes, padrao: 'esquerda' },
    imagemA: { tipo: 'imagem', rotulo: 'Arte principal (âncora)', padrao: '' },
    focoAX: { tipo: 'numero', rotulo: 'Foco X da arte principal', padrao: 0.5 },
    focoAY: { tipo: 'numero', rotulo: 'Foco Y da arte principal', padrao: 0.4 },
    zoomADe: { tipo: 'numero', rotulo: 'Zoom inicial da arte principal', padrao: 1 },
    zoomAAte: { tipo: 'numero', rotulo: 'Zoom final da arte principal', padrao: 1.03 },
    rotuloA: { tipo: 'texto', rotulo: 'Legenda da arte principal', padrao: '' },
    rotuloATempo: { tipo: 'numero', rotulo: 'Legenda principal entra em (s)', padrao: 0 },
    imagemB: { tipo: 'imagem', rotulo: 'Arte do slot', padrao: '' },
    focoBX: { tipo: 'numero', rotulo: 'Foco X da arte do slot', padrao: 0.5 },
    focoBY: { tipo: 'numero', rotulo: 'Foco Y da arte do slot', padrao: 0.4 },
    zoomBDe: { tipo: 'numero', rotulo: 'Zoom inicial da arte do slot', padrao: 1 },
    zoomBAte: { tipo: 'numero', rotulo: 'Zoom final da arte do slot', padrao: 1.03 },
    rotuloB: { tipo: 'texto', rotulo: 'Legenda do slot', padrao: '' },
    tempoB: { tipo: 'numero', rotulo: 'Slot se preenche em (s)', padrao: 0 },
    entradaB: { tipo: 'opcao', rotulo: 'Entrada do slot', opcoes: direcoes, padrao: 'direita' },
    lacunaB: { tipo: 'booleano', rotulo: 'Slot tracejado antes de preencher', padrao: false },
    antesImagemB: { tipo: 'imagem', rotulo: 'Arte que estava no slot (é empurrada)', padrao: '' },
    antesTextoB: { tipo: 'texto', rotulo: 'Texto que estava no slot (é empurrado; linhas com |)', padrao: '' },
    linha1: { tipo: 'texto', rotulo: 'Linha 1', padrao: '' },
    tempoL1: { tipo: 'numero', rotulo: 'Linha 1 entra em (s)', padrao: 0 },
    linha2: { tipo: 'texto', rotulo: 'Linha 2', padrao: '' },
    tempoL2: { tipo: 'numero', rotulo: 'Linha 2 entra em (s)', padrao: 0 },
    linha3: { tipo: 'texto', rotulo: 'Linha 3', padrao: '' },
    tempoL3: { tipo: 'numero', rotulo: 'Linha 3 entra em (s)', padrao: 0 },
    linha4: { tipo: 'texto', rotulo: 'Linha 4', padrao: '' },
    tempoL4: { tipo: 'numero', rotulo: 'Linha 4 entra em (s)', padrao: 0 },
    tamanhoTexto: { tipo: 'numero', rotulo: 'Tamanho do texto (px)', padrao: 76 },
    destaque: { tipo: 'texto', rotulo: 'Trecho em vermelho (citação sincronizada)', padrao: '' },
    tempoDestaque: { tipo: 'numero', rotulo: 'Vermelho entra em (s)', padrao: 0 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  layout?: 'retrato' | 'dupla' | 'texto'; divisao?: number
  entradaA?: Dir; imagemA?: string; focoAX?: number; focoAY?: number; zoomADe?: number; zoomAAte?: number; rotuloA?: string; rotuloATempo?: number
  imagemB?: string; focoBX?: number; focoBY?: number; zoomBDe?: number; zoomBAte?: number; rotuloB?: string
  tempoB?: number; entradaB?: Dir; lacunaB?: boolean; antesImagemB?: string; antesTextoB?: string
  linha1?: string; tempoL1?: number; linha2?: string; tempoL2?: number; linha3?: string; tempoL3?: number; linha4?: string; tempoL4?: number
  tamanhoTexto?: number; destaque?: string; tempoDestaque?: number
}

// Geometria da página (1920x1080): área das artes abaixo do título, com a quina encostando na esfera.
const X0 = 170, X1 = 1750, Y0 = 150, Y1 = 930
const forte = Easing.bezier(0.16, 1, 0.3, 1)

function desloc(dir: Dir | undefined, p: number, w: number, h: number) {
  const r = 1 - p
  if (dir === 'esquerda') return `translate(${-r * (w + 200)}px, 0)`
  if (dir === 'direita') return `translate(${r * (w + 200)}px, 0)`
  if (dir === 'baixo') return `translate(0, ${r * (h + 200)}px)`
  if (dir === 'cima') return `translate(0, ${-r * (h + 200)}px)`
  return 'none'
}
function oposto(dir: Dir | undefined): Dir {
  return dir === 'esquerda' ? 'direita' : dir === 'direita' ? 'esquerda' : dir === 'baixo' ? 'cima' : dir === 'cima' ? 'baixo' : 'nenhuma'
}

// Enquadramento de cada arte: os campos dela (A ou B) no formato que a base comum lê.
const camposDaArte = (c: Record<string, unknown>, L: 'A' | 'B') => ({
  zoomDe: c[`zoom${L}De`], zoomAte: c[`zoom${L}Ate`], focoX: c[`foco${L}X`], focoY: c[`foco${L}Y`], focoXAte: c[`foco${L}XAte`], focoYAte: c[`foco${L}YAte`],
  temposEnquadre: c[`temposEnquadre${L}`], pontosEnquadre: c[`pontosEnquadre${L}`],
}) as Parameters<typeof enquadre>[0]

function Arte({ src, origem, z }: { src: string; origem: string; z: number }) {
  return <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${Math.max(1, z)})`, transformOrigin: origem }} />
}

function Linha({ texto, destaque, vermelho, cor, corDestaque }: { texto: string; destaque?: string; vermelho: boolean; cor: string; corDestaque: string }) {
  const i = destaque ? texto.indexOf(destaque) : -1
  if (i < 0) return <>{texto}</>
  return (
    <>
      {texto.slice(0, i)}
      <span style={{ color: vermelho ? corDestaque : cor }}>{destaque}</span>
      {texto.slice(i + (destaque as string).length)}
    </>
  )
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const corDestaque = identidade.paleta.destaque ?? '#D7262E'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const layout = campos.layout ?? 'retrato'
  const tam = campos.tamanhoTexto ?? 76

  // Caixas
  const W = X1 - X0, H = Y1 - Y0
  const wa = layout === 'dupla' ? Math.round(W * (campos.divisao ?? 0.52)) : W
  const caixaA = { left: X0, top: Y0, width: wa, height: H }
  const caixaB = { left: X0 + wa, top: Y0, width: W - wa, height: H }

  const pA = campos.entradaA && campos.entradaA !== 'nenhuma' ? prog(0, 0.26) : 1
  const arteA = enquadre(camposDaArte(campos, 'A'), frame, quadros, { zoomAte: 1.03, focoY: 0.4 })
  const qB = s(campos.tempoB)
  const pB = campos.entradaB && campos.entradaB !== 'nenhuma' ? prog(qB, 0.25) : frame >= qB ? 1 : 0
  const preenchido = frame >= qB
  const arteB = enquadre(camposDaArte(campos, 'B'), frame, quadros, { zoomAte: 1.03, focoY: 0.4 }, qB)
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1

  const linhas = [
    { t: campos.linha1, q: s(campos.tempoL1) },
    { t: campos.linha2, q: s(campos.tempoL2) },
    { t: campos.linha3, q: s(campos.tempoL3) },
    { t: campos.linha4, q: s(campos.tempoL4) },
  ].filter((l) => l.t)
  const vermelho = !!campos.destaque && frame >= s(campos.tempoDestaque)

  const blocoTexto = (lista: { t?: string; q: number }[], tamanho: number, animar: boolean) => (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: tamanho * 0.35, padding: '0 50px' }}>
      {lista.map((l, i) => {
        const p = animar ? prog(l.q, 0.22) : 1
        return (
          <div key={i} style={{ fontSize: tamanho, fontWeight: 700, color: cor, textAlign: 'center', lineHeight: 1.15, opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
            <Linha texto={l.t as string} destaque={campos.destaque} vermelho={vermelho} cor={cor} corDestaque={corDestaque} />
          </div>
        )
      })}
    </div>
  )

  const legenda = (texto: string | undefined, caixa: { left: number; width: number }, q: number) => {
    if (!texto) return null
    const p = prog(q, 0.22)
    return (
      <div style={{ position: 'absolute', left: caixa.left, width: caixa.width, top: Y1 + 18, textAlign: 'center', fontSize: 56, fontWeight: 700, color: cor, opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>{texto}</div>
    )
  }

  // Conteúdo do slot B (arte ou linhas de texto) e o que estava antes nele.
  const conteudoB = campos.imagemB ? <Arte src={campos.imagemB} origem={arteB.origem} z={arteB.z} /> : blocoTexto(linhas, tam, true)
  const antesLinhas = (campos.antesTextoB ?? '').split('|').filter(Boolean).map((t) => ({ t, q: 0 }))
  const antesB = campos.antesImagemB ? <Arte src={campos.antesImagemB} origem={`${(campos.focoBX ?? 0.5) * 100}% ${(campos.focoBY ?? 0.4) * 100}%`} z={1} /> : antesLinhas.length ? blocoTexto(antesLinhas, tam, false) : null

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {/* Arte principal */}
      {layout !== 'texto' && campos.imagemA ? (
        <div style={{ position: 'absolute', ...caixaA, transform: desloc(campos.entradaA, pA, caixaA.left + caixaA.width, 1080) }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <Arte src={campos.imagemA} origem={arteA.origem} z={arteA.z} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10, pointerEvents: 'none' }} />
        </div>
      ) : null}
      {layout !== 'texto' ? legenda(campos.rotuloA, caixaA, s(campos.rotuloATempo)) : null}

      {/* Slot B */}
      {layout === 'dupla' ? (
        <div style={{ position: 'absolute', ...caixaB }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10 }}>
            {antesB && pB < 1 ? <div style={{ position: 'absolute', inset: 0, transform: desloc(oposto(campos.entradaB), 1 - pB, caixaB.width, caixaB.height) }}>{antesB}</div> : null}
            {preenchido ? <div style={{ position: 'absolute', inset: 0, transform: desloc(campos.entradaB, pB, caixaB.width, caixaB.height) }}>{conteudoB}</div> : null}
          </div>
          {campos.imagemB && preenchido ? <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10, opacity: pB }} /> : null}
          {campos.antesImagemB && !preenchido ? <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} /> : null}
          {campos.lacunaB && !preenchido && !antesB ? <div style={{ position: 'absolute', inset: 18, border: `4px dashed #9a9a9a`, borderRadius: 14 }} /> : null}
        </div>
      ) : null}
      {layout === 'dupla' && campos.imagemB && preenchido ? legenda(campos.rotuloB, caixaB, qB) : null}

      {/* Texto no centro da página */}
      {layout === 'texto' ? <div style={{ position: 'absolute', left: X0, top: Y0, width: W, height: H + 80 }}>{blocoTexto(linhas, campos.tamanhoTexto ?? 110, true)}</div> : null}

      {/* Título e esfera do capítulo */}
      {campos.titulo ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div>
      ) : null}
      {campos.esfera ? (
        <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} />
      ) : null}
    </AbsoluteFill>
  )
}
