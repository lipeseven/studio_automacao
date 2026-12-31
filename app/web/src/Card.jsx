import { useState } from 'react'
import { Icone } from './Icone.jsx'
import { seguir } from './telas.js'

const COR = { feito: 'feito', voce: 'voce', fila: 'voce', rodando: 'roda', parado: '' }

export function quando(iso) {
  const data = new Date(iso)
  const hoje = data.toDateString() === new Date().toDateString()
  return data.toLocaleString('pt-BR', hoje ? { hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit' })
}

export const feitos = (video) => video.passos.filter((p) => p.estado === 'feito').length
// Passos esperando o Felipe, mais os avisos do canal (o que falta para este vídeo).
export const pendencias = (video) => video.passos.filter((p) => p.estado === 'voce').length + (video.avisos?.length ?? 0)

// Reticências com Travar e Excluir. Usado no card e na tela do vídeo.
export function Menu({ video, travar, excluir }) {
  const [aberto, setAberto] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const fechar = () => {
    setAberto(false)
    setConfirmando(false)
  }
  return (
    <div
      className="menu"
      onClick={(e) => e.stopPropagation()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && fechar()}
      onKeyDown={(e) => e.key === 'Escape' && fechar()}
    >
      <button className="reticencias" aria-label={`Opções de ${video.titulo}`} aria-expanded={aberto} onClick={() => (aberto ? fechar() : setAberto(true))}>
        <Icone nome="mais" />
      </button>
      {aberto && (
        <div className="opcoes">
          <button
            onClick={() => {
              travar(video.id, !video.travado)
              fechar()
            }}
          >
            <Icone nome="trava" /> {video.travado ? 'Destravar' : 'Travar'}
          </button>
          {confirmando ? (
            <button
              className="perigo"
              autoFocus
              onClick={() => {
                excluir(video.id)
                fechar()
              }}
            >
              <Icone nome="lixo" /> Excluir de vez?
            </button>
          ) : (
            <button className="perigo" onClick={() => setConfirmando(true)}>
              <Icone nome="lixo" /> Excluir
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function Barras({ video }) {
  return (
    <div className="barras" role="img" aria-label={`${feitos(video)} de ${video.passos.length} etapas concluídas`}>
      {video.passos.map((p) => (
        <i key={p.id} className={COR[p.estado]} title={p.nome} />
      ))}
    </div>
  )
}

export function Card({ video, abrir, travar, excluir }) {
  const esperando = video.passos.find((p) => p.estado === 'voce')
  const rodando = video.passos.find((p) => p.estado === 'rodando')
  return (
    <article
      className="card"
      draggable
      onPointerMove={seguir}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/video', video.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onClick={() => abrir(video.id)}
    >
      <header>
        <button className="titulo" onClick={(e) => (e.stopPropagation(), abrir(video.id))}>
          {video.titulo}
        </button>
        <Menu video={video} travar={travar} excluir={excluir} />
      </header>
      <Barras video={video} />
      {video.avisos?.map((a) => (
        <p key={a} className="esperando av-canal">
          <b>Falta no canal</b>
          {a}
        </p>
      ))}
      {video.preparo?.estado === 'rodando' && (
        <p className="rodando-agora" role="status">
          <b>Rodando agora · {video.preparo.nome}</b>
          {video.preparo.etapa} · {video.preparo.pct}%
        </p>
      )}
      {rodando ? (
        <p className="rodando-agora" role="status">
          <b>Rodando agora · {rodando.nome}</b>
          {rodando.situacao}
        </p>
      ) : esperando && (
        <p className="esperando">
          <b>Aguardando você</b>
          {esperando.acao}
        </p>
      )}
      <footer>
        <span>
          {feitos(video)}/{video.passos.length} etapas
        </span>
        {video.travado && (
          <span className="trava">
            <Icone nome="trava" tamanho={13} /> travado
          </span>
        )}
        {pendencias(video) > 0 ? (
          <span className="alerta">
            <Icone nome="voce" tamanho={13} /> {pendencias(video)}
          </span>
        ) : (
          <time>{quando(video.atualizado)}</time>
        )}
      </footer>
    </article>
  )
}
