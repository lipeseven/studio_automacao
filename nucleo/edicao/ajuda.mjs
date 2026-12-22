// Dicas dos campos das peças (o que cada campo FAZ), mostradas ao passar o mouse no editor da cena.
// A peça pode trazer as dela em peca.json (`ajuda: { campo: "texto" }`, não mexe no render); o que ela não disser vem destas regras pelo nome do campo.
// Campo sem regra e sem dica fica sem dica: repetir o título do campo não ajuda ninguém.
const REGRAS = [
  [/^zoom\w*De$/i, 'Aproximação da arte no começo da cena. 1 é o tamanho normal e 1,1 é 10% maior. A diferença entre este e o "final" é o zoom lento.'],
  [/^zoom\w*Ate$/i, 'Aproximação da arte no fim da cena. 1 é o tamanho normal e 1,1 é 10% maior. A diferença entre o "inicial" e este é o zoom lento.'],
  [/^zoom/i, 'Quanto a arte é aproximada. 1 é o tamanho normal e 1,1 é 10% maior.'],
  [/^foco\w*X$/i, 'Ponto da arte que fica no centro quando há zoom, na horizontal: 0 é a borda esquerda, 1 a direita e 0,5 o meio.'],
  [/^foco\w*Y$/i, 'Ponto da arte que fica no centro quando há zoom, na vertical: 0 é o topo, 1 a base e 0,5 o meio.'],
  [/^videoInicio$/i, 'Segundo do vídeo em que esta cena começa a tocar. 0 toca desde o início do arquivo.'],
  [/^esferaEntra$/i, 'Liga a entrada animada da esfera e do título quando se volta de uma tela cheia.'],
  [/^esfera$/i, 'Esfera do capítulo, o círculo que fica no canto da página.'],
  [/^titulo$/i, 'Nome do capítulo, escrito no topo da página.'],
  [/^(imagem|midia|video|foto)\w*$/i, 'Mídia mostrada aqui. Para trocar, use "Trocar imagem" no trecho da Direção.'],
  [/^(entrada|saida)\w*$/i, 'Como isto aparece na cena (corte seco, esmaecer, deslizar...). Escolha na lista.'],
  [/^tempos\w*$/i, 'Palavras do roteiro em que cada item aparece, uma por item. O tempo acompanha a voz.'],
  [/(^tempo|Tempo\d?$)/, 'Palavra do roteiro que faz isto aparecer. Com outra voz, o tempo acompanha a palavra.'],
  [/^tamanho/i, 'Tamanho da letra, em pixels. Maior número, letra maior.'],
  [/^(x|y)\d*$/i, null],
  [/^lado\w*$/i, 'Em que lado da página a arte fica.'],
  [/^largura\w*$/i, 'Largura da arte, de 0 (nada) a 1 (a página toda).'],
  [/^altura\w*$/i, 'Altura do elemento, de 0 (nada) a 1 (a página toda).'],
  [/^inclinacao\w*$/i, 'Inclinação em graus. Negativo gira para a esquerda e positivo para a direita.'],
  [/^cor\w*$/i, 'Cor deste elemento (clique para escolher).'],
  [/^semente$/i, 'Número que decide o sorteio do traço feito à mão. Trocar o número muda o desenho, sem mudar o resto.'],
  [/^(linha|termo|palavra)\d+$/i, 'Texto deste item. Apague para tirar o item da cena.'],
  [/^carimbo\w*Campo$/i, 'Em qual campo o carimbo bate.'],
  [/^carimbo\w*$/i, 'Texto do carimbo que bate na página.'],
  [/^(legenda|rotulo)\w*$/i, 'Texto pequeno que acompanha a arte.'],
  [/^(citacao|conclusao|fala\d|aviso\w*|nota)$/i, 'Texto que aparece na cena nesse ponto.'],
  [/^estilo$/i, 'Visual do elemento. Escolha na lista.'],
  [/^layout$/i, 'Como a página é dividida. Escolha na lista.'],
]

function eixo(nome) {
  if (/^x\d*$/i.test(nome)) return 'Posição horizontal na página: 0 é a borda esquerda, 1 a direita e 0,5 o meio.'
  if (/^y\d*$/i.test(nome)) return 'Posição vertical na página: 0 é o topo, 1 a base e 0,5 o meio.'
  return null
}

export function dicaDoCampo(nome) {
  for (const [regra, texto] of REGRAS) if (regra.test(nome)) return texto === null ? eixo(nome) : texto
  return null
}

const DO_SISTEMA = {
  imagem: ['imagem', 'zoomDe', 'zoomAte', 'focoX', 'focoY'],
  video: ['video', 'videoInicio', 'zoomDe', 'zoomAte', 'focoX', 'focoY'],
  'sem-imagem': [],
}

// { idDaPeca: { campo: dica } } para os campos que cada peça declara (as dicas próprias da peça valem mais que as regras).
export function dicasDasPecas(pecas, camposPorPeca, ajudaPropria) {
  const saida = {}
  const monta = (id, campos) => {
    const d = {}
    for (const c of campos) { const t = ajudaPropria?.[id]?.[c] ?? dicaDoCampo(c); if (t) d[c] = t }
    saida[id] = d
  }
  for (const [id, campos] of Object.entries(DO_SISTEMA)) monta(id, campos)
  for (const p of pecas) monta(p.id, Object.keys(camposPorPeca[p.id] ?? {}))
  return saida
}
