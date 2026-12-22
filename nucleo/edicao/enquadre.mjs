// Enquadramento da arte (par do motores/remotion/base/enquadre.ts, que desenha, e de app/web/src/enquadre.js, que a miniatura usa).
// Campos: zoomDe/zoomAte (1 = a arte cobrindo a moldura) e foco inicial (focoX/focoY) e final (focoXAte/focoYAte), de 0 a 1.
export const CAMPOS_DE_ENQUADRE = new Set(['zoomDe', 'zoomAte', 'focoX', 'focoY', 'focoXAte', 'focoYAte'])
// Câmera por pontos: instantes (segundos desde o começo da cena) e o enquadramento de cada ponto. Ver motores/remotion/base/enquadre.ts.
export const CAMPOS_DE_ENQUADRE_TEXTO = { temposEnquadre: /^[0-9. ]{0,120}$/, pontosEnquadre: /^[0-9.,; ]{0,500}$/ }
export const MAX_PONTOS_DE_CAMERA = 8
export const limitesDoCampoDeEnquadre = (campo) => (campo.startsWith('zoom') ? [1, 6] : [0, 1])

// Arte muito diferente da moldura (mosaico vertical, panorama largo): em vez de cortar o que sobra, a câmera percorre a arte do começo ao fim da cena.
// Arte parecida com a moldura não precisa de nada: devolve null e vale o zoom lento de sempre.
export function enquadreAutomatico(largura, altura, aspectoDaMoldura = 16 / 9) {
  if (!(largura > 0 && altura > 0)) return null
  const a = largura / altura
  if (a < aspectoDaMoldura * 0.75) return { zoomDe: 1, zoomAte: 1, focoX: 0.5, focoY: 0, focoXAte: 0.5, focoYAte: 1 } // vertical: de cima para baixo
  if (a > aspectoDaMoldura * 1.35) return { zoomDe: 1, zoomAte: 1, focoX: 0, focoY: 0.5, focoXAte: 1, focoYAte: 0.5 } // larga: da esquerda para a direita
  return null
}
