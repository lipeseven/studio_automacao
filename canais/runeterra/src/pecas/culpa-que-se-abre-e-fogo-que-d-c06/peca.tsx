import React, { useLayoutEffect, useRef } from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Culpa que se abre e fogo que desce',
  descricao: 'Do céu ao chão num plano só: a figura celeste em cima e a cidade embaixo. Um círculo à mão marca um ponto da multidão, se abre até cercar tudo, e o fogo desce da mão dela sobre a praça.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte do céu (Kayle)', padrao: '' },
    zoomDe: { tipo: 'numero', rotulo: 'Céu: zoom inicial', padrao: 1.45 },
    zoomAte: { tipo: 'numero', rotulo: 'Céu: zoom final', padrao: 1.5 },
    focoX: { tipo: 'numero', rotulo: 'Céu: foco horizontal', padrao: 0.87 },
    focoY: { tipo: 'numero', rotulo: 'Céu: foco vertical', padrao: 0.02 },
    focoXAte: { tipo: 'numero', rotulo: 'Céu: foco horizontal final', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Céu: foco vertical final', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte do chão (cidade)', padrao: '' },
    zoomDe2: { tipo: 'numero', rotulo: 'Chão: zoom inicial', padrao: 1 },
    zoomAte2: { tipo: 'numero', rotulo: 'Chão: zoom final', padrao: 1.05 },
    focoX2: { tipo: 'numero', rotulo: 'Chão: foco horizontal', padrao: 0.5 },
    focoY2: { tipo: 'numero', rotulo: 'Chão: foco vertical', padrao: 0.5 },
    focoXAte2: { tipo: 'numero', rotulo: 'Chão: foco horizontal final', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Chão: foco vertical final', padrao: -1 },
    divisa: { tipo: 'numero', rotulo: 'Altura da divisa (0 a 1)', padrao: 0.58 },
    maoX: { tipo: 'numero', rotulo: 'Mão na arte: horizontal', padrao: 0.452 },
    maoY: { tipo: 'numero', rotulo: 'Mão na arte: vertical', padrao: 0.158 },
    pontoX: { tipo: 'numero', rotulo: 'Ponto marcado: horizontal', padrao: 0.39 },
    pontoY: { tipo: 'numero', rotulo: 'Ponto marcado: vertical', padrao: 0.56 },
    corCirculo: { tipo: 'cor', rotulo: 'Cor do círculo', padrao: '#D62828' },
    corFogo: { tipo: 'cor', rotulo: 'Cor do fogo', padrao: '#FF8A1E' },
    tempoCirculo: { tipo: 'numero', rotulo: 'Círculo marca o ponto em (s)', padrao: 0.88 },
    tempoAbre: { tipo: 'numero', rotulo: 'Círculo começa a abrir em (s)', padrao: 1.58 },
    tempoCerca: { tipo: 'numero', rotulo: 'Círculo cerca a cidade em (s)', padrao: 2.5 },
    tempoInvoca: { tipo: 'numero', rotulo: 'Fogo sai da mão em (s)', padrao: 2.9 },
    tempoImpacto: { tipo: 'numero', rotulo: 'Fogo bate na praça em (s)', padrao: 3.76 },
    tempoToma: { tipo: 'numero', rotulo: 'Fogo toma a cidade em (s)', padrao: 4.46 },
  },
}

type C = {
  imagem: string; zoomDe?: number; zoomAte?: number; focoX?: number; focoY?: number; focoXAte?: number; focoYAte?: number; temposEnquadre?: string; pontosEnquadre?: string
  imagem2: string; zoomDe2?: number; zoomAte2?: number; focoX2?: number; focoY2?: number; focoXAte2?: number; focoYAte2?: number; temposEnquadre2?: string; pontosEnquadre2?: string
  divisa?: number; maoX?: number; maoY?: number; pontoX?: number; pontoY?: number; corCirculo?: string; corFogo?: string
  tempoCirculo?: number; tempoAbre?: number; tempoCerca?: number; tempoInvoca?: number; tempoImpacto?: number; tempoToma?: number
}
type Pt = { x: number; y: number }

const W = 1920
const H = 1080
const ASPECTO_CEU = 1215 / 717
const ASPECTO_CHAO = 4000 / 2250

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const lim = (k: number) => Math.max(0, Math.min(1, k))
const src = (s: string) => (/^(https?:|data:|blob:)/.test(s) ? s : staticFile(s))

// Onde um ponto da arte (0 a 1) cai dentro da moldura, com object-fit cover e o zoom do enquadre().
function naMoldura(u: number, v: number, aspecto: number, larg: number, alt: number, e: { z: number; origem: string }): Pt {
  const [px, py] = e.origem.split(' ').map((s) => parseFloat(s) / 100)
  const dw = Math.max(larg, alt * aspecto)
  const dh = dw / aspecto
  const x = (larg - dw) * px + u * dw
  const y = (alt - dh) * py + v * dh
  return { x: px * larg + (x - px * larg) * e.z, y: py * alt + (y - py * alt) * e.z }
}

// Elipse à mão: raio que oscila e ponta que passa do começo.
function elipse(cx: number, cy: number, rx: number, ry: number, ate: number, semente: number) {
  const n = 90
  let d = ''
  for (let i = 0; i <= n; i++) {
    const k = (i / n) * ate
    const a = -2.2 + k * Math.PI * 2 * 1.07
    const r = 1 + 0.022 * Math.sin(a * 2 + semente) + 0.014 * Math.sin(a * 3.3 + semente * 2) + (k - 0.5) * 0.045
    d += `${i ? 'L' : 'M'} ${(cx + Math.cos(a) * rx * r).toFixed(1)} ${(cy + Math.sin(a) * ry * r).toFixed(1)} `
  }
  return d
}

// Focos de fogo na área da multidão (coordenadas da arte), do fundo para a frente.
const FOCOS = Array.from({ length: 120 }, (_, i) => {
  const v = 0.44 + 0.31 * ((i + rnd(i + 900)) / 120)
  const t = (v - 0.42) / 0.58
  return { u: mix(0.32 - 0.16 * t, 0.68 + 0.15 * t, rnd(i + 50)), v, i }
})
const NUVENS = Array.from({ length: 17 }, (_, i) => ({ x: i * 128 - 60, dy: (rnd(i + 3) - 0.5) * 60, l: 420 + rnd(i + 20) * 260, a: 130 + rnd(i + 30) * 80, v: 14 + rnd(i + 40) * 26, claro: rnd(i + 60) }))

type Tinta = 'claro' | 'ouro' | 'fogo' | 'brasa'
function carimbos(cor: string): Record<Tinta, HTMLCanvasElement> {
  const faz = (r: number, g: number, b: number) => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d')!
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`)
    gr.addColorStop(0.35, `rgba(${r},${g},${b},0.55)`)
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`)
    x.fillStyle = gr
    x.fillRect(0, 0, 64, 64)
    return c
  }
  const h = /^#[0-9a-f]{6}$/i.test(cor) ? cor : '#FF8A1E'
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  return { claro: faz(255, 246, 208), ouro: faz(255, Math.min(255, g + 62), b + 40 > 255 ? 255 : b + 40), fogo: faz(r, g, b), brasa: faz(Math.round(r * 0.85), Math.round(g * 0.42), Math.round(b * 0.5)) }
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const frame = useCurrentFrame()
  const tela = useRef<HTMLCanvasElement>(null)
  const guardado = useRef<{ cor: string; c: Record<Tinta, HTMLCanvasElement> } | null>(null)
  const T = frame / fps
  const P = (de: number, dur: number, easing: (n: number) => number = Easing.inOut(Easing.cubic)) =>
    interpolate(T, [de, de + Math.max(0.05, dur)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing })

  const tCirc = campos.tempoCirculo ?? 0.88
  const tAbre = campos.tempoAbre ?? 1.58
  const tCerca = campos.tempoCerca ?? 2.5
  const tInv = campos.tempoInvoca ?? 2.9
  const tImp = Math.max(tInv + 0.2, campos.tempoImpacto ?? 3.76)
  const tToma = Math.max(tImp + 0.2, campos.tempoToma ?? 4.46)
  const corCirculo = campos.corCirculo || '#D62828'
  const corFogo = campos.corFogo || '#FF8A1E'

  // Câmera que desce: o céu anda mais que o chão, que está mais longe.
  const desce = Math.sin((lim(frame / Math.max(1, quadros)) * Math.PI) / 2)
  const linha = (campos.divisa ?? 0.58) * H
  const altCeu = linha + 64
  const topoChao = linha - 90
  const altChao = H - topoChao + 50
  const yCeu = -34 * desce
  const yChao = topoChao - 16 * desce

  const eCeu = enquadre(campos, frame, quadros, { zoomAte: 1.5, focoY: 0.02 })
  const eChao = enquadre({ zoomDe: campos.zoomDe2, zoomAte: campos.zoomAte2, focoX: campos.focoX2, focoY: campos.focoY2, focoXAte: campos.focoXAte2, focoYAte: campos.focoYAte2, temposEnquadre: campos.temposEnquadre2, pontosEnquadre: campos.pontosEnquadre2 }, frame, quadros, { zoomAte: 1.05, focoY: 0.5 })
  const noCeu = (u: number, v: number): Pt => { const p = naMoldura(u, v, ASPECTO_CEU, W, altCeu, eCeu); return { x: p.x, y: p.y + yCeu } }
  const noChao = (u: number, v: number): Pt => { const p = naMoldura(u, v, ASPECTO_CHAO, W, altChao, eChao); return { x: p.x, y: p.y + yChao } }
  const mao = noCeu(campos.maoX ?? 0.452, campos.maoY ?? 0.158)
  const rosto = noCeu(0.537, 0.105)
  const alvo = noChao(campos.pontoX ?? 0.39, campos.pontoY ?? 0.56)

  // Círculo da culpa
  const traco = P(tCirc, 0.42, Easing.out(Easing.cubic))
  const abre = P(tAbre, tCerca - tAbre, Easing.bezier(0.6, 0, 0.2, 1))
  const passa = Math.sin(P(tCerca - 0.12, 0.5, Easing.linear) * Math.PI) * 0.018
  const cx = mix(alvo.x, W / 2, abre)
  const cy = mix(alvo.y, (linha + H) / 2 - 8, abre)
  const rx = mix(74, 890, abre) * (1 + passa)
  const ry = mix(44, (H - linha) / 2 - 24, abre) * (1 + passa)
  const pega = P(tToma - 0.25, 0.6)

  // Fogo
  const prepara = P(tInv - 0.4, 0.4)
  const toma = P(tImp, tToma - tImp + 0.2, Easing.out(Easing.quad))
  const pancada = T >= tImp ? Math.exp(-(T - tImp) * 5) * lim((T - tImp) / 0.05) : 0
  const tremor = Math.sin((T - tImp) * 40) * 9 * pancada
  const pulso = 0.5 + 0.5 * Math.sin(T * 5.2)
  const cruza = P(tInv + (tImp - tInv) * 0.45, 0.45)
  const xCruza = mix(mao.x, alvo.x, 0.4)

  useLayoutEffect(() => {
    const ctx = tela.current?.getContext('2d')
    if (!ctx) return
    if (!guardado.current || guardado.current.cor !== corFogo) guardado.current = { cor: corFogo, c: carimbos(corFogo) }
    const c = guardado.current.c
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, W, H)
    ctx.globalCompositeOperation = 'lighter'
    const pinta = (t: Tinta, x: number, y: number, l: number, a: number, op: number) => {
      if (op <= 0.004 || l <= 0) return
      ctx.globalAlpha = Math.min(1, op)
      ctx.drawImage(c[t], x - l, y - a, l * 2, a * 2)
    }
    const labareda = (x: number, y: number, s: number, forca: number, id: number) => {
      for (let k = 0; k < 7; k++) {
        const p = (T * (1.5 + rnd(id) * 0.6) + rnd(id + 7) + k / 7) % 1
        const l = (1 - p * 0.75) * 30 * s
        pinta(p < 0.18 ? 'claro' : p < 0.42 ? 'ouro' : p < 0.72 ? 'fogo' : 'brasa', x + Math.sin(T * 6 + id * 1.7 + p * 5) * 13 * s * p, y - p * 105 * s * forca, l, l * 1.45, Math.sin(Math.PI * Math.min(1, p * 0.85 + 0.15)) * 0.55 * forca)
      }
    }

    // A praça pega fogo do ponto marcado para fora
    const maior = 900
    for (const f of FOCOS) {
      const p = noChao(f.u, f.v)
      const d = Math.hypot(p.x - alvo.x, (p.y - alvo.y) * 2.2)
      const acende = tImp + Math.min(1, d / maior) * (tToma - tImp)
      const g = lim((T - acende) / 0.4)
      if (g <= 0) continue
      const s = mix(0.45, 1.25, (f.v - 0.44) / 0.31) * (0.75 + rnd(f.i + 200) * 0.6)
      labareda(p.x, p.y, s, g * (2 - g) * (1 + 0.35 * Math.exp(-(T - acende) * 4)), f.i)
    }

    // O contorno da culpa vira anel de fogo
    if (pega > 0) for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2
      const g = lim(pega * 2 - rnd(i + 400))
      labareda(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, mix(0.36, 0.7, (Math.sin(a) + 1) / 2), g, i + 500)
    }

    // Jato: sai da mão, passa ao lado do corpo, atravessa a divisa e cai no ponto marcado
    if (T > tInv) {
      const cabeca = Math.pow(lim((T - tInv) / (tImp - tInv)), 1.45)
      const meio = { x: mao.x - 30, y: mix(mao.y, alvo.y, 0.62) }
      const curva = (u: number): Pt => ({ x: (1 - u) * (1 - u) * mao.x + 2 * (1 - u) * u * meio.x + u * u * alvo.x, y: (1 - u) * (1 - u) * mao.y + 2 * (1 - u) * u * meio.y + u * u * alvo.y })
      const n = Math.max(2, Math.ceil(95 * cabeca))
      for (let j = 0; j <= n; j++) {
        const u = (j / n) * cabeca
        const p = curva(u)
        const ond = Math.sin(u * 15 - T * 15) * mix(2, 20, u) + Math.sin(u * 31 - T * 23) * mix(1, 9, u)
        const corpo = mix(20, 62, u) * (0.85 + 0.25 * Math.sin(u * 22 - T * 19))
        pinta('brasa', p.x + ond * 1.3, p.y, corpo * 1.7, corpo * 1.9, 0.16)
        pinta('fogo', p.x + ond, p.y, corpo, corpo * 1.4, 0.3)
        pinta('claro', p.x + ond * 0.6, p.y, corpo * 0.42, corpo * 0.8, 0.34)
      }
      for (let i = 0; i < 190; i++) {
        const nasce = tInv + i * 0.014
        const u = Math.pow((T - nasce) / (tImp - tInv), 1.45)
        if (!(u > 0 && u < 1)) continue
        const p = curva(u)
        const lado = (rnd(i + 70) - 0.5) * mix(20, 190, u)
        const s = mix(8, 26, u) * (0.5 + rnd(i + 71))
        pinta(rnd(i + 72) > 0.5 ? 'ouro' : 'fogo', p.x + lado, p.y - rnd(i + 73) * 20, s * 0.7, s * 1.8, 0.7 * (1 - u * 0.4))
      }
      const ponta = curva(cabeca)
      const viva = 1 - P(tImp, 0.35)
      pinta('fogo', ponta.x, ponta.y, 120, 130, 0.6 * viva)
      pinta('claro', ponta.x, ponta.y, 52, 66, 0.9 * viva)
    }

    // Pancada: clarão no chão, onda e fagulhas
    if (T > tImp) {
      const k = T - tImp
      pinta('ouro', alvo.x, alvo.y, 520, 190, pancada * 0.95)
      pinta('claro', alvo.x, alvo.y, 230, 100, pancada)
      const onda = 1 - Math.exp(-k * 3.2)
      ctx.globalAlpha = 0.75 * Math.exp(-k * 3)
      ctx.strokeStyle = '#FFE3A0'
      ctx.lineWidth = 16 * (1 - onda) + 2
      ctx.beginPath()
      ctx.ellipse(alvo.x, alvo.y, 40 + onda * 850, 18 + onda * 330, 0, 0, Math.PI * 2)
      ctx.stroke()
      for (let i = 0; i < 70; i++) {
        const v = 260 + rnd(i + 80) * 620
        const a = -Math.PI * (0.08 + rnd(i + 81) * 0.84)
        const vida = 0.7 + rnd(i + 82) * 0.7
        if (k < vida) pinta('ouro', alvo.x + Math.cos(a) * v * k, alvo.y + Math.sin(a) * v * 0.62 * k + 520 * k * k, 7, 7, 1 - k / vida)
      }
      pinta('fogo', alvo.x, alvo.y - 10, 200 + Math.sin(T * 13) * 14, 95, 0.55 * lim(k / 0.2))
    }

    // Brasas em primeiro plano, mais rápidas que as artes; apagam perto do rosto
    for (let i = 0; i < 95; i++) {
      const vel = 0.13 + rnd(i + 90) * 0.2
      const p = (T * vel + rnd(i + 91)) % 1
      const x = rnd(i + 92) * W + Math.sin(T * 1.4 + i) * 34
      const y = H + 30 - p * (H + 90)
      const longe = lim((Math.hypot(x - rosto.x, y - rosto.y) - 130) / 90)
      const s = 3.5 + rnd(i + 93) * 6
      pinta(i % 3 ? 'ouro' : 'fogo', x, y, s, s * 1.25, Math.sin(p * Math.PI) * (0.6 + 0.4 * toma) * longe)
    }
    ctx.globalAlpha = 1
  })

  const escuroFora = 0.5 * traco * (1 - toma)
  const d = elipse(cx, cy, rx, ry, traco, 1.7)
  const respira = 1.005 + 0.005 * Math.sin(T * 2.3)
  const arteCeu: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: eCeu.origem, transformOrigin: eCeu.origem, transform: `scale(${eCeu.z})` }
  const mascaraCeu = `linear-gradient(180deg, #000 0px, #000 ${altCeu - 124}px, transparent ${altCeu}px)`
  const mascaraAsas = `radial-gradient(ellipse 620px 560px at ${rosto.x}px ${rosto.y + 120}px, transparent 55%, #000 100%)`
  const raioMao = 78 + pulso * 16 + prepara * 62

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#2A1A14' }}>
      {/* Chão */}
      <div style={{ position: 'absolute', left: 0, top: yChao, width: W, height: altChao, overflow: 'hidden', transform: `translateY(${tremor}px) scale(${1 + 0.02 * pancada})`, transformOrigin: '50% 60%' }}>
        {campos.imagem2 ? <Img src={src(campos.imagem2)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: eChao.origem, transformOrigin: eChao.origem, transform: `scale(${eChao.z})` }} /> : null}
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(255,190,110,0.35), rgba(120,60,30,0.16))', mixBlendMode: 'multiply' }} />
        <AbsoluteFill style={{ opacity: escuroFora, background: `radial-gradient(ellipse ${rx * 1.12}px ${ry * 1.12}px at ${cx}px ${cy - yChao}px, rgba(20,8,10,0) 84%, rgba(20,8,10,1) 100%)` }} />
        <AbsoluteFill style={{ opacity: 0.34 * traco * (1 - toma), mixBlendMode: 'multiply', background: `radial-gradient(ellipse ${rx}px ${ry}px at ${cx}px ${cy - yChao}px, ${corCirculo} 0%, ${corCirculo} 92%, rgba(255,255,255,0) 100%)` }} />
        <AbsoluteFill style={{ opacity: 0.68 * toma, background: 'rgb(38,12,8)' }} />
        <AbsoluteFill style={{ opacity: toma * (0.5 + 0.06 * Math.sin(T * 11)), mixBlendMode: 'screen', background: `radial-gradient(ellipse 1050px 420px at ${alvo.x}px ${alvo.y - yChao}px, ${corFogo} 0%, rgba(120,30,5,0.5) 55%, rgba(0,0,0,0) 100%)` }} />
      </div>

      {/* Céu: a arte e, por cima, só as asas respirando um pouco mais */}
      <div style={{ position: 'absolute', left: 0, top: yCeu, width: W, height: altCeu, overflow: 'hidden', WebkitMaskImage: mascaraCeu, maskImage: mascaraCeu }}>
        {campos.imagem ? <Img src={src(campos.imagem)} style={arteCeu} /> : null}
        {campos.imagem ? (
          <AbsoluteFill style={{ WebkitMaskImage: mascaraAsas, maskImage: mascaraAsas }}>
            <AbsoluteFill style={{ transform: `scale(${respira})`, transformOrigin: `${rosto.x}px ${rosto.y}px` }}><Img src={src(campos.imagem)} style={arteCeu} /></AbsoluteFill>
          </AbsoluteFill>
        ) : null}
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(255,196,110,0.32) 100%)' }} />
        <AbsoluteFill style={{ opacity: toma * 0.4, mixBlendMode: 'screen', background: `linear-gradient(0deg, ${corFogo} 0%, rgba(0,0,0,0) 48%)` }} />
      </div>

      {/* Divisa: nuvens e luz dourada, que se afastam quando o fogo passa */}
      <div style={{ position: 'absolute', left: 0, top: linha - 34 * desce - 100, width: W, height: 200, background: `linear-gradient(180deg, rgba(255,214,140,0), rgba(255,214,140,${0.34 + 0.1 * cruza}) 50%, rgba(255,214,140,0))` }} />
      {NUVENS.map((n, i) => {
        const x = n.x + Math.sin(T * 0.35 + i) * 30 + (T - 2.5) * n.v * (i % 2 ? 1 : -1)
        const dist = x - xCruza
        const foge = cruza * 110 * Math.exp(-Math.abs(dist) / 260) * (dist < 0 ? -1 : 1)
        return <div key={i} style={{ position: 'absolute', left: x + foge - n.l / 2, top: linha - 26 * desce + n.dy - n.a / 2, width: n.l, height: n.a, opacity: 0.62 - 0.2 * toma, background: `radial-gradient(closest-side, ${n.claro > 0.5 ? 'rgba(255,236,200,0.8)' : 'rgba(240,184,120,0.75)'}, rgba(255,210,150,0.28) 58%, rgba(255,210,150,0))` }} />
      })}

      {/* Luz da mão */}
      <div style={{ position: 'absolute', left: mao.x - raioMao, top: mao.y - raioMao, width: raioMao * 2, height: raioMao * 2, mixBlendMode: 'screen', opacity: 0.5 + pulso * 0.2 + prepara * 0.3, background: 'radial-gradient(closest-side, rgba(255,246,200,0.95), rgba(255,190,60,0.5) 42%, rgba(255,150,30,0))' }} />

      {/* Círculo da culpa */}
      {traco > 0 ? (
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} stroke="#1A0A0A" strokeOpacity={0.6 * (1 - pega)} strokeWidth={mix(15, 22, abre)} />
            <path d={d} stroke={corCirculo} strokeWidth={mix(9, 14, abre)} />
            <path d={d} stroke={corFogo} strokeOpacity={pega} strokeWidth={14} />
          </g>
        </svg>
      ) : null}

      <canvas ref={tela} width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, mixBlendMode: 'screen' }} />
    </AbsoluteFill>
  )
}
