import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

const campoItem = (n: number) => ({
  [`item${n}`]: { tipo: 'texto' as const, rotulo: `Item ${n}`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Item ${n} entra em (s)`, padrao: 0 },
})

export const meta: MetaDaPeca = {
  nome: 'Boletim',
  descricao: 'Página branca com título e esfera: a arte como foto presa (levemente inclinada) de um lado e, do outro, um boletim de escola em papel pautado, com cabeçalho, linha do aluno e até seis itens que entram na fala, cada um ganhando um visto desenhado à mão. Para listas de adjetivos, notas, avaliações e o que os outros diziam de alguém.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte (foto presa)', padrao: '' },
    lado: { tipo: 'opcao', rotulo: 'Lado da foto', opcoes: ['esquerda', 'direita'], padrao: 'esquerda' },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada da foto', opcoes: direcoes, padrao: 'cima' },
    inclinacaoFoto: { tipo: 'numero', rotulo: 'Inclinação da foto (graus, até 8)', padrao: -4 },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.04 },
    entradaBoletim: { tipo: 'opcao', rotulo: 'Entrada do boletim', opcoes: direcoes, padrao: 'direita' },
    cabecalho: { tipo: 'texto', rotulo: 'Cabeçalho', padrao: 'BOLETIM' },
    aluno: { tipo: 'texto', rotulo: 'Linha do aluno', padrao: '' },
    alunoTempo: { tipo: 'numero', rotulo: 'Linha do aluno entra em (s)', padrao: 0 },
    ...campoItem(1),
    ...campoItem(2),
    ...campoItem(3),
    ...campoItem(4),
    ...campoItem(5),
    ...campoItem(6),
    tamanho: { tipo: 'numero', rotulo: 'Tamanho dos itens (px)', padrao: 62 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; lado?: 'esquerda' | 'direita'; entradaImagem?: Dir; inclinacaoFoto?: number
  focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number
  entradaBoletim?: Dir; cabecalho?: string; aluno?: string; alunoTempo?: number; tamanho?: number
}

const X0 = 170, X1 = 1750, Y0 = 150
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
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tam = campos.tamanho ?? 62
  const num = (k: string, p: number) => (typeof campos[k] === 'number' ? (campos[k] as number) : p)
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : '')

  const W = X1 - X0
  const direita = campos.lado === 'direita'
  const fotoW = 720, fotoH = 540, moldura = 22
  const areaF = { left: direita ? X1 - 780 : X0, width: 780 }
  const foto = { left: areaF.left + (areaF.width - fotoW - moldura * 2) / 2, top: 250, width: fotoW + moldura * 2, height: fotoH + moldura * 2 + 70 }
  const bol = { left: direita ? X0 : X0 + 830, top: Y0 + 10, width: W - 830, height: 860 }

  const pI = campos.entradaImagem && campos.entradaImagem !== 'nenhuma' ? prog(0, 0.26) : 1
  const pB = campos.entradaBoletim && campos.entradaBoletim !== 'nenhuma' ? prog(Math.round(0.08 * fps), 0.26) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.4 })
  const deriva = interpolate(frame, [0, quadros], [0, 1], { extrapolateRight: 'clamp' })
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1
  const inc = Math.max(-8, Math.min(8, campos.inclinacaoFoto ?? -4))
  const pAluno = campos.aluno ? prog(s(campos.alunoTempo), 0.22) : 0

  const itens = [1, 2, 3, 4, 5, 6].map((n) => ({ t: txt(`item${n}`), q: s(num(`tempo${n}`, 0)) })).filter((i) => i.t)
  const passo = tam * 1.38
  const topoItens = 200

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {/* Foto presa */}
      {campos.imagem ? (
        <div style={{ position: 'absolute', ...foto, transform: `${desloc(campos.entradaImagem, pI)} rotate(${inc + deriva * 1.2}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, background: fundo, border: `3px solid ${cor}`, borderRadius: 6, boxShadow: '0 14px 34px rgba(0,0,0,0.2)' }} />
          <div style={{ position: 'absolute', left: moldura, top: moldura, width: fotoW, height: fotoH, overflow: 'hidden', background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', left: moldura, top: moldura, width: fotoW, height: fotoH, border: `2px solid ${cor}` }} />
          {/* Fita adesiva */}
          <div style={{ position: 'absolute', left: '50%', top: -26, width: 170, height: 52, background: 'rgba(230,225,200,0.85)', border: `2px solid rgba(0,0,0,0.25)`, transform: 'translateX(-50%) rotate(3deg)' }} />
        </div>
      ) : null}

      {/* Boletim em papel pautado */}
      <div style={{ position: 'absolute', ...bol, transform: `${desloc(campos.entradaBoletim, pB)} rotate(1.2deg)` }}>
        <div style={{ position: 'absolute', inset: 0, background: fundo, border: `3px solid ${cor}`, borderRadius: 8, boxShadow: '0 14px 34px rgba(0,0,0,0.14)' }} />
        <svg width={bol.width} height={bol.height} style={{ position: 'absolute', left: 0, top: 0 }}>
          {Array.from({ length: Math.floor((bol.height - topoItens) / passo) + 1 }).map((_, i) => (
            <line key={i} x1={24} x2={bol.width - 24} y1={topoItens + i * passo + tam * 1.1} y2={topoItens + i * passo + tam * 1.1} stroke="#9ab" strokeWidth={2} opacity={0.55} />
          ))}
          <line x1={96} x2={96} y1={20} y2={bol.height - 20} stroke={cor} strokeWidth={2} opacity={0.25} />
        </svg>
        <div style={{ position: 'absolute', left: 120, right: 30, top: 28, fontSize: 54, fontWeight: 700, color: cor, letterSpacing: 8 }}>{campos.cabecalho}</div>
        {campos.aluno ? (
          <div style={{ position: 'absolute', left: 120, right: 30, top: 104, fontSize: 46, fontWeight: 700, color: cor, opacity: pAluno * 0.85, transform: `translateY(${(1 - pAluno) * 18}px)`, whiteSpace: 'nowrap' }}>{campos.aluno}</div>
        ) : null}
        {itens.map((it, i) => {
          const p = prog(it.q, 0.22)
          const v = interpolate(frame, [it.q + Math.round(0.18 * fps), it.q + Math.round(0.42 * fps)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
          const y = topoItens + i * passo
          return (
            <div key={i} style={{ position: 'absolute', left: 120, top: y, height: tam * 1.2, display: 'flex', alignItems: 'center', gap: 26, opacity: p, transform: `translateX(${(1 - p) * 30}px)` }}>
              <svg width={56} height={56} viewBox="0 0 100 100" style={{ overflow: 'visible', flex: 'none' }}>
                {v > 0 ? <path d={caminhoDoTraco([8, 52], [38, 86], i * 3 + 2, Math.min(1, v * 2))} fill="none" stroke={cor} strokeWidth={13} strokeLinecap="round" /> : null}
                {v > 0.5 ? <path d={caminhoDoTraco([38, 86], [96, 6], i * 5 + 9, (v - 0.5) * 2)} fill="none" stroke={cor} strokeWidth={13} strokeLinecap="round" /> : null}
              </svg>
              <div style={{ fontSize: tam, fontWeight: 700, color: cor, whiteSpace: 'nowrap', lineHeight: 1.1 }}>{it.t}</div>
            </div>
          )
        })}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
