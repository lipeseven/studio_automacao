// Traço feito à mão: curva leve, extremos que passam um pouco do alvo e comprimento diferente a cada semente. Revelado até "ate" (0 a 1).
const rnd = (semente: number, i: number) => {
  const x = Math.sin(semente * 127.1 + i * 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function caminhoDoTraco(de: [number, number], para: [number, number], semente: number, ate: number): string {
  const j = (i: number, k: number) => (rnd(semente, i) - 0.5) * k
  const [x0, y0] = [de[0] + j(1, 7), de[1] + j(2, 7)]
  const [x1, y1] = [para[0] + j(3, 9), para[1] + j(4, 9)]
  const cx = (x0 + x1) / 2 + j(5, 16)
  const cy = (y0 + y1) / 2 + j(6, 16)
  const passos = 14
  let d = ''
  for (let k = 0; k <= passos; k++) {
    const t = Math.min(1, Math.max(0, ate)) * (k / passos)
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1
    d += `${k === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)} `
  }
  return d
}
