// Quadro de produção. Vale para qualquer canal e formato.
// O card muda de coluna sozinho, pelo andamento das etapas: não se arrasta.
const COLUNAS = [
  { id: 'ideia', nome: 'Ideia', h: 265 },
  { id: 'roteiro', nome: 'Roteiro', h: 225 },
  { id: 'gravacao', nome: 'Gravação', h: 190 },
  { id: 'montagem', nome: 'Montagem', h: 40 },
  { id: 'revisao', nome: 'Revisão', h: 320 },
  { id: 'publicado', nome: 'Publicado', h: 145 },
]

export function Gerenciador({ videos = [] }) {
  return (
    <div className="quadro-de-producao">
      {COLUNAS.map((coluna) => {
        const daColuna = videos.filter((v) => v.etapa === coluna.id)
        return (
          <section key={coluna.id} className="coluna" style={{ '--h': coluna.h }} aria-label={coluna.nome}>
            <header>
              <h2>{coluna.nome}</h2>
              <span>{daColuna.length}</span>
            </header>
            {daColuna.length === 0 && <p className="vazio">Nenhum vídeo</p>}
          </section>
        )
      })}
    </div>
  )
}
