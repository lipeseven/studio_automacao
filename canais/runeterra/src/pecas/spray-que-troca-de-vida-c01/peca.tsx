import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Spray que troca de vida',
  descricao: 'Tela cheia: a câmera avança pela vida antiga até jatos de spray cobrirem tudo e revelarem a vida nova; uma palavra é pichada ao lado da pessoa e a fita demo que ela envia volta carimbada.',
  motor: 'remotion',
  campos: {
    imagem: { tipo: 'imagem', rotulo: 'Arte da vida antiga' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial (arte 1)', padrao: 1.05 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final (arte 1)', padrao: 1.3 },
    focoX: { tipo: 'numero', rotulo: 'Foco X (arte 1)', padrao: 0.27 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y (arte 1)', padrao: 0.5 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim (arte 1)', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim (arte 1)', padrao: -1 },
    imagem2: { tipo: 'imagem', rotulo: 'Arte da vida nova' },
    zoomDe2: { tipo: 'numero', rotulo: 'Zoom inicial (arte 2)', padrao: 1.3 },
    zoomAte2: { tipo: 'numero', rotulo: 'Zoom final (arte 2)', padrao: 1.06 },
    focoX2: { tipo: 'numero', rotulo: 'Foco X (arte 2)', padrao: 0 },
    focoY2: { tipo: 'numero', rotulo: 'Foco Y (arte 2)', padrao: 0.25 },
    focoXAte2: { tipo: 'numero', rotulo: 'Foco X no fim (arte 2)', padrao: -1 },
    focoYAte2: { tipo: 'numero', rotulo: 'Foco Y no fim (arte 2)', padrao: 0.5 },
    lugar: { tipo: 'texto', rotulo: 'Rótulo do lugar antigo', padrao: '' },
    tempoLugar: { tipo: 'numero', rotulo: 'Rótulo entra em (s)', padrao: 1.06 },
    tempoSpray: { tipo: 'numero', rotulo: 'Spray começa em (s)', padrao: 1.76 },
    tempoCoberto: { tipo: 'numero', rotulo: 'Tela toda coberta em (s)', padrao: 2.86 },
    cor1: { tipo: 'cor', rotulo: 'Tinta 1', padrao: '#9A45F2' },
    cor2: { tipo: 'cor', rotulo: 'Tinta 2', padrao: '#4B6BFF' },
    pichacao: { tipo: 'texto', rotulo: 'Palavra pichada', padrao: '' },
    tempoPichacao: { tipo: 'numero', rotulo: 'Pichação começa em (s)', padrao: 3.52 },
    fita: { tipo: 'texto', rotulo: 'Etiqueta da fita', padrao: 'demo' },
    tempoFita: { tipo: 'numero', rotulo: 'Fita aparece em (s)', padrao: 4.02 },
    tempoEnvia: { tipo: 'numero', rotulo: 'Fita é enviada em (s)', padrao: 4.6 },
    carimbo: { tipo: 'texto', rotulo: 'Carimbo', padrao: 'recusada' },
    tempoVolta: { tipo: 'numero', rotulo: 'Fita volta em (s)', padrao: 5.22 },
  },
}

type Campos = CamposEnquadre & {
  imagem: string; imagem2: string
  zoomDe2?: number; zoomAte2?: number; focoX2?: number; focoY2?: number; focoXAte2?: number; focoYAte2?: number
  temposEnquadre2?: string; pontosEnquadre2?: string
  lugar?: string; tempoLugar?: number; tempoSpray?: number; tempoCoberto?: number; cor1?: string; cor2?: string
  pichacao?: string; tempoPichacao?: number; fita?: string; tempoFita?: number; tempoEnvia?: number; carimbo?: string; tempoVolta?: number
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 5.1) * 43758.5453; return x - Math.floor(x) }
const contorno = (px: number): React.CSSProperties => ({ color: '#fff', WebkitTextStroke: `${px}px #000`, paintOrder: 'stroke fill', strokeLinejoin: 'round' } as React.CSSProperties)

// ---- Passadas de spray: cinco faixas tortas em zigue-zague. x corre de INI a FIM; as ímpares são espelhadas.
const N = 5, INI = -260, FIM = 2210, MEIA = 215, PONTA = 200
const centro = (i: number, x: number) => {
  return 90 + i * 230 + (i % 2 ? 1 : -1) * 45 * (1 - x / 960) + Math.sin(x / 260 + i * 2.3) * 16
}
// x na tela a partir do x percorrido
const naTela = (i: number, x: number) => (i % 2 ? 1920 - x : x)

function faixa(i: number, frente: number, meia: number) {
  if (frente <= INI + 10) return ''
  const cima: string[] = [], baixo: string[] = []
  const ponto = (x: number, k: number) => {
    const falta = Math.max(0, x - (frente - PONTA)) / PONTA
    const perfil = Math.sqrt(Math.max(0, 1 - falta * falta))
    const c = centro(i, naTela(i, x))
    const j1 = (rnd(k * 3 + i * 101) - 0.5) * 22, j2 = (rnd(k * 5 + i * 77 + 9) - 0.5) * 22
    cima.push(`${naTela(i, x).toFixed(1)} ${(c - (meia + j1) * perfil).toFixed(1)}`)
    baixo.unshift(`${naTela(i, x).toFixed(1)} ${(c + (meia + j2) * perfil).toFixed(1)}`)
  }
  let k = 0
  for (let x = INI; x < frente; x += 26) ponto(x, k++)
  ponto(frente, k)
  return `M ${[...cima, ...baixo].join(' L ')} Z`
}

// Névoa: pontinhos fora da borda da faixa, que surgem quando a frente passa.
const PONTOS = Array.from({ length: N * 80 }, (_, n) => {
  const i = Math.floor(n / 80), x = -40 + rnd(n + 11) * 2000, lado = rnd(n + 400) < 0.5 ? -1 : 1
  const longe = Math.pow(rnd(n + 800), 1.8) * 120
  return { i, x, y: centro(i, naTela(i, x)) + lado * (MEIA - 4 + longe), r: 3 + rnd(n + 1200) * 11 * (1 - longe / 170) }
})
// Escorridos na borda de baixo da faixa.
const ESCORRIDOS = Array.from({ length: N * 5 }, (_, n) => {
  const i = Math.floor(n / 5), x = 120 + (n % 5) * 370 + rnd(n + 60) * 240
  return { i, x, y: centro(i, naTela(i, x)) + MEIA - 40, l: 90 + rnd(n + 90) * 130, w: 11 + rnd(n + 120) * 11 }
})

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.back(1.4))) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const id = 'spray' + React.useId().replace(/[^a-zA-Z0-9]/g, '')
  const cores = [campos.cor1 ?? '#9A45F2', campos.cor2 ?? '#4B6BFF']

  const ts = campos.tempoSpray ?? 1.76
  const total = Math.max(0.5, (campos.tempoCoberto ?? 2.86) - ts)
  const coberto = T >= ts + total
  const arte1 = enquadre(campos, frame, Math.round((ts + total) * fps), { zoomAte: 1.3, focoY: 0.5 })
  const arte2 = enquadre({
    zoomDe: campos.zoomDe2 ?? 1.3, zoomAte: campos.zoomAte2, focoX: campos.focoX2 ?? 0, focoY: campos.focoY2,
    focoXAte: campos.focoXAte2, focoYAte: campos.focoYAte2 ?? 0.5, temposEnquadre: campos.temposEnquadre2, pontosEnquadre: campos.pontosEnquadre2,
  }, frame, quadros, { zoomAte: 1.06, focoY: 0.25 }, Math.round(ts * fps))

  // Frente de cada passada
  const durPassada = total * 0.36, passo = (total - durPassada) / (N - 1)
  const frentes = Array.from({ length: N }, (_, i) => INI + (FIM - INI) * P(ts + i * passo, durPassada, Easing.inOut(Easing.quad)))
  const desdeQue = (i: number, x: number) => {
    // segundos desde que a frente da passada i cruzou x (inversa do inOut quad)
    const s = Math.min(1, Math.max(0, (x - INI) / (FIM - INI)))
    const t = s < 0.5 ? Math.sqrt(s / 2) : 1 - Math.sqrt((1 - s) / 2)
    return T - (ts + i * passo + t * durPassada)
  }
  const pintando = T >= ts && !coberto

  const pontos = (soTinta: boolean) => PONTOS.map((p, n) => {
    if (!soTinta && n % 2) return null
    const a = Math.min(1, desdeQue(p.i, p.x) / 0.06)
    if (a <= 0) return null
    return <circle key={`p${n}`} cx={naTela(p.i, p.x)} cy={p.y} r={p.r * a * (soTinta ? 1.35 : 0.85)} fill={soTinta ? cores[(p.i + n) % 2] : undefined} />
  })
  const escorridos = (soTinta: boolean) => ESCORRIDOS.map((e, n) => {
    const s = desdeQue(e.i, e.x) - 0.05
    if (s <= 0) return null
    const h = 40 + e.l * Easing.out(Easing.quad)(Math.min(1, s / 0.55)), w = e.w + (soTinta ? 10 : 0)
    return <rect key={`e${n}`} x={naTela(e.i, e.x) - w / 2} y={e.y} width={w} height={h + (soTinta ? 8 : 0)} rx={w / 2} fill={soTinta ? cores[e.i % 2] : undefined} />
  })

  // Pichação
  const tp = campos.tempoPichacao ?? 3.52
  const letras = Array.from(campos.pichacao ?? '')
  const corpo = Math.min(170, 780 / Math.max(1, letras.length * 0.6))
  const largPal = letras.length * corpo * 0.6
  const durPal = 0.5
  const bico = P(tp - 0.04, durPal + 0.08, Easing.linear)
  const palX = 460 - largPal / 2, palBase = 300

  // Fita: sobe, recua, é lançada para a direita e volta carimbada
  const tf = campos.tempoFita ?? 4.02, te = Math.max(tf + 0.3, campos.tempoEnvia ?? 4.6)
  const tv = Math.max(te + 0.4, campos.tempoVolta ?? 5.22)
  const sobe = P(tf, 0.4, Easing.out(Easing.back(1.3)))
  const recua = interpolate(T, [te - 0.18, te, te + 0.14], [0, 1, 0], lim)
  const vai = P(te, 0.36, Easing.in(Easing.quad))
  const volta = P(tv, 0.34, Easing.out(Easing.back(1.1)))
  const voltou = T >= tv
  const fx = voltou ? (1 - volta) * 1000 : -55 * recua + vai * 1000
  const fy = voltou ? (1 - volta) * -260 : (1 - sobe) * 800 - vai * 260
  const fr = voltou ? -7 + (1 - volta) * 80 : 5 - (1 - sobe) * 28 - recua * 9 + vai * 40
  const carretel = T * 150 + vai * 500 - (voltou ? volta * 420 : 0)
  // Tranco da volta: a arte sente a batida, o texto não.
  const ub = T - (tv + 0.2)
  const tranco = ub > 0 ? 0.022 * Math.min(1, ub / 0.05) * Math.exp(-7 * Math.max(0, ub - 0.05)) : 0
  const solta = P(tv + 0.24, 0.55, Easing.out(Easing.cubic))
  const carimbo = campos.carimbo ?? 'recusada'
  const corpoCarimbo = Math.min(104, 430 / Math.max(1, carimbo.length * 0.6))

  const r = P(campos.tempoLugar ?? 1.06, 0.38)
  const cheia: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }

  return (
    <AbsoluteFill style={{ background: identidade.paleta.apoio ?? '#17132B', overflow: 'hidden' }}>
      {/* Vida antiga */}
      <Img src={staticFile(campos.imagem)} style={{ ...cheia, objectPosition: arte1.origem, transform: `scale(${arte1.z})`, transformOrigin: arte1.origem }} />
      {campos.lugar && !coberto ? (
        <div style={{ position: 'absolute', right: 110, bottom: 70, fontSize: 170, fontWeight: 700, lineHeight: 1.3, whiteSpace: 'nowrap', opacity: Math.min(1, r * 1.5), transform: `translateY(${(1 - r) * 90}px)`, ...contorno(18) }}>{campos.lugar}</div>
      ) : null}

      {/* Tinta, um pouco à frente e mais larga que a arte revelada */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id={`${id}nevoa`} filterUnits="userSpaceOnUse" x={-100} y={-100} width={2120} height={1280}><feGaussianBlur stdDeviation={20} /></filter>
          <clipPath id={`${id}corte`} clipPathUnits="userSpaceOnUse">
            {pintando ? frentes.map((f, i) => <path key={i} d={faixa(i, f - 70, MEIA)} />) : null}
            {pintando ? pontos(false) : null}
            {pintando ? escorridos(false) : null}
          </clipPath>
        </defs>
        {pintando ? (
          <g>
            <g filter={`url(#${id}nevoa)`} opacity={0.6}>{frentes.map((f, i) => <path key={i} d={faixa(i, f + 20, MEIA + 40)} fill={cores[(i + 1) % 2]} />)}</g>
            {frentes.map((f, i) => <path key={i} d={faixa(i, f, MEIA + 15)} fill={cores[i % 2]} />)}
            {pontos(true)}
            {escorridos(true)}
          </g>
        ) : null}
      </svg>

      {/* Vida nova, recortada pelas passadas */}
      <div style={{ position: 'absolute', inset: 0, opacity: T >= ts ? 1 : 0, clipPath: coberto ? undefined : `url(#${id}corte)` }}>
        <Img src={staticFile(campos.imagem2)} style={{ ...cheia, objectPosition: arte2.origem, transform: `scale(${arte2.z * (1 + tranco)})`, transformOrigin: arte2.origem }} />
      </div>

      {/* Nuvem do bico em cada passada */}
      {pintando ? frentes.map((f, i) => {
        const p = (f - INI) / (FIM - INI)
        if (p <= 0 || p >= 1) return null
        const x = naTela(i, f - 60)
        return <div key={i} style={{ position: 'absolute', left: x - 260, top: centro(i, x) - 260, width: 520, height: 520, opacity: 0.75 * Math.min(1, Math.sin(p * Math.PI) * 3), background: `radial-gradient(circle, ${cores[i % 2]} 0%, ${cores[i % 2]}88 35%, ${cores[i % 2]}00 70%)` }} />
      }) : null}

      {/* Palavra pichada */}
      {letras.length && T >= tp - 0.04 ? (
        <div style={{ position: 'absolute', inset: 0, transform: 'rotate(-5deg)', transformOrigin: `460px ${palBase}px` }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs>
              {cores.map((c, i) => <radialGradient key={i} id={`${id}g${i}`}><stop offset="0%" stopColor={c} stopOpacity={0.75} /><stop offset="55%" stopColor={c} stopOpacity={0.35} /><stop offset="100%" stopColor={c} stopOpacity={0} /></radialGradient>)}
            </defs>
            {Array.from({ length: 9 }, (_, i) => {
              const a = interpolate(bico, [i / 9, Math.min(1, i / 9 + 0.15)], [0, 1], lim)
              return <circle key={i} cx={palX + (largPal * (i + 0.5)) / 9} cy={palBase - corpo * 0.3 + (rnd(i + 3) - 0.5) * 70} r={(120 + rnd(i) * 50) * (0.6 + 0.4 * a)} opacity={a} fill={`url(#${id}g${i % 2})`} />
            })}
            {Array.from({ length: 70 }, (_, i) => {
              const u = rnd(i + 2000), a = interpolate(bico, [u * 0.94, u * 0.94 + 0.06], [0, 1], lim)
              const lado = rnd(i + 2100) < 0.5 ? -1 : 1
              return <circle key={`s${i}`} cx={palX - 20 + u * (largPal + 40)} cy={palBase - corpo * 0.32 + lado * (corpo * 0.5 + Math.pow(rnd(i + 2200), 2) * 90)} r={(2 + rnd(i + 2300) * 6) * a} fill={i % 3 ? '#fff' : cores[i % 2]} />
            })}
            {[0.07, 0.36, 0.63, 0.9].map((u, i) => {
              const h = (70 + rnd(i + 31) * 100) * P(tp + u * durPal + 0.12, 1.3 + rnd(i) * 0.6, Easing.out(Easing.quad))
              return h > 0.5 ? <rect key={`d${i}`} x={palX + u * largPal} y={palBase - 14} width={13} height={h + 14} rx={6.5} fill="#fff" stroke="#000" strokeWidth={5} /> : null
            })}
          </svg>
          <div style={{ position: 'absolute', left: -140, width: 1200, top: palBase - corpo * 1.1, textAlign: 'center', whiteSpace: 'nowrap', fontSize: corpo, fontWeight: 700, lineHeight: 1.5, ...contorno(14) }}>
            {letras.map((l, i) => {
              const a = P(tp + (i / letras.length) * durPal, 0.13, Easing.out(Easing.quad))
              return <span key={i} style={{ opacity: a, filter: a < 1 ? `blur(${(1 - a) * 14}px)` : undefined }}>{l}</span>
            })}
          </div>
          {bico > 0 && bico < 1 ? <div style={{ position: 'absolute', left: palX + bico * largPal - 110, top: palBase - corpo * 0.35 - 110 + Math.sin(bico * 32) * 30, width: 220, height: 220, opacity: Math.min(1, Math.sin(bico * Math.PI) * 4) * 0.8, background: 'radial-gradient(circle, #ffffff 0%, #ffffff66 35%, #ffffff00 70%)' }} /> : null}
        </div>
      ) : null}

      {/* Fita demo */}
      {T >= tf ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <g transform={`translate(${1580 + fx} ${660 + fy}) rotate(${fr})`} strokeLinejoin="round" strokeLinecap="round">
            {solta > 0 ? (
              <g fill="none" strokeDasharray={1} strokeDashoffset={1 - solta}>
                <path pathLength={1} d="M -60 150 C -110 260 40 290 20 215 C 0 150 -130 250 -40 320 C 40 375 160 300 110 240 C 80 205 40 300 170 350" stroke="#000" strokeWidth={17} />
                <path pathLength={1} d="M -60 150 C -110 260 40 290 20 215 C 0 150 -130 250 -40 320 C 40 375 160 300 110 240 C 80 205 40 300 170 350" stroke="#7A4B36" strokeWidth={9} />
              </g>
            ) : null}
            <path d="M -252 -158 Q 0 -166 250 -160 Q 262 -158 261 -144 Q 266 0 259 148 Q 258 162 244 161 Q 0 166 -246 160 Q -260 160 -259 146 Q -265 0 -262 -146 Q -262 -158 -252 -158 Z" fill="#2B2740" stroke="#000" strokeWidth={10} />
            <path d="M -222 -132 Q 0 -138 223 -131 L 220 78 Q 0 84 -221 79 Z" fill="#fff" stroke="#000" strokeWidth={6} />
            <path d="M -221 44 Q 0 50 221 45 L 220 78 Q 0 84 -221 79 Z" fill={cores[0]} />
            <path d="M -196 -56 Q 0 -51 196 -57" fill="none" stroke="#000" strokeWidth={4} />
            <text x={0} y={-70} textAnchor="middle" fontSize={Math.min(68, 380 / Math.max(1, (campos.fita ?? 'demo').length * 0.6))} fontWeight={700} fill="#000">{campos.fita ?? 'demo'}</text>
            <path d="M -138 -34 Q 0 -39 139 -33 Q 146 0 138 36 Q 0 41 -139 35 Q -146 0 -138 -34 Z" fill="#17132B" stroke="#000" strokeWidth={6} />
            {[-88, 88].map((x) => (
              <g key={x} transform={`translate(${x} 1) rotate(${carretel})`}>
                <circle r={27} fill="#fff" stroke="#000" strokeWidth={5} />
                {[0, 60, 120].map((a) => <path key={a} d="M -25 0 L 25 0" transform={`rotate(${a})`} stroke="#000" strokeWidth={5} />)}
                <circle r={9} fill="#000" />
              </g>
            ))}
            <path d="M -152 160 L -128 104 Q 0 99 129 105 L 151 160 Z" fill="#3D3760" stroke="#000" strokeWidth={7} />
            {[-92, 92].map((x) => <circle key={x} cx={x} cy={135} r={10} fill="#000" />)}
            {voltou && carimbo ? (
              <g transform="translate(4 14) rotate(-9)">
                <path d="M -238 -74 Q 0 -83 240 -72 Q 246 0 236 75 Q 0 82 -241 73 Q -247 0 -238 -74 Z" fill={identidade.paleta.destaque ?? '#E3172D'} stroke="#000" strokeWidth={8} />
                <path d="M -221 -57 Q 0 -65 222 -56 Q 227 0 219 58 Q 0 64 -223 56 Q -228 0 -221 -57 Z" fill="none" stroke="#fff" strokeWidth={5} />
                <text x={0} y={corpoCarimbo * 0.3} textAnchor="middle" fontSize={corpoCarimbo} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={11} style={{ paintOrder: 'stroke fill' }}>{carimbo}</text>
              </g>
            ) : null}
          </g>
        </svg>
      ) : null}
    </AbsoluteFill>
  )
}
