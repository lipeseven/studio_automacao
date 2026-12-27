// O que as peças de telemetria têm em comum: leitura do arquivo do vídeo, contas sobre as séries, cores, letras e a fonte dos dados na tela.
import React, { useEffect, useState } from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useDelayRender } from 'remotion'
import type { Identidade } from '../../../../motores/remotion/base/tipos'
import { enquadre, type CamposEnquadre } from '../../../../motores/remotion/base/enquadre'

export type Medida = 'velocidade' | 'acelerador' | 'freio' | 'marcha' | 'rotacao'
export type Piloto = {
  sigla: string; nome: string; equipe: string; cor: string; volta: number; tempo: number; maxima: number; minima: number
  serie: { t: number[]; d: number[] } & Record<Medida, (number | null)[]>
  pista: { t: number[]; x: number[]; y: number[] }
}
export type Telemetria = { tipo: 'telemetria'; fonte: string; sessao: { ano: number; prova: string; circuito: string; nome: string; data: string }; pilotos: Piloto[] }

export const GIGANTE = "Impact, 'Arial Black', sans-serif"
export const MAO = "'Segoe Print', 'Ink Free', cursive"
export const DADO: React.CSSProperties = { fontFamily: "Bahnschrift, 'Arial Narrow', Arial, sans-serif", fontWeight: 700, fontStretch: '75%', fontVariantNumeric: 'tabular-nums' }

// Lê public/dados/<arquivo>.json do vídeo. Sem arquivo o render para com o motivo: gráfico sem número real não sai.
const lidos = new Map<string, Telemetria>()
export function useTelemetria(arquivo: string): Telemetria | null {
  const { delayRender, continueRender, cancelRender } = useDelayRender()
  const [dados, setDados] = useState<Telemetria | null>(() => lidos.get(arquivo) ?? null)
  const [espera] = useState(() => (lidos.has(arquivo) ? null : delayRender(`telemetria ${arquivo}`)))
  useEffect(() => {
    let vivo = true
    const pronto = lidos.get(arquivo)
    const leitura = pronto ? Promise.resolve(pronto) : !arquivo ? Promise.reject(new Error('A cena de telemetria está sem o arquivo de dados.')) : fetch(staticFile(arquivo)).then(async (r) => {
      if (!r.ok) throw new Error(`O arquivo de telemetria "${arquivo}" não está no vídeo.`)
      const d = (await r.json()) as Telemetria
      if (d.tipo !== 'telemetria' || !d.pilotos?.length) throw new Error(`"${arquivo}" não é um arquivo de telemetria.`)
      lidos.set(arquivo, d)
      return d
    })
    leitura.then((d) => { if (vivo) setDados(d) }, (e) => cancelRender(e))
    return () => { vivo = false }
  }, [arquivo])
  // Só libera o quadro depois que o gráfico foi desenhado com os dados.
  useEffect(() => { if (dados && espera !== null) continueRender(espera) }, [dados])
  return dados
}

// Valor da série num ponto, em linha reta entre as duas amostras vizinhas (o mesmo que o traço desenha). Amostra vazia devolve null.
export function valorEm(eixo: number[], serie: (number | null)[], onde: number, degrau = false): number | null {
  if (onde <= eixo[0]) return serie[0]
  let a = 0
  let b = eixo.length - 1
  if (onde >= eixo[b]) return serie[b]
  while (b - a > 1) { const m = (a + b) >> 1; if (eixo[m] <= onde) a = m; else b = m }
  const va = serie[a]
  const vb = serie[b]
  if (va === null || vb === null) return null
  return degrau ? va : va + ((vb - va) * (onde - eixo[a])) / (eixo[b] - eixo[a])
}

export const tempoDeVolta = (s: number) => { const ms = Math.round(s * 1000); return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}` }

// ---- cores
type Rgb = [number, number, number]
const rgb = (cor: string): Rgb => {
  const h = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(cor ?? '')?.[1]
  if (!h) return [128, 128, 128]
  const c = h.length === 3 ? [...h].map((x) => x + x).join('') : h
  return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)) as Rgb
}
export const misturar = (a: string, b: string, k: number) => { const [x, y] = [rgb(a), rgb(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}` }
const linear = (cor: string) => rgb(cor).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
const claridade = (cor: string) => { const [r, g, b] = linear(cor); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contraste = (a: string, b: string) => { const [x, y] = [claridade(a), claridade(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const oklab = (cor: string) => {
  const [r, g, b] = linear(cor)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s]
}
const distancia = (a: string, b: string) => { const [x, y] = [oklab(a), oklab(b)]; return 100 * Math.hypot(...x.map((v, i) => v - y[i])) }

export function cores(identidade: Identidade) {
  const fundo = /^#/.test(identidade.paleta.fundo ?? '') ? identidade.paleta.fundo : '#101216'
  const claro = claridade(fundo) > 0.3
  const pedido = identidade.paleta.texto ?? ''
  const texto = /^#/.test(pedido) && contraste(pedido, fundo) >= 7 ? pedido : claro ? '#111317' : '#f4f5f7'
  return { fundo, texto, apoio: misturar(fundo, texto, 0.72), grade: misturar(fundo, texto, 0.2), destaque: /^#/.test(identidade.paleta.destaque ?? '') ? identidade.paleta.destaque : '#ffd21f' }
}

// Cor da equipe, puxada até ler bem no fundo. Companheiros de equipe (ou cores parecidas) se separam por cor neutra e traço partido.
export function corDosPilotos(pilotos: Piloto[], c: ReturnType<typeof cores>, escolhidas: (string | undefined)[] = []) {
  const usadas: string[] = []
  return pilotos.map((p, i) => {
    let cor = escolhidas[i] || p.cor || c.texto
    for (let k = 0; k < 12 && contraste(cor, c.fundo) < 3; k++) cor = misturar(cor, c.texto, 0.12)
    let partido = false
    if (usadas.some((u) => distancia(u, cor) < 18)) {
      partido = true
      cor = [c.texto, c.destaque, c.apoio].find((x) => usadas.every((u) => distancia(u, x) >= 18)) ?? c.texto
    }
    usadas.push(cor)
    return { cor, partido }
  })
}

// ---- partes da tela
export const chegar = (frame: number, fps: number, em: number, dura = 0.6) => interpolate(frame, [em * fps, (em + dura) * fps], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.22, 0.61, 0.36, 1) })

export type CamposDeFundo = CamposEnquadre & { imagem?: string }
export const camposDeFundo = {
  imagem: { tipo: 'imagem' as const, rotulo: 'Foto de fundo (opcional)', padrao: '' },
  zoomDe: { tipo: 'numero' as const, rotulo: 'Zoom inicial', padrao: 1 },
  zoomAte: { tipo: 'numero' as const, rotulo: 'Zoom final', padrao: 1.08 },
  focoX: { tipo: 'numero' as const, rotulo: 'Foco horizontal', padrao: 0.5 },
  focoY: { tipo: 'numero' as const, rotulo: 'Foco vertical', padrao: 0.5 },
  focoXAte: { tipo: 'numero' as const, rotulo: 'Foco horizontal final', padrao: -1 },
  focoYAte: { tipo: 'numero' as const, rotulo: 'Foco vertical final', padrao: -1 },
}

// Fundo (foto real escurecida, quando houver), câmera que se aproxima devagar e a fonte dos dados, que não pode ser desligada.
export function Quadro({ campos, quadros, dados, c, children }: { campos: CamposDeFundo; quadros: number; dados: Telemetria; c: ReturnType<typeof cores>; children: React.ReactNode }) {
  const frame = useCurrentFrame()
  const arte = enquadre(campos, frame, quadros, { zoomAte: 1.08, focoY: 0.5 })
  const camera = interpolate(frame, [0, Math.max(1, quadros - 1)], [1, 1.025])
  return (
    <AbsoluteFill style={{ background: c.fundo, color: c.texto, overflow: 'hidden', ...DADO }}>
      {campos.imagem ? (
        <AbsoluteFill>
          <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: arte.origem, transformOrigin: arte.origem, transform: `scale(${arte.z})`, filter: 'blur(3px)' }} />
          <AbsoluteFill style={{ background: c.fundo, opacity: 0.84 }} />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ transform: `scale(${camera})`, transformOrigin: '50% 55%' }}>{children}</AbsoluteFill>
      <div style={{ position: 'absolute', right: 110, bottom: 34, fontSize: 28, color: c.apoio }}>Fonte: {dados.fonte}</div>
    </AbsoluteFill>
  )
}

export function Cabecalho({ titulo, dados, c, entra, largura = 1700 }: { titulo?: string; dados: Telemetria; c: ReturnType<typeof cores>; entra: number; largura?: number }) {
  const s = dados.sessao
  return (
    <div style={{ position: 'absolute', left: 110, top: 56, width: largura, opacity: entra, transform: `translateX(${(1 - entra) * -40}px)` }}>
      {titulo ? <div style={{ fontFamily: GIGANTE, fontWeight: 400, fontStretch: 'normal', fontSize: 92, lineHeight: 1, textTransform: 'uppercase' }}>{titulo}</div> : null}
      <div style={{ fontSize: 34, marginTop: 14, color: c.apoio }}>{s.circuito} {s.ano} · {s.nome}</div>
    </div>
  )
}
