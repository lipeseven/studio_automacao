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
