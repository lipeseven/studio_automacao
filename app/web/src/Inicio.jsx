import { useState } from 'react'
import { criarCanal, excluirCanal } from './api.js'
import { Icone } from './Icone.jsx'
import { matiz, seguir } from './telas.js'

export function Inicio({ telas, abrir, criado, mudou }) {
  const [excluindo, setExcluindo] = useState('') // caminho do cartão que pede confirmação
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState(null)

  const excluir = async (canal) => {
    setEnviando(true)
    try {
      await excluirCanal(canal.id)
      await mudou()
      setExcluindo('')
      setAviso({ texto: `Canal "${canal.nome}" excluído. A pasta está em canais/.lixeira.` })
    } catch (falha) {
      setAviso({ erro: true, texto: falha.message })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <section className="abertura">
        <h1>
          Seus <span>canais</span>
        </h1>
        <p>Escolha um canal para começar a produzir.</p>
      </section>
      <ul className="grade">
        {telas.map(({ canal, formato, caminho }) => (
          <li key={caminho} className="xc-item">
            {excluindo === caminho ? (
              <div className="cartao formulario xc-confirma" role="alertdialog" aria-label={`Excluir o canal ${canal.nome}`} onKeyDown={(e) => e.key === 'Escape' && setExcluindo('')}>
                <strong>Excluir "{canal.nome}"?</strong>
                <p>Vídeos, acervo e regras do canal saem da Oficina{canal.formatos?.length > 1 ? ', nos dois formatos' : ''}. A pasta vai para canais/.lixeira.</p>
                <div className="acoes">
                  <button type="button" className="xc-sim" disabled={enviando} onClick={() => excluir(canal)}>
                    {enviando ? 'Excluindo…' : 'Excluir canal'}
                  </button>
                  <button type="button" autoFocus disabled={enviando} onClick={() => setExcluindo('')}>
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
            <>
            <button type="button" className="xc-lixo" title="Excluir canal" aria-label={`Excluir o canal ${canal.nome}`} onClick={() => { setAviso(null); setExcluindo(caminho) }}>
              <Icone nome="lixo" />
            </button>
            <button
              className="cartao"
              style={{ '--h': matiz(canal.id) }}
              onPointerMove={seguir}
              onClick={() => abrir(caminho)}
            >
              {canal.pendentes?.[formato] > 0 && (
                <b className="aviso-regras">
                  {canal.pendentes[formato]} {canal.pendentes[formato] > 1 ? 'regras' : 'regra'} para aprovar
                </b>
              )}
              <span className="palco" aria-hidden="true">
                {canal.logos?.[formato] ? (
                  <img
                    className="logo"
                    src={`/api/canais/${canal.id}/logo/${formato}?v=${canal.logos[formato]}`}
                    alt=""
                  />
                ) : (
                  <span className={`quadro ${formato ?? 'horizontal'}`}>{canal.nome.slice(0, 2)}</span>
                )}
              </span>
              <span className="legenda">
                <strong>{canal.nome}</strong>
                {canal.erro ? (
                  <small className="ruim">{canal.erro}</small>
                ) : (
                  <small>
                    <em>{formato}</em>
                    <em className="fps">{canal.fps} fps</em>
                  </small>
                )}
              </span>
            </button>
            </>
            )}
            {canal.youtube && !canal.erro && (
              <a
                className="externo"
                style={{ '--h': matiz(canal.id) }}
                href={canal.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Ir para o canal ${canal.nome} no YouTube`}
              >
                Ir para o canal <span aria-hidden="true">↗</span>
              </a>
            )}
          </li>
        ))}
        <li>
          <NovoCanal criado={criado} />
        </li>
      </ul>
      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.texto}</span>
          <button type="button" className="fechar" aria-label="Fechar" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </>
  )
}

function NovoCanal({ criado }) {
  const [aberto, setAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [formato, setFormato] = useState('horizontal')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const fechar = () => {
    setAberto(false)
    setNome('')
    setErro('')
  }

  if (!aberto) {
    return (
      <button className="cartao novo" onPointerMove={seguir} onClick={() => setAberto(true)}>
        <span className="mais" aria-hidden="true">
          +
        </span>
        <strong>Novo canal</strong>
      </button>
    )
  }

  const enviar = async (e) => {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    try {
      const canal = await criarCanal({ nome, formato })
      fechar()
      criado(canal.id)
    } catch (falha) {
      setErro(falha.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="cartao formulario" onSubmit={enviar} onKeyDown={(e) => e.key === 'Escape' && fechar()}>
      <label>
        Nome
        <input autoFocus required maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
      </label>
      <fieldset>
        <legend>Formato</legend>
        {['horizontal', 'vertical'].map((f) => (
          <label key={f}>
            <input type="radio" name="formato" checked={formato === f} onChange={() => setFormato(f)} />
            {f}
          </label>
        ))}
      </fieldset>
      {erro && <p className="ruim">{erro}</p>}
      <div className="acoes">
        <button type="submit" className="principal" disabled={enviando}>
          Criar
        </button>
        <button type="button" onClick={fechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
