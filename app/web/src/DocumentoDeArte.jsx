import { useEffect, useState } from 'react'
import { decidirDocumento, verDocumento } from './api.js'
import { useAtualizado } from './useAtualizado.js'

const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function Gerando({ desde }) {
  const [agora, setAgora] = useState(Date.now)
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t) }, [])
  return <div className="rs-barra" role="progressbar" aria-label="Atualizando o documento de arte"><i /><span>O Claude está atualizando o documento · {relogio(Math.max(0, (agora - Date.parse(desde)) / 1000))}</span></div>
}

// Documento de direção de arte depois de uma publicação (canal com montagem própria): espera as regras, o Claude propõe e o
// Felipe vê o que saiu e o que entrou antes de aprovar. Canal sem documento não mostra nada.
export function DocumentoDeArte({ canal, formato, mudou }) {
  const [doc, , recarregar] = useAtualizado(() => verDocumento(canal, formato), [canal, formato])
  const [enviando, setEnviando] = useState(false)
  const [feito, setFeito] = useState('')
  const [erro, setErro] = useState('')

  const decidir = async (corpo, texto) => {
    setEnviando(true)
    setErro('')
    setFeito('')
    try {
      await decidirDocumento(canal, formato, corpo)
      setFeito(texto)
    } catch (e) {
      setErro(e.message)
    }
    await recarregar()
    mudou?.()
    setEnviando(false)
  }

  if (!doc?.estado && !feito && !erro) return null
  return (
    <section className="dc-caixa" aria-label="Documento de direção de arte">
      {feito && <p className="rs-ed-ok" role="status">{feito}</p>}
      {erro && <p className="ruim" role="alert">{erro}</p>}
      {doc?.estado && <h3>Direção de arte <small>{doc.nome} · depois de “{doc.titulo}”</small></h3>}
      {doc?.estado === 'esperando' && <p>Quando não houver regra esperando em “Regras aprendidas”, o Claude propõe o documento novo aqui.</p>}
      {doc?.estado === 'gerando' && <Gerando desde={doc.desde} />}
      {doc?.estado === 'erro' && (
        <>
          <p className="ruim">A proposta falhou: {doc.erro}</p>
          <button disabled={enviando} onClick={() => decidir({ refazer: true }, '')}>Tentar de novo</button>
        </>
      )}
      {doc?.estado === 'proposta' && (
        <>
          <div className="dc-lados">
            <div className="dc-saiu"><b>Saiu ({doc.saiu.length})</b>{doc.saiu.map((l, i) => <p key={i}>{l}</p>)}{!doc.saiu.length && <small>nada</small>}</div>
            <div className="dc-entrou"><b>Entrou ({doc.entrou.length})</b>{doc.entrou.map((l, i) => <p key={i}>{l}</p>)}{!doc.entrou.length && <small>nada</small>}</div>
          </div>
          <div className="dc-botoes">
            <button className="principal" disabled={enviando} onClick={() => decidir({ aprovar: true }, `✓ ${doc.nome} atualizado. O texto anterior ficou guardado.`)}>Aprovar e gravar</button>
            <button disabled={enviando} onClick={() => decidir({ aprovar: false }, 'Proposta descartada. O documento ficou como estava.')}>Descartar</button>
          </div>
        </>
      )}
    </section>
  )
}
