import { useEffect, useRef, useState } from 'react'

// Prévia ao vivo da cena: a peça desenhada no navegador com os valores que ainda não foram salvos. Campos em par (algoX e algoY,
// de 0 a 1) viram pontos arrastáveis em cima do quadro. Sem render e sem Claude.
const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor((s % 1) * 10)}`
const fracao = (v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 1

// Foco e recorte são da arte, não da tela: têm a miniatura própria na edição manual.
export const paresDePontos = (props) => Object.keys(props)
  .filter((k) => k.endsWith('X') && !/foco|recorte/i.test(k) && `${k.slice(0, -1)}Y` in props && fracao(props[k]) && fracao(props[`${k.slice(0, -1)}Y`]))
  .map((x) => ({ x, y: `${x.slice(0, -1)}Y` }))

const NEUTRA = { giro: 0, altura: 0, zoom: 1, x: 0, y: 0 }
const volta = (graus) => ((((graus + 180) % 360) + 360) % 360) - 180
const entreLimites = (v, min, max) => Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000

export function PreviaDaCena({ canal, formato, video, cap, cena, rotulos = {}, aoMudar, aoMoverCamera, salvar }) {
  const base = `/api/canais/${canal}/previa/${formato}/${video}/${cap}/${cena.id}`
  const dur = Math.max(0.1, cena.fim - cena.inicio)
  const [dados, setDados] = useState(null)
  const [pronta, setPronta] = useState(false)
  const [erro, setErro] = useState('')
  const [t, setT] = useState(() => Math.round(dur * 70) / 100)
  const [tocando, setTocando] = useState(false)
  const [arrastando, setArrastando] = useState('')
  const quadro = useRef(null)
  const caixa = useRef(null)
  const [modo, setModo] = useState('girar')
  const puxando = useRef(null)
  const camadaDaCamera = useRef(null)
  const camera = { ...NEUTRA, ...cena.camera3d }
  const mexeu = Object.keys(NEUTRA).some((k) => camera[k] !== NEUTRA[k])
  const comCamera = !!(dados?.tem3D && pronta && aoMoverCamera)
  const aproximar = (fator) => aoMoverCamera({ ...camera, zoom: entreLimites(camera.zoom * fator, 0.2, 5) })
  // A roda dá zoom no modelo, sem rolar a página: só um ouvinte não passivo consegue segurar a rolagem.
  const rodaRef = useRef(null)
  rodaRef.current = (e) => { e.preventDefault(); aproximar(e.deltaY < 0 ? 1.08 : 1 / 1.08) }
  useEffect(() => {
    const no = camadaDaCamera.current
    if (!no) return
    const roda = (e) => rodaRef.current(e)
    no.addEventListener('wheel', roda, { passive: false })
    return () => no.removeEventListener('wheel', roda)
  }, [comCamera])
  const puxar = (e) => {
    const p = puxando.current
    if (!p) return
    const r = caixa.current.getBoundingClientRect()
    const dx = (e.clientX - p.x) / r.width
    const dy = (e.clientY - p.y) / r.height
    aoMoverCamera(p.mover
      ? { ...p.de, x: entreLimites(p.de.x + dx, -1, 1), y: entreLimites(p.de.y + dy, -1, 1) }
      : { ...p.de, giro: entreLimites(volta(p.de.giro - dx * 180), -360, 360), altura: entreLimites(p.de.altura + dy * 90, -90, 90) })
  }

  useEffect(() => {
    let vivo = true
    fetch(`${base}/dados`).then(async (r) => {
      const d = await r.json().catch(() => null)
      if (!r.ok || !d) throw new Error(d?.erro ?? 'A prévia não respondeu. Se a Oficina foi atualizada, feche e abra de novo.')
      if (vivo) setDados(d)
    }).catch((e) => vivo && setErro(e.message))
    return () => { vivo = false }
  }, [base])

  useEffect(() => {
    const ouvir = (m) => {
      if (m.source !== quadro.current?.contentWindow) return
      if (m.data?.previaPronta) setPronta(true)
      if (m.data?.previaErro) setErro(`A peça não desenhou: ${m.data.previaErro}`)
    }
    window.addEventListener('message', ouvir)
    return () => window.removeEventListener('message', ouvir)
  }, [])

  const chave = JSON.stringify(cena)
  useEffect(() => {
    if (!pronta || !dados) return
    const { identidade, fps, titulo, duracao } = dados
    const q = Math.round(cena.inicio * fps) + Math.min(Math.round(t * fps), Math.max(0, Math.round(dur * fps) - 1))
    quadro.current.contentWindow.postMessage({ previa: { quadro: q, props: { fps, identidade, capitulo: { titulo, duracao, cenas: [cena] } } } }, window.location.origin)
  }, [pronta, dados, chave, t]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!tocando) return
    let antes = performance.now()
    let id = requestAnimationFrame(function passo(agora) {
      const passou = (agora - antes) / 1000
      antes = agora
      setT((x) => (x + passou) % dur)
      id = requestAnimationFrame(passo)
    })
    return () => cancelAnimationFrame(id)
  }, [tocando, dur])

  const nome = (k) => (rotulos[k] ?? k).replace(/\s*\([^)]*\)/g, '').replace(/[,:]?\s*X$/, '').trim()
  const mover = (e, par) => {
    const r = caixa.current.getBoundingClientRect()
    const conta = (v) => Math.round(Math.min(1, Math.max(0, v)) * 100) / 100
    aoMudar({ [par.x]: conta((e.clientX - r.left) / r.width), [par.y]: conta((e.clientY - r.top) / r.height) })
  }
  const pares = paresDePontos(cena.props)

  return (
    <div className="pv">
      <div className="pv-quadro" ref={caixa}>
        <iframe ref={quadro} src={`${base}/pagina`} title="Prévia da cena" />
        {comCamera && (
          <div ref={camadaDaCamera} className={`pv-camera${modo === 'mover' ? ' mover' : ''}`} title="Arraste para girar (Shift ou botão direito move); a roda dá zoom" onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setTocando(false); puxando.current = { x: e.clientX, y: e.clientY, de: camera, mover: modo === 'mover' || e.shiftKey || e.button === 2 } }}
            onPointerMove={puxar} onPointerUp={() => { puxando.current = null }} onPointerCancel={() => { puxando.current = null }} />
        )}
        {pronta && pares.map((par) => (
          <button key={par.x} type="button" className={`pv-ponto${arrastando === par.x ? ' ativo' : ''}`} style={{ left: `${cena.props[par.x] * 100}%`, top: `${cena.props[par.y] * 100}%` }}
            title={`Arraste: ${nome(par.x)}`}
            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setArrastando(par.x) }}
            onPointerMove={(e) => arrastando === par.x && mover(e, par)}
            onPointerUp={() => setArrastando('')} onPointerCancel={() => setArrastando('')}>
            <span>{nome(par.x)}</span>
          </button>
        ))}
      </div>
      {!pronta && !erro && <div className="rs-barra" role="progressbar" aria-label="Montando a prévia"><i /><span>Montando a prévia da cena</span></div>}
      {erro && <p className="ruim" role="alert">{erro}</p>}
      <div className="pv-tempo">
        <button type="button" disabled={!pronta} onClick={() => setTocando(!tocando)}>{tocando ? '❚❚ Parar' : '▶ Tocar'}</button>
        <input type="range" aria-label="Instante da cena" min="0" max={dur} step="0.02" value={t} disabled={!pronta} onChange={(e) => { setTocando(false); setT(Number(e.target.value)) }} />
        <output>{relogio(cena.inicio + t)}</output>
      </div>
      {comCamera && (
        <div className="pv-ferramentas" role="group" aria-label="Câmera do modelo 3D">
          <span>Arrastar:</span>
          {[['girar', 'Gira'], ['mover', 'Move']].map(([v, t]) => <button key={v} type="button" className={modo === v ? 'ativa' : ''} aria-pressed={modo === v} onClick={() => setModo(v)}>{t}</button>)}
          <button type="button" aria-label="Afastar" onClick={() => aproximar(1 / 1.15)}>−</button>
          <output>zoom {Math.round(camera.zoom * 100)}%</output>
          <button type="button" aria-label="Aproximar" onClick={() => aproximar(1.15)}>+</button>
          <button type="button" disabled={!mexeu} title="Desfaz o ajuste de câmera desta cena" onClick={() => aoMoverCamera(NEUTRA)}>Câmera da peça</button>
        </div>
      )}
      {salvar && <button type="button" className="principal pv-salvar" onClick={salvar}>Salvar cena</button>}
      <small>{comCamera ? 'Arraste o quadro para girar ou mover o modelo e use a roda para o zoom: o movimento da peça continua, a partir de onde você deixar. ' : ''}{pares.length ? 'Arraste os pontos, ou mude qualquer campo abaixo: o quadro muda na hora.' : 'Mude qualquer campo abaixo: o quadro muda na hora.'} Grava só em "Salvar cena". A prévia mostra a cena sozinha, sem a voz e sem as cenas por cima.</small>
    </div>
  )
}
