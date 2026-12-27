import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

const num = (rotulo: string, padrao: number) => ({ tipo: 'numero' as const, rotulo, padrao })
const daArte = (c: Record<string, any>, s: string) => Object.fromEntries(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte', 'temposEnquadre', 'pontosEnquadre'].map((k) => [k, c[k + s]])) as CamposEnquadre

export const meta: MetaDaPeca = {
  nome: 'Rancor dos três Darkin',
  descricao: 'Myisha enfrenta Aatrox, Xolaani e Rhaast desenhados; os três surgem, são acorrentados, se soltam e se viram para a Zoe, que toma o lugar dela.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    imagem: { tipo: 'imagem', rotulo: 'Quem lutou (arte de fundo branco)' },
    nome1: { tipo: 'texto', rotulo: 'Nome de quem lutou', padrao: '' },
    tempoNome1: num('Nome 1 em (s)', 1.56),
    imagem2: { tipo: 'imagem', rotulo: 'Quem herda' },
    nome2: { tipo: 'texto', rotulo: 'Nome de quem herda', padrao: '' },
    tempoNome2: num('Nome 2 em (s)', 7.06),
    tempoLuta: num('Golpes em (s)', 2.32),
    grupo: { tipo: 'texto', rotulo: 'Nome dos inimigos', padrao: '' },
    tempoGrupo: num('Darkin surgem em (s)', 3.1),
    tempoSoltos: num('Correntes arrebentam em (s)', 4.36),
    tempoTroca: num('A herdeira toma o lugar em (s)', 5.16),
    tempoRancor: num('Os três se viram em (s)', 5.94),
    corBrasa: { tipo: 'cor', rotulo: 'Cor da brasa', padrao: '#FF5A1F' },
    corGolpe: { tipo: 'cor', rotulo: 'Cor dos golpes', padrao: '#F2AE2E' },
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1.06), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.3), focoXAte: num('Foco X no fim', -1), focoYAte: num('Foco Y no fim', -1),
    zoomDe2: num('Herdeira: zoom inicial', 1.2), zoomAte2: num('Herdeira: zoom final', 1.3), focoX2: num('Herdeira: foco X', 0.42), focoY2: num('Herdeira: foco Y', 0.35), focoXAte2: num('Herdeira: foco X no fim', -1), focoYAte2: num('Herdeira: foco Y no fim', -1),
  },
}

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const K = '#120A10'
type Pt = [number, number]
type Tom = { b: string; s: string; l: string }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// ---------- traço e formas ----------
function amostra(p: Pt[], n = 7): Pt[] {
  const r: Pt[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)]
    for (let j = 0; j < n; j++) {
      const t = j / n
      const f = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)
      r.push([f(0), f(1)])
    }
  }
  r.push(p[p.length - 1])
  return r
}

// Pincelada: linha que engrossa no meio e afina nas pontas.
function pincel(p: Pt[], w: number) {
  const a = amostra(p), ida: string[] = [], volta: string[] = []
  a.forEach((q, i) => {
    const u = a[Math.max(0, i - 1)], v = a[Math.min(a.length - 1, i + 1)]
    const dx = v[0] - u[0], dy = v[1] - u[1], d = Math.hypot(dx, dy) || 1
    const e = (w / 2) * Math.pow(Math.max(0, Math.sin((i / (a.length - 1)) * Math.PI)), 0.7)
    ida.push(`${(q[0] - (dy / d) * e).toFixed(1)} ${(q[1] + (dx / d) * e).toFixed(1)}`)
    volta.unshift(`${(q[0] + (dy / d) * e).toFixed(1)} ${(q[1] - (dx / d) * e).toFixed(1)}`)
  })
  return `M ${ida.join(' L ')} L ${volta.join(' L ')} Z`
}

const Traco = ({ p, w = 6, cor = K, o = 1 }: { p: Pt[]; w?: number; cor?: string; o?: number }) => <path d={pincel(p, w)} fill={cor} opacity={o} />

// Forma com três tons; o contorno pesa mais embaixo e à direita, do lado da sombra.
function Forma({ id, d, tom, s, l, esp = 6, children }: { id: string; d: string; tom: Tom; s?: string; l?: string; esp?: number; children?: React.ReactNode }) {
  return (
    <g>
      <clipPath id={`d3k-${id}`}><path d={d} /></clipPath>
      <path d={d} transform="translate(3 4)" fill={K} stroke={K} strokeWidth={esp + 2} />
      <path d={d} fill={tom.b} />
      <g clipPath={`url(#d3k-${id})`}>
        {s ? <path d={s} fill={tom.s} /> : null}
        {l ? <path d={l} fill={tom.l} /> : null}
        {children}
      </g>
      <path d={d} fill="none" stroke={K} strokeWidth={esp} />
    </g>
  )
}

const Espelho = ({ children }: { children: React.ReactNode }) => <g transform="scale(-1 1)">{children}</g>
const Brilho = ({ x, y, r, o }: { x: number; y: number; r: number; o: number }) => <circle cx={x} cy={y} r={r} fill="url(#d3k-brilho)" opacity={o} />

// Olho amendoado em brasa, com pálpebra pesada por cima. lado: -1 esquerdo, 1 direito.
function Olho({ x, y, w, lado, f, cor, miolo = '#FFE9A8' }: { x: number; y: number; w: number; lado: number; f: number; cor: string; miolo?: string }) {
  const h = w * (0.3 + f * 0.16)
  return (
    <g transform={`translate(${x} ${y}) scale(${lado} 1) rotate(-17)`}>
      <circle r={w * (1.1 + f * 0.9)} fill="url(#d3k-brilho)" opacity={0.35 + f * 0.6} />
      <path d={`M ${-w * 0.6} ${h * 0.35} C ${-w * 0.2} ${-h} ${w * 0.35} ${-h * 1.1} ${w * 0.8} ${-h * 0.5} C ${w * 0.4} ${h * 0.7} ${-w * 0.1} ${h} ${-w * 0.6} ${h * 0.35} Z`} fill={cor} stroke={K} strokeWidth={2} />
      <path d={`M ${-w * 0.3} ${h * 0.2} C 0 ${-h * 0.5} ${w * 0.3} ${-h * 0.6} ${w * 0.5} ${-h * 0.35} C ${w * 0.25} ${h * 0.3} 0 ${h * 0.5} ${-w * 0.3} ${h * 0.2} Z`} fill={miolo} opacity={0.55 + f * 0.45} />
      <path d={pincel([[-w * 0.75, h * 0.1], [-w * 0.1, -h * 0.95], [w * 0.95, -h * 0.8]], 5)} fill={K} />
    </g>
  )
}

// ---------- braços: ombro, cotovelo e mão resolvidos pela posição da mão ----------
function braco(o: Pt, m: Pt, l1: number, l2: number, dir: number) {
  const dx = m[0] - o[0], dy = m[1] - o[1]
  const d = Math.min(l1 + l2 - 0.5, Math.max(Math.abs(l1 - l2) + 1, Math.hypot(dx, dy)))
  const base = Math.atan2(dy, dx), ang = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))
  const c: Pt = [o[0] + Math.cos(base + dir * ang) * l1, o[1] + Math.sin(base + dir * ang) * l1]
  const fim: Pt = [o[0] + Math.cos(base) * d, o[1] + Math.sin(base) * d]
  const g = (a: Pt, b: Pt) => (Math.atan2(-(b[0] - a[0]), b[1] - a[1]) * 180) / Math.PI
  return { c, fim, a1: g(o, c), a2: g(c, fim) }
}

const membro = (l: number, a: number, b: number) => `M ${-a} -10 C ${-a * 1.4} ${l * 0.3} ${-b * 1.25} ${l * 0.68} ${-b} ${l + 8} L ${b} ${l + 8} C ${b * 1.2} ${l * 0.68} ${a * 1.35} ${l * 0.36} ${a} -10 Z`
const membroSombra = (l: number, a: number) => `M ${a * 0.35} -14 C ${a * 0.7} ${l * 0.3} ${a * 0.05} ${l * 0.7} ${a * 0.25} ${l + 14} L ${a * 2} ${l + 14} L ${a * 2} -14 Z`
const membroLuz = (l: number, a: number) => `M ${-a * 0.75} ${l * 0.08} C ${-a * 1.1} ${l * 0.3} ${-a * 0.85} ${l * 0.55} ${-a * 0.6} ${l * 0.72} C ${-a * 0.62} ${l * 0.45} ${-a * 0.55} ${l * 0.25} ${-a * 0.75} ${l * 0.08} Z`

function Punho({ id, tom, k = 1 }: { id: string; tom: Tom; k?: number }) {
  return (
    <g transform={`scale(${k})`}>
      <Forma id={id} tom={tom} esp={5} d="M -30 -24 C -42 -6 -40 20 -28 32 C -10 40 14 40 28 30 C 40 18 40 -8 30 -24 C 12 -32 -12 -32 -30 -24 Z" s="M -40 14 C -10 24 20 18 44 0 L 44 46 L -40 46 Z" l="M -28 -18 C -10 -28 10 -28 24 -20 C 8 -18 -10 -16 -26 -6 Z" />
      <Traco p={[[-34, -6], [-6, -4], [30, -10]]} w={4} />
      <Traco p={[[-36, 8], [-6, 11], [33, 3]]} w={4} />
      <Traco p={[[-31, 21], [-6, 25], [31, 16]]} w={4} />
    </g>
  )
}

function Garra({ id, tom, abre }: { id: string; tom: Tom; abre: number }) {
  return (
    <g transform={`scale(${1 + abre * 0.18} 1)`}>
      <Forma id={id} tom={tom} esp={5} d="M -26 -8 C -38 14 -36 32 -42 56 L -50 88 C -30 78 -22 60 -18 44 L -14 100 C 1 82 5 62 3 44 L 17 94 C 28 74 26 54 21 38 L 47 64 C 48 40 40 10 26 -10 Z" s="M 6 -10 C 14 20 2 40 6 100 L 60 100 L 60 -10 Z" l="M -24 0 C -32 20 -32 36 -37 56 C -26 40 -20 20 -14 4 Z" />
    </g>
  )
}

const Elo = ({ x, y, a, de, k = 1, o = 1 }: { x: number; y: number; a: number; de: boolean; k?: number; o?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`} fill="none" opacity={o}>
    <ellipse rx={29} ry={de ? 6 : 17} stroke={K} strokeWidth={17} />
    <ellipse rx={29} ry={de ? 6 : 17} stroke="#7C828E" strokeWidth={8} />
    <path d={de ? 'M -22 -5 L 20 -5' : 'M -22 -13 C -10 -18 10 -18 22 -13'} stroke="#D5DAE2" strokeWidth={3.5} />
  </g>
)

// ---------- cores ----------
const ACO: Tom = { b: '#4C515E', s: '#2A2D38', l: '#8A93A3' }
const PELE_A: Tom = { b: '#8F1F2D', s: '#55101D', l: '#C9423F' }
const MEMBRANA: Tom = { b: '#701829', s: '#450C1B', l: '#A32B37' }
const OSSO: Tom = { b: '#3B1722', s: '#220B14', l: '#6B3140' }
const ROXO: Tom = { b: '#54305A', s: '#321A38', l: '#82558A' }
const CASCO: Tom = { b: '#641A27', s: '#3B0D17', l: '#9B3640' }
const OURO: Tom = { b: '#D3A23A', s: '#8D6219', l: '#F9E08C' }
const PRATA: Tom = { b: '#D5DAE5', s: '#9BA3B7', l: '#FFFFFF' }
const PANO: Tom = { b: '#C6C8D6', s: '#9092A8', l: '#EDEFF6' }
const CHUMBO: Tom = { b: '#41465E', s: '#25283A', l: '#727A99' }
const CARNE: Tom = { b: '#B3202E', s: '#6C0F1C', l: '#EE4F49' }
const CHIFRE: Tom = { b: '#30303F', s: '#1A1A25', l: '#626580' }
const MANTO: Tom = { b: '#5B1725', s: '#360B15', l: '#872B38' }

type Estado = { T: number; preso: number; livre: number; golpe: number; rancor: number; brasa: string }

// ---------- AATROX: lento, pesado, asas que abrem e fecham ----------
function AsaAatrox({ id, brasa, f }: { id: string; brasa: string; f: number }) {
  return (
    <g>
      <Forma id={`${id}m`} tom={MEMBRANA} esp={7}
        d="M -70 -430 L -225 -680 C -330 -690 -405 -600 -425 -440 C -438 -330 -425 -220 -398 -105 C -386 -185 -360 -230 -325 -262 C -322 -190 -302 -130 -270 -78 C -262 -160 -236 -210 -200 -242 C -184 -195 -165 -170 -140 -148 C -130 -250 -110 -330 -70 -400 Z"
        s="M -60 -430 L -210 -650 C -215 -520 -190 -400 -200 -240 L -130 -120 L -40 -300 Z M -300 -640 C -330 -500 -330 -380 -325 -255 L -270 -60 C -290 -260 -290 -440 -240 -640 Z"
        l="M -300 -672 C -380 -620 -415 -520 -415 -420 C -390 -520 -350 -600 -290 -650 Z">
        <Traco cor={brasa} w={6} o={0.35 + f * 0.6} p={[[-240, -600], [-330, -500], [-362, -380], [-392, -300]]} />
        <Traco cor={brasa} w={5} o={0.35 + f * 0.6} p={[[-335, -490], [-385, -470], [-420, -420]]} />
        <Traco cor={brasa} w={5} o={0.35 + f * 0.6} p={[[-225, -570], [-262, -430], [-255, -320], [-285, -220]]} />
        <Traco cor={brasa} w={5} o={0.35 + f * 0.6} p={[[-180, -540], [-190, -420], [-160, -330], [-165, -230]]} />
      </Forma>
      <Traco w={13} p={[[-235, -640], [-345, -520], [-395, -330], [-398, -115]]} />
      <Traco w={12} p={[[-228, -640], [-290, -470], [-295, -280], [-270, -88]]} />
      <Traco w={11} p={[[-205, -610], [-215, -450], [-180, -300], [-142, -155]]} />
      <Forma id={`${id}o`} tom={OSSO} esp={7}
        d="M -58 -445 C -98 -530 -120 -620 -180 -662 C -240 -702 -300 -728 -372 -768 C -335 -698 -292 -655 -238 -622 C -190 -588 -150 -500 -92 -405 Z"
        s="M -80 -400 C -150 -500 -190 -585 -240 -625 C -290 -655 -330 -700 -372 -768 C -300 -690 -220 -660 -180 -620 C -140 -570 -110 -490 -60 -430 Z"
        l="M -84 -490 C -112 -570 -140 -628 -190 -656 C -230 -680 -270 -698 -310 -720 C -250 -700 -200 -680 -165 -640 C -130 -600 -106 -550 -84 -490 Z" />
    </g>
  )
}

function CabecaAatrox({ T, rancor, brasa, f }: { T: number; rancor: number; brasa: string; f: number }) {
  const v = -rancor * 11
  return (
    <g>
      <Forma id="apescoco" tom={PELE_A} d="M -46 24 C -46 50 -62 62 -84 78 L 84 78 C 62 62 46 50 46 24 Z" s="M -60 20 L 60 20 L 50 52 C 20 78 -20 78 -46 50 Z" />
      <g transform={`rotate(${-rancor * 9 + Math.sin(T * 1.3) * 1.5} 0 50)`}>
        {[1, -1].map((m) => (
          <g key={m} transform={`scale(${m * (1 + m * rancor * 0.06)} 1)`}>
            <Forma id={`achifre${m}`} tom={ACO}
              d="M -16 -72 C -46 -78 -64 -100 -59 -132 C -55 -160 -45 -180 -39 -206 C -74 -176 -102 -142 -97 -102 L -130 -86 C -110 -62 -80 -42 -48 -34 Z"
              s="M -18 -66 C -52 -70 -74 -92 -70 -130 C -66 -160 -50 -180 -39 -206 L -20 -190 L -10 -60 Z"
              l="M -92 -104 C -96 -136 -78 -164 -54 -186 C -74 -158 -84 -132 -80 -104 C -86 -96 -104 -90 -118 -82 Z">
              <Traco w={3.5} p={[[-92, -124], [-78, -120], [-62, -124]]} />
              <Traco w={3.5} p={[[-88, -144], [-74, -139], [-58, -143]]} />
            </Forma>
            <Forma id={`aaba${m}`} tom={ACO} d="M -42 -30 L -104 -10 L -68 18 L -86 66 L -36 40 Z" s="M -40 8 L -70 16 L -86 66 L -30 50 Z" l="M -48 -24 L -92 -10 L -62 -4 Z" />
          </g>
        ))}
        <Forma id="arosto" tom={{ b: '#4C2036', s: '#2A0F1E', l: '#7B3B50' }}
          d="M -42 -20 C -46 18 -36 44 -20 60 L 0 74 L 20 60 C 36 44 46 18 42 -20 Z"
          s="M -44 -20 L 44 -20 L 44 6 C 22 14 12 22 10 74 L 40 74 L 50 0 L 44 -20 Z" l="M -30 26 C -28 42 -20 52 -12 56 C -16 44 -20 34 -30 26 Z" />
        <g transform={`translate(${v} 0)`}>
          <Olho x={-19} y={11} w={17} lado={-1} f={f} cor={brasa} />
          <Olho x={19} y={11} w={17} lado={1} f={f} cor={brasa} />
          <Traco w={5} p={[[-15, 49], [-5, 45], [0, 47], [6, 45], [16, 50]]} />
          <Traco w={3} p={[[-8, 58], [0, 60], [8, 58]]} />
          <Traco w={4} p={[[-34, 22], [-26, 34], [-24, 46]]} />
          <Traco w={4} p={[[34, 22], [26, 34], [24, 46]]} />
        </g>
        <Forma id="aelmo" tom={ACO}
          d={`M -54 -10 C -62 -58 -36 -90 0 -96 C 36 -90 62 -58 54 -10 L ${32 + v} -9 L ${9 + v} 0 L ${v} 32 L ${-9 + v} 0 L ${-32 + v} -9 Z`}
          s="M 6 -100 C 20 -70 14 -30 4 40 L 70 10 L 70 -100 Z" l="M -44 -30 C -46 -60 -26 -80 -6 -86 C -22 -66 -30 -48 -30 -24 Z">
          <Traco w={5} p={[[v, -92], [v - 3, -50], [v, 6]]} />
          <Traco w={4} p={[[-46, -34], [-24, -30], [v - 6, -14]]} />
          <Traco w={4} p={[[46, -34], [24, -30], [v + 6, -14]]} />
        </Forma>
      </g>
    </g>
  )
}

function EspadaAatrox({ brasa, pulso }: { brasa: string; pulso: number }) {
  return (
    <g>
      <Forma id="acabo" tom={MANTO} d="M -12 -132 L 12 -132 L 14 60 L -14 60 Z" s="M 2 -140 L 20 -140 L 20 70 L 2 70 Z">
        {[-110, -84, -58, -32, 34].map((y) => <Traco key={y} w={5} p={[[-14, y], [0, y + 6], [14, y + 14]]} />)}
      </Forma>
      <Forma id="apomo" tom={ACO} d="M 0 -196 L 22 -152 L 12 -124 L -12 -124 L -22 -152 Z" s="M 0 -196 L 22 -152 L 12 -124 L 0 -124 Z" l="M -4 -180 L -16 -152 L -8 -146 Z" />
      <Forma id="alamina" tom={ACO} esp={7}
        d="M -56 90 L -72 300 L -104 372 L -80 440 L -52 566 L -15 476 L 15 476 L 52 566 L 80 440 L 104 372 L 72 300 L 56 90 Z"
        s="M 34 80 L 44 300 L 40 480 L 52 566 L 120 372 L 60 80 Z" l="M -52 100 L -66 300 L -96 372 L -76 430 L -78 372 L -52 304 L -42 100 Z">
        <path d="M -30 80 C -42 200 -26 310 -32 480 L 32 480 C 26 310 42 200 30 80 Z" fill={CARNE.s} stroke={K} strokeWidth={5} />
        <path d="M -20 80 C -30 190 -16 290 -18 420 L 10 450 C 6 300 22 200 16 80 Z" fill={CARNE.b} />
        <Traco cor={brasa} w={9} o={0.6 + pulso * 0.4} p={[[0, 110], [-12, 200], [10, 280], [-6, 360], [2, 460]]} />
        <Traco cor="#FFD98A" w={4} o={0.5 + pulso * 0.5} p={[[0, 120], [-11, 200], [9, 280], [-6, 350]]} />
        <Traco cor={brasa} w={5} p={[[-10, 200], [-28, 230], [-24, 262]]} />
        <Traco cor={brasa} w={5} p={[[8, 280], [26, 300], [22, 340]]} />
      </Forma>
      <Forma id="aguarda" tom={ACO} esp={7}
        d="M 0 42 C 42 46 84 24 108 -18 C 114 38 94 80 64 98 L 100 112 L 60 134 L 34 120 L 0 168 L -34 120 L -60 134 L -100 112 L -64 98 C -94 80 -114 38 -108 -18 C -84 24 -42 46 0 42 Z"
        s="M 0 100 C 50 96 96 60 108 -18 L 130 140 L 0 180 Z" l="M -102 6 C -84 44 -48 58 -10 56 C -48 72 -88 56 -102 6 Z">
        <path d="M 0 66 C 20 80 22 110 0 146 C -22 110 -20 80 0 66 Z" fill={brasa} stroke={K} strokeWidth={5} />
        <path d="M 0 80 C 9 92 10 108 0 126 C -10 108 -9 92 0 80 Z" fill="#FFE09A" />
      </Forma>
      <Brilho x={0} y={110} r={80} o={0.3 + pulso * 0.4} />
    </g>
  )
}

function Aatrox({ T, preso, livre, golpe, rancor, brasa }: Estado) {
  const respira = Math.sin(T * 1.7), f = 0.4 + 0.1 * respira + rancor * 0.5
  const pulso = 0.5 + 0.5 * Math.sin(T * 3)
  const asa = 0.92 - preso * 0.36 + golpe * 0.1 + livre * 0.06, giro = respira * 2 - preso * 9 + golpe * 5
  const treme = Math.sin(T * 39) * preso * 2.5
  const maoE: Pt = [-178 - rancor * 32 + preso * 14, -412 + respira * 3 - rancor * 46 - golpe * 50]
  const maoD: Pt = [mix(228, 262, livre) - preso * 50, mix(-272, -330, livre) + respira * 4 - golpe * 30]
  const E = braco([-168, -474], maoE, 118, 112, 1), D = braco([168, -474], maoD, 118, 112, -1)
  const espada = 3 + rancor * 17 + golpe * 12 - preso * 4
  const seg = (id: string, B: typeof E, o: Pt) => (
    <g>
      <g transform={`translate(${o[0]} ${o[1]}) rotate(${B.a1})`}><Forma id={`${id}1`} tom={PELE_A} d={membro(118, 38, 29)} s={membroSombra(118, 38)} l={membroLuz(118, 38)}><Traco w={5} p={[[-28, 78], [-6, 92], [22, 84]]} /></Forma></g>
      <g transform={`translate(${B.c[0]} ${B.c[1]}) rotate(${B.a2})`}>
        <Forma id={`${id}2`} tom={ACO} d="M -32 -6 L -58 -46 L -46 14 C -54 50 -42 86 -30 118 L 30 118 C 42 86 50 50 42 6 L 26 -14 Z" s="M 10 -20 C 20 30 4 70 10 124 L 60 124 L 60 -20 Z" l="M -42 14 C -46 44 -38 76 -28 102 C -30 66 -28 40 -24 10 Z">
          <Traco w={5} p={[[-46, 36], [0, 52], [46, 32]]} /><Traco w={5} p={[[-42, 74], [0, 88], [42, 70]]} />
        </Forma>
      </g>
    </g>
  )
  return (
    <g transform={`translate(${treme} 0)`}>
      <g transform={`translate(-60 -440) rotate(${giro}) scale(${asa} 1) translate(60 440)`}><AsaAatrox id="aae" brasa={brasa} f={f} /></g>
      <Espelho><g transform={`translate(-60 -440) rotate(${giro}) scale(${asa} 1) translate(60 440)`}><AsaAatrox id="aad" brasa={brasa} f={f} /></g></Espelho>
      <Forma id="apelve" tom={{ b: PELE_A.s, s: '#360812', l: PELE_A.b }} d="M -108 -210 L 108 -210 L 96 130 L -96 130 Z" s="M -26 -120 L 26 -120 L 40 140 L -40 140 Z" />
      {[1, -1].map((m) => (
        <g key={m} transform={`scale(${m} 1)`}>
          <Forma id={`acoxa${m}`} tom={ACO} d="M -100 -190 C -146 -160 -172 -70 -164 30 L -186 60 L -158 78 L -156 140 L -38 140 C -34 60 -26 -20 -34 -84 L -60 -140 Z" s="M -70 -170 C -76 -80 -96 20 -84 150 L -20 150 L -20 -120 Z" l="M -112 -166 C -144 -130 -158 -60 -154 14 C -140 -50 -128 -110 -104 -152 Z">
            <Traco w={6} p={[[-150, -70], [-100, -44], [-34, -66]]} /><Traco w={6} p={[[-160, 10], [-104, 36], [-34, 8]]} />
          </Forma>
        </g>
      ))}
      <g transform={`translate(0 -300) scale(${1 + respira * 0.008} ${1 + respira * 0.012}) translate(0 300)`}>
        <Forma id="atronco" tom={PELE_A} esp={7}
          d="M -60 -532 C -110 -524 -168 -510 -186 -470 C -192 -420 -166 -382 -142 -340 C -120 -300 -106 -260 -99 -216 C -104 -194 -112 -178 -112 -164 L 0 -92 L 112 -164 C 112 -178 104 -194 99 -216 C 106 -260 120 -300 142 -340 C 166 -382 192 -420 186 -470 C 168 -510 110 -524 60 -532 Z"
          s="M 78 -540 C 100 -470 86 -430 64 -396 C 76 -330 44 -280 58 -220 L 40 -100 L 210 -120 L 210 -540 Z M -168 -412 C -112 -372 -44 -368 0 -392 C 44 -368 112 -372 168 -412 L 150 -372 C 100 -332 40 -342 0 -364 C -40 -342 -100 -332 -150 -372 Z"
          l="M -170 -466 C -126 -502 -74 -506 -34 -488 C -66 -474 -124 -466 -162 -430 Z M -124 -338 C -108 -330 -92 -318 -84 -300 C -92 -280 -94 -262 -94 -246 C -100 -280 -112 -310 -124 -338 Z">
          {[-334, -288, -242].map((y, i) => [1, -1].map((m) => <path key={`${y}${m}`} transform={`scale(${m} 1)`} d={`M -7 ${y} C -30 ${y - 7} -54 ${y + 2} ${-60 + i * 5} ${y + 16} C -48 ${y + 34} -24 ${y + 37} -7 ${y + 31} Z`} fill={m > 0 ? PELE_A.l : PELE_A.b} opacity={m > 0 ? 0.6 : 0.8} />))}
          {[1, -1].map((m) => (
            <g key={m} transform={`scale(${m} 1)`}>
              <Traco w={9} p={[[-172, -418], [-122, -382], [-60, -376], [-4, -398]]} />
              <Traco w={5} p={[[-150, -462], [-100, -446], [-46, -452]]} />
              <Traco w={6} p={[[-66, -318], [-36, -300], [-5, -304]]} /><Traco w={6} p={[[-60, -272], [-34, -254], [-5, -258]]} /><Traco w={6} p={[[-54, -226], [-30, -208], [-5, -212]]} />
              <Traco w={7} p={[[-128, -340], [-88, -300], [-72, -240], [-80, -190]]} />
              <Traco w={6} p={[[-110, -170], [-60, -146], [-6, -104]]} />
              <Traco cor={brasa} w={7} o={0.6 + f * 0.4} p={[[-14, -456], [-52, -464], [-84, -484], [-122, -480]]} />
              <Traco cor={brasa} w={5} o={0.6 + f * 0.4} p={[[-14, -426], [-46, -418], [-76, -428]]} />
            </g>
          ))}
          <Traco w={7} p={[[0, -380], [3, -300], [0, -170]]} />
          <Brilho x={0} y={-440} r={135} o={0.45 + f * 0.5} />
        </Forma>
        <path d="M 0 -514 C 8 -488 30 -470 25 -448 C 16 -430 20 -404 3 -352 C -10 -400 -14 -424 -24 -448 C -30 -470 -8 -486 0 -514 Z" fill={brasa} stroke={K} strokeWidth={4} />
        <path d="M 0 -490 C 5 -474 16 -462 13 -448 C 7 -432 9 -414 2 -384 C -6 -414 -8 -430 -13 -448 C -16 -462 -4 -472 0 -490 Z" fill="#FFE6A0" opacity={0.75 + pulso * 0.25} />
      </g>
      {seg('abd', D, [168, -474])}
      <g transform={`translate(${D.fim[0]} ${D.fim[1]}) rotate(${D.a2 * 0.6 - 12})`}><Garra id="agarra" tom={ACO} abre={livre} /></g>
      <g transform={`translate(${E.fim[0]} ${E.fim[1]}) rotate(${espada})`}><EspadaAatrox brasa={brasa} pulso={pulso} /></g>
      {seg('abe', E, [-168, -474])}
      <g transform={`translate(${E.fim[0]} ${E.fim[1]}) rotate(${espada})`}><Punho id="apunho" tom={ACO} k={1.05} /></g>
      {[1, -1].map((m) => (
        <g key={m} transform={`scale(${m} 1) rotate(${respira * 1.2} -140 -480)`}>
          <Forma id={`aombro${m}`} tom={ACO} esp={7} d="M -92 -522 C -130 -556 -176 -574 -208 -622 C -204 -584 -216 -560 -254 -538 C -240 -512 -262 -480 -276 -436 C -238 -440 -210 -426 -184 -398 C -176 -440 -140 -470 -92 -522 Z" s="M -100 -520 C -150 -500 -190 -470 -200 -420 L -276 -436 L -180 -380 L -80 -500 Z" l="M -204 -604 C -200 -572 -212 -552 -240 -536 C -200 -530 -160 -538 -130 -540 C -160 -556 -190 -574 -204 -604 Z">
            <Traco w={6} p={[[-246, -528], [-190, -512], [-116, -520]]} /><Traco w={6} p={[[-264, -456], [-214, -462], [-160, -484]]} />
          </Forma>
        </g>
      ))}
      <g transform={`translate(${-rancor * 12} ${-592 + respira * 3 + preso * 12})`}><CabecaAatrox T={T} rancor={rancor} brasa={brasa} f={f} /></g>
    </g>
  )
}

// ---------- XOLAANI: esguia, ondula, lâminas penduradas em correntes ----------
function LaminaXolaani({ id }: { id: string }) {
  return (
    <g>
      <Elo x={0} y={20} a={90} de={false} k={0.55} /><Elo x={0} y={46} a={90} de k={0.55} />
      <g transform="translate(0 66) rotate(-35) scale(0.9)">
        <Forma id={id} tom={CASCO} d="M -14 -6 L 14 -10 L 36 28 L 22 42 L 44 68 L 14 80 C -20 122 -80 132 -122 110 C -162 88 -172 40 -142 -14 C -140 30 -126 58 -96 68 C -60 76 -30 58 -20 36 L -38 22 Z" s="M 40 60 C -10 110 -80 118 -130 90 C -155 70 -162 40 -152 0 L -190 60 L -120 150 L 30 130 Z" l="M -140 10 C -134 40 -120 62 -94 70 C -60 78 -34 62 -20 44 C -34 80 -80 94 -110 78 C -134 62 -142 38 -140 10 Z">
          <Traco cor={OURO.l} w={5} p={[[8, 0], [2, 34], [-14, 70], [-52, 98]]} />
          <Traco cor={OURO.b} w={4} p={[[-52, 98], [-90, 92], [-128, 72]]} />
          <Traco cor={OURO.b} w={4} p={[[2, 34], [20, 50], [32, 64]]} />
        </Forma>
      </g>
    </g>
  )
}

function Xolaani({ T, preso, livre, golpe, rancor }: Estado) {
  const onda = Math.sin(T * 2.1), onda2 = Math.sin(T * 2.1 - 0.8), v = -rancor * 7
  const f = 0.45 + rancor * 0.55
  const maoE: Pt = [-122 - rancor * 4 + preso * 16 + onda2 * 5, -262 - rancor * 78 - golpe * 60]
  const maoD: Pt = [120 - preso * 16 + onda2 * 5, -256 - rancor * 24 - golpe * 34]
  const E = braco([-90, -428], maoE, 92, 88, 1), D = braco([90, -428], maoD, 92, 88, -1)
  const seg = (id: string, B: typeof E, o: Pt) => (
    <g>
      <g transform={`translate(${o[0]} ${o[1]}) rotate(${B.a1})`}><Forma id={`${id}1`} tom={ROXO} esp={5} d={membro(92, 20, 15)} s={membroSombra(92, 20)} l={membroLuz(92, 20)} /></g>
      <g transform={`translate(${B.c[0]} ${B.c[1]}) rotate(${B.a2})`}>
        <Forma id={`${id}2`} tom={CASCO} esp={5} d="M -17 -6 L -34 -26 L -24 14 L -34 34 L -20 46 L -28 66 L -15 92 L 15 92 L 26 62 L 18 46 L 28 26 L 18 -8 Z" s="M 4 -10 L 8 96 L 40 96 L 40 -10 Z" l="M -18 12 L -24 34 L -12 44 L -10 14 Z">
          <Traco cor={OURO.b} w={5} p={[[-28, 30], [0, 40], [26, 26]]} /><Traco cor={OURO.b} w={5} p={[[-24, 62], [0, 72], [24, 60]]} />
        </Forma>
      </g>
      <g transform={`translate(${B.fim[0]} ${B.fim[1]})`}><Punho id={`${id}3`} tom={ROXO} k={0.6} /></g>
    </g>
  )
  return (
    <g transform={`translate(${onda * 7 * (1 - preso) + Math.sin(T * 43 + 1) * preso * 2.5} 0)`}>
      <g transform={`translate(${D.fim[0]} ${D.fim[1]}) rotate(${-onda * 8 - 6 - golpe * 34 - rancor * 6})`}><Espelho><LaminaXolaani id="xlam2" /></Espelho></g>
      {seg('xbd', D, [90, -428])}
      <g transform={`translate(0 -270) skewX(${-onda2 * 2.5 + golpe * 5}) translate(0 270)`}>
        <Forma id="xsaia" tom={PANO} d="M -58 -272 C -108 -200 -124 -60 -140 130 L 140 130 C 124 -60 108 -200 58 -272 Z" s="M 34 -240 C 50 -100 60 0 56 140 L 160 140 L 60 -272 Z M -70 -170 C -66 -60 -80 40 -84 140 L -56 140 C -50 40 -50 -60 -50 -170 Z" l="M -100 -120 C -110 -40 -118 40 -124 130 L -104 130 C -102 40 -98 -40 -92 -120 Z">
          <Traco w={5} p={[[-78, -120], [-86, -10], [-96, 120]]} /><Traco w={5} p={[[80, -120], [90, -10], [98, 120]]} />
        </Forma>
        <Forma id="xperna" tom={ROXO} d="M -50 -200 L 50 -200 L 62 130 L 14 130 L 0 -20 L -14 130 L -62 130 Z" s="M 20 -200 L 60 -200 L 70 130 L 36 130 Z M -20 -200 L 6 -200 L -4 130 L -26 130 Z" />
        <Forma id="xpainel" tom={OURO} d="M -34 -246 L 34 -246 L 42 -70 L 0 -34 L -42 -70 Z" s="M 8 -250 L 14 -30 L 60 -30 L 50 -250 Z" l="M -26 -230 L -32 -80 L -18 -66 L -14 -230 Z">
          <Traco w={5} p={[[-14, -226], [-18, -140], [-16, -66]]} /><Traco w={5} p={[[14, -226], [18, -140], [16, -66]]} />
        </Forma>
        {[1, -1].map((m) => (
          <g key={m} transform={`scale(${m} 1)`}>
            <Forma id={`xquadril${m}`} tom={OURO} d="M -52 -288 C -92 -254 -114 -204 -116 -150 C -120 -90 -112 -40 -94 16 C -96 -60 -84 -120 -50 -168 L -14 -214 L -22 -262 Z" s="M -30 -250 C -70 -210 -96 -150 -100 -90 L -94 16 L -40 -160 L 0 -210 Z" l="M -58 -274 C -90 -244 -106 -200 -108 -156 C -94 -200 -76 -236 -48 -262 Z">
              <Traco w={7} p={[[-84, -226], [-52, -222], [-22, -240]]} /><Traco w={7} p={[[-98, -196], [-62, -192], [-18, -222]]} /><Traco w={7} p={[[-108, -160], [-74, -160], [-34, -192]]} />
            </Forma>
          </g>
        ))}
      </g>
      <g transform={`rotate(${onda * 1.6 - rancor * 3} 0 -270)`}>
        <Forma id="xtronco" tom={ROXO} d="M -26 -474 C -58 -464 -94 -458 -102 -430 C -94 -390 -72 -360 -62 -330 C -53 -302 -50 -285 -54 -262 L 54 -262 C 50 -285 53 -302 62 -330 C 72 -360 94 -390 102 -430 C 94 -458 58 -464 26 -474 Z" s="M 30 -480 C 50 -440 30 -400 40 -340 L 30 -250 L 120 -260 L 120 -480 Z" l="M -92 -434 C -74 -450 -50 -454 -28 -456 C -46 -442 -66 -432 -84 -414 Z">
          <Traco w={5} p={[[-70, -446], [-38, -436], [-6, -426]]} /><Traco w={5} p={[[70, -446], [38, -436], [6, -426]]} />
        </Forma>
        <Forma id="xcorpete" tom={CASCO} d="M -90 -424 L -54 -404 L -22 -430 L 0 -390 L 22 -430 L 54 -404 L 90 -424 C 82 -380 66 -352 59 -322 L 54 -272 L 0 -232 L -54 -272 L -59 -322 C -66 -352 -82 -380 -90 -424 Z" s="M 20 -430 C 44 -380 24 -330 30 -240 L 100 -260 L 100 -430 Z" l="M -80 -410 L -54 -394 L -40 -404 C -50 -380 -56 -356 -52 -330 C -60 -360 -72 -384 -80 -410 Z">
          <Traco cor={OURO.b} w={5} p={[[-72, -404], [-46, -372], [-30, -330], [-4, -300]]} /><Traco cor={OURO.b} w={5} p={[[72, -404], [46, -372], [30, -330], [4, -300]]} />
          <Traco cor={OURO.l} w={5} p={[[0, -384], [-4, -340], [3, -290], [0, -244]]} />
          <Traco w={5} p={[[-56, -318], [-30, -296], [0, -286], [30, -296], [56, -318]]} />
        </Forma>
        <Forma id="xespinhos" tom={CASCO} d="M -44 -452 L -66 -506 L -80 -474 L -112 -596 L -112 -482 L -160 -556 L -144 -458 L -186 -464 C -166 -424 -134 -402 -92 -398 C -72 -412 -56 -430 -44 -452 Z" s="M -60 -440 C -90 -430 -130 -440 -186 -464 L -140 -390 L -80 -390 Z" l="M -110 -580 L -108 -480 L -96 -470 Z M -154 -540 L -138 -458 L -126 -456 Z">
          <Traco cor={OURO.b} w={6} p={[[-168, -450], [-128, -432], [-88, -430], [-56, -448]]} />
        </Forma>
        <g transform={`translate(${v} ${-540 + onda2 * 2}) rotate(${onda2 * 3 - rancor * 10 + preso * 7} 0 50)`}>
          <Forma id="xpescoco" tom={ROXO} esp={5} d="M -14 26 L -22 78 L 22 78 L 14 26 Z" s="M -20 26 L 20 26 L 24 80 L 4 80 L -10 54 Z" />
          <Forma id="xnuca" tom={PRATA} esp={5} d={`M 0 -74 C -52 -76 -66 -30 -60 10 L ${-72 + onda * 5} 38 L -48 28 L ${-46 + onda * 5} 54 L -26 24 L 28 24 L ${46 + onda * 5} 50 L 48 26 L ${68 + onda * 5} 32 C 66 -30 54 -76 0 -74 Z`} s="M -40 -10 L 60 -30 L 80 60 L -40 60 Z" />
          <Forma id="xrosto" tom={ROXO} esp={5} d="M -34 -22 C -38 10 -28 32 -12 46 L 0 53 L 13 46 C 28 32 37 10 34 -22 Z" s="M -40 -24 L 40 -24 L 40 0 C 20 4 12 20 10 54 L 44 50 Z M -40 -20 L -30 0 L -10 4 L -40 6 Z" l="M -26 24 C -22 34 -16 40 -8 44 C -12 34 -18 28 -26 24 Z" />
          <g transform={`translate(${v} 0)`}>
            <Olho x={-15} y={13} w={13} lado={-1} f={f} cor="#F4B52E" miolo="#FFF6C9" /><Olho x={15} y={13} w={13} lado={1} f={f} cor="#F4B52E" miolo="#FFF6C9" />
            <Traco w={5} p={[[-9, 37], [0, 38], [12, 33]]} /><Traco w={2.5} p={[[-2, 28], [1, 30], [4, 28]]} />
            <Traco cor={OURO.b} w={3} p={[[-18, 20], [-20, 30], [-16, 40]]} /><Traco cor={OURO.b} w={3} p={[[18, 20], [21, 28], [18, 36]]} />
          </g>
          {[1, -1].map((m) => (
            <g key={m} transform={`scale(${m} 1)`}>
              <Forma id={`xchifre${m}`} tom={CASCO} esp={5} d="M -34 -36 C -70 -50 -80 -84 -62 -126 C -60 -96 -46 -78 -18 -64 Z" s="M -30 -40 C -54 -58 -64 -84 -62 -126 L -20 -70 Z" l="M -66 -100 C -72 -78 -64 -60 -48 -48 C -58 -64 -64 -80 -66 -100 Z"><Traco cor={OURO.l} w={5} p={[[-62, -118], [-60, -92], [-46, -70], [-28, -58]]} /></Forma>
            </g>
          ))}
          <Forma id="xfranja" tom={PRATA} esp={5} d={`M -56 4 C -60 -52 -24 -84 8 -78 C 46 -72 62 -38 54 4 L 42 -16 L ${34 + onda * 2} 8 L 20 -16 L ${4 + onda * 2} 4 L -8 -18 L ${-24 + onda * 2} 3 L -34 -14 L ${-46 + onda * 2} 20 Z`} s="M 20 -80 C 40 -50 34 -20 30 10 L 70 10 L 70 -80 Z" l="M -44 -26 C -40 -54 -20 -68 0 -68 C -18 -54 -26 -40 -28 -22 Z">
            <Traco w={4} p={[[-6, -66], [-24, -44], [-32, -16]]} /><Traco w={4} p={[[6, -68], [2, -44], [-6, -20]]} /><Traco w={4} p={[[18, -66], [28, -44], [20, -18]]} />
          </Forma>
        </g>
      </g>
      <g transform={`translate(${E.fim[0]} ${E.fim[1]}) rotate(${onda * 9 + 4 + golpe * 30 + rancor * 14 + livre * 2})`}><LaminaXolaani id="xlam1" /></g>
      {seg('xbe', E, [-90, -428])}
    </g>
  )
}

// ---------- RHAAST: curvado, inquieto, cabeça que dá trancos, foice nas duas mãos ----------
function FoiceRhaast({ brasa, f, T }: { brasa: string; f: number; T: number }) {
  const olha = Math.sin(T * 2.7) * 4
  return (
    <g>
      <Forma id="rcabo" tom={CHIFRE} d="M -10 -210 L 10 -210 L 13 -60 L 9 90 L 13 236 L 0 276 L -13 236 L -9 90 L -13 -60 Z" s="M 2 -210 L 20 -210 L 20 280 L 2 280 Z">
        {[-150, -110, 60, 110, 150].map((y) => <Traco key={y} cor={CARNE.b} w={6} p={[[-14, y], [0, y + 7], [14, y + 4]]} />)}
      </Forma>
      <Forma id="rlamina" tom={CHUMBO} esp={7}
        d="M 14 -184 L 34 -222 L 72 -262 L 24 -270 C -36 -304 -132 -294 -192 -222 C -214 -194 -228 -164 -232 -122 C -192 -184 -132 -216 -66 -206 L -44 -178 L -26 -200 L -14 -180 Z"
        s="M 40 -240 C -30 -276 -120 -262 -180 -206 C -204 -180 -222 -152 -232 -122 L -120 -170 L 20 -170 Z"
        l="M -232 -122 C -200 -182 -134 -214 -66 -206 C -130 -228 -196 -196 -232 -122 Z">
        <path d="M 14 -262 C -40 -290 -112 -276 -160 -222 C -110 -246 -60 -246 -30 -214 L 6 -206 Z" fill={CARNE.b} stroke={K} strokeWidth={5} />
        <Traco cor={brasa} w={6} o={0.5 + f * 0.5} p={[[-150, -230], [-104, -258], [-60, -256]]} />
        <Traco cor={CARNE.l} w={5} p={[[-120, -244], [-90, -248], [-64, -240]]} />
      </Forma>
      <Brilho x={-18} y={-238} r={60} o={0.3 + f * 0.6} />
      <path d="M -50 -238 C -36 -260 -4 -262 14 -238 C -4 -218 -36 -216 -50 -238 Z" fill="#FFD27A" stroke={K} strokeWidth={5} />
      <ellipse cx={-18 + olha} cy={-238} rx={6} ry={16} fill={K} />
    </g>
  )
}

function Rhaast({ T, preso, livre, golpe, rancor, brasa }: Estado) {
  const nervo = Math.sin(T * 5.2) * 0.6 + Math.sin(T * 8.7 + 1) * 0.4, tranco = Math.pow(Math.max(0, Math.sin(T * 2.9)), 8)
  const f = 0.45 + nervo * 0.08 + rancor * 0.5, v = -rancor * 9
  const rot = -110 + nervo * 1.6 + golpe * 30 + rancor * 12 + preso * 5, r = (rot * Math.PI) / 180
  const maoE: Pt = [-126 + preso * 14 - rancor * 14, -288 - golpe * 34 - rancor * 10 + nervo * 3]
  const maoD: Pt = [maoE[0] - Math.sin(r) * 196, maoE[1] + Math.cos(r) * 196]
  const E = braco([-116, -412], maoE, 92, 86, 1), D = braco([116, -412], maoD, 84, 80, -1)
  const seg = (id: string, B: typeof E, o: Pt, l1: number, l2: number) => (
    <g>
      <g transform={`translate(${o[0]} ${o[1]}) rotate(${B.a1})`}><Forma id={`${id}1`} tom={CARNE} d={membro(l1, 30, 22)} s={membroSombra(l1, 30)} l={membroLuz(l1, 30)}><Traco w={5} p={[[-24, 30], [-4, 50], [20, 60]]} /></Forma></g>
      <g transform={`translate(${B.c[0]} ${B.c[1]}) rotate(${B.a2})`}>
        <Forma id={`${id}2`} tom={CHUMBO} d={`M -24 -8 L -44 -44 L -36 8 L -54 14 L -34 40 C -34 60 -28 76 -22 ${l2} L 22 ${l2} C 32 66 36 36 30 4 L 18 -14 Z`} s="M 6 -16 C 14 20 2 60 8 100 L 50 100 L 50 -16 Z" l="M -30 12 C -32 36 -26 58 -18 74 C -20 50 -18 30 -16 10 Z">
          <Traco w={5} p={[[-34, 34], [0, 48], [34, 30]]} /><Traco cor={brasa} w={4} p={[[-22, 58], [0, 66], [24, 56]]} />
        </Forma>
      </g>
    </g>
  )
  return (
    <g transform={`translate(${nervo * 4 * (1 - preso) + Math.sin(T * 47 + 2) * preso * 3.5} ${tranco * -5})`}>
      <Forma id="rmanto" tom={MANTO} d={`M -86 -230 C -128 -150 -150 -80 ${-176 + nervo * 5} 6 L -146 -16 L ${-140 + nervo * 5} 60 L -106 10 L -90 130 L 90 130 L 106 10 L ${140 + nervo * 5} 60 L 146 -16 L ${176 + nervo * 5} 6 C 150 -80 128 -150 86 -230 Z`} s="M 40 -230 C 60 -120 60 0 50 140 L 190 140 L 100 -230 Z M -70 -190 C -70 -80 -80 40 -80 140 L 0 140 L 0 -190 Z" l="M -100 -180 C -126 -120 -146 -60 -160 -12 C -130 -60 -112 -120 -92 -180 Z">
        <Traco w={6} p={[[-92, -170], [-112, -90], [-122, 0]]} /><Traco w={6} p={[[92, -170], [112, -90], [122, 0]]} />
      </Forma>
      {[1, -1].map((m) => (
        <g key={m} transform={`scale(${m} 1)`}>
          <Forma id={`rcoxa${m}`} tom={CHUMBO} d="M -78 -190 C -100 -120 -104 -40 -92 30 L -110 50 L -88 140 L -20 140 C -20 40 -10 -60 -8 -150 Z" s="M -46 -190 C -50 -80 -58 20 -48 140 L 0 140 L 0 -170 Z" l="M -80 -160 C -94 -100 -94 -40 -86 10 C -80 -50 -76 -110 -70 -160 Z"><Traco w={6} p={[[-98, -50], [-54, -30], [-14, -52]]} /><Traco w={6} p={[[-94, 14], [-56, 34], [-18, 10]]} /></Forma>
        </g>
      ))}
      <g transform={`rotate(${nervo * 1.1 - rancor * 4 + preso * 2} 0 -210)`}>
        <Forma id="rtronco" tom={CHUMBO} esp={7} d="M -50 -458 C -100 -454 -136 -432 -140 -396 C -130 -350 -102 -320 -90 -280 C -82 -250 -82 -225 -88 -196 L 88 -196 C 82 -225 82 -250 90 -280 C 102 -320 130 -350 140 -396 C 136 -432 100 -454 50 -458 Z" s="M 60 -460 C 80 -400 60 -330 56 -190 L 150 -190 L 150 -460 Z" l="M -126 -404 C -112 -430 -86 -440 -62 -442 C -84 -424 -98 -400 -100 -370 C -112 -380 -120 -392 -126 -404 Z">
          <path d="M 0 -462 C 46 -444 70 -406 54 -366 C 38 -334 20 -310 0 -262 C -20 -310 -38 -334 -54 -366 C -70 -406 -46 -444 0 -462 Z" fill={CARNE.b} stroke={K} strokeWidth={7} />
          <path d="M 12 -452 C 40 -436 56 -404 44 -370 C 32 -340 16 -316 0 -270 C 10 -330 24 -380 12 -452 Z" fill={CARNE.s} />
          <Brilho x={0} y={-390} r={110} o={0.45 + f * 0.5} />
          <Traco cor={brasa} w={13} p={[[0, -444], [-9, -404], [7, -360], [0, -284]]} /><Traco cor="#FFE09A" w={5} o={0.6 + f * 0.4} p={[[0, -432], [-7, -402], [5, -362], [0, -310]]} />
          {[1, -1].map((m) => (
            <g key={m} transform={`scale(${m} 1)`}>
              <Traco w={9} p={[[-66, -414], [-40, -406], [-14, -412]]} /><Traco w={9} p={[[-64, -382], [-38, -372], [-12, -380]]} /><Traco w={8} p={[[-50, -350], [-30, -340], [-10, -348]]} />
              <Traco w={6} p={[[-122, -372], [-92, -340], [-62, -330]]} /><Traco w={6} p={[[-96, -300], [-66, -278], [-20, -262]]} /><Traco w={5} p={[[-86, -258], [-56, -240], [-10, -236]]} />
            </g>
          ))}
        </Forma>
        <Forma id="rfaixa" tom={CARNE} d="M -92 -226 C -40 -212 40 -212 92 -226 L 94 -184 C 40 -168 -40 -168 -94 -184 Z" s="M -96 -196 C -40 -184 40 -184 96 -200 L 96 -160 L -96 -160 Z"><Traco w={4} p={[[-90, -206], [-30, -194], [40, -196], [92, -208]]} /></Forma>
        <g transform={`rotate(${nervo * 5 + golpe * 12} 0 -186)`}>
          <Forma id="rfranja" tom={CARNE} d="M -18 -190 L 18 -190 L 30 -60 L 12 -78 L 2 -34 L -12 -74 L -28 -54 Z" s="M 4 -190 L 40 -190 L 40 -30 L 4 -30 Z"><Traco w={4} p={[[-4, -170], [-8, -120], [-6, -80]]} /></Forma>
          <circle cx={0} cy={-194} r={17} fill={OURO.b} stroke={K} strokeWidth={6} /><path d="M -9 -200 C -4 -207 4 -207 8 -203" fill="none" stroke={OURO.l} strokeWidth={4} />
        </g>
      </g>
      <g transform={`translate(${maoE[0]} ${maoE[1]}) rotate(${rot})`}><FoiceRhaast brasa={brasa} f={f} T={T} /></g>
      {seg('rbd', D, [116, -412], 84, 80)}
      <g transform={`translate(${D.fim[0]} ${D.fim[1]}) rotate(${rot})`}><Punho id="rpunho2" tom={CHUMBO} k={0.8} /></g>
      {seg('rbe', E, [-116, -412], 92, 86)}
      <g transform={`translate(${E.fim[0]} ${E.fim[1]}) rotate(${rot})`}><Punho id="rpunho1" tom={CHUMBO} k={0.85} /></g>
      {[1, -1].map((m) => (
        <g key={m} transform={`scale(${m} 1) rotate(${nervo * 2 + livre * 2} -110 -430)`}>
          <Forma id={`rombro${m}`} tom={CHIFRE} d="M -58 -458 C -100 -480 -146 -482 -182 -516 C -174 -478 -176 -462 -206 -446 C -188 -434 -188 -414 -194 -384 C -168 -396 -146 -386 -126 -364 C -120 -402 -96 -432 -58 -458 Z" s="M -70 -454 C -110 -440 -140 -414 -146 -380 L -120 -350 L -50 -440 Z" l="M -176 -500 C -168 -474 -172 -458 -192 -446 C -160 -444 -124 -452 -96 -462 C -126 -470 -154 -478 -176 -500 Z"><Traco w={5} p={[[-196, -438], [-150, -434], [-94, -448]]} /><Traco cor={brasa} w={5} p={[[-184, -404], [-154, -412], [-122, -426]]} /></Forma>
        </g>
      ))}
      <g transform={`translate(${v * 1.6 - 4} ${-496 + preso * 10}) rotate(${nervo * 3 + tranco * 9 - rancor * 12} 0 50)`}>
        {[1, -1].map((m) => (
          <g key={m} transform={`scale(${m} 1)`}>
            <Forma id={`rchifre${m}`} tom={CHIFRE} d="M -14 -30 C -60 -22 -112 -36 -132 -82 C -142 -112 -128 -144 -94 -164 C -106 -130 -98 -106 -78 -92 C -58 -80 -34 -82 -10 -70 Z" s="M -14 -26 C -60 -34 -98 -50 -112 -90 C -120 -116 -112 -140 -94 -164 L -60 -90 L 0 -60 Z" l="M -124 -88 C -134 -112 -124 -136 -106 -152 C -118 -128 -116 -104 -104 -80 C -92 -62 -72 -52 -52 -46 C -86 -48 -112 -62 -124 -88 Z"><Traco w={4} p={[[-124, -96], [-112, -98], [-98, -108]]} /><Traco w={4} p={[[-110, -62], [-98, -72], [-86, -92]]} /><Traco w={4} p={[[-78, -40], [-70, -58], [-64, -82]]} /></Forma>
          </g>
        ))}
        <Forma id="rcranio" tom={CHUMBO} d="M -44 -36 C -52 -6 -42 20 -46 40 L -26 40 L -14 70 L 0 86 L 14 70 L 26 40 L 46 40 C 42 20 52 -6 44 -36 C 32 -76 -32 -76 -44 -36 Z" s="M 8 -80 C 20 -40 6 10 4 90 L 60 60 L 60 -80 Z M -46 -6 C -24 -12 -10 0 0 12 L 0 26 C -14 20 -30 20 -46 22 Z" l="M -36 -34 C -30 -56 -14 -62 -2 -62 C -14 -48 -20 -36 -20 -20 Z">
          <Traco w={7} p={[[v, -66], [v - 2, -20], [v, 30]]} />
          <Traco w={6} p={[[-40, 26], [-24, 32], [v - 4, 40]]} /><Traco w={6} p={[[40, 26], [24, 32], [v + 4, 40]]} />
          {[-10, 0, 10].map((x) => <Traco key={x} cor={brasa} w={4} o={0.4 + f * 0.6} p={[[x + v * 0.6, 46], [x * 0.8 + v * 0.6, 56], [x * 0.6 + v * 0.6, 66]]} />)}
        </Forma>
        <g transform={`translate(${v} 0)`}><Olho x={-19} y={6} w={18} lado={-1} f={f} cor="#FF2E2E" miolo="#FFC2A0" /><Olho x={19} y={6} w={18} lado={1} f={f} cor="#FF2E2E" miolo="#FFC2A0" /></g>
      </g>
    </g>
  )
}

// ---------- correntes que prendem os três ----------
function elos(p: Pt[]) {
  const a = amostra(p, 40), r: { x: number; y: number; a: number }[] = []
  let falta = 0
  for (let i = 1; i < a.length; i++) {
    const dx = a[i][0] - a[i - 1][0], dy = a[i][1] - a[i - 1][1]
    falta -= Math.hypot(dx, dy)
    if (falta <= 0) { r.push({ x: a[i][0], y: a[i][1], a: (Math.atan2(dy, dx) * 180) / Math.PI }); falta += 47 }
  }
  return r
}
const CORRENTES = [
  elos([[905, 1110], [975, 850], [1180, 775], [1410, 735], [1600, 790], [1770, 775], [1950, 690]]),
  elos([[1950, 1010], [1750, 895], [1410, 865], [1100, 905], [990, 1110]]),
]

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<CamposEnquadre & Record<string, any>>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const P = (t0: number, d: number, c: (t: number) => number = Easing.out(Easing.cubic)) => c(interpolate(T, [t0, t0 + d], [0, 1], lim))
  const peso = Easing.out(Easing.back(1.4))
  const cor = identidade.paleta.texto ?? '#111'
  const brasa = campos.corBrasa || '#FF5A1F'
  const a = enquadre(daArte(campos, ''), frame, quadros, { zoomAte: 1.06, focoY: 0.3 })
  const b = enquadre(daArte(campos, '2'), frame, quadros, { zoomAte: 1.3, focoY: 0.35 })
  const tl = campos.tempoLuta ?? 2.32, tg = campos.tempoGrupo ?? 3.1, ts = campos.tempoSoltos ?? 4.36, tt = campos.tempoTroca ?? 5.16, tr = campos.tempoRancor ?? 5.94
  const entra = campos.esferaEntra ? P(0, 0.3) : 1
  const chega = P(0, 0.8, Easing.out(Easing.poly(4)))
  const n1 = P(campos.tempoNome1 ?? 1.56, 0.35, peso), n2 = P(campos.tempoNome2 ?? 7.06, 0.35, peso)
  const investe = T > tl ? Math.sin(Math.min(1, (T - tl) / 0.45) * Math.PI) : 0
  const sai = P(tt - 0.1, 0.6, Easing.in(Easing.back(1.1)))
  const cai = P(tt + 0.25, 0.7, Easing.out(Easing.back(1.1)))
  const medo = P(tr + 0.1, 0.4) * Math.sin(T * 38) * 3
  const gt = P(tg + 0.1, 0.35, peso)
  const solta = P(ts, 0.35)
  const preso = P(tg + 0.5, 0.35) * (1 - solta)

  // Cada um tem o próprio tempo de reação: Rhaast primeiro, Xolaani em seguida, Aatrox por último.
  const estado = (atraso: number, dur: number): Estado => ({
    T, preso, brasa, livre: solta,
    golpe: Math.sin(P(ts + 0.04 + atraso, dur, Easing.out(Easing.quad)) * Math.PI),
    rancor: P(tr + atraso, 0.35 + dur * 0.3, Easing.out(Easing.back(1.2))),
  })
  const sobe = (t0: number, d: number) => (1 - P(t0, d, Easing.out(Easing.back(0.6)))) * 960
  const eA = estado(0.16, 0.85), eX = estado(0.08, 0.7), eR = estado(0, 0.5)
  const cresce = Math.sin(P(ts + 0.3, 0.6, Easing.inOut(Easing.quad)) * Math.PI) * 0.03
  const raiz = (x: number, k: number, e: Estado, y: number, anda: number, inclina: number) => `translate(${x - e.rancor * anda} ${1080 + y + e.preso * 14}) rotate(${-e.rancor * inclina}) scale(${k * (1 + e.rancor * 0.05 + cresce)})`

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} strokeLinejoin="miter" strokeMiterlimit={4}>
        <defs>
          <radialGradient id="d3k-brilho">
            <stop offset="0%" stopColor="#FFD27A" stopOpacity={0.85} /><stop offset="35%" stopColor={brasa} stopOpacity={0.5} /><stop offset="100%" stopColor={brasa} stopOpacity={0} />
          </radialGradient>
        </defs>
        {T > tg - 0.3 ? (
          <>
            <g transform={raiz(1410, 0.96, eA, sobe(tg - 0.25, 0.7), 48, 2.5)}><Aatrox {...eA} /></g>
            <g transform={raiz(1085, 0.95, eX, sobe(tg - 0.12, 0.55), 26, 2)}><Xolaani {...eX} /></g>
            <g transform={raiz(1735, 0.92, eR, sobe(tg - 0.02, 0.45), 62, 4)}><Rhaast {...eR} /></g>
          </>
        ) : null}
        {T > tg + 0.4 ? CORRENTES.map((lista, k) => {
          const q = Math.max(0, T - ts), desenha = P(tg + 0.45 + k * 0.12, 0.35) * lista.length
          if (q > 1.3) return null
          return lista.map((e, i) => {
            if (i >= desenha) return null
            const lado = e.x < 1410 ? -1 : 1, forca = 160 + Math.abs(e.x - 1410) * 0.7 + (i % 3) * 60
            const tensa = Math.sin(T * 44 + i * 0.9) * preso * 3
            return <Elo key={`${k}-${i}`} x={e.x + lado * q * forca} y={e.y + tensa - q * (430 + (i % 4) * 70) + q * q * 1600} a={e.a + q * lado * (380 + (i % 5) * 60)} de={i % 2 === 1} o={Math.max(0, 1 - q * 0.8)} />
          })
        }) : null}
        {T > ts ? Array.from({ length: 22 }, (_, i) => {
          const vida = 1.3 + (i % 5) * 0.22, t = (T - ts + 0.02 - (i % 7) * 0.09) / vida
          if (t <= 0) return null
          const u = t % 1, x = 960 + ((i * 397) % 900) + Math.sin(T * 2 + i) * 16
          return <circle key={i} cx={x} cy={1060 - u * (420 + (i % 4) * 90)} r={(4 + (i % 3) * 2) * Math.sin(u * Math.PI)} fill={i % 3 ? brasa : '#FFC25A'} />
        }) : null}
      </svg>
      <div style={{ position: 'absolute', left: 230, top: 215, width: 580, height: 744, overflow: 'hidden', mixBlendMode: 'multiply', transform: `translate(${investe * 90 - sai * 1000}px, ${(1 - chega) * -980 + Math.sin(T * 2) * 5}px) rotate(${investe * 5 - sai * 10}deg)`, transformOrigin: '50% 100%' }}>
        {campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: a.origem, transform: `scale(${a.z})`, transformOrigin: a.origem }} /> : null}
      </div>
      {campos.nome1 ? <div style={{ position: 'absolute', left: 230, width: 580, top: 958, textAlign: 'center', fontSize: 88, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, n1) * (1 - P(tt - 0.1, 0.65)), transform: `translateY(${(1 - n1) * 60}px)` }}>{campos.nome1}</div> : null}
      {cai > 0 ? (
        <div style={{ position: 'absolute', left: 300 + medo, top: 420 - (1 - cai) * 950, width: 460, height: 460, transform: `rotate(${(1 - cai) * -30 + Math.sin(T * 2.4) * 3}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#ddd' }}>
            {campos.imagem2 ? <Img src={staticFile(campos.imagem2)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.origem, transform: `scale(${b.z})`, transformOrigin: b.origem }} /> : null}
          </div>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `11px solid ${cor}`, boxSizing: 'border-box' }} />
        </div>
      ) : null}
      {campos.nome2 ? <div style={{ position: 'absolute', left: 230, width: 600, top: 900, textAlign: 'center', fontSize: 100, fontWeight: 700, lineHeight: 1.1, color: cor, opacity: Math.min(1, n2), transform: `translateY(${(1 - n2) * 60}px)` }}>{campos.nome2}</div> : null}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} fill="none" strokeLinecap="round">
        {[0, 1, 2].map((i) => {
          const t0 = tl + 0.12 + i * 0.2, q = P(t0, 0.14)
          if (q <= 0) return null
          const d = caminhoDoTraco([830 + i * 50, 330 + i * 90], [1120 + i * 40, 640 + i * 60 - (i === 1 ? 420 : 0)], i + 4, q)
          return <g key={i} opacity={1 - P(t0 + 0.4, 0.5)}><path d={d} stroke={cor} strokeWidth={30} /><path d={d} stroke={campos.corGolpe || '#F2AE2E'} strokeWidth={15} /></g>
        })}
      </svg>
      {campos.grupo ? <div style={{ position: 'absolute', left: 900, width: 1000, top: 138, textAlign: 'center', fontSize: 116, fontWeight: 700, lineHeight: 1.2, color: cor, opacity: Math.min(1, gt) * (1 - P(ts - 0.2, 0.7, Easing.inOut(Easing.cubic))), transform: `translateY(${(1 - gt) * 80}px)` }}>{campos.grupo}</div> : null}
      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 12, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: entra }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: entra }} /> : null}
    </AbsoluteFill>
  )
}
