// Quadro de produção. Vale para qualquer canal e formato.
// O card muda de coluna sozinho, pelo andamento das etapas; arrastar serve para começar ou refazer.
import { useState } from 'react'
import { criarVideo, excluirVideo, listarPublicados, listarVideos, moverVideo, travarVideo } from './api.js'
import { Card } from './Card.jsx'
import { CardPublicado } from './CardPublicado.jsx'
import { NovaIdeia } from './Ideias.jsx'
import { COLUNAS } from './telas.js'
import { useAtualizado } from './useAtualizado.js'

export function Gerenciador({ canal, formato, abrir }) {
  const [videos, erro, recarregar] = useAtualizado(() => listarVideos(canal, formato), [canal, formato])
  const [publicados] = useAtualizado(() => listarPublicados(canal, formato), [canal, formato])
  const [falha, setFalha] = useState('')
  const [sobre, setSobre] = useState('') // coluna com um card passando por cima

  const fazer = async (acao) => {
    setFalha('')
    try {
      await acao()
    } catch (e) {
      setFalha(e.message)
    }
    await recarregar()
  }
  const criar = async (titulo) => {
    await criarVideo(canal, formato, titulo)
    setFalha('')
    await recarregar()
  }
  const travar = (id, travado) => fazer(() => travarVideo(canal, formato, id, travado))
  const excluir = (id) => fazer(() => excluirVideo(canal, formato, id))
  const soltar = (e, coluna) => {
    e.preventDefault()
    setSobre('')
    const id = e.dataTransfer.getData('text/video')
    if (id) fazer(() => moverVideo(canal, formato, id, coluna))
  }

  return (
    <>
      {(falha || erro) && <p className="ruim">{falha || erro}</p>}
      <div className={`quadro-de-producao${formato === 'vertical' ? ' vt-quadro' : ''}`}>
        {COLUNAS.filter((c) => formato !== 'vertical' || c.id !== 'gravacao').map((coluna) => {
          const daColuna = (videos ?? []).filter((v) => v.etapa === coluna.id)
          const jaPublicados = coluna.id === 'publicado' ? publicados ?? [] : []
          return (
            <section
              key={coluna.id}
              className={sobre === coluna.id ? 'coluna alvo' : 'coluna'}
              style={{ '--h': coluna.h }}
              aria-label={coluna.nome}
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes('text/video')) return
                e.preventDefault()
                setSobre(coluna.id)
              }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setSobre('')}
              onDrop={(e) => soltar(e, coluna.id)}
            >
              <header>
                <h2>{coluna.nome}</h2>
                <span>{daColuna.length + jaPublicados.length}</span>
              </header>
              {coluna.id === 'ideia' && <NovaIdeia criar={criar} />}
              {daColuna.map((v) => (
                <Card key={v.id} video={v} abrir={abrir} travar={travar} excluir={excluir} />
              ))}
              {jaPublicados.map((v) => <CardPublicado key={v.id} canal={canal} formato={formato} video={v} />)}
              {daColuna.length + jaPublicados.length === 0 && coluna.id !== 'ideia' && <p className="vazio">Nenhum vídeo</p>}
            </section>
          )
        })}
      </div>
    </>
  )
}
