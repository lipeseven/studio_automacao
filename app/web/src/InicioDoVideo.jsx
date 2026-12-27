import { useEffect, useRef, useState } from 'react'
import { arquivoDoItem } from './api.js'

const QUADRO = 1 / 60
const MAXIMO = 12
const relogio = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0').replace('.', ',')}`
// "2:10", "1:21,5" ou "81.5" em segundos; null quando não dá para ler.
const lerTempo = (t) => {
  const p = String(t).trim().replace(',', '.').split(':').map(Number)
  return p.length <= 3 && p.every((n) => Number.isFinite(n) && n >= 0) && String(t).trim() ? p.reduce((s, n) => s * 60 + n, 0) : null
}
const ms = (s) => Math.round(s * 1000) / 1000

function Tempo({ valor, rotulo, ocupado, mudar }) {
  const [texto, setTexto] = useState(relogio(valor))
  useEffect(() => setTexto(relogio(valor)), [valor])
  const gravar = () => {
    const s = lerTempo(texto)
    if (s === null || relogio(s) === relogio(valor)) return setTexto(relogio(valor))
    mudar(s)
  }
  return <input aria-label={rotulo} value={texto} disabled={ocupado} onChange={(e) => setTexto(e.target.value)} onBlur={gravar} onKeyDown={(e) => e.key === 'Enter' && gravar()} />
}

// Player da edição manual: de onde o vídeo toca na cena. Um trecho é só o começo; com mais de um, o vídeo pula de um para o outro.
export function InicioDoVideo({ canal, item, rotulo, trechos, duracaoDaCena, ocupado, aoMudar }) {
  const video = useRef(null)
  const relogioDaPrevia = useRef(0)
  const [duracao, setDuracao] = useState(null)
  const [cursor, setCursor] = useState(trechos[0].de)
  const [sel, setSel] = useState(0)
  const [tocando, setTocando] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const atual = Math.min(sel, trechos.length - 1)
  const fimDoVideo = Math.max(0, (duracao ?? 0) - QUADRO)
  const dentro = (s) => ms(Math.max(0, Math.min(s, fimDoVideo)))
  const parar = () => {
    cancelAnimationFrame(relogioDaPrevia.current)
    video.current?.pause()
    setTocando(false)
  }
  useEffect(() => () => cancelAnimationFrame(relogioDaPrevia.current), [])
  // Parado, o player mostra o cursor.
  useEffect(() => {
    if (!tocando && video.current && duracao !== null) video.current.currentTime = cursor
  }, [cursor, tocando, duracao])
  const ir = (s) => {
    parar()
    setCursor(dentro(s))
  }
  const mudar = (i, novo) => {
    const t = { ...trechos[i], ...novo }
    t.de = dentro(t.de)
    t.ate = ms(Math.max(t.de + 0.1, Math.min(t.ate, duracao ?? t.ate)))
    aoMudar(trechos.map((x, k) => (k === i ? t : x)))
    setSel(i)
    ir(novo.de !== undefined ? t.de : t.ate)
  }
  // Começar mais adiante mantém o tamanho do trecho.
  const comecar = (i, s) => mudar(i, { de: s, ate: s < trechos[i].ate - 0.1 ? trechos[i].ate : s + (trechos[i].ate - trechos[i].de) })
  const acrescentar = () => {
    const usado = trechos.reduce((s, t) => s + t.ate - t.de, 0)
    const de = dentro(cursor)
    aoMudar([...trechos, { de, ate: ms(Math.max(de + 0.1, Math.min(duracao, de + Math.max(2, duracaoDaCena - usado)))) }])
    setSel(trechos.length)
  }
  const trocar = (i, j) => {
    const lista = [...trechos]
    ;[lista[i], lista[j]] = [lista[j], lista[i]]
    aoMudar(lista)
    setSel(j)
  }
  // Play comum: toca o vídeo inteiro a partir do cursor, que acompanha; pausar fica onde parou.
  const tocar = () => {
    const v = video.current
    if (tocando) {
      const s = dentro(v.currentTime)
      parar()
      return setCursor(s)
    }
    if (cursor >= fimDoVideo - QUADRO) v.currentTime = 0
    const passo = () => {
      setCursor(dentro(v.currentTime))
      if (v.ended) return parar()
      relogioDaPrevia.current = requestAnimationFrame(passo)
    }
    v.play().then(() => { setTocando('livre'); relogioDaPrevia.current = requestAnimationFrame(passo) }, () => setFalhou(true))
  }
  // Toca já emendado, pelo tempo que a cena dura.
  const ver = () => {
    if (tocando === 'trecho') return parar()
    const v = video.current
    // Vindo do play comum, só troca de modo: parar() devolveria o vídeo ao cursor por cima do começo do trecho.
    cancelAnimationFrame(relogioDaPrevia.current)
    v.pause()
    let i = 0
    let antes = 0
    v.currentTime = trechos[0].de
    const passo = () => {
      const t = trechos[i]
      if (antes + Math.max(0, v.currentTime - t.de) >= duracaoDaCena || v.ended) return parar()
      if (i < trechos.length - 1 && v.currentTime >= t.ate && !v.seeking) {
        antes += t.ate - t.de
        i += 1
        v.currentTime = trechos[i].de
        setSel(i)
      }
      relogioDaPrevia.current = requestAnimationFrame(passo)
    }
    v.play().then(() => { setTocando('trecho'); setSel(0); relogioDaPrevia.current = requestAnimationFrame(passo) }, () => setFalhou(true))
  }
  const soma = trechos.reduce((s, t) => s + t.ate - t.de, 0)
  const ultimo = trechos.at(-1)
  const doUltimo = duracaoDaCena - (soma - (ultimo.ate - ultimo.de)) // o que o último trecho tem que cobrir
  const falta = duracao === null ? 0 : doUltimo - (duracao - ultimo.de)
  return (
    <div className="iv-bloco">
      <b>{rotulo}: o que toca</b>
      <video
        ref={video} src={arquivoDoItem(canal, item)} muted playsInline preload="auto"
        onLoadedMetadata={(e) => setDuracao(e.currentTarget.duration)}
        onError={() => setFalhou(true)} onClick={() => duracao !== null && tocar()}
      />
      {falhou && <p className="iv-aviso">O navegador não conseguiu abrir este vídeo.</p>}
      {duracao === null ? (!falhou && <p className="apagado">Carregando o vídeo…</p>) : (
        <>
          <input className="iv-barra" type="range" min={0} max={duracao} step={QUADRO} value={cursor} disabled={ocupado} onChange={(e) => ir(Number(e.target.value))} aria-label="Posição no vídeo" />
          <div className="iv-linha">
            <button type="button" onClick={tocar}>{tocando ? '❚❚ Pausar' : '▶ Play'}</button>
            <button type="button" disabled={ocupado} onClick={() => ir(cursor - 1)}>−1 s</button>
            <button type="button" disabled={ocupado} onClick={() => ir(cursor - QUADRO)}>−1 quadro</button>
            <button type="button" disabled={ocupado} onClick={() => ir(cursor + QUADRO)}>+1 quadro</button>
            <button type="button" disabled={ocupado} onClick={() => ir(cursor + 1)}>+1 s</button>
            <button type="button" onClick={ver}>{tocando === 'trecho' ? 'Parar' : `▶ Ver o trecho (${duracaoDaCena.toFixed(1)} s)`}</button>
            <button type="button" disabled={ocupado} onClick={() => comecar(atual, tocando ? video.current.currentTime : cursor)}>Começar aqui</button>
            <button type="button" disabled={ocupado} onClick={() => mudar(atual, { ate: tocando ? video.current.currentTime : cursor })}>Terminar aqui</button>
            <span className="iv-tempo">{relogio(cursor)} de {relogio(duracao)}</span>
          </div>
          <ul className="iv-lista">
            {trechos.map((t, i) => (
              <li key={i} className={`iv-trecho${i === atual ? ' ativo' : ''}`} onClick={() => setSel(i)}>
                <button type="button" title="Mostrar o começo deste trecho" onClick={() => ir(t.de)}>Trecho {i + 1}</button>
                de <Tempo valor={t.de} rotulo={`Começo do trecho ${i + 1}`} ocupado={ocupado} mudar={(s) => comecar(i, s)} />
                até <Tempo valor={t.ate} rotulo={`Fim do trecho ${i + 1}`} ocupado={ocupado} mudar={(s) => mudar(i, { ate: s })} />
                <span>{(t.ate - t.de).toFixed(1)} s</span>
                {trechos.length > 1 && (
                  <>
                    <button type="button" disabled={ocupado || i === 0} aria-label={`Subir o trecho ${i + 1}`} onClick={() => trocar(i, i - 1)}>↑</button>
                    <button type="button" disabled={ocupado || i === trechos.length - 1} aria-label={`Descer o trecho ${i + 1}`} onClick={() => trocar(i, i + 1)}>↓</button>
                    <button type="button" disabled={ocupado} onClick={(e) => { e.stopPropagation(); parar(); aoMudar(trechos.filter((_, k) => k !== i)); setSel(0) }}>Tirar</button>
                  </>
                )}
              </li>
            ))}
          </ul>
          <button type="button" className="iv-mais" disabled={ocupado || trechos.length >= MAXIMO} title="Começa na posição atual do player" onClick={acrescentar}>+ Acrescentar trecho daqui</button>
          {trechos.length > 1 && <p className="apagado">Trechos somam {soma.toFixed(1)} s · a cena dura {duracaoDaCena.toFixed(1)} s</p>}
          {trechos.length > 1 && soma < duracaoDaCena - 0.05 && <p className="iv-aviso">Faltam {(duracaoDaCena - soma).toFixed(1)} s: o último trecho continua o vídeo até o fim da cena.</p>}
          {trechos.length > 1 && soma > duracaoDaCena + 0.05 && <p className="iv-aviso">A cena acaba antes: sobram {(soma - duracaoDaCena).toFixed(1)} s que não aparecem.</p>}
          {falta > 0.05 && <p className="iv-aviso">O vídeo acaba {falta.toFixed(1)} s antes da cena.</p>}
        </>
      )}
    </div>
  )
}
