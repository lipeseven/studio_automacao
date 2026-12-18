import { useState } from 'react'

export function NovaIdeia({ criar }) {
  const [titulo, setTitulo] = useState(null) // null = fechado
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (titulo === null) {
    return (
      <button className="nova-ideia" onClick={() => setTitulo('')}>
        + Nova ideia
      </button>
    )
  }

  const fechar = () => {
    setTitulo(null)
    setErro('')
  }
  const enviar = async (e) => {
    e.preventDefault()
    if (!titulo.trim() || enviando) return
    setEnviando(true)
    try {
      await criar(titulo)
      fechar()
    } catch (falha) {
      setErro(falha.message)
    }
    setEnviando(false)
  }

  return (
    <form className="card formulario-ideia" onSubmit={enviar} onKeyDown={(e) => e.key === 'Escape' && fechar()}>
      <textarea
        aria-label="Ideia do vídeo"
        placeholder="Qual é a ideia?"
        autoFocus
        rows={3}
        maxLength={200}
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && enviar(e)}
      />
      {erro && <p className="ruim">{erro}</p>}
      <div>
        <button type="submit" disabled={enviando || !titulo.trim()}>
          Criar
        </button>
        <button type="button" onClick={fechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
