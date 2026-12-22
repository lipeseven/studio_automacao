// Conta do enquadramento da arte: o retângulo que o Felipe arrasta na miniatura ↔ zoom e foco que a peça lê.
// Par de motores/remotion/base/enquadre.ts (quem desenha o vídeo): arte "cobrindo" a moldura, com objectPosition = foco e zoom em torno do mesmo ponto.
// Nesse desenho, o pedaço visível da arte (em frações da arte inteira) é: largura w = sx/z, altura h = sy/z, esquerda = foco_x·(1−w), topo = foco_y·(1−h),
// onde (sx, sy) é o pedaço visível com zoom 1: a arte mais larga que a moldura perde dos lados (sx<1); a mais alta perde em cima e embaixo (sy<1).
export const ASPECTO_PADRAO = 16 / 9

export function janelaDaArte(Ai, Aw) {
  return Ai > Aw ? { sx: Aw / Ai, sy: 1 } : { sx: 1, sy: Ai / Aw }
}

export function retanguloDe({ z, fx, fy }, Ai, Aw) {
  const { sx, sy } = janelaDaArte(Ai, Aw)
  const w = sx / z
  const h = sy / z
  return { w, h, x: fx * (1 - w), y: fy * (1 - h) }
}

const limita = (v, a, b) => Math.min(b, Math.max(a, v))
const arredonda = (v) => Math.round(v * 1000) / 1000

export function camposDoRetangulo({ x, y, w }, Ai, Aw) {
  const { sx, sy } = janelaDaArte(Ai, Aw)
  const z = Math.max(1, sx / limita(w, 0.02, sx))
  const w2 = sx / z
  const h = sy / z
  return { z: arredonda(z), fx: arredonda(w2 >= 0.9999 ? 0.5 : limita(x / (1 - w2), 0, 1)), fy: arredonda(h >= 0.9999 ? 0.5 : limita(y / (1 - h), 0, 1)) }
}

const num = (v, padrao) => (typeof v === 'number' && Number.isFinite(v) ? v : Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : padrao)

// Lê os seis campos da cena (com o que o Felipe já mexeu por cima). Sem foco no fim, a câmera só aproxima: o fim herda o foco do começo.
export function valoresDeEnquadre(props) {
  const z0 = Math.max(1, num(props.zoomDe, 1))
  const z1 = Math.max(1, num(props.zoomAte, 1.04))
  const x0 = num(props.focoX, 0.5)
  const y0 = num(props.focoY, 0.4)
  const xa = num(props.focoXAte, -1)
  const ya = num(props.focoYAte, -1)
  return { ini: { z: z0, fx: x0, fy: y0 }, fim: { z: z1, fx: xa >= 0 ? xa : x0, fy: ya >= 0 ? ya : y0 } }
}

export const patchDoPonto = (qual, { z, fx, fy }) => (qual === 'ini' ? { zoomDe: z, focoX: fx, focoY: fy } : { zoomAte: z, focoXAte: fx, focoYAte: fy })

// Arte muito diferente da moldura (mosaico vertical, panorama): a câmera percorre a arte. Igual a nucleo/edicao/enquadre.mjs.
export function enquadreAutomatico(largura, altura, aspecto = ASPECTO_PADRAO) {
  if (!(largura > 0 && altura > 0)) return null
  const a = largura / altura
  if (a < aspecto * 0.75) return { zoomDe: 1, zoomAte: 1, focoX: 0.5, focoY: 0, focoXAte: 0.5, focoYAte: 1 }
  if (a > aspecto * 1.35) return { zoomDe: 1, zoomAte: 1, focoX: 0, focoY: 0.5, focoXAte: 1, focoYAte: 0.5 }
  return null
}

export { limita, arredonda }

// ---- câmera por pontos (par de motores/remotion/base/enquadre.ts): instantes em segundos desde o começo da cena + zoom,foco de cada ponto
export const MAX_PONTOS = 8
const arred2 = (v) => Math.round(v * 100) / 100

export function lerPontos(props) {
  const ts = String(props.temposEnquadre ?? '').split(/\s+/).filter(Boolean).map(Number)
  const ps = String(props.pontosEnquadre ?? '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => s.split(',').map(Number))
  const lista = []
  for (let i = 0; i < Math.min(ts.length, ps.length); i++) {
    const [z, fx, fy] = ps[i]
    if ([ts[i], z, fx, fy].every(Number.isFinite)) lista.push({ t: ts[i], z: Math.max(1, z), fx, fy })
  }
  return lista.sort((a, b) => a.t - b.t)
}

export function gravarPontos(pontos) {
  const ordem = [...pontos].sort((a, b) => a.t - b.t)
  return { temposEnquadre: ordem.map((p) => arred2(p.t)).join(' '), pontosEnquadre: ordem.map((p) => `${arredonda(p.z)},${arredonda(p.fx)},${arredonda(p.fy)}`).join('; ') }
}
