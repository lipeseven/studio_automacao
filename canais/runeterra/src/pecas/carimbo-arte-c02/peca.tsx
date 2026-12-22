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
  [`novo${n}`]: { tipo: 'texto' as const, rotulo: `Palavra ${n}: o que fica no lugar (embaixo)`, padrao: '' },
  [`novoTempo${n}`]: { tipo: 'numero' as const, rotulo: `Palavra ${n}: valor novo entra em (s)`, padrao: 0 },
})

export const meta: MetaDaPeca = {
  nome: 'Arte carimbada',
  descricao: 'Página branca com título e esfera: a arte de um lado (num quadro, ou inteira e solta na página quando é pequena, como adesivo) e um carimbo grande que bate por cima dela na palavra; do outro lado, até duas palavras que entram na fala, cada uma podendo levar um X desenhado à mão e ganhar o valor novo embaixo (torre → poeira). Para veredictos, fins, coisas inéditas e consequências.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado da arte', opcoes: ['esquerda', 'direita'], padrao: 'esquerda' },
    largura: { tipo: 'numero', rotulo: 'Largura da área da arte (0 a 1 da página)', padrao: 0.58 },
    encaixe: { tipo: 'opcao', rotulo: 'Encaixe da arte', opcoes: ['quadro', 'solta'], padrao: 'quadro' },
    tamanhoSolta: { tipo: 'numero', rotulo: 'Arte solta: lado maior (px)', padrao: 420 },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada da arte', opcoes: direcoes, padrao: 'esquerda' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.45 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.04 },
    rotulo: { tipo: 'texto', rotulo: 'Legenda embaixo da arte', padrao: '' },
    rotuloTempo: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 0 },
    carimbo: { tipo: 'texto', rotulo: 'Carimbo sobre a arte', padrao: '' },
    carimboTempo: { tipo: 'numero', rotulo: 'Carimbo bate em (s)', padrao: 0 },
    carimboInclinacao: { tipo: 'numero', rotulo: 'Inclinação do carimbo (graus)', padrao: -9 },
    ...campoPalavra(1),
    ...campoPalavra(2),
    tamanho: { tipo: 'numero', rotulo: 'Tamanho das palavras (px)', padrao: 80 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; lado?: 'esquerda' | 'direita'; largura?: number; encaixe?: 'quadro' | 'solta'; tamanhoSolta?: number
  entradaImagem?: Dir; focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number
  rotulo?: string; rotuloTempo?: number; carimbo?: string; carimboTempo?: number; carimboInclinacao?: number; tamanho?: number
}

const X0 = 170, X1 = 1750, Y0 = 150, Y1 = 930
const forte = Easing.bezier(0.16, 1, 0.3, 1)

function desloc(dir: Dir | undefined, p: number) {
  const r = (1 - p) * 1300
  if (dir === 'esquerda') return `translate(${-r}px, 0)`
  if (dir === 'direita') return `translate(${r}px, 0)`
  if (dir === 'baixo') return `translate(0, ${r}px)`
  if (dir === 'cima') return `translate(0, ${-r}px)`
  return ''
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const cor = identidade.paleta.texto ?? '#111'
  const corDestaque = identidade.paleta.destaque ?? '#D7262E'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tam = campos.tamanho ?? 80
  const num = (k: string, p: number) => (typeof campos[k] === 'number' ? (campos[k] as number) : p)
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : '')

  const W = X1 - X0
  const wi = Math.round(W * Math.min(0.68, Math.max(0.25, campos.largura ?? 0.58)))
  const direita = campos.lado === 'direita'
  const area = { left: direita ? X1 - wi : X0, top: Y0, width: wi, height: Y1 - Y0 }
  const solta = campos.encaixe === 'solta'
  const ls = Math.min(Math.min(wi, area.height) - 40, Math.max(120, campos.tamanhoSolta ?? 420))
  const caixaI = solta ? { left: area.left + (wi - ls) / 2, top: area.top + (area.height - ls) / 2, width: ls, height: ls } : area
  const caixaT = { left: direita ? X0 : X0 + wi + 50, top: Y0, width: W - wi - 50, height: Y1 - Y0 + 60 }

  const pI = campos.entradaImagem && campos.entradaImagem !== 'nenhuma' ? prog(0, 0.26) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.45 })
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1
  const pRot = campos.rotulo ? prog(s(campos.rotuloTempo), 0.22) : 0

  // Carimbo: bate grande e assenta (sem quicar).
  const qc = s(campos.carimboTempo)
  const pc = campos.carimbo ? prog(qc, 0.18) : 0
  const incC = campos.carimboInclinacao ?? -9
  const tamC = Math.min(130, (area.width - 80) / Math.max(4, (campos.carimbo ?? '').length * 0.68))

  const palavras = [1, 2]
    .map((n) => ({ t: txt(`palavra${n}`), q: s(num(`tempo${n}`, 0)), m: num(`marca${n}`, -1), novo: txt(`novo${n}`), qn: s(num(`novoTempo${n}`, 0)) }))
    .filter((p) => p.t)
  const esp = Math.max(9, tam * 0.11)

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', ...area, transform: desloc(campos.entradaImagem, pI) }}>
        {campos.imagem ? (
          <div style={{ position: 'absolute', left: caixaI.left - area.left, top: caixaI.top - area.top, width: caixaI.width, height: caixaI.height }}>
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: solta ? 0 : 10, background: solta ? 'transparent' : '#ddd' }}>
              <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: solta ? 'contain' : 'cover', objectPosition: solta ? '50% 50%' : origem, transform: `scale(${z})`, transformOrigin: solta ? '50% 50%' : origem }} />
            </div>
            {solta ? null : <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />}
          </div>
        ) : null}
        {campos.carimbo && pc > 0 ? (
          <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%, -50%) rotate(${incC}deg) scale(${1.6 - 0.6 * pc})`, opacity: pc, fontSize: tamC, fontWeight: 700, color: cor, background: fundo, border: `11px double ${cor}`, borderRadius: 18, padding: '8px 40px', letterSpacing: 6, whiteSpace: 'nowrap', boxShadow: '0 10px 26px rgba(0,0,0,0.25)' }}>
            {campos.carimbo}
          </div>
        ) : null}
      </div>
      {campos.rotulo ? (
        <div style={{ position: 'absolute', left: area.left, width: area.width, top: Y1 + 14, textAlign: 'center', fontSize: 52, fontWeight: 700, color: cor, whiteSpace: 'nowrap', opacity: pRot, transform: `translateY(${(1 - pRot) * 20}px)` }}>{campos.rotulo}</div>
      ) : null}

      {/* Palavras: lugar reservado desde o começo (sem reflow); só opacidade e posição mudam. */}
      <div style={{ position: 'absolute', ...caixaT, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: tam * 0.6 }}>
        {palavras.map((p, i) => {
          const e = prog(p.q, 0.22)
          const temMarca = p.m >= 0
          const a = temMarca ? prog(s(p.m), 0.13) : 0
          const b = temMarca ? prog(s(p.m) + Math.round(0.13 * fps), 0.13) : 0
          const pn = p.novo ? prog(p.qn, 0.24) : 0
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tam * 0.2, opacity: e, transform: `translateY(${(1 - e) * 26}px)` }}>
              <div style={{ position: 'relative', fontSize: tam, fontWeight: 700, color: cor, textAlign: 'center', lineHeight: 1.12, maxWidth: caixaT.width }}>
                {p.t}
                {temMarca ? (
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: '-6%', top: '-8%', width: '112%', height: '116%', overflow: 'visible' }}>
                    {a > 0 ? <path d={caminhoDoTraco([2, 6], [98, 94], i * 17 + 4, a)} fill="none" stroke={corDestaque} strokeWidth={esp} strokeLinecap="round" vectorEffect="non-scaling-stroke" /> : null}
                    {b > 0 ? <path d={caminhoDoTraco([96, 4], [4, 98], i * 19 + 8, b)} fill="none" stroke={corDestaque} strokeWidth={esp} strokeLinecap="round" vectorEffect="non-scaling-stroke" /> : null}
                  </svg>
                ) : null}
              </div>
              {p.novo ? (
                <div style={{ fontSize: tam * 1.1, fontWeight: 700, color: cor, textAlign: 'center', lineHeight: 1.12, opacity: pn, transform: `translateY(${(1 - pn) * 24}px)` }}>{p.novo}</div>
              ) : null}
            </div>
          )
        })}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
