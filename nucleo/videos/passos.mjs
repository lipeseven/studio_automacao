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
