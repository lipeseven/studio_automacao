import { useState } from 'react'
import { urlDaCapaPublicada, urlDoResumo } from './api.js'
import { seguir } from './telas.js'

const tempo = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// Vídeo que já foi ao ar: a pasta não existe mais, só a capa e o resumo.
export function CardPublicado({ canal, formato, video }) {
  const [aberto, setAberto] = useState(false)
  return (
    <article className="card pb-card" onPointerMove={seguir}>
      <button className="pb-abre" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <img src={urlDaCapaPublicada(canal, formato, video.id)} alt="" loading="lazy" />
        <b>{video.titulo}</b>
      </button>
      {video.documento && <p className={`dc-selo dc-${video.documento}`}>{{ esperando: 'Direção de arte: decida as regras', gerando: 'Direção de arte: o Claude está escrevendo…', proposta: 'Direção de arte: proposta esperando você', erro: 'Direção de arte: a proposta falhou' }[video.documento]}</p>}
      {aberto && (
        <div className="pb-resumo">
          <p>{video.capitulos.join(' · ')}</p>
          <p>{video.regras} {video.regras === 1 ? 'regra proposta' : 'regras propostas'}, {video.pecas} {video.pecas === 1 ? 'peça nova' : 'peças novas'}</p>
          {video.link && <a href={video.link} target="_blank" rel="noreferrer">Abrir o vídeo no ar</a>}
          <a href={urlDoResumo(canal, formato, video.id)} target="_blank" rel="noreferrer">Ver o resumo completo</a>
        </div>
      )}
      <footer><span>{tempo(video.segundos)}</span><time dateTime={video.publicado}>{new Date(video.publicado).toLocaleDateString('pt-BR')}</time></footer>
    </article>
  )
}
