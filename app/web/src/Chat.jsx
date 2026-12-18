import { useState } from 'react'

// Botão flutuante do chat do estúdio. A conversa (Sonnet 5.5, esforço médio) ainda não está ligada.
export function Chat() {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="chat">
      {aberto && (
        <section className="chat-painel" aria-label="Chat da Oficina">
          <strong>Chat da Oficina</strong>
          <p>Ainda não ligado.</p>
        </section>
      )}
      <button className="chat-botao" aria-expanded={aberto} aria-label="Chat da Oficina" title="Chat da Oficina" onClick={() => setAberto((v) => !v)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5h16v11H9l-5 4V5z" />
        </svg>
      </button>
    </div>
  )
}
