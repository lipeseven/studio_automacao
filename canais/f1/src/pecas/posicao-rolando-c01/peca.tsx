import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Video } from '@remotion/media'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

export const meta: MetaDaPeca = {
  nome: 'Posição que rola sobre a foto',
  descricao: 'Foto real da largada com o carro do assunto preso numa moldura e a posição rolando como contador mecânico, de um valor a outro.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto' },
    video: { tipo: 'video', rotulo: 'Vídeo (no lugar da foto)' },
    videoInicio: { tipo: 'numero', rotulo: 'Vídeo: começa no segundo', padrao: 0 },
    trilha: { tipo: 'texto', rotulo: 'Caminho do carro no vídeo', padrao: '' },
    proporcao: { tipo: 'numero', rotulo: 'Largura ÷ altura da foto', padrao: 1.5 },
    carroX: { tipo: 'numero', rotulo: 'Moldura: começo X', padrao: 0.27 },
    carroY: { tipo: 'numero', rotulo: 'Moldura: começo Y', padrao: 0.52 },
    carroL: { tipo: 'numero', rotulo: 'Moldura: largura', padrao: 0.57 },
    carroA: { tipo: 'numero', rotulo: 'Moldura: altura', padrao: 0.4 },
    nome: { tipo: 'texto', rotulo: 'Nome na moldura', padrao: '' },
    de: { tipo: 'numero', rotulo: 'Posição inicial', padrao: 4 },
    ate: { tipo: 'numero', rotulo: 'Posição final', padrao: 1 },
    trechoDe: { tipo: 'texto', rotulo: 'Nome do começo', padrao: '' },
    trechoAte: { tipo: 'texto', rotulo: 'Nome do fim', padrao: '' },
    tempoMoldura: { tipo: 'numero', rotulo: 'Moldura entra', padrao: 1.3 },
    tempoRola: { tipo: 'numero', rotulo: 'Posição começa a rolar', padrao: 2.8 },
    tempoFimRola: { tipo: 'numero', rotulo: 'Posição chega', padrao: 3.9 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.3 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.6 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const AN = 380

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const p = (a: number, b: number, e = Easing.inOut(Easing.cubic)) => interpolate(f, [a * fps, b * fps], [0, 1], { ...K, easing: e })
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1, focoY: 0.6 })
  const [fx, fy] = origem.split(' ').map((x) => parseFloat(x) / 100)
  const prop = c.proporcao ?? 1.5
  const L = Math.max(1920, 1080 * prop)
  const A = L / prop
  const X = (u: number) => ((1920 - L) * fx + u * L - 1920 * fx) * z + 1920 * fx
  const Y = (v: number) => ((1080 - A) * fy + v * A - 1080 * fy) * z + 1080 * fy
  const x = X(c.carroX ?? 0.27)
  const y = Y(c.carroY ?? 0.52)
  const l = (c.carroL ?? 0.57) * L * z
  const a = (c.carroA ?? 0.4) * A * z
  const m = p(c.tempoMoldura ?? 1.3, (c.tempoMoldura ?? 1.3) + 0.5, Easing.out(Easing.cubic))
  const rola = p(c.tempoRola ?? 2.8, c.tempoFimRola ?? 3.9)
  const de = c.de ?? 4
  const ate = c.ate ?? 1
  // Caminho do carro no vídeo: "segundo,centroX,centroY,largura; ..." em frações do quadro; "/" separa os planos (o corte não é interpolado).
  const pos = (() => {
    if (!c.video || !c.trilha) return null
    const t = f / fps + (c.videoInicio ?? 0)
    const planos = String(c.trilha).split('/').map((s) => s.split(';').map((q) => q.split(',').map(Number)).filter((q) => q.length === 4 && q.every(Number.isFinite))).filter((s) => s.length)
    const plano = planos.filter((s) => s[0][0] <= t).pop() ?? planos[0]
    if (!plano) return null
    const i = Math.max(0, plano.findLastIndex((q) => q[0] <= t))
    const [q, r] = [plano[i], plano[Math.min(i + 1, plano.length - 1)]]
    const k = r[0] > q[0] ? Math.min(1, Math.max(0, (t - q[0]) / (r[0] - q[0]))) : 0
    const [cx, cy, w] = [1, 2, 3].map((j) => q[j] + (r[j] - q[j]) * k)
    const na = (u: number, m: number, o: number) => (u * m - m * o) * z + m * o
    const lv = w * 1920 * z
    return { x: na(cx, 1920, fx) - lv / 2, y: na(cy, 1080, fy) - lv * 0.36, l: lv, a: lv * 0.72 }
  })()
  const passos = Math.abs(de - ate)
  const numeros = Array.from({ length: passos + 1 }, (_, i) => de + (ate > de ? i : -i))
  const { fundo, texto, destaque } = identidade.paleta
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%' }
  const canto = 70 * m
  const painel = interpolate(f, [0, 0.5 * fps], [0, 1], { ...K, easing: Easing.out(Easing.cubic) })
  const contador = (
    <>
      <div style={{ position: 'absolute', left: 80, top: 90, width: 360, transform: `translateX(${(1 - painel) * -460}px)`, background: fundo, boxShadow: '0 30px 70px rgba(0,0,0,.45)' }}>
        <div style={{ height: AN, overflow: 'hidden', position: 'relative' }}>
          <div style={{ transform: `translateY(${-rola * passos * AN}px)` }}>
            {numeros.map((n) => <div key={n} style={{ height: AN, lineHeight: `${AN}px`, fontSize: 340, textAlign: 'center', color: n === ate ? destaque : texto }}>{n}º</div>)}
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 80, top: 90 + AN + 34, width: 360, opacity: painel }}>
        <div style={{ height: 10, background: 'rgba(255,255,255,.35)' }}><div style={{ height: 10, width: `${rola * 100}%`, background: destaque }} /></div>
        <div style={{ ...dado, display: 'flex', justifyContent: 'space-between', color: '#fff', fontSize: 44, marginTop: 12, textShadow: '0 2px 14px rgba(0,0,0,.9)' }}><span>{c.trechoDe}</span><span style={{ opacity: 0.4 + rola * 0.6 }}>{c.trechoAte}</span></div>
      </div>
    </>
  )
  if (c.video) {
    return (
      <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
        <Video src={staticFile(c.video)} muted trimBefore={Math.round((c.videoInicio ?? 0) * fps)} objectFit="cover" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: `scale(${z})`, transformOrigin: origem }} />
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.5), rgba(0,0,0,0) 34%)', opacity: painel }} />
        {pos ? (
          <>
            {/* chamada que acompanha o carro: linha fina e nome em cima dele */}
            <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: m }}>
              <line x1={pos.x + pos.l / 2} x2={pos.x + pos.l / 2} y1={pos.y + pos.a * 0.12} y2={pos.y + pos.a * 0.12 - 90 * m} stroke="#fff" strokeWidth={4} />
              <circle cx={pos.x + pos.l / 2} cy={pos.y + pos.a * 0.12} r={9 * m} fill={destaque} stroke="#fff" strokeWidth={4} />
            </svg>
            <div style={{ ...dado, position: 'absolute', left: pos.x + pos.l / 2, top: pos.y + pos.a * 0.12 - 90, transform: 'translate(-50%, -100%)', background: destaque, color: '#fff', fontSize: 64, lineHeight: 1.1, padding: '10px 28px', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - m) * 50}% 0 ${(1 - m) * 50}%)` }}>{c.nome}</div>
          </>
        ) : null}
        {contador}
      </AbsoluteFill>
    )
  }
  return (
    <AbsoluteFill style={{ background: texto, overflow: 'hidden' }}>
      <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs><filter id="macia-pr"><feGaussianBlur stdDeviation="34" /></filter><mask id="luz-pr"><rect width={1920} height={1080} fill="#fff" /><rect x={x + 20} y={y + 20} width={l - 40} height={a - 40} rx={60} fill="#000" filter="url(#macia-pr)" /></mask></defs>
        <rect width={1920} height={1080} fill="#0c0d0f" opacity={0.62 * m} mask="url(#luz-pr)" />
        <g fill="none" stroke={destaque} strokeWidth={9} opacity={m}>
          <path d={`M ${x} ${y + canto} V ${y} H ${x + canto} M ${x + l - canto} ${y} H ${x + l} V ${y + canto} M ${x + l} ${y + a - canto} V ${y + a} H ${x + l - canto} M ${x + canto} ${y + a} H ${x} V ${y + a - canto}`} />
        </g>
      </svg>
      <div style={{ ...dado, position: 'absolute', left: x + l, top: y, transform: 'translate(-100%, -100%)', background: destaque, color: '#fff', fontSize: 64, lineHeight: 1.1, padding: '10px 28px', opacity: m, whiteSpace: 'nowrap' }}>{c.nome}</div>
      {contador}
    </AbsoluteFill>
  )
}
