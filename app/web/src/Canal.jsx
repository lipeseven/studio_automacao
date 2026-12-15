import { Gerenciador } from './Gerenciador.jsx'
import { Regras } from './Regras.jsx'
import { matiz } from './telas.js'

export function Canal({ tela: { canal, formato }, secao, mudou }) {
  const logo = canal.logos?.[formato]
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
      ) : secao ? (
        <p className="apagado">Tela ainda não construída.</p>
      ) : (
        <Gerenciador />
      )}
    </div>
  )
}
