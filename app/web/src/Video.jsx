import { useState } from 'react'
import { excluirVideo, travarVideo, verVideo } from './api.js'
import { Barras, feitos, Menu, pendencias, quando } from './Card.jsx'
import { Icone } from './Icone.jsx'
import { Roteiro } from './Roteiro.jsx'
import { COLUNAS, seguir } from './telas.js'
import { useAtualizado } from './useAtualizado.js'

const RODAPE = { feito: 'Concluído', voce: 'Precisa de você', fila: 'Na fila', parado: 'Aguardando' }

export function Video({ canal, formato, id, voltar }) {
  const [video, erro, recarregar] = useAtualizado(() => verVideo(canal, formato, id), [canal, formato, id])
  const [falha, setFalha] = useState('')

  const fazer = async (acao) => {
    setFalha('')
    try {
      await acao()
    } catch (e) {
      setFalha(e.message)
    }
    recarregar()
  }

  return (
    <>
      <nav className="trilha" aria-label="Caminho">
        <button onClick={voltar}>Quadro</button>
        <span aria-hidden="true">/</span>
        <span>{video?.titulo}</span>
      </nav>
      {(falha || erro) && <p className="ruim">{falha || erro}</p>}
      {video && (
        <>
          <header className="topo-video" style={{ '--passo': COLUNAS.find((c) => c.id === video.etapa)?.h }}>
            <div>
              <h1>{video.titulo}</h1>
              <p>
                <em className="fps">
                  {feitos(video)}/{video.passos.length} etapas
                </em>
                {pendencias(video) > 0 && (
                  <em className="pendente">
                    {pendencias(video)} {pendencias(video) === 1 ? 'pendência' : 'pendências'}
                  </em>
                )}
                {video.travado && <em className="fps">travado</em>}
                <span>atualizado {quando(video.atualizado)}</span>
              </p>
            </div>
            <button className="principal" disabled title="Ainda não construído">
              Abrir storyboard
            </button>
            <Menu
              video={video}
              travar={(v, travado) => fazer(() => travarVideo(canal, formato, v, travado))}
              excluir={(v) => fazer(async () => (await excluirVideo(canal, formato, v), voltar()))}
            />
          </header>
          <Barras video={video} />
          <ol className="passos">
            {/* A cor vai do violeta ao ciano ao longo da esteira. */}
            {video.passos.map((p, i) => (
              <li key={p.id} className={p.estado} style={{ '--c': 265 - (i * 80) / Math.max(video.passos.length - 1, 1) }} onPointerMove={seguir}>
                <span className="icone">
                  <Icone nome={p.estado} tamanho={20} />
                </span>
                <span className="numero">{String(i + 1).padStart(2, '0')}</span>
                <strong>{p.nome}</strong>
                <span className="situacao">{p.estado === 'voce' ? p.situacao : p.estado === 'feito' ? 'concluído' : '—'}</span>
                <small>{p.ajuda}</small>
                <span className="rodape">{RODAPE[p.estado]}</span>
              </li>
            ))}
          </ol>
          {video.atual !== null && <Roteiro canal={canal} formato={formato} video={id} mudou={recarregar} />}
        </>
      )}
    </>
  )
}
