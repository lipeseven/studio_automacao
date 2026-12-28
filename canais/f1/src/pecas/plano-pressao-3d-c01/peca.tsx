import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import { Cena3D } from '../../../../../motores/remotion/base/Cena3D'
import type { Camera3D } from '../../../../../motores/remotion/base/Cena3D'

export const meta: MetaDaPeca = {
  nome: 'Plano sequência: peça em 3D e a pressão sobre ela',
  descricao: 'Foto em cartão e palavra gigante dão lugar ao carro 3D; sem corte, a câmera segue até a traseira e setas presas ao próprio carro mostram a pressão que o empurra para o chão. Na perda, parte delas se solta e sobe.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Foto do cartão' },
    modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' },
    palavra: { tipo: 'texto', rotulo: 'Palavra gigante', padrao: '' },
    nota: { tipo: 'texto', rotulo: 'Anotação à mão', padrao: '' },
    rotulo: { tipo: 'texto', rotulo: 'Nome da força', padrao: '' },
    perda: { tipo: 'texto', rotulo: 'Texto da perda', padrao: '' },
    luz: { tipo: 'opcao', rotulo: 'Estúdio', padrao: 'escuro', opcoes: ['claro', 'escuro'] },
    larguraDaFoto: { tipo: 'numero', rotulo: 'Largura do cartão', padrao: 900 },
    alturaDaFoto: { tipo: 'numero', rotulo: 'Altura do cartão', padrao: 600 },
    tempoModelo: { tipo: 'numero', rotulo: 'Carro entra', padrao: 0.4 },
    tempoPalavra: { tipo: 'numero', rotulo: 'Palavra entra', padrao: 1.3 },
    tempoNota: { tipo: 'numero', rotulo: 'Anotação entra', padrao: 3.2 },
    tempoVirada: { tipo: 'numero', rotulo: 'Câmera parte para a traseira', padrao: 4.62 },
    tempoSetas: { tipo: 'numero', rotulo: 'Setas entram', padrao: 6.52 },
    tempoPerda: { tipo: 'numero', rotulo: 'Parte das setas vai embora', padrao: 8.22 },
    azimuteDe: { tipo: 'numero', rotulo: 'Ângulo no começo', padrao: 230 },
    azimuteMeio: { tipo: 'numero', rotulo: 'Ângulo na virada', padrao: 194 },
    azimuteAte: { tipo: 'numero', rotulo: 'Ângulo nas setas', padrao: 180 },
    azimuteFim: { tipo: 'numero', rotulo: 'Ângulo no fim', padrao: 176 },
    aproximacaoMeio: { tipo: 'numero', rotulo: 'Aproximação na virada', padrao: 2.3 },
    aproximacaoAte: { tipo: 'numero', rotulo: 'Aproximação nas setas', padrao: 1.7 },
    elevacaoAte: { tipo: 'numero', rotulo: 'Altura da câmera nas setas', padrao: 19 },
    alturaDasSetas: { tipo: 'numero', rotulo: 'Comprimento das setas', padrao: 0.62 },
    alturaDasTarjas: { tipo: 'numero', rotulo: 'Altura das tarjas na tela', padrao: 0.3 },
    virar: { tipo: 'booleano', rotulo: 'Virar o modelo', padrao: false },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom no começo', padrao: 1.15 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom no fim', padrao: 1.22 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.62 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

const K = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
type V3 = [number, number, number]

// Curva única por todos os pontos, sem parar nem passar do ponto no caminho (cúbica monótona); parte e chega parada.
function curva(ts: number[], vs: number[], t: number) {
  const n = ts.length
  if (t <= ts[0]) return vs[0]
  if (t >= ts[n - 1]) return vs[n - 1]
  const h = ts.slice(1).map((x, i) => Math.max(0.001, x - ts[i]))
  const d = h.map((x, i) => (vs[i + 1] - vs[i]) / x)
  const m = vs.map((_, i) => {
    if (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0) return 0
    const a = 2 * h[i] + h[i - 1]
    const b = h[i] + 2 * h[i - 1]
    return (a + b) / (a / d[i - 1] + b / d[i])
  })
  let i = 0
  while (t > ts[i + 1]) i++
  const u = (t - ts[i]) / h[i]
  const u2 = u * u
  const u3 = u2 * u
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h[i] * m[i] + (3 * u2 - 2 * u3) * vs[i + 1] + (u3 - u2) * h[i] * m[i + 1]
}

// A mesma conta de câmera do Cena3D, para prender o desenho a pontos do carro. Medidas de um F1 com 5,6 de comprimento (escala do Cena3D).
const CARRO: V3 = [1.985, 1.235, 5.6]
const L = 1920
const A = 1080
function projetor(cam: Camera3D) {
  const [ax, ay, az] = cam.alvo ?? [0, 0.42, 0]
  const alvo: V3 = [ax * CARRO[0], ay * CARRO[1], az * CARRO[2]]
  const lente = cam.lente ?? 60
  const dist = ((Math.max(CARRO[0], CARRO[2], (CARRO[1] * 1.12 * L) / A) / 2) * 1.16 * lente) / 18 / (cam.aproximacao ?? 1)
  const a = (cam.azimute * Math.PI) / 180
  const e = (cam.elevacao * Math.PI) / 180
  const f: V3 = [-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)]
  const dir: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const cima: V3 = [dir[1] * f[2] - dir[2] * f[1], dir[2] * f[0] - dir[0] * f[2], dir[0] * f[1] - dir[1] * f[0]]
  const esc = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const [dx, dy] = cam.desvio ?? [0, 0]
  const px = (p: V3): [number, number] => {
    const r: V3 = [p[0] - alvo[0], p[1] - alvo[1], p[2] - alvo[2]]
    const k = ((lente / 36) * L) / (esc(r, f) + dist)
    return [L / 2 + dx * L + esc(r, dir) * k, A / 2 + dy * A - esc(r, cima) * k]
  }
  return { px, dir }
}
const traco = (ps: [number, number][]) => `M ${ps.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L ')} Z`

// Onde cada seta encosta no carro: lado, altura e comprimento (a frente é positiva). `sai` marca as que vão embora.
const SETAS: { em: V3; sai?: boolean; atraso: number }[] = [
  { em: [0.72, 0.52, 0.1], atraso: 0.24 },
  { em: [-0.72, 0.52, 0.1], atraso: 0.24 },
  { em: [0.42, 0.93, -2.45], sai: true, atraso: 0.1 },
  { em: [-0.42, 0.93, -2.45], sai: true, atraso: 0.1 },
  { em: [0, 0.93, -2.45], atraso: 0 },
]

export function Peca({ campos: c, quadros, fps, identidade }: PropsDaPeca<any>) {
  const f = useCurrentFrame()
  const t = f / fps
  const p = (de: number, d: number, e = Easing.out(Easing.cubic)) => interpolate(f, [de * fps, (de + d) * fps], [0, 1], { ...K, easing: e })
  const vaiVem = Easing.inOut(Easing.cubic)
  const { z, origem } = enquadre(c, f, quadros, { zoomAte: 1.22, focoY: 0.62 })
  const { fundo, texto, destaque } = identidade.paleta
  const escuro = c.luz !== 'claro'
  const base = escuro ? texto : fundo
  const letra = escuro ? fundo : texto
  const tM = c.tempoModelo ?? 0.4
  const tV = c.tempoVirada ?? 4.62
  const tS = c.tempoSetas ?? 6.52
  const tP = c.tempoPerda ?? 8.22
  const fim = (quadros - 1) / fps
  const entra = p(tM, 0.95, vaiVem)
  const sai = p(tV, 0.8, vaiVem)
  const pal = p(c.tempoPalavra ?? 1.3, 0.55)
  const nota = p(c.tempoNota ?? 3.2, 0.6)
  const rot = p(tS + 0.3, 0.55)
  const per = p(tP + 0.3, 0.55)

  // Um movimento só, do começo ao fim da cena: entrada, asa, traseira e a deriva lenta enquanto as setas agem.
  const ts = [tM, Math.max(tM + 0.1, tV), Math.max(tV + 0.2, tS + 0.35), Math.max(tS + 0.6, fim)]
  const k = (...vs: number[]) => curva(ts, vs, t)
  const camera: Camera3D = {
    azimute: k(c.azimuteDe ?? 230, c.azimuteMeio ?? 194, c.azimuteAte ?? 180, c.azimuteFim ?? 176),
    elevacao: k(9, 12, c.elevacaoAte ?? 19, (c.elevacaoAte ?? 19) + 1.5),
    aproximacao: k(1.15, c.aproximacaoMeio ?? 2.3, c.aproximacaoAte ?? 1.7, (c.aproximacaoAte ?? 1.7) * 1.05),
    alvo: [0, k(0.45, 0.7, 0.7, 0.7), k(0, -0.4, -0.4, -0.4)],
    desvio: [k(0.02, 0.06, 0, 0), k(0.1, 0.08, 0.14, 0.14)],
  }
  const { px, dir } = projetor(camera)

  const lf = c.larguraDaFoto ?? 900
  const af = c.alturaDaFoto ?? 600
  const corpo = Math.min(560, 3420 / Math.max(3, String(c.palavra ?? '').length))
  const dado: React.CSSProperties = { fontFamily: identidade.fontes?.dado?.familia ?? 'Bahnschrift, Arial, sans-serif', fontWeight: 700, fontStretch: '75%', lineHeight: 1.12, position: 'absolute', top: (c.alturaDasTarjas ?? 0.3) * A, maxWidth: 416, fontSize: 60, padding: '14px 28px' }

  const alt = c.alturaDasSetas ?? 0.62
  const seta = ({ em, sai: solta, atraso }: (typeof SETAS)[number], i: number) => {
    const chega = p(tS + atraso, 0.6)
    if (chega <= 0) return null
    const vai = solta ? p(tP + (i % 2) * 0.08, 1.1, Easing.inOut(Easing.cubic)) : 0
    // Pressão contínua: um respiro curto contra a superfície, que cessa na seta que se solta.
    const pulso = Math.sin(t * 5.4 + i * 1.3) * 0.018 * (1 - vai)
    const y = em[1] + 0.03 + pulso + (1 - chega) * 0.55 + vai * 0.75
    const ponto = (lado: number, sobe: number): [number, number] => px([em[0] + dir[0] * lado, y + sobe, em[2] + dir[2] * lado])
    const corpoDaSeta = traco([ponto(-0.05, alt), ponto(0.05, alt), ponto(0.05, 0.17), ponto(0.125, 0.17), ponto(0, 0), ponto(-0.125, 0.17), ponto(-0.05, 0.17)])
    const descer = em[1] + 0.03 - y
    const vaga = solta ? traco(([[-0.05, alt], [0.05, alt], [0.05, 0.17], [0.125, 0.17], [0, 0], [-0.125, 0.17], [-0.05, 0.17]] as const).map(([a, b]) => ponto(a, b + descer))) : ''
    const cauda = ponto(0, alt)
    const ponta = ponto(0, 0)
    const cor = solta ? `color-mix(in srgb, ${destaque} ${p(tP - 0.1, 0.35) * 100}%, ${letra})` : letra
    // Fio de luz que desce pela haste: o sentido da força, mesmo com o quadro parado.
    const luz = ((t - tS) * 1.1 + i * 0.37) % 1
    const anel = (fase: number) => {
      const r = 0.05 + fase * 0.2
      return traco(Array.from({ length: 36 }, (_, n) => px([em[0] + Math.cos((n / 18) * Math.PI) * r, em[1] + 0.01, em[2] + Math.sin((n / 18) * Math.PI) * r])))
    }
    const fase = ((t - tS - atraso) * 0.8) % 1
    const encosta = p(tS + atraso + 0.4, 0.3) * (1 - p(tP - 0.1, 0.3) * (solta ? 1 : 0))
    return (
      <g key={i}>
        <defs>
          <linearGradient id={`haste${i}`} gradientUnits="userSpaceOnUse" x1={cauda[0]} y1={cauda[1]} x2={ponta[0]} y2={ponta[1]}>
            <stop offset={0} stopColor={cor} stopOpacity={0} />
            <stop offset={0.45} stopColor={cor} stopOpacity={0.92} />
            <stop offset={1} stopColor={cor} stopOpacity={1} />
          </linearGradient>
          <linearGradient id={`luz${i}`} gradientUnits="userSpaceOnUse" x1={cauda[0]} y1={cauda[1]} x2={ponta[0]} y2={ponta[1]}>
            <stop offset={Math.max(0, luz - 0.16)} stopColor="#fff" stopOpacity={0} />
            <stop offset={luz} stopColor="#fff" stopOpacity={0.85 * Math.sin(luz * Math.PI)} />
            <stop offset={Math.min(1, luz + 0.05)} stopColor="#fff" stopOpacity={0} />
          </linearGradient>
        </defs>
        {solta ? <path d={vaga} fill={letra} opacity={0.2 * interpolate(vai, [0.3, 0.8], [0, 1], K)} /> : null}
        <path d={anel(fase)} fill="none" stroke={letra} strokeWidth={4} opacity={encosta * (1 - fase) * 0.8} />
        <g opacity={Math.min(1, chega * 1.6) * (1 - interpolate(vai, [0.45, 1], [0, 1], K))}>
          <path d={corpoDaSeta} fill={`url(#haste${i})`} />
          <path d={corpoDaSeta} fill={`url(#luz${i})`} opacity={1 - vai} />
        </g>
      </g>
    )
  }

  // A anotação aponta para a ponta da asa e segue com ela enquanto a câmera anda.
  const asa = px([-0.62, 0.98, -2.45])
  const ax = Math.min(1700, asa[0] + 20)
  const ay = asa[1] + 10
  return (
    <AbsoluteFill style={{ background: base, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: escuro ? 'radial-gradient(ellipse 75% 65% at 55% 45%, rgba(255,255,255,.17), rgba(0,0,0,.4))' : 'linear-gradient(rgba(255,255,255,.4), rgba(0,0,0,.1))' }} />
      {sai < 1 ? <div style={{ position: 'absolute', left: 0, right: 0, top: 50, textAlign: 'center', fontSize: corpo, lineHeight: 1, color: letra, textTransform: 'uppercase', whiteSpace: 'nowrap', opacity: pal, transform: `translate(${interpolate(f, [0, tV * fps], [24, -24], K)}px, ${(1 - pal) * 140 - sai * 700}px)` }}>{c.palavra}</div> : null}
      <AbsoluteFill style={{ transform: `translateX(${(1 - entra) * 2100}px)` }}>
        <Cena3D modelos={[{ arquivo: c.modelo, virar: !!c.virar }]} camera={camera} luz={escuro ? 'escuro' : 'claro'} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, filter: 'drop-shadow(0 8px 16px rgba(0,0,0,.45))' }}>{SETAS.map(seta)}</svg>
      {sai < 1 ? (
        <div style={{ position: 'absolute', left: (1920 - lf) / 2, top: 1080 - af - 60, width: lf, height: af, transform: `translate(${-600 * entra - 900 * sai}px, ${130 * entra}px) scale(${1 - entra * 0.5})`, overflow: 'hidden', border: '12px solid #fff', boxSizing: 'border-box', boxShadow: '0 40px 90px rgba(0,0,0,.4)' }}>
          <Img src={staticFile(c.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
        </div>
      ) : null}
      {c.nota && nota > 0 && sai < 1 ? (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 - p(tV, 0.35) }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
            <path d={`M 1530 910 C 1640 890, ${ax + 110} ${ay + 130}, ${ax} ${ay} M ${ax + 2} ${ay + 66} L ${ax - 2} ${ay - 4} L ${ax + 64} ${ay + 18}`} fill="none" stroke={destaque} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - nota} />
          </svg>
          <div style={{ position: 'absolute', right: 410, top: 868, fontFamily: identidade.fontes?.anotacao?.familia ?? "'Segoe Print', cursive", fontSize: 70, lineHeight: 1.3, color: letra, whiteSpace: 'nowrap', background: base, padding: '0 22px', clipPath: `inset(0 ${(1 - nota) * 100}% 0 0)` }}>{c.nota}</div>
        </div>
      ) : null}
      {c.rotulo && rot > 0 ? <div style={{ ...dado, left: 64, background: fundo, color: texto, clipPath: `inset(0 ${(1 - rot) * 100}% 0 0)` }}>{c.rotulo}</div> : null}
      {c.perda && per > 0 ? <div style={{ ...dado, right: 64, textAlign: 'right', background: destaque, color: '#fff', clipPath: `inset(0 0 0 ${(1 - per) * 100}%)` }}>{c.perda}</div> : null}
    </AbsoluteFill>
  )
}
