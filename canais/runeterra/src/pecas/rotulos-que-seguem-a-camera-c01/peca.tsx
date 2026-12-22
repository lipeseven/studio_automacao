import React, { useEffect, useState } from 'react'
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

const campoNota = (n: number, px: number, py: number, dx: number, dy: number) => ({
  [`nota${n}`]: { tipo: 'texto' as const, rotulo: `Rótulo ${n}`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Rótulo ${n} entra em (s)`, padrao: 0 },
  [`tempoSai${n}`]: { tipo: 'numero' as const, rotulo: `Rótulo ${n} sai em (s; -1 = fica até o fim)`, padrao: -1 },
  [`pontoX${n}`]: { tipo: 'numero' as const, rotulo: `Rótulo ${n}: ponto da arte, X (0 a 1)`, padrao: px },
  [`pontoY${n}`]: { tipo: 'numero' as const, rotulo: `Rótulo ${n}: ponto da arte, Y (0 a 1)`, padrao: py },
  [`raio${n}`]: { tipo: 'numero' as const, rotulo: `Rótulo ${n}: raio do círculo (px sem zoom)`, padrao: 60 },
  [`rotuloDX${n}`]: { tipo: 'numero' as const, rotulo: `Rótulo ${n}: distância do texto ao ponto, X (px)`, padrao: dx },
  [`rotuloDY${n}`]: { tipo: 'numero' as const, rotulo: `Rótulo ${n}: distância do texto ao ponto, Y (px)`, padrao: dy },
})

export const meta: MetaDaPeca = {
  nome: 'Rótulos que seguem a câmera',
  descricao: 'Página branca com título e esfera; a arte num quadro com a câmera por pontos, e até três rótulos à mão (branco com contorno preto) com círculo torto, presos a pontos da própria arte: andam e crescem com a câmera, entram na palavra e saem devagar.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de outra cena)', padrao: true },
    imagem: { tipo: 'imagem', rotulo: 'Arte', padrao: '' },
    proporcaoArte: { tipo: 'numero', rotulo: 'Proporção da arte (largura ÷ altura; 0 = medir)', padrao: 0 },
    quadroX: { tipo: 'numero', rotulo: 'Centro X do quadro (0 a 1)', padrao: 0.5 },
    quadroY: { tipo: 'numero', rotulo: 'Centro Y do quadro (0 a 1)', padrao: 0.56 },
    largura: { tipo: 'numero', rotulo: 'Largura do quadro (px)', padrao: 1240 },
    altura: { tipo: 'numero', rotulo: 'Altura do quadro (px)', padrao: 800 },
    inclinacao: { tipo: 'numero', rotulo: 'Inclinação do quadro (graus, até ±4)', padrao: -1.5 },
    entradaImagem: { tipo: 'opcao', rotulo: 'Entrada do quadro', opcoes: direcoes, padrao: 'baixo' },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.03 },
    ...campoNota(1, 0.53, 0.86, 360, 0),
    ...campoNota(2, 0.56, 0.5, -340, 190),
    ...campoNota(3, 0.52, 0.22, 420, 200),
    tamanho: { tipo: 'numero', rotulo: 'Tamanho dos rótulos (px)', padrao: 66 },
    larguraNota: { tipo: 'numero', rotulo: 'Largura máxima de cada rótulo (px)', padrao: 460 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean; imagem?: string; proporcaoArte?: number
  quadroX?: number; quadroY?: number; largura?: number; altura?: number; inclinacao?: number; entradaImagem?: Dir
  focoX?: number; focoY?: number; focoXAte?: number; focoYAte?: number; zoomDe?: number; zoomAte?: number
  temposEnquadre?: string; pontosEnquadre?: string
  tamanho?: number; larguraNota?: number
}

// Chega rápido e assenta devagar, sem passar do ponto.
const forte = Easing.out(Easing.cubic)
const suave = Easing.inOut(Easing.cubic)

const rnd = (semente: number, i: number) => {
  const x = Math.sin(semente * 127.1 + i * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Círculo de marcação à mão: elipse torta que passa um pouco do começo, revelada até "ate".
function circuloMao(cx: number, cy: number, r: number, semente: number, ate: number) {
  const a0 = rnd(semente, 1) * Math.PI * 2
  const volta = Math.PI * 2 * (1.08 + rnd(semente, 2) * 0.08)
  const ex = 1.12 + (rnd(semente, 3) - 0.5) * 0.25
  const passos = 48
  const fim = Math.max(0, Math.min(1, ate))
  let d = ''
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
  return ''
}

// Mede a proporção natural da arte uma vez (só quando o campo proporcaoArte não vem preenchido).
function useProporcao(src: string | undefined, dada: number | undefined) {
  const [medida, setMedida] = useState<number | null>(null)
  const [espera] = useState(() => (src && !(dada && dada > 0) ? delayRender('medindo a arte') : null))
  useEffect(() => {
    if (espera === null || !src) return
    const im = new Image()
    const fim = (v: number) => { setMedida(v); continueRender(espera) }
    im.onload = () => fim(im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 16 / 9)
    im.onerror = () => fim(16 / 9)
    im.src = staticFile(src)
  }, [espera, src])
  return dada && dada > 0 ? dada : medida ?? 16 / 9
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t: number) => Math.round(t * fps)
  const lin = (ini: number, dur: number) => interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const tam = campos.tamanho ?? 66
  const larguraNota = campos.larguraNota ?? 460
  const num = (k: string, p: number) => (typeof campos[k] === 'number' ? (campos[k] as number) : p)
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : '')

  const w = campos.largura ?? 1240
  const h = campos.altura ?? 800
  const left = (campos.quadroX ?? 0.5) * 1920 - w / 2
  const top = (campos.quadroY ?? 0.56) * 1080 - h / 2
  const inc = Math.max(-4, Math.min(4, campos.inclinacao ?? -1.5))

  const temEntrada = campos.entradaImagem && campos.entradaImagem !== 'nenhuma'
  const pI = temEntrada ? forte(lin(0, 0.25)) : 1
  const pEsf = campos.esferaEntra !== false ? forte(lin(0, 0.25)) : 1

  // Câmera: a mesma conta da imagem (cover + objectPosition e transformOrigin no foco + scale(z)).
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.03, focoY: 0.5 })
  const [fxS, fyS] = origem.split(' ').map((v) => parseFloat(v) / 100)
  const prop = useProporcao(campos.imagem, campos.proporcaoArte)
  const esc = Math.max(w / prop, h) // altura da arte desenhada (cover)
  const W = esc * prop, H = esc
  const ox = fxS * w, oy = fyS * h
  const naTela = (ax: number, ay: number) => ({ x: ox + (ax - fxS) * W * z, y: oy + (ay - fyS) * H * z })

  const notas = [1, 2, 3]
    .map((n) => {
      const p = naTela(num(`pontoX${n}`, 0.5), num(`pontoY${n}`, 0.5))
      const sai = num(`tempoSai${n}`, -1)
      const q = s(num(`tempo${n}`, 0))
      // Some quando o ponto sai do quadro (a câmera foi para outra parte) e volta quando ele entra.
      const dentro = Math.min(p.x, w - p.x, p.y, h - p.y)
      const vis = Math.max(0, Math.min(1, (dentro + 10) / 70))
      const pSai = sai >= 0 ? suave(lin(s(sai), 0.8)) : 0
      return {
        n, t: txt(`nota${n}`), q, p, vis: vis * (1 - pSai),
        r: num(`raio${n}`, 60) * z,
        lx: p.x + num(`rotuloDX${n}`, 0), ly: p.y + num(`rotuloDY${n}`, 0),
      }
    })
    .filter((x) => x.t)

  const linhaTexto: React.CSSProperties = { position: 'absolute', inset: 0, textAlign: 'center', fontSize: tam, fontWeight: 700, lineHeight: 1.1 }

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      {campos.imagem ? (
        <div style={{ position: 'absolute', left, top, width: w, height: h, transform: `${desloc(campos.entradaImagem, pI)} rotate(${inc}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#ddd' }}>
            <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${cor}`, borderRadius: 10 }} />

          {/* Círculos à mão, presos ao ponto da arte: sem recorte, por cima da borda. */}
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
            {notas.map((x) => {
              if (frame < x.q || x.vis <= 0) return null
              const pc = forte(lin(x.q + Math.round(0.1 * fps), 0.35))
              const d = circuloMao(x.p.x, x.p.y, x.r, x.n * 23 + x.t.length, pc)
              return (
                <g key={x.n} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={x.vis}>
                  <path d={d} stroke={cor} strokeWidth={12} />
                  <path d={d} stroke="#fff" strokeWidth={5} />
                </g>
              )
            })}
          </svg>

          {/* Rótulos: escritos da esquerda para a direita na palavra, saem devagar. Texto estável. */}
          {notas.map((x) => {
            if (frame < x.q || x.vis <= 0) return null
            const pe = forte(lin(x.q, 0.4))
            const caixa: React.CSSProperties = { position: 'absolute', left: x.lx - larguraNota / 2, top: x.ly, width: larguraNota, transform: 'translateY(-50%)', opacity: x.vis, clipPath: `inset(-30px ${((1 - pe) * 100).toFixed(2)}% -30px -30px)` }
            return (
              <div key={x.n} style={caixa}>
                <div style={{ ...linhaTexto, position: 'relative', color: cor, WebkitTextStroke: `${Math.max(8, tam * 0.16)}px ${cor}` }}>{x.t}</div>
                <div style={{ ...linhaTexto, color: '#fff' }}>{x.t}</div>
              </div>
            )
          })}
        </div>
      ) : null}

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
