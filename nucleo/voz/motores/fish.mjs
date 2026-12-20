// Motor Fish Audio (TTS). Só modelos gratuitos: a chave vem do .env (FISH_API_KEY) e nunca é escrita em log ou erro.
// Contrato de todo motor de voz: { precisaDeChave, sintetizar({ texto, config, chave }) -> Buffer de áudio WAV }.
export const precisaDeChave = 'FISH_API_KEY'

const ESPERAS = [2000, 6000, 15000]

export async function sintetizar({ texto, config, chave }) {
  let ultimo = ''
  for (let tentativa = 0; tentativa <= ESPERAS.length; tentativa++) {
    let resposta
    try {
      resposta = await fetch('https://api.fish.audio/v1/tts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', model: config.modelo },
        body: JSON.stringify({ text: texto, reference_id: config.voz, format: 'wav', normalize: true }),
        signal: AbortSignal.timeout(180_000),
      })
    } catch (e) {
      ultimo = `sem resposta do Fish Audio (${e.name === 'TimeoutError' ? 'demorou demais' : 'sem conexão'})`
      if (tentativa < ESPERAS.length) { await new Promise((ok) => setTimeout(ok, ESPERAS[tentativa])); continue }
      throw new Error(ultimo)
    }
    if (resposta.ok) return Buffer.from(await resposta.arrayBuffer())
    const corpo = (await resposta.text().catch(() => '')).replace(chave, '***').slice(0, 200)
    ultimo = `Fish Audio respondeu ${resposta.status}${corpo ? `: ${corpo}` : ''}`
    // Limite de uso ou instabilidade: espera e tenta de novo. Erro de pedido ou de chave não adianta repetir.
    if ([429, 500, 502, 503, 504].includes(resposta.status) && tentativa < ESPERAS.length) {
      await new Promise((ok) => setTimeout(ok, ESPERAS[tentativa]))
      continue
    }
    if (resposta.status === 401) throw new Error('O Fish Audio recusou a chave (FISH_API_KEY no .env).')
    if (resposta.status === 402) throw new Error('O Fish Audio pediu pagamento para esse modelo. A Oficina não usa ferramenta paga: nada foi cobrado.')
    throw new Error(ultimo)
  }
  throw new Error(ultimo)
}
