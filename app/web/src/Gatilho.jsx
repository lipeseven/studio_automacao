// Palavra gatilho: em vez de segundos, o Felipe escolhe a palavra do roteiro em que algo acontece. modo "fim": termina quando a palavra termina.
const limpa = (p) => String(p).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || String(p)
const seg = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const fmt = (t) => `${seg(t)}.${Math.floor((t % 1) * 10)}`

export function Gatilho({ palavras, t, aoMudar, de, ate, modo = 'inicio', ocupado }) {
  const cima = (x) => (modo === 'fim' ? palavras.reduce((r, w, k) => (w.i < x - 0.01 ? k : r), 0) : palavras.reduce((r, w, k) => (w.i <= x + 0.005 ? k : r), 0))
  const atual = cima(t)
  const lista = []
  palavras.forEach((w, k) => { if (k === atual || (w.i >= de - 0.01 && w.i < ate - 0.01)) lista.push(k) })
  return (
    <span className="rs-gat">
      <select value={atual} disabled={ocupado} onChange={(e) => { const w = palavras[Number(e.target.value)]; aoMudar(Math.round((modo === 'fim' ? w.f : w.i) * 100) / 100) }}>
        {lista.map((k) => <option key={k} value={k}>{limpa(palavras[k].p)} · {fmt(palavras[k].i)}</option>)}
      </select>
      <small>{Number(t).toFixed(2).replace('.', ',')} s</small>
    </span>
  )
}
