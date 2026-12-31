import { useCallback, useEffect, useState } from 'react'
import { decidirRegra, listarRegras } from './api.js'
import { Valendo } from './Valendo.jsx'
import { DocumentoDeArte } from './DocumentoDeArte.jsx'

export function Regras({ canal, formato, mudou }) {
  const [regras, setRegras] = useState(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState('')

  const carregar = useCallback(
    () => listarRegras(canal, formato).then(setRegras).catch((e) => setErro(e.message)),
    [canal, formato],
  )
  // Recarrega quando chega proposta nova (a contagem muda).
  useEffect(() => void carregar(), [carregar])

  const decidir = async (id, aprovar) => {
    setEnviando(id)
    setErro('')
    try {
      await decidirRegra(canal, formato, id, aprovar)
    } catch (e) {
      setErro(e.message)
    }
    await carregar()
    mudou()
    setEnviando('')
  }

  return (
    <div className="regras">
      {erro && <p className="ruim">{erro}</p>}
      <DocumentoDeArte canal={canal} formato={formato} mudou={mudou} />
      {regras && (
        <>
          <h2>Esperando você</h2>
          {regras.pendentes.length === 0 && <p className="vazio">Nenhuma regra pendente</p>}
          <ul>
            {regras.pendentes.map((p) => (
              <li key={p.id} className="regra">
                <div>
                  <strong>{p.regra}</strong>
                  {p.tipo === 'ajustar' && <p className="rg-tipo">No lugar de: {p.de}</p>}
                  {p.tipo === 'revogar' && <p className="rg-tipo">Aprovar tira esta regra das que estão valendo.</p>}
                  {p.motivo && <p>{p.motivo}</p>}
                </div>
                <button className="aprovar" disabled={enviando === p.id} onClick={() => decidir(p.id, true)}>
                  Aprovar
                </button>
                <button className="reprovar" disabled={enviando === p.id} onClick={() => decidir(p.id, false)}>
                  Reprovar
                </button>
              </li>
            ))}
          </ul>
          <Valendo canal={canal} formato={formato} regras={regras.aprovadas} carregar={carregar} />
        </>
      )}
    </div>
  )
}
