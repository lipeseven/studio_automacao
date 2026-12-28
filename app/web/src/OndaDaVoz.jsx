import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { contem, fundir } from '../../../nucleo/voz/pedacos.mjs'

const ALTURA = 150
const MINI = 34
const PEGA = 7 // pixels em volta da borda que contam como "peguei a borda"
const FICA = '#2fe3ff'
const SAI = 'rgb(255 122 122 / 0.45)'

function preparar(tela, altura) {
  const largura = tela.clientWidth
  const d = window.devicePixelRatio || 1
  if (tela.width !== Math.round(largura * d) || tela.height !== Math.round(altura * d)) { tela.width = Math.round(largura * d); tela.height = Math.round(altura * d) }
  const c = tela.getContext('2d')
  c.setTransform(d, 0, 0, d, 0, 0)
  c.clearRect(0, 0, largura, altura)
  return [c, largura]
}

// A gravação inteira (faixa de cima) e a parte aberta (embaixo): azul é o que fica, vermelho é o que sai. Arrastar uma borda muda o corte;
// arrastar no meio marca um intervalo; clicar põe o cursor.
export function OndaDaVoz({ cap, pedacos, vista, setVista, marcado, setMarcado, cursor, setCursor, agora, moverBorda, ocupado }) {
  const grande = useRef(null)
  const mini = useRef(null)
  const [puxando, setPuxando] = useState(null) // { indice, lado, t }
  const [sobre, setSobre] = useState(null)
  const [largura, setLargura] = useState(0)
  const { nivel, duracao, limiar, ouvidas } = cap
  const teto = Math.max(...nivel.slice(0, 200_000), 1)
  const piso = Math.max(0, limiar - 14)
  const alto = (v) => Math.max(0.02, Math.min(1, Math.max(0, (v - piso) / Math.max(1, teto - piso)) ** 2))
  const trechos = fundir(pedacos)

  useLayoutEffect(() => {
    const medir = new ResizeObserver(() => setLargura(grande.current?.clientWidth ?? 0))
    medir.observe(grande.current)
    return () => medir.disconnect()
  }, [])

  useEffect(() => {
    const [c, w] = preparar(grande.current, ALTURA)
    const px = (t) => ((t - vista.de) / vista.dura) * w
    // Durante o arraste, a borda aparece onde está o ponteiro.
    const mostrados = puxando ? trechos.map((t, i) => (i === puxando.indice ? { ...t, [puxando.lado]: puxando.t } : t)) : trechos
    for (const t of mostrados) {
      const [a, b] = [px(t.de), px(t.ate)]
      if (b < 0 || a > w) continue
      c.fillStyle = 'rgb(47 227 255 / 0.09)'
      c.fillRect(a, 0, b - a, ALTURA)
    }
    const meio = (ALTURA - 26) / 2
    for (let x = 0; x < w; x += 2) {
      const de = vista.de + (x / w) * vista.dura
      const [k0, k1] = [Math.floor(de * 100), Math.max(Math.floor(de * 100) + 1, Math.floor((de + (2 / w) * vista.dura) * 100))]
      let v = 0
      for (let k = k0; k < k1; k++) v = Math.max(v, nivel[k] ?? 0)
      const h = alto(v) * (meio - 6)
      c.fillStyle = contem(mostrados, de) ? FICA : SAI
      c.fillRect(x, meio - h, 1.4, h * 2)
    }
    if (marcado) { c.fillStyle = 'rgb(255 214 102 / 0.22)'; c.fillRect(px(marcado.de), 0, Math.max(2, px(marcado.ate) - px(marcado.de)), ALTURA) }
    for (const [i, t] of mostrados.entries()) for (const lado of ['de', 'ate']) {
      const x = px(t[lado])
      if (x < -4 || x > w + 4) continue
      const vivo = (puxando ?? sobre)?.indice === i && (puxando ?? sobre)?.lado === lado
      c.fillStyle = vivo ? '#ffd666' : '#b9f6ff'
      c.fillRect(x - (vivo ? 1.5 : 0.75), 0, vivo ? 3 : 1.5, ALTURA - 24)
      c.beginPath()
      c.roundRect(lado === 'de' ? x : x - 7, meio - 14, 7, 28, 3)
      c.fill()
    }
    // As palavras embaixo da onda, quando há espaço para ler.
    if (vista.dura < 40) {
      c.font = '12px "Segoe UI", sans-serif'
      c.textBaseline = 'middle'
      let livre = 0
      for (const p of [...ouvidas].sort((a, b) => a.i - b.i)) {
        const x = px(p.i)
        if (x < -80 || x > w || x < livre) continue
        const fica = contem(pedacos, (p.i + p.f) / 2)
        c.fillStyle = fica ? '#dff9ff' : '#ff9c9c'
        c.fillText(p.p, x, ALTURA - 11)
        const m = c.measureText(p.p).width
        if (!fica) c.fillRect(x, ALTURA - 11, m, 1)
        livre = x + m + 5
      }
    }
    // Posição no tempo.
    c.fillStyle = 'rgb(255 255 255 / 0.35)'
    c.font = '10px "Segoe UI", sans-serif'
    const passo = [1, 2, 5, 10, 30, 60, 120].find((s) => (s / vista.dura) * w > 60) ?? 300
    for (let t = Math.ceil(vista.de / passo) * passo; t < vista.de + vista.dura; t += passo) c.fillText(`${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`, px(t) + 2, 8)
  }, [cap, pedacos, vista, marcado, puxando, sobre, largura])

  useEffect(() => {
    const [c, w] = preparar(mini.current, MINI)
    for (let x = 0; x < w; x++) {
      const de = (x / w) * duracao
      let v = 0
      for (let k = Math.floor(de * 100); k < Math.max(Math.floor(de * 100) + 1, ((x + 1) / w) * duracao * 100); k++) v = Math.max(v, nivel[k] ?? 0)
      const h = alto(v) * (MINI - 8)
      c.fillStyle = contem(pedacos, de + duracao / w / 2) ? FICA : SAI
      c.fillRect(x, (MINI - h) / 2, 1, h)
    }
  }, [cap, pedacos, largura])

  const segundo = (e) => { const r = grande.current.getBoundingClientRect(); return Math.max(0, Math.min(duracao, vista.de + ((e.clientX - r.left) / r.width) * vista.dura)) }
  const borda = (e) => {
    const perto = (PEGA / (grande.current.clientWidth || 1)) * vista.dura
    const t = segundo(e)
    let melhor = null
    trechos.forEach((x, indice) => { for (const lado of ['de', 'ate']) { const d = Math.abs(x[lado] - t); if (d <= perto && (!melhor || d < melhor.d)) melhor = { indice, lado, d } } })
    return melhor
  }
  const inicio = useRef(null)
  const descer = (e) => {
    if (e.button !== 0) return
    grande.current.setPointerCapture(e.pointerId)
    const b = !ocupado && borda(e)
    if (b) return setPuxando({ indice: b.indice, lado: b.lado, t: segundo(e) })
    inicio.current = { t: segundo(e), x: e.clientX }
  }
  const mover = (e) => {
    if (puxando) return setPuxando({ ...puxando, t: segundo(e) })
    if (inicio.current) { if (Math.abs(e.clientX - inicio.current.x) > 4) { const t = segundo(e); setMarcado({ de: Math.min(t, inicio.current.t), ate: Math.max(t, inicio.current.t) }) } return }
    const b = borda(e)
    if (b?.indice !== sobre?.indice || b?.lado !== sobre?.lado) setSobre(b)
  }
  const soltar = (e) => {
    if (puxando) { moverBorda(puxando.indice, puxando.lado, puxando.t); setPuxando(null) }
    else if (inicio.current && Math.abs(e.clientX - inicio.current.x) <= 4) { setMarcado(null); setCursor(segundo(e)) }
    inicio.current = null
  }

  const mudarVista = useCallback((centro, dura) => {
    dura = Math.max(2, Math.min(duracao, dura))
    setVista({ de: Math.max(0, Math.min(duracao - dura, centro - dura / 2)), dura })
  }, [duracao])
  // A roda do mouse aproxima só com Ctrl; sem ele, a página rola normalmente. Precisa do listener direto: o do React não deixa impedir o zoom.
  useEffect(() => {
    const alvo = grande.current
    const roda = (e) => {
      if (!e.ctrlKey && !e.shiftKey) return
      e.preventDefault()
      if (e.shiftKey) return mudarVista(vista.de + vista.dura / 2 + ((e.deltaY || e.deltaX) / 500) * vista.dura, vista.dura)
      const t = segundo(e)
      const dura = vista.dura * (e.deltaY > 0 ? 1.25 : 0.8)
      mudarVista(t + (vista.de + vista.dura / 2 - t) * (dura / vista.dura), dura)
    }
    alvo.addEventListener('wheel', roda, { passive: false })
    return () => alvo.removeEventListener('wheel', roda)
  }, [vista, mudarVista])

  const noMini = (e) => { if (e.buttons !== 1 && e.type !== 'pointerdown') return; const r = mini.current.getBoundingClientRect(); mudarVista(((e.clientX - r.left) / r.width) * duracao, vista.dura) }
  const pct = (t, de, dura) => `${((t - de) / dura) * 100}%`
  const ponto = agora ?? cursor
  const visivel = ponto >= vista.de && ponto <= vista.de + vista.dura
  return (
    <div className="gv-onda">
      <div className="gv-mini" onPointerDown={noMini} onPointerMove={noMini} title="A gravação inteira. Clique ou arraste para ir a outro ponto.">
        <canvas ref={mini} style={{ height: MINI }} />
        <i className="gv-janela" style={{ left: pct(vista.de, 0, duracao), width: `${(vista.dura / duracao) * 100}%` }} />
        <i className="gv-cursor" style={{ left: pct(ponto, 0, duracao) }} />
      </div>
      <div className="gv-grande">
        <canvas ref={grande} style={{ height: ALTURA, cursor: puxando || sobre ? 'ew-resize' : 'text' }} onPointerDown={descer} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={() => { setPuxando(null); inicio.current = null }} onPointerLeave={() => !puxando && setSobre(null)} aria-label="Forma de onda: azul fica, vermelho sai" role="img" />
        {visivel && <i className={`gv-cursor${agora != null ? ' toca' : ''}`} style={{ left: pct(ponto, vista.de, vista.dura) }} />}
      </div>
      <div className="gv-zoom">
        <span><i className="fica" /> fica</span>
        <span><i className="sai" /> sai</span>
        <small>Arraste uma borda para acertar o corte · arraste no meio para marcar um pedaço · Ctrl + roda aproxima</small>
        <button type="button" aria-label="Afastar" title="Afastar" onClick={() => mudarVista(vista.de + vista.dura / 2, vista.dura * 1.6)}>−</button>
        <button type="button" aria-label="Aproximar" title="Aproximar" onClick={() => mudarVista(visivel ? ponto : vista.de + vista.dura / 2, vista.dura / 1.6)}>+</button>
        <button type="button" onClick={() => mudarVista(duracao / 2, duracao)}>Tudo</button>
      </div>
    </div>
  )
}
