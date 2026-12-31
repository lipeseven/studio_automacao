import { useEffect, useRef, useState } from 'react'

// Prévia ao vivo da cena: a peça desenhada no navegador com os valores que ainda não foram salvos. Campos em par (algoX e algoY,
// de 0 a 1) viram pontos arrastáveis em cima do quadro. Sem render e sem Claude.
const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor((s % 1) * 10)}`
const fracao = (v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 1

// Foco e recorte são da arte, não da tela: têm a miniatura própria na edição manual.
export const paresDePontos = (props) => Object.keys(props)
  .filter((k) => k.endsWith('X') && !/foco|recorte/i.test(k) && `${k.slice(0, -1)}Y` in props && fracao(props[k]) && fracao(props[`${k.slice(0, -1)}Y`]))
  .map((x) => ({ x, y: `${x.slice(0, -1)}Y` }))

export function PreviaDaCena({ canal, formato, video, cap, cena, rotulos = {}, aoMudar }) {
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
      <small>{pares.length ? 'Arraste os pontos, ou mude qualquer campo abaixo: o quadro muda na hora.' : 'Mude qualquer campo abaixo: o quadro muda na hora.'} Grava só em "Salvar cena". A prévia mostra a cena sozinha, sem a voz e sem as cenas por cima.</small>
    </div>
  )
}
