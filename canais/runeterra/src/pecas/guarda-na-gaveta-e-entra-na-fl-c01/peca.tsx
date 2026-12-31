import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, interpolateColors, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Guarda na gaveta e entra na floresta',
  descricao: 'Um bilhete se dobra, cai numa gaveta desenhada à mão e é trancado com uma pontinha para fora; troncos brotam em volta e a câmera avança entre eles até a arte da floresta tomar a tela.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: 'K/DA' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: 'esfera/cap-01.png' },
    bilhete: { tipo: 'texto', rotulo: 'Texto do bilhete', padrao: 'Akali: outra banda' },
    imagem: { tipo: 'imagem', rotulo: 'Arte da floresta' },
    tempoDobra: { tipo: 'numero', rotulo: 'Bilhete se dobra em (s)', padrao: 0.8 },
    tempoGaveta: { tipo: 'numero', rotulo: 'Gaveta começa a fechar em (s)', padrao: 1.28 },
    tempoChave: { tipo: 'numero', rotulo: 'Chave gira em (s)', padrao: 1.62 },
    tempoTroncos: { tipo: 'numero', rotulo: 'Troncos brotam em (s)', padrao: 1.66 },
    tempoClareira: { tipo: 'numero', rotulo: 'Clareira se abre em (s)', padrao: 2.1 },
    tempoAvanca: { tipo: 'numero', rotulo: 'Câmera avança em (s)', padrao: 2.45 },
    tempoToma: { tipo: 'numero', rotulo: 'Floresta toma a tela em (s)', padrao: 3.44 },
    corMadeira: { tipo: 'cor', rotulo: 'Cor da madeira da gaveta', padrao: '#EBCB98' },
    corTroncoPerto: { tipo: 'cor', rotulo: 'Cor dos troncos de perto', padrao: '#0F1C2E' },
    corTroncoLonge: { tipo: 'cor', rotulo: 'Cor dos troncos de longe', padrao: '#2B5673' },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.3 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.64 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.55 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & {
  titulo?: string; esfera?: string; bilhete?: string; imagem?: string
  tempoDobra?: number; tempoGaveta?: number; tempoChave?: number; tempoTroncos?: number
  tempoClareira?: number; tempoAvanca?: number; tempoToma?: number
  corMadeira?: string; corTroncoPerto?: string; corTroncoLonge?: string
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const rampa = (T: number, de: number, ate: number, easing: (t: number) => number = (t) => t) =>
  interpolate(T, [de, Math.max(de + 0.01, ate)], [0, 1], { ...lim, easing })
const tranco = (u: number, vel = 24, freio = 9) => (u <= 0 ? 0 : Math.exp(-freio * u) * Math.sin(vel * u))
const rnd = (s: number, i: number) => { const x = Math.sin(s * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x) - 0.5 }

// Polígono de traço torto: quinas levemente fora do lugar e lados com barriga.
function torto(pts: [number, number][], semente: number, forca = 7): string {
  const q = pts.map(([x, y], i) => [x + rnd(semente, i) * forca, y + rnd(semente, i + 20) * forca])
  let d = `M ${q[0][0]} ${q[0][1]} `
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length]
    d += `Q ${(a[0] + b[0]) / 2 + rnd(semente, i + 40) * forca * 1.6} ${(a[1] + b[1]) / 2 + rnd(semente, i + 60) * forca * 1.6} ${b[0]} ${b[1]} `
  })
  return d + 'Z'
}
const caixa = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const TRACO = { stroke: '#000', strokeWidth: 7, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

// ---- Bilhete: uma linha em cada metade, a dobra passa entre elas ----
const BL = 700, BA = 145
function metades(texto: string): [string, string] {
  const t = texto.trim()
  const c = t.indexOf(':')
  if (c > 0 && c < t.length - 1) return [t.slice(0, c + 1), t.slice(c + 1).trim()]
  const p = t.split(/\s+/)
  const m = Math.ceil(p.length / 2)
  return [p.slice(0, m).join(' '), p.slice(m).join(' ')]
}

function Metade({ cima, texto, tamanho, sombra }: { cima: boolean; texto: string; tamanho: number; sombra: number }) {
  const borda = cima ? `M 2 ${BA} Q -4 70 5 4 Q 350 -5 696 6 Q 704 80 698 ${BA}` : `M 2 0 Q 8 70 -1 141 Q 340 149 701 139 Q 694 70 698 0`
  return (
    <>
      <svg width={BL} height={BA} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path d={borda + ' Z'} fill={interpolateColors(sombra, [0, 1], ['#FFFBEA', '#D8CFB4'])} />
        <path d={borda} fill="none" {...TRACO} strokeWidth={6} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: tamanho, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap', color: '#000' }}>{texto}</div>
    </>
  )
}

// ---- Troncos: x na página, profundidade (a gaveta está em 1), largura e ordem em que brotam ----
const HORIZONTE = 500
const TRONCOS = [
  { x: 985, d: 3.6, w: 56, ordem: 5 },
  { x: 1480, d: 3.5, w: 60, ordem: 3 },
  { x: 800, d: 3.1, w: 72, ordem: 6 },
  { x: 1625, d: 2.9, w: 78, ordem: 1 },
  { x: 530, d: 2.5, w: 88, ordem: 4 },
  { x: 1770, d: 2.1, w: 104, ordem: 7 },
  { x: 330, d: 1.8, w: 116, ordem: 2 },
  { x: 95, d: 0.9, w: 170, ordem: 0 },
  { x: 1850, d: 0.84, w: 180, ordem: 3 },
]

function Tronco({ w, base, semente, cresce, cor }: { w: number; base: number; semente: number; cresce: number; cor: string }) {
  if (cresce <= 0) return null
  const topo = 1900 * cresce
  const meia = (h: number) => (w / 2) * Math.min(1, Math.sqrt(Math.max(0, topo - h) / 420)) * (1 + 0.95 * Math.exp(-h / (w * 0.7)))
  const eixo = (h: number) => w * 0.2 * (Math.sin(h / 210 + semente * 2.1) - Math.sin(semente * 2.1))
  const esq: string[] = [], dir: string[] = []
  const passos = 40
  for (let k = 0; k <= passos; k++) {
    const h = (topo * k) / passos
    const m = meia(h)
    esq.push(`${(eixo(h) - m * (1 + 0.1 * Math.sin(h / 47 + semente))).toFixed(1)} ${(-h).toFixed(1)}`)
    dir.unshift(`${(eixo(h) + m * (1 + 0.1 * Math.sin(h / 59 + semente * 3))).toFixed(1)} ${(-h).toFixed(1)}`)
  }
  const galhos = [70, 215, 350].map((extra, i) => {
    const h = base - 435 + extra
    const g = Math.min(1, Math.max(0, (topo - h) / 520))
    if (g <= 0) return null
    const lado = (i + semente) % 2 ? 1 : -1
    const L = (w * 1.3 + 70) * g
    const x0 = eixo(h)
    return (
      <g key={i} fill="none" stroke={cor} strokeLinecap="round">
        <path d={`M ${x0} ${-h} Q ${x0 + lado * L * 0.55} ${-h - L * 0.12} ${x0 + lado * L} ${-h - L * 0.62}`} strokeWidth={w * 0.2 * g} />
        <path d={`M ${x0 + lado * L * 0.55} ${-h - L * 0.24} Q ${x0 + lado * L * 0.9} ${-h - L * 0.2} ${x0 + lado * L * 1.2} ${-h - L * 0.3}`} strokeWidth={w * 0.1 * g} />
      </g>
    )
  })
  return (
    <>
      {galhos}
      <path d={`M ${esq.join(' L ')} L ${dir.join(' L ')} Z`} fill={cor} stroke="#000" strokeWidth={5} strokeLinejoin="round" />
      {[-0.42, 0.05, 0.45].map((lado, i) => {
        const de = 60 + i * 95, ate = Math.min(de + 330, topo - 160)
        if (ate <= de) return null
        const p = (h: number) => `${eixo(h) + lado * meia(h)} ${-h}`
        return <path key={i} d={`M ${p(de)} L ${p(de + (ate - de) * 0.33)} L ${p(de + (ate - de) * 0.66)} L ${p(ate)}`} fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={4} strokeLinecap="round" />
      })}
    </>
  )
}

// ---- Clareira: buraco irregular na folhagem por onde se vê a arte ----
const RX = 230, RY = 265
function contorno(cx: number, cy: number, s: number, raio: (a: number) => number, n: number): string {
  let d = ''
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    const r = raio(a) * s
    d += `${k ? 'L' : 'M'} ${(cx + Math.cos(a) * RX * r).toFixed(1)} ${(cy + Math.sin(a) * RY * r).toFixed(1)} `
  }
  return d + 'Z'
}
const raioBuraco = (a: number) => 1 + 0.055 * Math.sin(3 * a + 1) + 0.035 * Math.sin(8 * a)
const raioFolhas = (a: number) => 1.13 + 0.09 * Math.abs(Math.sin(8.5 * a)) + 0.03 * Math.sin(2 * a)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const num = (v: unknown, padrao: number) => { const n = Number(v ?? padrao); return Number.isFinite(n) ? n : padrao }
  const madeira = campos.corMadeira || '#EBCB98'
  const perto = campos.corTroncoPerto || '#0F1C2E'
  const longe = campos.corTroncoLonge || '#2B5673'
  const src = campos.imagem ?? ''

  const tD = num(campos.tempoDobra, 0.8)
  const tG = Math.max(tD + 0.34, num(campos.tempoGaveta, 1.28))
  const tC = Math.max(tG + 0.24, num(campos.tempoChave, 1.62))
  const tT = num(campos.tempoTroncos, 1.66)
  const tO = num(campos.tempoClareira, 2.1)
  const tA = num(campos.tempoAvanca, 2.45)
  const tF = Math.max(tA + 0.3, num(campos.tempoToma, 3.44))

  // Câmera: deriva mínima desde o começo e avanço de verdade a partir de tA, rumo à passagem da arte.
  const fugaX = 1920 * Math.min(0.75, Math.max(0.25, num(campos.focoX, 0.64)))
  const c = 0.018 * Math.min(T, tF) + 3.28 * rampa(T, tA, tF + 0.3, Easing.inOut(Easing.sin))
  const k = Math.min(1, c / 0.5)
  const sobe = 300 * k * k * (3 - 2 * k) // a câmera passa por cima da gaveta
  const projeta = (x: number, y: number, d: number) => {
    const falta = d - c
    if (falta < d / 8) return null // já passou pela câmera, fora do quadro
    const s = d / falta
    return { s, x: fugaX + (x - fugaX) * s, y: HORIZONTE + (y - HORIZONTE) * s + sobe / falta }
  }

  // Gaveta
  const fecha = rampa(T, tG, tG + 0.2, Easing.in(Easing.quad))
  const aberta = 1 - fecha - 0.11 * tranco(T - tG - 0.2, 24, 11)
  const peso = 20 * tranco(T - tG + 0.03, 20, 10)
  const trancoX = 7 * tranco(T - tC - 0.18, 40, 12)
  const escalaFrente = 1 + 0.14 * aberta
  const topoFrente = 610 + 130 * aberta + peso * aberta
  const meiaFrente = 350 * escalaFrente

  // Bilhete: balança, dobra ao meio, faz um arco e cai atrás da frente da gaveta
  const teta = Math.PI * rampa(T, tD, tD + 0.2, Easing.inOut(Easing.quad))
  const cai = rampa(T, tD + 0.15, tG)
  const bx = 960 + 80 * Math.sin(Math.PI * cai)
  const balanco = 1 - cai
  const alvoY = topoFrente - 66 * aberta + 14
  const by = 352 + (alvoY - 352) * cai * cai - 95 * Math.sin(Math.PI * cai) * (1 - cai) + 6 * Math.sin(T * 5) * balanco
  const bg = 2 * Math.sin(T * 4.4 + 0.5) * balanco + 9 * Math.sin(Math.PI * cai) - 11 * cai * cai
  const bs = 1 - 0.22 * cai
  const [linha1, linha2] = metades(campos.bilhete ?? 'Akali: outra banda')
  const tamanho = Math.min(94, 620 / (Math.max(1, linha1.length, linha2.length) * 0.6))
  const cos = Math.cos(teta), sen = Math.sin(teta)

  // Chave: entra de ponta, reto na fechadura, e gira
  const longeChave = 1300 * (1 - rampa(T, tC - 0.34, tC - 0.03, Easing.out(Easing.cubic)))
  const giroChave = 20 + 90 * rampa(T, tC, tC + 0.18, Easing.inOut(Easing.quad)) + 13 * tranco(T - tC - 0.18, 26, 11)
  const estalo = rampa(T, tC + 0.16, tC + 0.46)

  // Clareira e arte
  const abre = rampa(T, tO, tO + 0.4, Easing.out(Easing.back(1.4)))
  const dx = Math.max(fugaX, 1920 - fugaX), dy = Math.max(HORIZONTE, 1080 - HORIZONTE)
  const cheio = 1.33 * Math.hypot(dx / RX, dy / RY)
  const p = rampa(T, tA, tF, Easing.inOut(Easing.quad))
  const s0 = Math.max(0, abre) * Math.exp(Math.log(cheio) * p)
  const { z, origem } = enquadre({ ...campos, focoX: campos.focoX ?? 0.64 }, frame, quadros, { zoomAte: 1.3, focoY: 0.55 }, Math.round(tO * fps))

  const g = projeta(960, HORIZONTE, 1)
  const troncos = TRONCOS.map((t, i) => {
    const base = HORIZONTE + 460 / t.d
    const cresce = rampa(T, tT + t.ordem * 0.06, tT + t.ordem * 0.06 + 0.62, Easing.inOut(Easing.quad))
    const pr = projeta(t.x, base, t.d)
    if (!pr || cresce <= 0) return null
    const cor = interpolateColors(t.d, [0.84, 3.6], [perto, longe])
    return { d: t.d, el: <g key={i} transform={`translate(${pr.x} ${pr.y}) scale(${pr.s})`}><Tronco w={t.w} base={base} semente={i + 1} cresce={cresce} cor={cor} /></g> }
  })
  const camadaTroncos = (atras: boolean) => (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
      {troncos.map((t) => (t && t.d > 1 === atras ? t.el : null))}
    </svg>
  )

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: identidade.paleta.texto ?? '#000' }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}

      {s0 > 0 ? (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
            <path d={contorno(fugaX, HORIZONTE, s0, raioFolhas, 170)} fill={longe} stroke="#000" strokeWidth={6} strokeLinejoin="round" />
            <path d={contorno(fugaX, HORIZONTE, s0 * 0.94, (a) => raioFolhas(a + 0.2), 170)} fill={perto} />
          </svg>
          <AbsoluteFill style={{ background: perto, clipPath: p < 1 ? `path('${contorno(fugaX, HORIZONTE, s0, raioBuraco, 90)}')` : undefined }}>
            {src ? <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} /> : null}
          </AbsoluteFill>
        </>
      ) : null}

      {camadaTroncos(true)}

      {g ? (
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: `960px ${HORIZONTE}px`, transform: `translate(${g.x - 960 + trancoX}px, ${g.y - HORIZONTE}px) scale(${g.s})` }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <path d={torto(caixa(604, 895, 656, 958), 3)} fill={madeira} {...TRACO} />
            <path d={torto(caixa(1264, 895, 1316, 958), 4)} fill={madeira} {...TRACO} />
            <path d={torto(caixa(560, 558, 1360, 900), 5, 10)} fill={madeira} {...TRACO} />
            <path d={torto([[582, 520], [1338, 520], [1384, 560], [536, 560]], 6)} fill={madeira} {...TRACO} />
            <path d="M 640 540 Q 800 533 930 541 M 1040 537 Q 1130 544 1260 538" fill="none" stroke="#000" strokeOpacity={0.28} strokeWidth={4} strokeLinecap="round" />
            <path d={torto(caixa(610, 610, 1310, 850), 7)} fill="#4A3220" {...TRACO} />
            {aberta > 0.02 ? (
              <>
                <path d={torto([[614, 612], [1306, 612], [960 + meiaFrente - 6, topoFrente + 12], [960 - meiaFrente + 6, topoFrente + 12]], 8, 4)} fill="#B88A56" {...TRACO} />
                <path d={`M 618 614 L 1302 614 L ${1302 + 8 * aberta} ${614 + 40 * aberta} L ${618 - 8 * aberta} ${614 + 40 * aberta} Z`} fill="#6E4B2C" />
              </>
            ) : null}
          </svg>

          <div style={{ position: 'absolute', left: bx - BL / 2, top: by - BA, width: BL, height: BA * 2, transformOrigin: '50% 50%', transform: `rotate(${bg}deg) scale(${bs})` }}>
            <div style={{ position: 'absolute', left: 0, top: BA, width: BL, height: BA }}>
              <Metade cima={false} texto={linha2} tamanho={tamanho} sombra={0.7 * sen} />
            </div>
            <div style={{ position: 'absolute', left: 0, top: 0, width: BL, height: BA, transformOrigin: '50% 100%', transform: `scale(${1 + 0.07 * sen}, ${cos})` }}>
              <Metade cima texto={cos > 0 ? linha1 : ''} tamanho={tamanho} sombra={sen} />
            </div>
            <svg width={BL} height={BA * 2} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <path d={`M 2 ${BA} Q 350 ${BA + 4} 698 ${BA}`} fill="none" stroke="#000" strokeOpacity={0.16 + 0.84 * (teta / Math.PI)} strokeWidth={3 + 3 * (teta / Math.PI)} strokeLinecap="round" />
            </svg>
          </div>

          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs><clipPath id="guarda-gaveta-fechadura"><rect x={0} y={-200} width={2400} height={400} /></clipPath></defs>
            <g transform={`translate(960 ${topoFrente}) scale(${escalaFrente})`}>
              <path d={torto(caixa(-350, 0, 350, 240), 11, 10)} fill={madeira} {...TRACO} />
              <path d={torto(caixa(-322, 26, 322, 214), 12, 8)} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={4} />
              <path d="M -290 70 Q -200 58 -120 72 M -300 185 Q -190 196 -90 182 M 110 60 Q 200 72 292 58 M 120 188 Q 210 178 296 190" fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={4} strokeLinecap="round" />
              {[-215, 215].map((x, i) => (
                <g key={x}>
                  <path d={torto([[x - 20, 100], [x + 20, 99], [x + 33, 125], [x + 19, 151], [x - 20, 150], [x - 33, 124]], 13 + i, 6)} fill="#8C5F35" {...TRACO} strokeWidth={6} />
                  <path d={`M ${x - 14} 118 Q ${x - 6} 108 ${x + 6} 110`} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={5} strokeLinecap="round" />
                </g>
              ))}
              <path d={torto([[-28, 48], [28, 46], [36, 84], [0, 118], [-36, 84]], 17, 6)} fill="#D9A93F" {...TRACO} strokeWidth={6} />
              <circle cx={0} cy={74} r={10} fill="#000" />
              <path d="M -5 78 L -9 100 L 9 100 L 5 78 Z" fill="#000" />
              {T > tC - 0.34 ? (
                <g transform={`translate(0 78) rotate(${giroChave})`}>
                  <g clipPath="url(#guarda-gaveta-fechadura)">
                    <g transform={`translate(${longeChave} 0)`}>
                      <path d="M -62 -9 Q 20 -12 92 -8 L 92 9 Q 40 12 -14 9 L -15 32 L -30 31 L -31 11 L -42 11 L -43 27 L -58 26 Z" fill="#F0C04C" {...TRACO} strokeWidth={6} />
                      <path fillRule="evenodd" d="M 88 0 Q 88 -40 126 -39 Q 164 -37 163 1 Q 161 39 124 38 Q 88 37 88 0 Z M 108 0 Q 109 19 126 18 Q 144 17 143 -1 Q 142 -20 125 -19 Q 108 -18 108 0 Z" fill="#F0C04C" {...TRACO} strokeWidth={6} />
                    </g>
                  </g>
                </g>
              ) : null}
              {estalo > 0 && estalo < 1 ? (
                <g opacity={1 - estalo * estalo} fill="none" stroke="#000" strokeWidth={6} strokeLinecap="round">
                  {[-2.75, -2.1, -1.1, -0.45].map((a, i) => {
                    const r0 = 48 + 34 * estalo, r1 = r0 + (26 + 5 * (i % 2)) * (1 - 0.5 * estalo)
                    return <path key={a} d={`M ${Math.cos(a) * r0} ${78 + Math.sin(a) * r0} Q ${Math.cos(a + 0.07) * (r0 + r1) / 2} ${78 + Math.sin(a + 0.07) * (r0 + r1) / 2} ${Math.cos(a) * r1} ${78 + Math.sin(a) * r1}`} />
                  })}
                </g>
              ) : null}
            </g>
          </svg>
        </div>
      ) : null}

      {camadaTroncos(false)}
    </AbsoluteFill>
  )
}
