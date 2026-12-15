async function pedir(url, opcoes) {
  const res = await fetch(url, opcoes)
  const corpo = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(corpo.erro ?? `Servidor respondeu ${res.status}.`)
  return corpo
}

export const listarCanais = () => pedir('/api/canais')

export const criarCanal = (dados) =>
  pedir('/api/canais', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(dados),
  })

export const listarRegras = (canal, formato) => pedir(`/api/canais/${canal}/regras/${formato}`)

export const decidirRegra = (canal, formato, id, aprovar) =>
  pedir(`/api/canais/${canal}/regras/${formato}/${id}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ aprovar }),
  })

const mudarRegra = (metodo) => (canal, formato, dados) =>
  pedir(`/api/canais/${canal}/regras/${formato}`, {
    method: metodo,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(dados),
  })

export const adicionarRegra = mudarRegra('POST')
export const editarRegra = mudarRegra('PUT')
export const removerRegra = mudarRegra('DELETE')
