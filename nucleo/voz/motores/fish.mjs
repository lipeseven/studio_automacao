// Motor Fish Audio (TTS). Só modelos gratuitos: a chave vem do .env (FISH_API_KEY) e nunca é escrita em log ou erro.
// Contrato de todo motor de voz: { precisaDeChave, sintetizar({ texto, config, chave }) -> Buffer de áudio WAV }.
export const precisaDeChave = 'FISH_API_KEY'

const ESPERAS = [2000, 6000, 15000]

// O modelo grátis pode ficar minutos gerando e manda o áudio aos lotes: o limite é de silêncio (nada chegando), não de duração.
const SILENCIO = 5 * 60_000
const TETO = 30 * 60_000

async function comLimiteDeSilencio(silencio, fazer) {
  const corte = new AbortController()
  const desistir = () => corte.abort(new DOMException('parou de responder', 'TimeoutError'))
  const teto = setTimeout(desistir, TETO)
  let relogio = setTimeout(desistir, silencio)
  const vivo = () => { clearTimeout(relogio); relogio = setTimeout(desistir, silencio) }
  try {
    return await fazer(corte.signal, vivo)
  } finally {
    clearTimeout(teto)
    clearTimeout(relogio)
  }
}

export async function sintetizar({ texto, config, chave, silencio = SILENCIO, esperas = ESPERAS }) {
  let ultimo = ''
  for (let tentativa = 0; tentativa <= esperas.length; tentativa++) {
    let resposta
    let audio
    try {
      await comLimiteDeSilencio(silencio, async (signal, vivo) => {
        resposta = await fetch('https://api.fish.audio/v1/tts', {
          method: 'POST',
          headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', model: config.modelo },
          body: JSON.stringify({ text: texto, reference_id: config.voz, format: 'wav', normalize: true }),
          signal,
        })
        vivo()
        if (!resposta.ok) return
        const partes = []
        for await (const parte of resposta.body) {
          vivo()
          partes.push(parte)
        }
        audio = Buffer.concat(partes)
      })
    } catch (e) {
      ultimo = `o Fish Audio não entregou o áudio (${e.name === 'TimeoutError' ? 'parou de responder' : 'a conexão caiu'})`
      if (tentativa < esperas.length) { await new Promise((ok) => setTimeout(ok, esperas[tentativa])); continue }
      throw new Error(ultimo)
    }
    if (audio) return audio
    const corpo = (await resposta.text().catch(() => '')).replace(chave, '***').slice(0, 200)
    ultimo = `Fish Audio respondeu ${resposta.status}${corpo ? `: ${corpo}` : ''}`
    // Limite de uso ou instabilidade: espera e tenta de novo. Erro de pedido ou de chave não adianta repetir.
    if ([429, 500, 502, 503, 504].includes(resposta.status) && tentativa < esperas.length) {
      await new Promise((ok) => setTimeout(ok, esperas[tentativa]))
      continue
    }
    if (resposta.status === 401) throw new Error('O Fish Audio recusou a chave (FISH_API_KEY no .env).')
    if (resposta.status === 402) throw new Error('O Fish Audio pediu pagamento para esse modelo. A Oficina não usa ferramenta paga: nada foi cobrado.')
    throw new Error(ultimo)
  }
  throw new Error(ultimo)
}
