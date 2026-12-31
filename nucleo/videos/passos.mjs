// A esteira: os passos que rodam dentro do card, em ordem. Mudar a lista muda barras, contador e tela.
// `coluna` é onde o card fica no quadro; `voce` marca passo que espera o usuário.
export const PASSOS = [
  { id: 'roteiro', nome: 'Roteiro', coluna: 'roteiro', voce: { situacao: 'aguardando roteiro', ajuda: 'envie o .txt ou gere', acao: 'Envie ou gere o roteiro' } },
  { id: 'voz-guia', nome: 'Voz guia', coluna: 'montagem' },
  { id: 'rascunho', nome: 'Rascunho', coluna: 'montagem', voce: { situacao: 'aguardando você', ajuda: 'edite, renderize e aprove a versão', acao: 'Edite o vídeo e aprove a versão' } },
  { id: 'gravacao', nome: 'Gravação', coluna: 'gravacao', voce: { situacao: 'aguardando gravação', ajuda: 'grave a narração', acao: 'Grave a narração' } },
  { id: 'ressincronizacao', nome: 'Ressincronização', coluna: 'revisao' },
  { id: 'render', nome: 'Render', coluna: 'revisao' },
  { id: 'publicacao', nome: 'Publicação', coluna: 'revisao', voce: { situacao: 'aguardando publicação', ajuda: 'assista e publique', acao: 'Assista e publique' } },
]

// Vertical: o áudio pronto é enviado no passo Roteiro e é a voz final; não há voz guia, gravação nem ressincronização.
const vertical = (id, mudanca = {}) => ({ ...PASSOS.find((p) => p.id === id), ...mudanca })
export const PASSOS_VERTICAL = [
  vertical('roteiro', { voce: { situacao: 'aguardando roteiro e áudio', ajuda: 'texto e áudio pronto', acao: 'Envie o roteiro e o áudio' } }),
  vertical('rascunho'),
  vertical('render', { coluna: 'revisao' }),
  vertical('publicacao'),
]
// A capa do vertical é feita fora da Oficina: nenhum passo a pede, monta ou guarda.
export const temCapa = (formato) => formato !== 'vertical'
export const passosDe = (formato) => (formato === 'vertical' ? PASSOS_VERTICAL : PASSOS)

// Vídeo vertical criado com a esteira de 7 passos: cada índice antigo vai para o passo que vale agora. Sem o áudio, quem estava na
// voz guia volta ao Roteiro.
const DO_ANTIGO = [0, 0, 1, 2, 2, 2, 3, 4]
export function converterEsteira(dados) {
  if (dados.formato !== 'vertical' || dados.esteira === 'vertical') return dados
  const novo = (i) => (Number.isInteger(i) && i >= 0 ? (DO_ANTIGO[i] ?? 4) : i)
  return { ...dados, esteira: 'vertical', ...('atual' in dados && { atual: novo(dados.atual) }), ...('alcancado' in dados && { alcancado: novo(dados.alcancado) }), ...('espera' in dados && { espera: novo(dados.espera) }) }
}
