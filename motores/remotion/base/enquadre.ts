import { interpolate, useVideoConfig } from 'remotion'

// Enquadramento da arte: o que o Felipe ajusta na janela de edição manual. Zoom (1 = a arte cobrindo a moldura) e foco (0 a 1: 0 é a borda esquerda/topo da arte, 1 a direita/base).
// Dois modos:
//  1) Início → Fim: zoomDe/zoomAte e foco inicial (focoX/focoY) e final (focoXAte/focoYAte, negativo = sem panorâmica). A câmera vai de um ao outro durante a cena.
//  2) Por pontos: temposEnquadre ("0.8 2.4", segundos desde o começo da cena) e pontosEnquadre ("1.5,0.3,0.4; 1,0.5,1", zoom,focoX,focoY de cada um).
//     A câmera começa no enquadramento inicial, e no instante de cada ponto (a palavra do roteiro em que ele está preso) ela se move até ele e fica parada até o próximo.
// A conta que a janela de edição usa para desenhar os retângulos está em app/web/src/enquadre.js: se mudar aqui, mude lá.
export type CamposEnquadre = {
  zoomDe?: number; zoomAte?: number
  focoX?: number; focoY?: number
  focoXAte?: number; focoYAte?: number
  temposEnquadre?: string; pontosEnquadre?: string
}

const DURACAO_DO_MOVIMENTO = 0.9 // s; se o próximo ponto vier antes, o movimento é mais curto
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const numeros = (s: unknown, sep: RegExp) => String(s ?? '').split(sep).map((x) => x.trim()).filter(Boolean)

type Ponto = { t: number; z: number; x: number; y: number }
function pontosDe(campos: CamposEnquadre): Ponto[] {
  const ts = numeros(campos.temposEnquadre, /\s+/).map(Number)
  const ps = numeros(campos.pontosEnquadre, /;/).map((p) => p.split(',').map(Number))
  const lista: Ponto[] = []
  for (let i = 0; i < Math.min(ts.length, ps.length); i++) {
    const [z, x, y] = ps[i]
    if ([ts[i], z, x, y].every(Number.isFinite)) lista.push({ t: ts[i], z: Math.max(1, z), x, y })
  }
  return lista.sort((a, b) => a.t - b.t)
}

export function enquadre(campos: CamposEnquadre, frame: number, quadros: number, padrao: { zoomAte: number; focoY: number }, inicio = 0) {
  const { fps } = useVideoConfig()
  const x0 = campos.focoX ?? 0.5
  const y0 = campos.focoY ?? padrao.focoY
  const z0 = Math.max(1, campos.zoomDe ?? 1)
  const pontos = pontosDe(campos)

  if (pontos.length) {
    const T = frame / fps
    let atual = { z: z0, x: x0, y: y0 }
    for (let i = 0; i < pontos.length; i++) {
      const p = pontos[i]
      if (T < p.t) break
      const proximo = pontos[i + 1]
      const dur = Math.max(0.2, Math.min(DURACAO_DO_MOVIMENTO, proximo ? proximo.t - p.t : DURACAO_DO_MOVIMENTO))
      if (T >= p.t + dur) { atual = { z: p.z, x: p.x, y: p.y }; continue }
      const k = suave((T - p.t) / dur)
      atual = { z: atual.z + (p.z - atual.z) * k, x: atual.x + (p.x - atual.x) * k, y: atual.y + (p.y - atual.y) * k }
      break
    }
    return { z: atual.z, origem: `${atual.x * 100}% ${atual.y * 100}%` }
  }

  const t = [inicio, Math.max(inicio + 1, quadros)] as const
  const par = (de: number, ate: number) => interpolate(frame, t, [de, ate], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const z = par(z0, Math.max(1, campos.zoomAte ?? padrao.zoomAte))
  const fx = par(x0, campos.focoXAte != null && campos.focoXAte >= 0 ? campos.focoXAte : x0) // negativo = sem panorâmica
  const fy = par(y0, campos.focoYAte != null && campos.focoYAte >= 0 ? campos.focoYAte : y0)
  return { z, origem: `${fx * 100}% ${fy * 100}%` }
}
