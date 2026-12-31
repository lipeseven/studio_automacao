async function pedir(url, opcoes) {
  const res = await fetch(url, opcoes)
  const corpo = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(corpo.erro ?? `Servidor respondeu ${res.status}.`)
  return corpo
}

const referencias = (canal, formato, ref = '') => `/api/canais/${canal}/referencias/${formato}${ref && `/${ref}`}`
const comJson = (method, dados) => ({ method, headers: { 'content-type': 'application/json' }, body: dados && JSON.stringify(dados) })

export const estadoDaFila = () => pedir('/api/fila')
export const listarCorrecoes = () => pedir('/api/correcoes')
export const criarCorrecao = (dados) => pedir('/api/correcoes', comJson('POST', dados))
export const agirNaCorrecao = (id, acao, dados = {}) => pedir(`/api/correcoes/${id}/${acao}`, comJson('POST', dados))
export const excluirCorrecao = (id) => pedir(`/api/correcoes/${id}`, comJson('DELETE'))
export const listarReferencias = (canal, formato) => pedir(referencias(canal, formato))
export const verReferencia = (canal, formato, ref) => pedir(referencias(canal, formato, ref))
export const adicionarReferencia = (canal, formato, dados) => pedir(referencias(canal, formato), comJson('POST', dados))
export const refazerReferencia = (canal, formato, ref) => pedir(referencias(canal, formato, ref), comJson('POST'))
export const excluirReferencia = (canal, formato, ref) => pedir(referencias(canal, formato, ref), comJson('DELETE'))

export const verChat = (lugar) => pedir(`/api/chat?${new URLSearchParams(lugar)}`)
export const agirNoChat = (lugar, dados) => pedir('/api/chat', comJson('POST', { ...lugar, ...dados }))

export const lerMaquina = () => pedir('/api/maquina')

export const listarCanais = () => pedir('/api/canais')

export const criarCanal = (dados) =>
  pedir('/api/canais', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(dados),
  })

export const excluirCanal = (id) => pedir(`/api/canais/${id}`, { method: 'DELETE' })

export const verDocumento = (canal, formato) => pedir(`/api/canais/${canal}/documento/${formato}`)
export const decidirDocumento = (canal, formato, corpo) => pedir(`/api/canais/${canal}/documento/${formato}`, comJson('POST', corpo))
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

export const listarVideos = (canal, formato) => pedir(`/api/canais/${canal}/videos/${formato}`)

export const criarVideo = (canal, formato, titulo) =>
  pedir(`/api/canais/${canal}/videos/${formato}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ titulo }),
  })

const umVideo = (canal, formato, video) => `/api/canais/${canal}/videos/${formato}/${video}`
const mudarVideo = (metodo, canal, formato, video, dados) =>
  pedir(umVideo(canal, formato, video), {
    method: metodo,
    headers: { 'content-type': 'application/json' },
    body: dados && JSON.stringify(dados),
  })

export const verVideo = (canal, formato, video) => pedir(umVideo(canal, formato, video))
export const moverVideo = (canal, formato, video, coluna) => mudarVideo('PATCH', canal, formato, video, { coluna })
export const travarVideo = (canal, formato, video, travado) => mudarVideo('PATCH', canal, formato, video, { travado })
export const conferirAvisos = (canal, formato, video) => pedir(`/api/canais/${canal}/videos/${formato}/${video}/avisos`, comJson('POST', {}))
export const excluirVideo = (canal, formato, video) => mudarVideo('DELETE', canal, formato, video)

export const listarPropostas = (canal, formato) => pedir(`/api/canais/${canal}/propostas/${formato}`)
export const anotarProposta = (canal, formato, id, nota) => pedir(`/api/canais/${canal}/propostas/${formato}/${id}`, comJson('POST', { nota }))
export const decidirProposta =(canal, formato, id, estado) => pedir(`/api/canais/${canal}/propostas/${formato}/${id}`, comJson('POST', { estado }))

const acervo = (canal) => `/api/canais/${canal}/acervo`
export const buscarAcervo = (canal, filtros) => {
  const q = new URLSearchParams()
  for (const [chave, valor] of Object.entries(filtros)) {
    if (chave === 'etiquetas') valor.forEach((t) => q.append('etiqueta', t))
    else if (chave === 'qualquer') valor && q.set('qualquer', '1')
    else if (valor !== '' && valor != null) q.set(chave, valor)
  }
  return pedir(`${acervo(canal)}?${q}`)
}
export const estadoDoAcervo = (canal) => pedir(`${acervo(canal)}/estado`)
export const etiquetasDoAcervo = (canal) => pedir(`${acervo(canal)}/etiquetas`)
export const baixarLinkDoAcervo = (canal, link) => pedir(`${acervo(canal)}/link`, comJson('POST', { link }))
// XMLHttpRequest porque o fetch não informa o andamento do envio.
export const enviarArquivoAoAcervo = (canal, arquivo, aoProgredir) =>
  new Promise((ok, falhou) => {
    const req = new XMLHttpRequest()
    req.open('POST', `${acervo(canal)}/arquivos?nome=${encodeURIComponent(arquivo.name)}`)
    req.setRequestHeader('content-type', 'application/octet-stream')
    req.upload.onprogress = (e) => e.lengthComputable && aoProgredir?.(Math.round((e.loaded / e.total) * 100))
    req.onerror = () => falhou(new Error('Não consegui falar com a Oficina. O servidor está ligado?'))
    req.onload = () => {
      let corpo = {}
      try {
        corpo = JSON.parse(req.responseText)
      } catch {
        /* resposta sem JSON */
      }
      if (req.status >= 200 && req.status < 300) ok(corpo)
      else falhou(new Error(corpo.erro ?? `Servidor respondeu ${req.status}.`))
    }
    req.send(arquivo)
  })
export const editarItemDoAcervo = (canal, item, dados) => pedir(`${acervo(canal)}/item/${item}`, comJson('PATCH', dados))
export const excluirItemDoAcervo = (canal, item) => pedir(`${acervo(canal)}/item/${item}`, comJson('DELETE'))
export const miniaturaDoItem = (canal, item) => `${acervo(canal)}/miniatura/${item}`
export const arquivoDoItem = (canal, item) => `${acervo(canal)}/arquivo/${item}`

const roteiro = (canal, formato, video, resto = '') => `/api/canais/${canal}/roteiro/${formato}/${video}${resto}`
export const verRoteiro = (canal, formato, video) => pedir(roteiro(canal, formato, video))
export const enviarRoteiro = (canal, formato, video, texto, origem = 'colado') => pedir(roteiro(canal, formato, video), comJson('POST', { texto, origem }))
export const verificarPontoComLink = (canal, formato, video, numero, url) => pedir(roteiro(canal, formato, video, `/achados/${numero}/link`), comJson('POST', { url }))
export const gerarRoteiro = (canal, formato, video, instrucao = '', estrutura = '', link = null) => pedir(roteiro(canal, formato, video, '/gerar'), comJson('POST', { instrucao, estrutura, ...(link !== null && { link }) }))
export const alterarRoteiro = (canal, formato, video, pedido) => pedir(roteiro(canal, formato, video, '/alterar'), comJson('POST', { pedido }))
export const listarVersoesDoRoteiro = (canal, formato, video) => pedir(roteiro(canal, formato, video, '/versoes'))
export const lerVersaoDoRoteiro = (canal, formato, video, n) => pedir(roteiro(canal, formato, video, `/versoes/${n}`))
export const restaurarVersaoDoRoteiro = (canal, formato, video, n) => pedir(roteiro(canal, formato, video, `/versoes/${n}/restaurar`), comJson('POST', {}))
export const decidirAchado = (canal, formato, video, numero, decisao) => pedir(roteiro(canal, formato, video, `/achados/${numero}`), comJson('POST', { decisao }))
const voz = (canal, formato, video, resto = '') => `/api/canais/${canal}/voz/${formato}/${video}${resto}`
export const verVoz = (canal, formato, video) => pedir(voz(canal, formato, video))
// Um arquivo do lote: o corte só começa em cortarAudios, depois do último.
export const enviarAudioDoVideo = (canal, formato, video, arquivo, aoProgredir, substituir = false) => enviarBinario(`${voz(canal, formato, video, '/enviar')}?aguardar=1${substituir ? '&substituir=1' : ''}&gravado=${arquivo.lastModified || ''}&nome=${encodeURIComponent(arquivo.name)}`, arquivo, aoProgredir)
export const cortarAudios = (canal, formato, video) => pedir(voz(canal, formato, video, '/arquivos'), comJson('POST', { cortar: true }))
export const mudarAudios = (canal, formato, video, mudanca) => pedir(voz(canal, formato, video, '/arquivos'), comJson('POST', mudanca))
const enviarBinario = (url, arquivo, aoProgredir) =>
  new Promise((ok, falhou) => {
    const req = new XMLHttpRequest()
    req.open('POST', url)
    req.setRequestHeader('content-type', 'application/octet-stream')
    req.upload.onprogress = (e) => e.lengthComputable && aoProgredir?.(Math.round((e.loaded / e.total) * 100))
    req.onerror = () => falhou(new Error('Não consegui falar com a Oficina. O servidor está ligado?'))
    req.onload = () => {
      let corpo = {}
      try { corpo = JSON.parse(req.responseText) } catch { /* resposta sem JSON */ }
      if (req.status >= 200 && req.status < 300) ok(corpo)
      else falhou(new Error(corpo.erro ?? `Servidor respondeu ${req.status}.`))
    }
    req.send(arquivo)
  })
export const gerarVoz = (canal, formato, video, opcoes = {}) => pedir(voz(canal, formato, video, '/gerar'), comJson('POST', opcoes))
// Ajuste do corte à mão (vertical).
const ajuste = (canal, formato, video, resto = '') => `/api/canais/${canal}/ajuste-de-audio/${formato}/${video}${resto}`
export const verAjuste = (canal, formato, video) => pedir(ajuste(canal, formato, video))
export const agirNoAjuste = (canal, formato, video, acao, dados = {}) => pedir(ajuste(canal, formato, video, `/${acao}`), comJson('POST', dados))
export const urlDaEscutaDoAjuste = (canal, formato, video, versao) => `${ajuste(canal, formato, video, '/escuta')}?v=${versao}`
export const urlDoAudio = (canal, formato, video, n, versao) => `${voz(canal, formato, video, `/audio/${n}`)}?v=${versao}`
// Gravação (horizontal): a voz do Felipe, um arquivo por capítulo.
const gravacao = (canal, formato, video, resto = '') => `/api/canais/${canal}/gravacao/${formato}/${video}${resto}`
export const verGravacao = (canal, formato, video) => pedir(gravacao(canal, formato, video))
export const verGravacaoDoCapitulo = (canal, formato, video, n) => pedir(gravacao(canal, formato, video, `/${n}`))
export const agirNaGravacao = (canal, formato, video, n, acao, dados = {}) => pedir(gravacao(canal, formato, video, `/${n}/${acao}`), comJson('POST', dados))
export const ressincronizarVideo = (canal, formato, video) => pedir(gravacao(canal, formato, video, '/ressincronizar'), comJson('POST', {}))
export const urlDaEscuta = (canal, formato, video, n, versao) => `${gravacao(canal, formato, video, `/${n}/escuta`)}?v=${versao}`
export const enviarGravacao = (canal, formato, video, n, arquivo, complemento, aoProgredir) =>
  enviarBinario(`${gravacao(canal, formato, video, `/${n}/enviar`)}?nome=${encodeURIComponent(arquivo.name)}${complemento ? '&complemento=1' : ''}`, arquivo, aoProgredir)
const direcao = (canal, formato, video, resto = '') => `/api/canais/${canal}/direcao/${formato}/${video}${resto}`
export const verDirecao = (canal, formato, video) => pedir(direcao(canal, formato, video))
export const gerarDirecao = (canal, formato, video, opcoes = {}) => pedir(direcao(canal, formato, video, '/gerar'), comJson('POST', opcoes))
export const procurarDirecaoDeNovo = (canal, formato, video) => pedir(direcao(canal, formato, video, '/procurar'), comJson('POST', {}))
export const confirmarTrechosDaDirecao = (canal, formato, video, corpo) => pedir(direcao(canal, formato, video, '/confirmar'), comJson('POST', corpo))
export const segurarCorDoCartao = (canal, formato, video, corpo) => pedir(direcao(canal, formato, video, '/cor'), comJson('POST', corpo))
export const escolherMomentoDoTrecho = (canal, formato, video, capitulo, trecho, inicio) => pedir(direcao(canal, formato, video, `/trecho/${capitulo}/${trecho}`), comJson('POST', { inicio }))
export const trocarImagemDoTrecho = (canal, formato, video, capitulo, trecho, item) => pedir(direcao(canal, formato, video, `/trecho/${capitulo}/${trecho}`), comJson('POST', { item }))
export const descartarImagemDoTrecho = (canal, formato, video, capitulo, trecho) => pedir(direcao(canal, formato, video, `/descartar/${capitulo}/${trecho}`), comJson('POST', {}))
export const usarLinkNoTrecho = (canal, formato, video, capitulo, trecho, link) => pedir(direcao(canal, formato, video, `/link/${capitulo}/${trecho}`), comJson('POST', { link }))
export const buscarNaInternetParaOTrecho = (canal, formato, video, capitulo, trecho, so = null) => pedir(direcao(canal, formato, video, `/internet/${capitulo}/${trecho}`), comJson('POST', { so }))
const rascunho = (canal, formato, video, resto = '') => `/api/canais/${canal}/rascunho/${formato}/${video}${resto}`
export const verRascunho = (canal, formato, video) => pedir(rascunho(canal, formato, video))
export const gerarRascunho = (canal, formato, video, opcoes = {}) => pedir(rascunho(canal, formato, video, '/gerar'), comJson('POST', opcoes))
export const editarCenaDoRascunho = (canal, formato, video, cap, cena, mudanca) => pedir(rascunho(canal, formato, video, `/cena/${cap}/${cena}`), comJson('POST', mudanca))
export const converterCenaDoRascunho = (canal, formato, video, cap, cena, corpo) => pedir(rascunho(canal, formato, video, `/converter/${cap}/${cena}`), comJson('POST', corpo))
export const marcarCapituloProntoNoRascunho = (canal, formato, video, cap, pronto) => pedir(rascunho(canal, formato, video, `/pronto/${cap}`), comJson('POST', { pronto }))
export const destravarCapituloDoRascunho = (canal, formato, video, cap) => pedir(rascunho(canal, formato, video, `/destravar/${cap}`), comJson('POST', {}))
export const travarCapituloDoRascunho = (canal, formato, video, cap) => pedir(rascunho(canal, formato, video, `/travar/${cap}`), comJson('POST', {}))
export const editarEntradaDoRascunho = (canal, formato, video, cap, entrada) => pedir(rascunho(canal, formato, video, `/entrada/${cap}`), comJson('POST', { entrada }))
export const pedirClaudeNaCena = (canal, formato, video, cap, cena, texto, refazer = false) => pedir(rascunho(canal, formato, video, `/pedido/${cap}/${cena}`), comJson('POST', { texto, refazer }))
export const aprovarPedidoDoClaude = (canal, formato, video, id, modo) => pedir(rascunho(canal, formato, video, '/pedido-aprovar'), comJson('POST', { id, modo }))
export const decidirVideoDoPedidoDoClaude = (canal, formato, video, id, confirmar) => pedir(rascunho(canal, formato, video, '/pedido-video'), comJson('POST', { id, confirmar }))
export const descartarPedidoDoClaude = (canal, formato, video, id) => pedir(rascunho(canal, formato, video, '/pedido-descartar'), comJson('POST', { id }))
export const desfazerAlteracaoDoRascunho = (canal, formato, video, alteracao, dispensar = false) => pedir(rascunho(canal, formato, video, '/desfazer'), comJson('POST', { id: alteracao, dispensar }))
export const editarSomDoRascunho = (canal, formato, video, cap, som) => pedir(rascunho(canal, formato, video, `/som/${cap}`), comJson('POST', { som }))
const sons = (canal, formato, resto) => `/api/canais/${canal}/sons/${formato}/${resto}`
export const urlDoSom = (canal, formato, som) => sons(canal, formato, `arquivo/${som}`)
export const buscarSons = (canal, formato, dados) => pedir(sons(canal, formato, 'buscar'), comJson('POST', dados))
export const trazerSom = (canal, formato, dados) => pedir(sons(canal, formato, 'trazer'), comJson('POST', dados))
export const confirmarSom = (canal, formato, video, som) => pedir(sons(canal, formato, 'confirmar'), comJson('POST', { som, video }))
export const descartarSom = (canal, formato, som) => pedir(sons(canal, formato, 'descartar'), comJson('POST', { som }))
export const verLicenca = (canal, item) => pedir(`/api/canais/${canal}/licenca/${item}`)
export const informarLicenca = (canal, item, dados) => pedir(`/api/canais/${canal}/licenca/${item}`, comJson('POST', dados))
export const aprovarRascunho = (canal, formato, video) => pedir(rascunho(canal, formato, video, '/aprovar'), comJson('POST', {}))
export const urlDoRascunho = (canal, formato, video, versao) => `${rascunho(canal, formato, video, '/video')}?v=${versao}`
const capa = (canal, formato, video, resto = '') => `/api/canais/${canal}/capa/${formato}/${video}${resto}`
export const verCapa = (canal, formato, video) => pedir(capa(canal, formato, video))
export const urlDaCapa = (canal, formato, video, versao) => `${capa(canal, formato, video, '/imagem')}?v=${versao}`
export const ajustarCapa = (canal, formato, video, n, mudanca) => pedir(capa(canal, formato, video, `/itens/${n}`), comJson('POST', mudanca))
export const mudarItensDaCapa = (canal, formato, video, mudanca) => pedir(capa(canal, formato, video, '/itens'), comJson('POST', mudanca))
export const corrigirCapa = (canal, formato, video, texto) => pedir(capa(canal, formato, video, '/correcao'), comJson('POST', { texto }))
export const decidirImagemDaCapa = (canal, formato, video, n, aceitar) => pedir(capa(canal, formato, video, n == null ? '/confirmar' : `/confirmar/${n}`), comJson('POST', { aceitar }))
export const ajustarThumb = (canal, formato, video, mudanca) => pedir(capa(canal, formato, video, '/thumb'), comJson('POST', mudanca))
export const aprovarCapa = (canal, formato, video, aprovar = true) => pedir(capa(canal, formato, video, '/aprovar'), comJson('POST', { aprovar }))
export const aprovarRoteiro = (canal, formato, video) => pedir(roteiro(canal, formato, video, '/aprovar'), comJson('POST', {}))
export const conferirRoteiroDeNovo = (canal, formato, video, tudo = false) => pedir(roteiro(canal, formato, video, '/conferir'), comJson('POST', { tudo }))
const publicacao = (canal, formato, video = '') => `/api/canais/${canal}/publicacao/${formato}${video && `/${video}`}`
export const listarPublicados = (canal, formato) => pedir(publicacao(canal, formato))
export const verPublicacao = (canal, formato, video) => pedir(publicacao(canal, formato, video))
export const publicarVideo = (canal, formato, video, link) => pedir(publicacao(canal, formato, video), comJson('POST', { link }))
export const urlDaCapaPublicada = (canal, formato, video) => `${publicacao(canal, formato, video)}/capa`
export const urlDoResumo = (canal, formato, video) => `${publicacao(canal, formato, video)}/resumo`

export const verContas = () => pedir('/api/claude')
export const mudarConta = (acao, dados = {}) => pedir(`/api/claude/${acao}`, comJson('POST', dados))

const youtube = (canal, formato, video, resto = '') => `/api/canais/${canal}/youtube/${formato}/${video}${resto}`
export const verYoutube = (canal, formato, video) => pedir(youtube(canal, formato, video))
export const gerarTextosDoYoutube = (canal, formato, video) => pedir(youtube(canal, formato, video), comJson('POST', {}))
export const abrirPastaDoFinal = (canal, formato, video) => pedir(youtube(canal, formato, video, '/pasta'), comJson('POST', {}))

export const verCapaB = (canal, formato, video) => pedir(capa(canal, formato, video, '/b'))
export const urlDaCapaB = (canal, formato, video, versao) => `${capa(canal, formato, video, '/imagem-b')}?v=${versao}`
export const ajustarCapaB = (canal, formato, video, mudanca) => pedir(capa(canal, formato, video, '/b'), comJson('POST', mudanca))
