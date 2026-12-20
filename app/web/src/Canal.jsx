import { Acervo } from './Acervo.jsx'
import { Fila } from './Fila.jsx'
import { Gerenciador } from './Gerenciador.jsx'
import { Referencias } from './Referencias.jsx'
import { Regras } from './Regras.jsx'
import { Storyboard } from './Storyboard.jsx'
import { Video } from './Video.jsx'
import { matiz } from './telas.js'

export function Canal({ tela: { canal, formato }, secao, video, storyboard, abrirStoryboard, abrir, voltar, mudou }) {
  const logo = canal.logos?.[formato]
  if (video && !canal.erro) {
    return (
      <div style={{ '--h': matiz(canal.id) }}>
        {storyboard ? (
          <Storyboard key={video} canal={canal.id} formato={formato} id={video} voltarAoCard={() => abrir(video)} />
        ) : (
          <Video key={video} canal={canal.id} formato={formato} id={video} voltar={voltar} abrirStoryboard={() => abrirStoryboard(video)} />
        )}
      </div>
    )
  }
  return (
    <div style={{ '--h': matiz(canal.id) }}>
      <header className="cabecalho">
        {logo && <img src={`/api/canais/${canal.id}/logo/${formato}?v=${logo}`} alt="" />}
        <div>
          <h1>{canal.nome}</h1>
          {!canal.erro && <em>{formato}</em>}
        </div>
      </header>
      {canal.erro ? (
        <p className="ruim">{canal.erro}</p>
      ) : secao === 'regras' ? (
        <Regras key={canal.pendentes?.[formato]} canal={canal.id} formato={formato} mudou={mudou} />
      ) : secao === 'acervo' ? (
        <Acervo canal={canal.id} />
      ) : secao === 'fila' ? (
        <Fila />
      ) : secao === 'referencias' ? (
        <Referencias canal={canal.id} formato={formato} mudou={mudou} />
      ) : secao ? (
        <p className="apagado">Tela ainda não construída.</p>
      ) : (
        <Gerenciador canal={canal.id} formato={formato} abrir={abrir} />
      )}
    </div>
  )
}
