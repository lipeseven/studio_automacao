import { useCallback, useEffect, useRef, useState } from 'react'
import { FUSAO } from '../../../nucleo/voz/pedacos.mjs'

// Toca a gravação com os cortes de agora, sem o servidor processar nada: o arquivo inteiro fica na memória e cada trecho é agendado na hora, com a
// mesma entrada e saída suaves do áudio final. `aoAndar(segundo da gravação)` move o cursor; null quando para.
export function useTocador(url, duracao, aoAndar) {
  const [estado, setEstado] = useState({ pronto: false, pct: 0, erro: '', tocando: null })
  const som = useRef({ ctx: null, buffer: null, nos: [], plano: [], quadro: 0 })
  const andar = useRef(aoAndar)
  andar.current = aoAndar

  const parar = useCallback(() => {
    const s = som.current
    cancelAnimationFrame(s.quadro)
    clearTimeout(s.fim)
    for (const no of s.nos) { try { no.stop() } catch { /* já parou */ } }
    s.nos = []
    s.plano = []
    andar.current?.(null)
    setEstado((e) => (e.tocando ? { ...e, tocando: null } : e))
  }, [])

  useEffect(() => {
    const s = som.current
    const abortar = new AbortController()
    setEstado({ pronto: false, pct: 0, erro: '', tocando: null })
    s.ctx = new AudioContext({ sampleRate: duracao > 900 ? 24000 : 48000 })
    ;(async () => {
      const r = await fetch(url, { signal: abortar.signal })
      if (!r.ok) throw new Error('Não consegui abrir o áudio deste capítulo.')
      const total = Number(r.headers.get('content-length'))
      const partes = []
      let veio = 0
      for (const leitor = r.body.getReader(); ;) {
        const { done, value } = await leitor.read()
        if (done) break
        partes.push(value)
        veio += value.length
        if (total) setEstado((e) => ({ ...e, pct: Math.round((veio / total) * 90) }))
      }
      s.buffer = await s.ctx.decodeAudioData(await new Blob(partes).arrayBuffer())
      setEstado({ pronto: true, pct: 100, erro: '', tocando: null })
    })().catch((e) => abortar.signal.aborted || setEstado({ pronto: false, pct: 0, erro: e.message, tocando: null }))
    return () => {
      abortar.abort()
      cancelAnimationFrame(s.quadro)
      clearTimeout(s.fim)
      s.buffer = null
      s.ctx?.close()
    }
  }, [url, duracao])

  // trechos: [{ de, ate }] em segundos da gravação, na ordem em que tocam. `nome` diz qual botão está tocando.
  const tocar = useCallback((trechos, nome = 'trecho') => {
    parar()
    const s = som.current
    const lista = trechos.filter((t) => t.ate - t.de > 0.01)
    if (!s.buffer || !lista.length) return
    s.ctx.resume()
    let quando = s.ctx.currentTime + 0.05
    for (const t of lista) {
      const dura = Math.min(t.ate, s.buffer.duration) - t.de
      if (dura <= 0) continue
      const no = s.ctx.createBufferSource()
      const volume = s.ctx.createGain()
      const suave = Math.min(FUSAO, dura / 2)
      no.buffer = s.buffer
      no.connect(volume).connect(s.ctx.destination)
      volume.gain.setValueAtTime(0, quando)
      volume.gain.linearRampToValueAtTime(1, quando + suave)
      volume.gain.setValueAtTime(1, quando + dura - suave)
      volume.gain.linearRampToValueAtTime(0, quando + dura)
      no.start(quando, t.de, dura)
      s.nos.push(no)
      s.plano.push({ quando, de: t.de, dura })
      quando += dura
    }
    const passo = () => {
      const agora = s.ctx.currentTime
      const p = s.plano.findLast((x) => x.quando <= agora) ?? s.plano[0]
      if (p) andar.current?.(p.de + Math.max(0, Math.min(p.dura, agora - p.quando)))
      s.quadro = requestAnimationFrame(passo)
    }
    passo()
    s.fim = setTimeout(parar, (quando - s.ctx.currentTime) * 1000 + 60)
    setEstado((e) => ({ ...e, tocando: nome }))
  }, [parar])

  return { ...estado, tocar, parar }
}
