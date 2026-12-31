import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const cor = (rotulo: string, padrao: string) => ({ tipo: 'cor' as const, rotulo, padrao })
const img = (rotulo: string) => ({ tipo: 'imagem' as const, rotulo, padrao: '' })
const cam = (s: string, r: string, z0: number, z1: number, x: number, y: number) => ({
  [`zoomDe${s}`]: num(`${r}: zoom inicial`, z0), [`zoomAte${s}`]: num(`${r}: zoom final`, z1),
  [`focoX${s}`]: num(`${r}: foco X`, x), [`focoY${s}`]: num(`${r}: foco Y`, y),
  [`focoXAte${s}`]: num(`${r}: foco X no fim`, -1), [`focoYAte${s}`]: num(`${r}: foco Y no fim`, -1),
})

export const meta: MetaDaPeca = {
  nome: 'Rainha, irmandade e o fim de um reinado',
  descricao: 'O quadro da rainha desce com peso e é coroado, duas aliadas saem de trás dele, um deus se ergue atrás das três e a sombra dele apaga e derruba um castelinho, cuja coroa rola para fora da tela.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    imagem: img('Rainha'), ...cam('', 'Rainha', 1, 1.22, 0.5, 0.2),
    imagem2: img('Aliada da esquerda'), ...cam('2', 'Aliada da esquerda', 1.2, 1.4, 0.5, 0.1),
    imagem3: img('Aliada da direita'), ...cam('3', 'Aliada da direita', 1.1, 1.3, 0.5, 0.2),
    imagem4: img('Deus que se ergue'), ...cam('4', 'Deus', 1, 1.14, 0.38, 0.5),
    nome: { tipo: 'texto', rotulo: 'Rótulo da rainha', padrao: '' },
    tempoNome: num('Rótulo entra em (s)', 0.6),
    tempoSaiNome: num('Rótulo sai em (s)', 4.34),
    tempoCoroa: num('A coroa encaixa em (s)', 1.56),
    tempoAliada1: num('Aliada da esquerda sai em (s)', 3.24),
    tempoAliada2: num('Aliada da direita sai em (s)', 3.54),
    tempoDeus: num('O deus se ergue em (s)', 4.7),
    tempoCastelo: num('O castelinho aparece em (s)', 5.3),
    tempoSombra: num('A sombra avança em (s)', 6.36),
    tempoQueda: num('O castelinho cai em (s)', 7.18),
    tempoRola: num('A coroa rola em (s)', 7.8),
    corSombra: cor('Cor da sombra', '#17132B'),
    corOlhos: cor('Cor dos olhos na sombra', '#F0386B'),
    corLuz: cor('Cor das janelas e da coroa humana', '#FFC23D'),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const saida = Easing.out(Easing.cubic)
const suave = Easing.inOut(Easing.cubic)
const daArte = (c: Record<string, any>, n: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + n]])) as Parameters<typeof enquadre>[0]
const halo = (r: number) => Array.from({ length: 16 }, (_, a) => `${(Math.cos((a / 8) * Math.PI) * r).toFixed(1)}px ${(Math.sin((a / 8) * Math.PI) * r).toFixed(1)}px 0 #fff`).join(', ')

// Coroa de traço torto; origem no meio da base, 200 de largura e cerca de 130 de altura.
const COROA = 'M -88 -3 Q -94 -58 -97 -97 Q -72 -72 -47 -53 Q -26 -92 -2 -127 Q 21 -88 46 -51 Q 70 -76 96 -101 Q 93 -50 86 -6 Q 2 7 -88 -3 Z'
const Coroa = ({ fundo, traco = 9, borda = false }: { fundo: string; traco?: number; borda?: boolean }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {borda ? <path d={COROA} fill="#fff" stroke="#fff" strokeWidth={traco + 16} /> : null}
    <path d={COROA} fill={fundo} stroke="#111" strokeWidth={traco} />
    <path d="M -88 -27 Q -4 -15 87 -30" fill="none" stroke="#111" strokeWidth={traco * 0.75} />
    <path d="M -46 -36 l 3 5 M -1 -40 l 2 8 M 44 -37 l -3 6" fill="none" stroke="#111" strokeWidth={traco} />
  </g>
)

// Blocos do castelo: centro de origem e centro/giro no entulho. Coordenadas a partir do canto esquerdo da base.
type Bloco = { id: string; x: number; y: number; w: number; h: number; ax: number; ay: number; giro: number; atraso: number }
const BLOCOS: Bloco[] = [
  { id: 'torreao', x: 200, y: -240, w: 140, h: 180, ax: 226, ay: -148, giro: 15, atraso: 0.05 },
  { id: 'baseE', x: 50, y: -95, w: 100, h: 190, ax: 40, ay: -66, giro: -80, atraso: 0.02 },
  { id: 'baseD', x: 350, y: -95, w: 100, h: 190, ax: 380, ay: -66, giro: 82, atraso: 0.12 },
  { id: 'muro', x: 200, y: -75, w: 200, h: 150, ax: 206, ay: -80, giro: -5, atraso: 0.08 },
  { id: 'topoE', x: 50, y: -240, w: 120, h: 100, ax: 132, ay: -72, giro: 28, atraso: 0 },
  { id: 'topoD', x: 350, y: -240, w: 120, h: 100, ax: 300, ay: -70, giro: -24, atraso: 0.1 },
]
const AMEIAS = ['topoE', 'topoD', 'torreao']
const contornoDoBloco = (b: Bloco) => {
  const l = -b.w / 2, r = b.w / 2, t = -b.h / 2, f = b.h / 2
  if (!AMEIAS.includes(b.id)) return `M ${l + 2} ${t} Q 0 ${t + 4} ${r} ${t - 1} Q ${r - 4} 0 ${r + 1} ${f} Q 0 ${f - 3} ${l} ${f} Q ${l + 4} 0 ${l + 2} ${t} Z`
  const p = b.w / 5
  return `M ${l} ${t + 1} L ${l + p} ${t - 2} L ${l + p + 1} ${t + 24} L ${l + 2 * p} ${t + 23} L ${l + 2 * p - 1} ${t} L ${l + 3 * p} ${t + 2} L ${l + 3 * p + 1} ${t + 24} L ${l + 4 * p} ${t + 22} L ${l + 4 * p} ${t - 1} L ${r} ${t + 1} Q ${r - 4} 0 ${r - 1} ${f} Q 0 ${f + 3} ${l + 1} ${f} Q ${l + 4} 0 ${l} ${t + 1} Z`
}

const SOMBRA = 'M 1240 965 C 1248 800 1275 650 1335 560 C 1312 440 1322 320 1362 232 C 1384 340 1425 400 1482 424 C 1550 392 1645 392 1708 424 C 1765 402 1808 340 1832 236 C 1870 330 1878 450 1856 560 C 1892 680 1912 820 1915 965 Z'
const CASTELO_X = 1400
const CHAO = 962

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = saida) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  // Tremor amortecido depois de um impacto (0 no próprio instante, sem salto).
  const mola = (t0: number, freq: number, amortece: number) => (T > t0 ? Math.sin((T - t0) * freq) * Math.exp(-(T - t0) * amortece) : 0)
  const preto = identidade.paleta.texto ?? '#000'

  const tCoroa = campos.tempoCoroa ?? 1.56
  const t1 = campos.tempoAliada1 ?? 3.24, t2 = campos.tempoAliada2 ?? 3.54
  const tDeus = campos.tempoDeus ?? 4.7, tCast = campos.tempoCastelo ?? 5.3
  const tSombra = campos.tempoSombra ?? 6.36, tQueda = campos.tempoQueda ?? 7.18
  const tRola = Math.max(tQueda + 0.3, campos.tempoRola ?? 7.8)
  const sombra = campos.corSombra ?? '#17132B', luz = campos.corLuz ?? '#FFC23D', olhos = campos.corOlhos ?? '#F0386B'

  const a1 = enquadre(daArte(campos, ''), frame, quadros, { zoomAte: 1.22, focoY: 0.2 })
  const a2 = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.4, focoY: 0.1 }, Math.round(t1 * fps))
  const a3 = enquadre(daArte(campos, '3'), frame, quadros, { zoomAte: 1.3, focoY: 0.2 }, Math.round(t2 * fps))
  const a4 = enquadre(daArte(campos, '4'), frame, quadros, { zoomAte: 1.14, focoY: 0.5 }, Math.round(tDeus * fps))

  // Rainha: já em queda no quadro zero, assenta com peso.
  const u = Math.min(1, T / 0.6)
  const desce = -560 * (1 - (0.35 * u + 0.65 * u * u)) + mola(0.6, 11, 5) * 46
  const golpeCoroa = mola(tCoroa, 15, 6)
  const cai = P(tCoroa - 0.36, 0.36, Easing.in(Easing.quad))
  const sai1 = P(t1, 0.6, Easing.out(Easing.back(1.25))), sai2 = P(t2, 0.6, Easing.out(Easing.back(1.25)))
  const giroRainha = golpeCoroa * 2.2 + mola(t1, 10, 5) * 1.6 - mola(t2, 10, 5) * 1.6

  // As três encolhem juntas para dar lugar ao deus.
  const junta = P(tDeus - 0.05, 1, suave)
  const escala = 1 - 0.4 * junta
  const gx = 960 + (705 - 960) * junta, gy = 575 + (808 - 575) * junta
  const ergue = P(tDeus, 1.15, Easing.out(Easing.back(0.7)))

  const nome = P(campos.tempoNome ?? 0.6, 0.4), nomeSai = P(campos.tempoSaiNome ?? 4.34, 0.7, suave)

  const quadro = (src: string, a: { z: number; origem: string }, x: number, y: number, w: number, h: number, transform: string, extra?: React.ReactNode) => (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transform }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}>
        {src ? <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} /> : null}
      </div>
      <div style={{ position: 'absolute', inset: 0, border: `5px solid ${preto}`, borderRadius: 10, boxSizing: 'border-box' }} />
      {extra}
    </div>
  )

  // Sombra e castelo
  const avanca = P(tSombra, 0.85, suave)
  const apaga = P(tSombra + 0.42, 0.3, suave)
  const abre = P(tSombra + 0.7, 0.3, Easing.out(Easing.back(1.6)))
  const nasce = P(tCast, 0.5, Easing.out(Easing.back(1.5)))
  const medo = interpolate(T, [tSombra + 0.35, tQueda], [0, 1], lim) * (1 - P(tQueda, 0.2)) * Math.sin(T * 62) * 3.5
  const pedra = `color-mix(in srgb, #8A84A3 ${apaga * 100}%, #ffffff)`
  const janela = `color-mix(in srgb, #17132B ${apaga * 100}%, ${luz})`

  // Coroa humana: salta do torreão, bate no chão e rola para a direita até sair.
  const q = interpolate(T, [tQueda, tRola], [0, 1], lim)
  const r = interpolate(T, [tRola, tRola + 0.72], [0, 1], lim)
  const anda = 0.45 * r + 0.55 * r * r
  const coroaX = 200 + 110 * q + 400 * anda
  const coroaY = -362 + 316 * q * q - 90 * Math.sin(q * Math.PI) - Math.abs(Math.sin(r * Math.PI * 2.5)) * 34 * (1 - r)
  const coroaGiro = 130 * q + 430 * anda

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {/* sombra do deus: cresce da beira do quadro dele e toma a página atrás do castelo */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {avanca > 0 ? (
          <g transform={`translate(1240 965) skewX(${(1 - avanca) * -30 + Math.sin(T * 2.2) * 1.2 * avanca}) scale(${avanca}) translate(-1240 -965)`}>
            <path d={SOMBRA} fill={sombra} />
            {[[1595, 482, 0, 1], [1466, 556, 14, 0.85], [1724, 556, -14, 0.85]].map(([x, y, g, s], i) => (
              <g key={i} transform={`translate(${x} ${y}) rotate(${g}) scale(${s} ${s * abre})`}>
                <path d="M -44 2 Q -4 -34 45 -3 Q 6 31 -44 2 Z" fill={olhos} />
                <ellipse cx={mola(tQueda, 9, 3) * 8} cy={-1} rx={7} ry={19} fill={sombra} />
              </g>
            ))}
          </g>
        ) : null}
      </svg>

      {/* castelinho humano */}
      {nasce > 0 ? (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <g transform={`translate(${CASTELO_X + medo} ${CHAO}) scale(1 ${nasce})`} stroke="#111" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
            {BLOCOS.map((b) => {
              const k = P(tQueda + b.atraso, 0.42, Easing.in(Easing.quad))
              const quica = mola(tQueda + b.atraso + 0.42, 20, 9)
              const x = b.x + (b.ax - b.x) * k, y = b.y + (b.ay - b.y) * k - Math.abs(quica) * 16
              return (
                <g key={b.id} transform={`translate(${x} ${y}) rotate(${b.giro * k + quica * 4})`}>
                  <path d={contornoDoBloco(b)} fill={pedra} />
                  {b.id === 'muro' ? <path d="M -36 74 Q -38 8 0 -14 Q 38 6 36 74 Z" fill={janela} /> : null}
                  {b.id === 'torreao' ? <path d="M -17 12 Q -19 -28 1 -38 Q 20 -26 17 12 Z" fill={janela} /> : null}
                  {b.id === 'topoE' || b.id === 'topoD' ? <path d="M -13 28 Q -14 0 0 -7 Q 14 1 13 28 Z" fill={janela} /> : null}
                  {b.id === 'baseE' || b.id === 'baseD' ? <path d="M -30 -40 l 26 1 M 6 6 l 25 -1 M -28 48 l 24 1" fill="none" strokeWidth={5} /> : null}
                </g>
              )
            })}
          </g>
          <path d={`M 1312 ${CHAO + 3} Q 1480 ${CHAO - 3} 1620 ${CHAO + 3} T 1896 ${CHAO}`} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - P(tCast - 0.1, 0.5)} fill="none" stroke="#111" strokeWidth={8} strokeLinecap="round" />
          {/* poeira do desabamento */}
          {Array.from({ length: 9 }, (_, i) => {
            const k = P(tQueda + 0.3 + (i % 3) * 0.06, 0.95)
            if (k <= 0 || k >= 1) return null
            const lado = i - 4
            return <circle key={i} cx={CASTELO_X + 200 + lado * (34 + 26 * k)} cy={CHAO - 24 - k * (46 + (i % 4) * 22)} r={14 + k * (30 + (i % 3) * 12)} fill="#CFCBDC" opacity={0.75 * Math.min(1, k * 6) * (1 - k)} />
          })}
          <g transform={`translate(${CASTELO_X + medo + coroaX} ${CHAO + coroaY * nasce}) rotate(${coroaGiro}) scale(0.55 ${0.55 * nasce}) translate(0 62)`}>
            <Coroa fundo={luz} traco={12} />
          </g>
        </svg>
      ) : null}

      {/* o deus se ergue atrás das três */}
      {ergue > 0 && campos.imagem4 ? quadro(campos.imagem4, a4, 705, 460, 1150, 620, `translateY(${(1 - ergue) * 960 + Math.sin(T * 1.6) * 4 * junta}px)`) : null}

      {/* as três */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '960px 575px', transform: `translate(${gx - 960}px, ${gy - 575}px) scale(${escala})` }}>
        {sai1 > 0 && campos.imagem2 ? quadro(campos.imagem2, a2, 960 - 450 * sai1, 612 + Math.sin(T * 1.9) * 5 * sai1, 430, 540, `rotate(${-4 * sai1}deg)`) : null}
        {sai2 > 0 && campos.imagem3 ? quadro(campos.imagem3, a3, 960 + 450 * sai2, 612 + Math.sin(T * 1.9 + 2) * 5 * sai2, 430, 540, `rotate(${4 * sai2}deg)`) : null}
        {quadro(campos.imagem, a1, 960, 575, 540, 650, `translateY(${desce + golpeCoroa * 16}px) rotate(${giroRainha}deg)`, cai > 0 ? (
          <svg width={540} height={650} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            <g transform={`translate(520 ${16 - (1 - cai) * 460}) rotate(${32 - (1 - cai) * 60 + golpeCoroa * 9}) scale(0.88)`}>
              <Coroa fundo="#fff" traco={12} borda />
            </g>
          </svg>
        ) : null)}
        {campos.nome ? <div style={{ position: 'absolute', left: 0, right: 0, top: 912, textAlign: 'center', fontSize: 84, lineHeight: 1.3, fontWeight: 700, color: preto, opacity: nome * (1 - nomeSai), transform: `translateY(${(1 - nome) * 45 + nomeSai * 30}px)` }}>{campos.nome}</div> : null}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: preto, lineHeight: 1.2, textShadow: halo(6) }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
