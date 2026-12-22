import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

const campoNota = (n: number, nx: number, ny: number, ax: number, ay: number) => ({
  [`nota${n}`]: { tipo: 'texto' as const, rotulo: `Nota ${n}`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Nota ${n} entra em (s)`, padrao: 0 },
  [`notaX${n}`]: { tipo: 'numero' as const, rotulo: `Nota ${n}: centro X na tela (0 a 1)`, padrao: nx },
  [`notaY${n}`]: { tipo: 'numero' as const, rotulo: `Nota ${n}: centro Y na tela (0 a 1)`, padrao: ny },
  [`alvoX${n}`]: { tipo: 'numero' as const, rotulo: `Nota ${n}: ponto da arte que a seta marca, X (0 a 1 do quadro)`, padrao: ax },
  [`alvoY${n}`]: { tipo: 'numero' as const, rotulo: `Nota ${n}: ponto da arte que a seta marca, Y (0 a 1 do quadro)`, padrao: ay },
  [`circulo${n}`]: { tipo: 'booleano' as const, rotulo: `Nota ${n}: círculo à mão em volta do ponto`, padrao: false },
  [`raio${n}`]: { tipo: 'numero' as const, rotulo: `Nota ${n}: raio do círculo (px)`, padrao: 80 },
})

export const meta: MetaDaPeca = {
  nome: 'Anotação de inventor',
  descricao: 'Página branca com título e esfera: a arte num quadro (posição e tamanho livres) e até três notas escritas na página que entram na fala, cada uma com uma seta desenhada à mão até um ponto da arte e, se quiser, um círculo de marcação torto em volta dele. Para descrever partes de um personagem, sintomas, componentes de uma invenção ou conclusões anotadas sobre a arte.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    quadroX: { tipo: 'numero', rotulo: 'Centro X do quadro (0 a 1)', padrao: 0.42 },
    quadroY: { tipo: 'numero', rotulo: 'Centro Y do quadro (0 a 1)', padrao: 0.56 },
    largura: { tipo: 'numero', rotulo: 'Largura do quadro (px)', padrao: 1000 },
    altura: { tipo: 'numero', rotulo: 'Altura do quadro (px)', padrao: 600 },
    inclinacao: { tipo: 'numero', rotulo: 'Inclinação do quadro (graus, até ±4)', padrao: 0 },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada do quadro', opcoes: direcoes, padrao: 'esquerda' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.03 },
    ...campoNota(1, 0.86, 0.32, 0.6, 0.3),
    ...campoNota(2, 0.86, 0.58, 0.6, 0.55),
    ...campoNota(3, 0.86, 0.84, 0.6, 0.85),
    tamanho: { tipo: 'numero', rotulo: 'Tamanho das notas (px)', padrao: 64 },
    larguraNota: { tipo: 'numero', rotulo: 'Largura máxima de cada nota (px)', padrao: 420 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  imagem?: string; quadroX?: number; quadroY?: number; largura?: number; altura?: number; inclinacao?: number; entradaImagem?: Dir
  focoX?: number; focoY?: number; zoomDe?: number; zoomAte?: number; tamanho?: number; larguraNota?: number
}

const forte = Easing.out(Easing.cubic)
// Chega rápido, passa 2,5% do ponto e volta num toque (peça que encaixa).
const encaixe = (t: number) => (t < 0.75 ? forte(t / 0.75) * 1.025 : 1.025 - 0.025 * Easing.inOut(Easing.cubic)((t - 0.75) / 0.25))

const rnd = (semente: number, i: number) => {
  const x = Math.sin(semente * 127.1 + i * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Círculo de marcação à mão: elipse torta que passa um pouco do começo, revelada até "ate".
function circuloMao(cx: number, cy: number, r: number, semente: number, ate: number) {
  const a0 = rnd(semente, 1) * Math.PI * 2
  const volta = Math.PI * 2 * (1.08 + rnd(semente, 2) * 0.08)
  const ex = 1.1 + (rnd(semente, 3) - 0.5) * 0.3
  const passos = 40
  let d = ''
  const fim = Math.max(0, Math.min(1, ate))
  for (let k = 0; k <= passos; k++) {
    const t = (k / passos) * fim
    const a = a0 + volta * t
    const rr = r * (1 + (rnd(semente, 10 + Math.floor(t * 6)) - 0.5) * 0.08 + t * 0.07)
    d += `${k === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * rr * ex).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)} `
  }
  return d
}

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
  const s = (t: number) => Math.round(t * fps)
  const lin = (ini: number, dur: number) => interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tam = campos.tamanho ?? 64
  const larguraNota = campos.larguraNota ?? 420
  const num = (k: string, p: number) => (typeof campos[k] === 'number' ? (campos[k] as number) : p)
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : '')

  const w = campos.largura ?? 1000
  const h = campos.altura ?? 600
  const left = (campos.quadroX ?? 0.42) * 1920 - w / 2
  const top = (campos.quadroY ?? 0.56) * 1080 - h / 2
  const inc = Math.max(-4, Math.min(4, campos.inclinacao ?? 0))

  const temEntrada = campos.entradaImagem && campos.entradaImagem !== 'nenhuma'
  const pI = temEntrada ? encaixe(lin(0, 0.3)) : 1
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.03, focoY: 0.4 })
  const pEsf = campos.esferaEntra ? forte(lin(0, 0.25)) : 1
  const esp = Math.max(5, tam * 0.09)

  const notas = [1, 2, 3]
    .map((n) => ({
      n, t: txt(`nota${n}`), q: s(num(`tempo${n}`, 0)),
      nx: num(`notaX${n}`, 0.86) * 1920, ny: num(`notaY${n}`, 0.5) * 1080,
      ax: left + num(`alvoX${n}`, 0.5) * w, ay: top + num(`alvoY${n}`, 0.5) * h,
      circ: campos[`circulo${n}`] === true, raio: num(`raio${n}`, 80),
    }))
    .filter((x) => x.t)

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', left, top, width: w, height: h, transform: `${desloc(campos.entradaImagem, pI)} rotate(${inc}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />
        </div>
      ) : null}

      {/* Setas e círculos: desenhados à mão por cima de tudo, sem recorte. */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
        {notas.map((x) => {
          if (frame < x.q) return null
          const pc = x.circ ? forte(lin(x.q + Math.round(0.12 * fps), 0.3)) : 0
          // A seta sai da borda da nota voltada para o alvo e para antes do alvo (ou do círculo).
          const dx = x.ax - x.nx, dy = x.ay - x.ny
          const dist = Math.max(1, Math.hypot(dx, dy))
          const ux = dx / dist, uy = dy / dist
          const saidaNota = Math.min(Math.abs(dx) > 1 ? (larguraNota / 2 + 14) / Math.abs(ux) : 1e9, Math.abs(dy) > 1 ? (tam * 0.9) / Math.abs(uy) : 1e9)
          const recuo = x.circ ? x.raio * 1.2 + 14 : 18
          const de: [number, number] = [x.nx + ux * Math.min(saidaNota, dist * 0.45), x.ny + uy * Math.min(saidaNota, dist * 0.45)]
          const para: [number, number] = [x.ax - ux * Math.min(recuo, dist * 0.4), x.ay - uy * Math.min(recuo, dist * 0.4)]
          const pa = forte(lin(x.q + Math.round(0.08 * fps), 0.28))
          const ph = forte(lin(x.q + Math.round(0.36 * fps), 0.12))
          const ang = Math.atan2(para[1] - de[1], para[0] - de[0])
          const ponta = (sinal: number) => {
            const a = ang + Math.PI + sinal * (0.5 + (rnd(x.n * 7, sinal + 3) - 0.5) * 0.2)
            const l = 30 * ph
            return `M ${para[0].toFixed(1)} ${para[1].toFixed(1)} L ${(para[0] + Math.cos(a) * l).toFixed(1)} ${(para[1] + Math.sin(a) * l).toFixed(1)}`
          }
          return (
            <g key={x.n} fill="none" stroke={cor} strokeWidth={esp} strokeLinecap="round" strokeLinejoin="round">
              {pa > 0 ? <path d={caminhoDoTraco(de, para, x.n * 17 + x.t.length, pa)} /> : null}
              {ph > 0 ? <path d={`${ponta(1)} ${ponta(-1)}`} /> : null}
              {pc > 0 ? <path d={circuloMao(x.ax, x.ay, x.raio, x.n * 23 + x.t.length, pc)} /> : null}
            </g>
          )
        })}
      </svg>

      {/* Notas: lugar fixo desde o começo (sem reflow); só posição e opacidade mudam. */}
      {notas.map((x) => {
        const e = encaixe(lin(x.q, 0.25))
        return (
          <div key={x.n} style={{ position: 'absolute', left: x.nx - larguraNota / 2, top: x.ny, width: larguraNota, transform: `translateY(-50%) translateY(${(1 - Math.min(1, e)) * 26}px) scale(${0.96 + 0.04 * e})`, opacity: Math.min(1, e * 1.4), textAlign: 'center', fontSize: tam, fontWeight: 700, color: cor, lineHeight: 1.12 }}>
            {x.t}
          </div>
        )
      })}

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
