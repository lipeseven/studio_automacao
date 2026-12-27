// Contrato das peças e da linha do tempo (dados editáveis). Sem nada de assunto: o estilo vem das peças do canal.
export type Cena = {
  id: string
  peca: string // id da peça (biblioteca do canal ou base)
  inicio: number // segundos desde o começo do capítulo
  fim: number
  camada?: number // maior fica por cima; padrão 0 (cenas na mesma faixa de tempo se sobrepõem, útil para transição e sobreposição)
  props: Record<string, unknown> // os campos editáveis da peça
  palavras?: [number, number] // faixa de palavras do capítulo a que a cena está presa (tempos recalculam com a voz)
}

export type Identidade = {
  nome?: string
  paleta: Record<string, string> // fundo, texto, destaque, etc.
  fonte: { arquivo: string; familia: string } // a herdada por todo texto; arquivo dentro de public/ (fonts/fonte.ttf)
  fontes?: Record<string, { familia: string; peso?: number; largura?: string; uso?: string }> // outras letras do canal, por papel (título, dado, anotação); instaladas no Windows
  movimento?: string
  ritmo?: string
  notas?: string
}

export type Capitulo = {
  titulo: string
  duracao: number // segundos
  cenas: Cena[]
  // Como o capítulo entra, quando vem depois de outro: deslizar (o anterior sai para o lado) ou fusão.
  entrada?: { tipo: 'deslizar' | 'fusao'; de?: 'direita' | 'esquerda' | 'cima' | 'baixo'; duracao?: number }
}

// Câmera da capa (dada pelo sistema): abertura ou transição de capítulo sobre a capa inteira.
export type CameraDaCapa = { imagem: string; fundo?: string; zoom: number; para: { x: number; y: number }; de: { x: number; y: number; zoom: number } | null; duracao: number; chega?: number }

export type PropsDoCapitulo = { capitulo: Capitulo; identidade: Identidade; fps: number; anterior?: string; camera?: CameraDaCapa } // anterior: último quadro do capítulo anterior (dentro de public/), dado pelo sistema

// O que toda peça recebe: os campos editáveis, o tamanho da cena em quadros e a identidade do vídeo.
export type PropsDaPeca<T = Record<string, unknown>> = { campos: T; quadros: number; fps: number; identidade: Identidade; cena: Cena }

export type MetaDaPeca = {
  nome: string
  descricao: string
  motor: 'remotion' | 'hyperframes'
  campos: Record<string, { tipo: 'texto' | 'numero' | 'cor' | 'imagem' | 'video' | 'modelo' | 'opcao' | 'booleano'; padrao?: unknown; rotulo: string; opcoes?: string[] }>
}
