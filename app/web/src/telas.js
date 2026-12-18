// Um canal com mais de um formato vira uma tela por formato; os dados continuam um só.
export function telasDe(canais) {
  return canais.flatMap((canal) => {
    const formatos = canal.erro ? [] : canal.formatos
    const varios = formatos.length > 1
    return (varios ? formatos : [formatos[0]]).map((formato) => ({
      canal,
      formato,
      caminho: varios ? `/${canal.id}/${formato}` : `/${canal.id}`,
      sufixo: varios ? formato : '',
    }))
  })
}

// Cor própria de cada canal, tirada do nome: o painel não conhece canal nenhum.
export function matiz(id) {
  let h = 0
  for (const letra of id) h = (h * 31 + letra.charCodeAt(0)) % 360
  return (h + 190) % 360
}

// O brilho do cartão segue o ponteiro.
export function seguir(e) {
  const caixa = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', `${e.clientX - caixa.left}px`)
  e.currentTarget.style.setProperty('--y', `${e.clientY - caixa.top}px`)
}

// Colunas do quadro e a cor de cada uma, usada também na tela do vídeo.
export const COLUNAS = [
  { id: 'ideia', nome: 'Ideia', h: 265 },
  { id: 'roteiro', nome: 'Roteiro', h: 225 },
  { id: 'montagem', nome: 'Montagem', h: 40 },
  { id: 'gravacao', nome: 'Gravação', h: 190 },
  { id: 'revisao', nome: 'Revisão', h: 320 },
  { id: 'publicado', nome: 'Publicado', h: 145 },
]
