import { useEffect, useRef, useState } from 'react'
import { agirNoChat, verChat } from './api.js'

const relogio = (desde, agora) => { const s = Math.max(0, Math.floor((agora - new Date(desde)) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

// Botão flutuante do chat do estúdio. O Sonnet conversa; correção no vídeo só começa no botão, e quem a faz é o Diretor (Opus).
export function Chat({ canal = '', formato = '', video = '' }) {
  const [aberto, setAberto] = useState(false)
  const [mensagens, setMensagens] = useState([])
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [agora, setAgora] = useState(Date.now())
  const fim = useRef(null)
  const chave = `${canal}/${formato}/${video}`
  const lugar = { canal, formato, video }
  const rodando = mensagens.some((m) => m.estado === 'pensando' || m.estado === 'aplicando')

  useEffect(() => {
    setMensagens([])
    setErro('')
  }, [chave])
  useEffect(() => {
    if (!aberto) return
    let vale = true
    const ler = () => verChat(lugar).then((c) => { if (vale) { setMensagens(c.mensagens); setAgora(Date.now()) } }).catch((e) => vale && setErro(e.message))
    ler()
    const relogioDaTela = rodando && setInterval(ler, 1500)
    return () => { vale = false; clearInterval(relogioDaTela) }
  }, [aberto, chave, rodando])
  const ultima = mensagens.at(-1)
  useEffect(() => { fim.current?.scrollIntoView({ block: 'nearest' }) }, [aberto, mensagens.length, ultima?.estado])

  const agir = async (dados) => {
    setErro('')
    try { setMensagens((await agirNoChat(lugar, dados)).mensagens) } catch (e) { setErro(e.message) }
  }
  const enviar = (e) => {
    e.preventDefault()
    const t = texto.trim()
    if (!t || rodando) return
    setTexto('')
    agir({ texto: t })
  }

  return (
    <div className="chat">
      {aberto && (
        <section className="chat-painel" aria-label="Chat da Oficina">
          <strong>Chat da Oficina</strong>
          <div className="chat-conversa">
            {!mensagens.length && <p className="chat-vazio">{video ? 'Diga o que corrigir neste vídeo, por exemplo: "o rótulo dos nomes está pequeno em todos os capítulos".' : 'Pode perguntar. Para corrigir um vídeo, abra o card dele.'}</p>}
            {mensagens.map((m) => (
              <div key={m.id} className={`chat-msg${m.de === 'eu' ? ' chat-eu' : ''}${m.estado === 'erro' || m.erro ? ' chat-erro' : ''}`}>
                {m.texto && <p>{m.texto}</p>}
                {m.estado === 'pensando' && <><small>Pensando…</small><div className="chat-barra" /></>}
                {m.correcao && (
                  <div className="chat-correcao">
                    <small>Correção: {m.correcao}</small>
                    {m.estado === 'proposta' && <button onClick={() => agir({ acao: 'aplicar', id: m.id })} disabled={rodando}>Aplicar no vídeo inteiro</button>}
                    {m.estado === 'aplicando' && <><small>{m.etapa} · {relogio(m.desde, agora)}</small><div className="chat-barra" /></>}
                    {m.estado === 'aplicada' && (
                      <>
                        <p>✓ Aplicada nos capítulos {m.capitulos?.join(', ')}. {m.resultado}</p>
                        <small>Confira no Storyboard e renderize as alterações.</small>
                        <button onClick={() => agir({ acao: 'desfazer', id: m.id })}>Desfazer</button>
                      </>
                    )}
                    {m.erro && <small>{m.erro}</small>}
                  </div>
                )}
              </div>
            ))}
            <span ref={fim} />
          </div>
          {erro && <p className="aviso">{erro}</p>}
          <form className="chat-escrever" onSubmit={enviar}>
            <textarea rows="2" value={texto} placeholder="Escreva aqui" aria-label="Mensagem" onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && enviar(e)} />
            <button type="submit" disabled={!texto.trim() || rodando}>Enviar</button>
          </form>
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
