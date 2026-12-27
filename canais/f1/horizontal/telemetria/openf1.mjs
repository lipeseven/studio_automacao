// Cliente da OpenF1 (https://openf1.org/docs/): só o histórico gratuito, sem chave, de 2023 em diante.
// Limite gratuito: 3 pedidos por segundo e 30 por minuto. Aqui a folga é de propósito, e quem passa do limite espera a vez.
// Cada resposta fica guardada na pasta do vídeo: se a busca cair no meio, a próxima retoma só do que faltou.
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { gravarJson, lerJson, sha } from '@studio/base'

export const API = 'https://api.openf1.org/v1'
const POR_MINUTO = 27
const ENTRE_PEDIDOS = 400 // ms
const TENTATIVAS = 5
const PRAZO = 60_000

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))

// O limite é do computador inteiro: uma catraca só, mesmo com dois vídeos buscando ao mesmo tempo.
export function criarCatraca({ porMinuto = POR_MINUTO, entre = ENTRE_PEDIDOS, agora = Date.now, esperar = dormir } = {}) {
  const feitos = []
  let vez = Promise.resolve()
  return (avisar = () => {}) => {
    const minha = vez.then(async () => {
      while (feitos.length && agora() - feitos[0] >= 60_000) feitos.shift()
      const falta = Math.max(
        feitos.length ? feitos.at(-1) + entre - agora() : 0,
        feitos.length >= porMinuto ? feitos[feitos.length - porMinuto] + 60_000 - agora() : 0,
      )
      if (falta > 1500) avisar(`Limite gratuito da OpenF1: esperando ${Math.ceil(falta / 1000)} s`)
      if (falta > 0) await esperar(falta)
      feitos.push(agora())
    })
    vez = minha.catch(() => {})
    return minha
  }
}
const catracaComum = criarCatraca()

export class SemDado extends Error {}

// Devolve pedir(caminho, filtros, avisar). `filtros` é uma lista de textos prontos ("session_key=9492", "date>=2024-04-06T06:00:00").
export function criarCliente({ guardar, buscarNaRede = fetch, catraca = catracaComum, esperar = dormir }) {
  return async function pedir(caminho, filtros, avisar = () => {}) {
    const endereco = `${API}/${caminho}?${filtros.map((f) => encodeURI(f)).join('&')}`
    const arquivo = join(guardar, `${caminho}-${sha(endereco)}.json`)
    const guardado = await lerJson(arquivo, null)
    if (guardado?.linhas?.length) return guardado.linhas
    let motivo = ''
    for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
      await catraca(avisar)
      let r = null
      let corpo = null
      try {
        r = await buscarNaRede(endereco, { signal: AbortSignal.timeout(PRAZO), headers: { accept: 'application/json' } })
        corpo = await r.json().catch(() => null)
      } catch (e) {
        motivo = `sem resposta (${e.cause?.code ?? e.name ?? e.message})`
      }
      if (r?.ok && Array.isArray(corpo)) {
        if (!corpo.length) throw new SemDado(`A OpenF1 não tem esse dado (${caminho}).`)
        await mkdir(guardar, { recursive: true })
        await gravarJson(arquivo, { endereco, em: new Date().toISOString(), linhas: corpo })
        return corpo
      }
      if (r) {
        const detalhe = typeof corpo?.detail === 'string' ? corpo.detail : ''
        if (r.status === 404) throw new SemDado(`A OpenF1 não tem esse dado (${caminho}${detalhe ? `: ${detalhe}` : ''}).`)
        if (r.status === 401 || r.status === 403) throw new Error(`A OpenF1 recusou o acesso gratuito agora (${r.status}${detalhe ? `: ${detalhe}` : ''}). Isso pode acontecer enquanto há sessão ao vivo; tente depois dela.`)
        motivo = `resposta ${r.status}${detalhe ? `: ${detalhe}` : ''}`
        if (r.status < 500 && r.status !== 429 && r.status !== 408) throw new Error(`A OpenF1 não aceitou o pedido (${motivo}).`)
      }
      if (tentativa === TENTATIVAS) break
      const pedida = Number(r?.headers?.get?.('retry-after'))
      const pausa = r?.status === 429 ? Math.min(120, pedida > 0 ? pedida : 15 * tentativa) : [2, 5, 12, 25][tentativa - 1]
      avisar(`OpenF1: ${motivo}; tento de novo em ${pausa} s`)
      await esperar(pausa * 1000)
    }
    throw new Error(`A OpenF1 não respondeu depois de ${TENTATIVAS} tentativas (${motivo}).`)
  }
}
