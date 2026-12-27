// Pedaços de um vídeo tocados em sequência na cena: onde cada um entra (em quadros). O último segue o vídeo até o fim da cena.
// Os limites saem da soma em segundos, para o arredondamento não acumular de um trecho para o outro.
export function emQuadros(trechos, fps, velocidade = 1) {
  const saida = []
  let soma = 0
  for (const [i, t] of trechos.entries()) {
    const de = Math.round((soma / velocidade) * fps)
    soma += t.ate - t.de
    const ultimo = i === trechos.length - 1
    const quadros = ultimo ? undefined : Math.round((soma / velocidade) * fps) - de
    if (quadros !== 0) saida.push({ de, quadros, antes: Math.round(t.de * fps) })
  }
  return saida
}
