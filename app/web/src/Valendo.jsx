import { useState } from 'react'
import { adicionarRegra, editarRegra, removerRegra } from './api.js'

// Regras que estão valendo: o Felipe cria, edita e remove.
export function Valendo({ canal, formato, regras, carregar }) {
  const [nova, setNova] = useState('')
  const [editando, setEditando] = useState(null) // { de, para }
  const [removendo, setRemovendo] = useState(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (acao, dados, depois) => {
    setEnviando(true)
    setErro('')
    try {
      await acao(canal, formato, dados)
      depois()
    } catch (e) {
      setErro(e.message)
    }
    await carregar()
    setEnviando(false)
  }

  return (
    <>
      <h2>Valendo</h2>
      <form
        className="regra nova-regra"
        onSubmit={(e) => {
          e.preventDefault()
          enviar(adicionarRegra, { regra: nova }, () => setNova(''))
        }}
      >
        <input aria-label="Nova regra" placeholder="Escreva uma regra nova" maxLength={500} value={nova} onChange={(e) => setNova(e.target.value)} />
        <button type="submit" disabled={enviando || !nova.trim()}>
          Adicionar
        </button>
      </form>
      {erro && <p className="ruim">{erro}</p>}
      {regras.length === 0 && <p className="vazio">Nenhuma regra valendo</p>}
      <ul>
        {regras.map((r) => (
          <li key={r}>
            {editando?.de === r ? (
              <form
                className="regra"
                onKeyDown={(e) => e.key === 'Escape' && setEditando(null)}
                onSubmit={(e) => {
                  e.preventDefault()
                  enviar(editarRegra, editando, () => setEditando(null))
                }}
              >
                <input aria-label="Texto da regra" autoFocus maxLength={500} value={editando.para} onChange={(e) => setEditando({ de: r, para: e.target.value })} />
                <button type="submit" className="aprovar" disabled={enviando || !editando.para.trim()}>
                  Salvar
                </button>
                <button type="button" onClick={() => setEditando(null)}>
                  Cancelar
                </button>
              </form>
            ) : (
              <div className="regra">
                <div>{r}</div>
                {removendo === r ? (
                  <>
                    <span>Remover?</span>
                    <button className="reprovar" disabled={enviando} onClick={() => enviar(removerRegra, { regra: r }, () => setRemovendo(null))}>
                      Sim, remover
                    </button>
                    <button onClick={() => setRemovendo(null)}>Não</button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setRemovendo(null)
                        setEditando({ de: r, para: r })
                      }}
                    >
                      Editar
                    </button>
                    <button className="reprovar" onClick={() => setRemovendo(r)}>
                      Remover
                    </button>
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
