import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { enquadre, type CamposEnquadre } from '../../../../../motores/remotion/base/enquadre'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Inquieta que monta a banda',
  descricao: 'O pedaço da arte com a Akali quica de um lado para o outro da página; quando assenta, os outros integrantes chegam em pedaços que se encaixam em volta dela até formar a arte do grupo.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: 'K/DA' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: 'esfera/cap-01.png' },
    imagem: { tipo: 'imagem', rotulo: 'Arte do grupo (quadrada)' },
    temposPulos: { tipo: 'texto', rotulo: 'Batidas no chão (s)', padrao: '0.7 1.3 1.94 2.66' },
    tempoAssenta: { tipo: 'numero', rotulo: 'Ela assenta em (s)', padrao: 3.44 },
    tempoPedaco1: { tipo: 'numero', rotulo: 'Pedaço de baixo encaixa em (s)', padrao: 3.68 },
    tempoPedaco2: { tipo: 'numero', rotulo: 'Pedaço da esquerda encaixa em (s)', padrao: 3.88 },
    tempoPedaco3: { tipo: 'numero', rotulo: 'Pedaço da direita encaixa em (s)', padrao: 4.08 },
    tempoPulinho: { tipo: 'numero', rotulo: 'Pulinho do quadro pronto em (s)', padrao: 4.36 },
    escalaInquieta: { tipo: 'numero', rotulo: 'Tamanho dela enquanto quica', padrao: 1.4 },
    alturaPulo: { tipo: 'numero', rotulo: 'Altura dos pulos (px)', padrao: 190 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final', padrao: 1.06 },
    focoX: { tipo: 'numero', rotulo: 'Foco X', padrao: 0.36 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y', padrao: 0.64 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim', padrao: -1 },
  },
}

type Campos = CamposEnquadre & {
  titulo?: string; esfera?: string; imagem?: string; temposPulos?: string
  tempoAssenta?: number; tempoPedaco1?: number; tempoPedaco2?: number; tempoPedaco3?: number; tempoPulinho?: number
  escalaInquieta?: number; alturaPulo?: number
}
type Corte = { x: number; y: number; w: number; h: number }

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const LADO = 860, ESQ = 530, TOPO = 170, CHAO = TOPO + LADO

// Os quatro cortes se completam sem sobra (pixels da arte montada).
const ELA: Corte = { x: 0, y: 413, w: 430, h: 447 }
const OUTROS: { corte: Corte; dx: number; dy: number; giro: number }[] = [
  { corte: { x: 430, y: 413, w: 430, h: 447 }, dx: 130, dy: 720, giro: 14 }, // sobe do pé da tela
  { corte: { x: 0, y: 0, w: 344, h: 413 }, dx: -1000, dy: 90, giro: -16 }, // vem da esquerda
  { corte: { x: 344, y: 0, w: 516, h: 413 }, dx: 1200, dy: 60, giro: 12 }, // vem da direita
]
const CASA = ESQ + ELA.x + ELA.w / 2
const PONTOS = [560, 1400, 760, 1490, 430] // centro dela em cada batida
const GIROS = [-3, 3, -2, 4, -3]
const VIAGEM = 0.36

const tranco = (u: number, vel = 22, freio = 9) => (u <= 0 ? 0 : Math.exp(-freio * u) * Math.sin(vel * u))

function Pedaco({ src, corte, z, origem, borda }: { src: string; corte: Corte; z: number; origem: string; borda: number }) {
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#ddd' }}>
        {src ? (
          <div style={{ position: 'absolute', left: -corte.x, top: -corte.y, width: LADO, height: LADO }}>
            <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
          </div>
        ) : null}
      </div>
      <div style={{ position: 'absolute', inset: 0, boxSizing: 'border-box', border: '4px solid #000', opacity: borda }} />
    </>
  )
}

// Riscos tortos que saltam do chão, dos dois lados do quadro, a cada batida.
function Batida({ x, meia, u, semente }: { x: number; meia: number; u: number; semente: number }) {
  if (u <= 0 || u >= 1) return null
  const abre = Easing.out(Easing.cubic)(u)
  return (
    <g opacity={1 - u * u}>
      {[-1, 1].map((lado) => [0, 1, 2].map((k) => {
        const ang = 0.14 + k * 0.42 + 0.07 * Math.sin(semente * 2.3 + k * 1.7 + lado)
        const de = 12 + 40 * abre, ate = de + (34 - k * 5) * (1 - 0.6 * u)
        const px = (r: number) => x + lado * (meia + r * Math.cos(ang))
        const py = (r: number) => CHAO - 4 - r * Math.sin(ang)
        const meio = (de + ate) / 2
        return <path key={`${lado}${k}`} d={`M ${px(de)} ${py(de)} Q ${px(meio)} ${py(meio) - 5 - 2 * k} ${px(ate)} ${py(ate)}`} fill="none" stroke="#000" strokeWidth={6} strokeLinecap="round" />
      }))}
    </g>
  )
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const T = frame / fps
  const num = (v: unknown, padrao: number) => { const n = Number(v ?? padrao); return Number.isFinite(n) ? n : padrao }
  const cor = identidade.paleta.texto ?? '#000'
  const src = campos.imagem ?? ''

  const tA = num(campos.tempoAssenta, 3.44)
  const tP = [num(campos.tempoPedaco1, 3.68), num(campos.tempoPedaco2, 3.88), num(campos.tempoPedaco3, 4.08)]
  const tPronto = Math.max(...tP)
  const tH = Math.max(tPronto, num(campos.tempoPulinho, 4.36))
  const escala = num(campos.escalaInquieta, 1.4)
  const altura = num(campos.alturaPulo, 190)

  // A câmera só anda depois que a arte está montada; os pedaços usam o mesmo enquadramento e continuam casados.
  const { z, origem } = enquadre({ ...campos, focoX: campos.focoX ?? 0.36 }, frame, quadros, { zoomAte: 1.06, focoY: 0.64 }, Math.round(tPronto * fps))

  // Batidas: a partida (0), cada pulo e, por fim, o lugar dela na arte.
  const pulos = String(campos.temposPulos ?? '0.7 1.3 1.94 2.66').split(/\s+/).filter(Boolean).map(Number)
    .filter((t) => Number.isFinite(t) && t > 0.1 && t < tA - 0.2).sort((a, b) => a - b)
  const batidas = [0, ...pulos, tA].map((t, i, l) => {
    const fim = i === l.length - 1
    return { t, x: fim ? CASA : PONTOS[i % PONTOS.length], giro: fim ? 0 : GIROS[i % GIROS.length], s: fim ? 1 : escala }
  })

  let i = 0
  while (i < batidas.length - 1 && T >= batidas[i + 1].t) i++
  const a = batidas[i], b = batidas[i + 1]
  const contato = b ? Math.min(0.14, (b.t - a.t) * 0.3) : 0.18
  const v = interpolate(T, [a.t, a.t + contato], [0, 1], lim) // no chão: amassa e se arma
  const u = b ? interpolate(T, [a.t + contato, b.t], [0, 1], lim) : 0 // no ar
  const x = b ? a.x + (b.x - a.x) * u : a.x
  const sobe = altura * 4 * u * (1 - u)
  const s = b ? a.s + (b.s - a.s) * Easing.inOut(Easing.cubic)(u) : a.s
  const inclina = b ? Math.sign(b.x - a.x) * 5 * Math.sin(Math.PI * u) : 0
  const giro = (b ? a.giro + (b.giro - a.giro) * u : a.giro) + inclina
  const amassa = -0.13 * Math.sin(Math.PI * v) + 0.05 * Math.sin(2 * Math.PI * u) ** 2
  const sombra = interpolate(s, [1, Math.max(1.01, escala)], [0, 1], lim) * (1 - 0.6 * (sobe / Math.max(1, altura)))

  // Cada encaixe empurra o conjunto para o lado do golpe; pronta, a arte ainda dá um pulinho.
  const gx = 13 * tranco(T - tP[1]) - 17 * tranco(T - tP[2])
  const gy = -11 * tranco(T - tP[0])
  const h = interpolate(T, [tH, tH + 0.28], [0, 1], lim)
  const pouso = interpolate(T, [tH + 0.28, tH + 0.42], [0, 1], lim)
  const gSobe = 26 * 4 * h * (1 - h)
  const gGiro = 1.2 * Math.sin(2 * Math.PI * h)
  const gAmassa = 0.018 * Math.sin(Math.PI * pouso)
  const inteira = interpolate(T, [tPronto, tPronto + 0.22], [0, 1], lim)

  const caixa = (c: Corte): React.CSSProperties => ({ position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h })

  return (
    <AbsoluteFill style={{ background: identidade.paleta.fundo ?? '#fff', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: x - 330, top: CHAO - 20, width: 660, height: 44, opacity: 0.38 * sombra, transform: `scaleX(${0.7 + 0.3 * sombra})`, background: 'radial-gradient(closest-side, rgba(23,19,43,1), rgba(23,19,43,0))' }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {batidas.slice(1).map((p, k) => <Batida key={k} x={p.x} meia={(ELA.w / 2) * p.s} u={(T - p.t) / 0.34} semente={k + 1} />)}
        <Batida x={ESQ + LADO / 2} meia={LADO / 2} u={(T - tH - 0.28) / 0.3} semente={9} />
      </svg>

      <div style={{ position: 'absolute', left: ESQ, top: TOPO, width: LADO, height: LADO, transform: `translate(${gx}px, ${gy - gSobe}px) rotate(${gGiro}deg) scale(${1 + gAmassa}, ${1 - gAmassa})`, transformOrigin: '50% 100%' }}>
        {OUTROS.map((o, k) => {
          const inicio = tP[k] - VIAGEM
          if (T < inicio) return null
          const p = interpolate(T, [inicio, tP[k]], [0, 1], lim)
          const falta = 1 - Easing.bezier(0.3, 0.25, 0.75, 0.8)(p) // chega ainda com velocidade e bate
          return (
            <div key={k} style={{ ...caixa(o.corte), transform: `translate(${o.dx * falta}px, ${o.dy * falta}px) rotate(${o.giro * falta}deg) scale(${1 + 0.12 * falta})` }}>
              <Pedaco src={src} corte={o.corte} z={z} origem={origem} borda={1} />
            </div>
          )
        })}
        <div style={{ ...caixa(ELA), transform: `translate(${x - CASA}px, ${-sobe}px) rotate(${giro}deg) scale(${s * (1 - amassa * 0.7)}, ${s * (1 + amassa)})`, transformOrigin: '50% 100%' }}>
          <Pedaco src={src} corte={ELA} z={z} origem={origem} borda={1} />
        </div>
        {inteira > 0 ? (
          <div style={{ position: 'absolute', inset: 0, opacity: inteira }}>
            <Pedaco src={src} corte={{ x: 0, y: 0, w: LADO, h: LADO }} z={z} origem={origem} borda={1} />
          </div>
        ) : null}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, lineHeight: 1.2, color: cor }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200 }} /> : null}
    </AbsoluteFill>
  )
}
