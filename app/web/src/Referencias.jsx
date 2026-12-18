import { useEffect, useRef, useState } from 'react'
import { adicionarReferencia, anotarProposta, decidirProposta, excluirReferencia, listarPropostas, listarReferencias, refazerReferencia, verReferencia } from './api.js'
import { Markdown } from './Markdown.jsx'
import { useAtualizado } from './useAtualizado.js'

const PASSOS = {
  baixar: 'Baixando o vídeo',
  transcrever: 'Transcrevendo a fala',
  separar: 'Separando voz e música',
  diferencas: 'Achando os cortes',
  sons: 'Reconhecendo efeitos e música',
  batida: 'Medindo a batida',
  alinhar: 'Cruzando corte, fala e som',
  quadros: 'Tirando os quadros',
  ocr: 'Lendo o texto da tela',
  folhas: 'Montando as folhas',
  analisar: 'Claude estudando o vídeo',
}

const situacao = (r) =>
  r.etapa === 'pronto' ? 'Pronto' : r.etapa === 'erro' ? 'Falhou' : r.etapa === 'fila' ? 'Na fila' : (PASSOS[r.passo] ?? 'Começando')

export function Referencias({ canal, formato, mudou }) {
  const [aba, setAba] = useState('videos')
  const [filtro, setFiltro] = useState('pendente')
  const [colada, setColada] = useState(false) // fundo só aparece quando a barra está colada no topo, rolando a lista
  const marca = useRef(null)
  useEffect(() => {
    const ob = new IntersectionObserver(([e]) => setColada(!e.isIntersecting))
    ob.observe(marca.current)
    return () => ob.disconnect()
  }, [])
  const [propostas, , recarregarPropostas] = useAtualizado(() => listarPropostas(canal, formato), [canal, formato])
  const pendentes = propostas?.filter((p) => p.estado === 'pendente').length ?? 0
  return (
    <>
      <div ref={marca} aria-hidden="true" style={{ height: 1, marginBottom: -1 }} />
      <div className={`barra-fixa${colada ? ' colada' : ''}`}>
        <div className="abas" role="tablist">
          <button role="tab" aria-selected={aba === 'videos'} onClick={() => setAba('videos')}>Vídeos</button>
          <button role="tab" aria-selected={aba === 'propostas'} onClick={() => setAba('propostas')}>
            O que adotar{pendentes > 0 && <b className="contagem fixa">{pendentes}</b>}
          </button>
        </div>
        {aba === 'propostas' && (
          <div className="filtros">
            {FILTROS.map(([id, nome]) => (
              <button key={id} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
                {nome} <span>{propostas?.filter((p) => p.estado === id).length ?? 0}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {aba === 'videos' ? (
        <Videos canal={canal} formato={formato} propostas={propostas} />
      ) : (
        <Propostas canal={canal} formato={formato} filtro={filtro} itens={propostas} recarregar={recarregarPropostas} mudou={mudou} />
      )}
    </>
  )
}

// Vídeo estudado: análise pronta e todas as técnicas dele decididas (nada em "Para decidir" nem "Depois").
function balanco(r, propostas) {
  if (r.etapa !== 'pronto' || !propostas) return null
  const dele = propostas.filter((p) => p.refs.includes(r.id))
  if (dele.length === 0 || dele.some((p) => p.estado === 'pendente' || p.estado === 'depois')) return null
  const conta = (e) => dele.filter((p) => p.estado === e).length
  return `${dele.length} técnicas: ${conta('adotada')} adotadas, ${conta('descartada')} descartadas`
}

function Videos({ canal, formato, propostas }) {
  const [refs, erro, recarregar] = useAtualizado(() => listarReferencias(canal, formato), [canal, formato])
  const [link, setLink] = useState('')
  const [foco, setFoco] = useState('')
  const [falha, setFalha] = useState('')
  const [aberta, setAberta] = useState(null)

  const fazer = async (acao) => {
    setFalha('')
    try {
      await acao()
    } catch (e) {
      setFalha(e.message)
    }
    await recarregar()
  }
  const enviar = (e) => {
    e.preventDefault()
    fazer(async () => {
      await adicionarReferencia(canal, formato, { link, foco })
      setLink('')
      setFoco('')
    })
  }

  if (aberta) return <Analise canal={canal} formato={formato} id={aberta} voltar={() => setAberta(null)} />

  return (
    <section className="referencias">
      <form className="nova-referencia" onSubmit={enviar}>
        <input required aria-label="Link do vídeo" placeholder="Cole o link do vídeo de referência (YouTube)" value={link} onChange={(e) => setLink(e.target.value)} />
        <input aria-label="Foco" placeholder="Foco (opcional): o que observar com mais atenção" maxLength={300} value={foco} onChange={(e) => setFoco(e.target.value)} />
        <button className="principal">Analisar</button>
      </form>
      {(falha || erro) && <p className="ruim">{falha || erro}</p>}
      {refs?.length === 0 && <p className="vazio">Nenhum vídeo de referência ainda.</p>}
      <ul>
        {refs?.map((r) => {
          const estudado = balanco(r, propostas)
          return (
          <li key={r.id} className={`referencia ${r.etapa}${estudado ? ' estudado' : ''}`}>
            <div>
              <strong>{r.titulo ?? r.link}</strong>
              <p>
                {r.ficha?.canal && <span>{r.ficha.canal}</span>}
                <em>{estudado ? 'Estudado' : situacao(r)}</em>
                {r.foco && <span>foco: {r.foco}</span>}
              </p>
              {estudado && <p className="feito">Tudo decidido, nada mais a fazer com este vídeo ({estudado}).</p>}
              {r.erro && <p className="ruim">{r.erro}</p>}
              {r.etapa !== 'pronto' && r.etapa !== 'erro' && (
                <div className="progresso" role="progressbar" aria-valuenow={r.progresso} aria-valuemin={0} aria-valuemax={100}>
                  <i style={{ width: `${Math.max(r.progresso, 3)}%` }} />
                </div>
              )}
            </div>
            {r.etapa === 'pronto' && (
              <button className={estudado ? '' : 'principal'} onClick={() => setAberta(r.id)}>
                Ver o que aprendeu
              </button>
            )}
            {r.etapa === 'erro' && <button onClick={() => fazer(() => refazerReferencia(canal, formato, r.id))}>Tentar de novo</button>}
            {['fila', 'pronto', 'erro'].includes(r.etapa) && <Excluir excluir={() => fazer(() => excluirReferencia(canal, formato, r.id))} />}
          </li>
          )
        })}
      </ul>
    </section>
  )
}

function Excluir({ excluir }) {
  const [confirmando, setConfirmando] = useState(false)
  return (
    <button className="reprovar" onClick={() => (confirmando ? excluir() : setConfirmando(true))} onBlur={() => setConfirmando(false)}>
      {confirmando ? 'Excluir de vez?' : 'Excluir'}
    </button>
  )
}

function Analise({ canal, formato, id, voltar }) {
  const [ref, erro] = useAtualizado(() => verReferencia(canal, formato, id), [canal, formato, id])
  return (
    <section className="referencias">
      <button onClick={voltar}>← Voltar à lista</button>
      {erro && <p className="ruim">{erro}</p>}
      {ref && (
        <>
          <h2 className="titulo-analise">{ref.titulo}</h2>
          <p className="apagado">
            <a href={ref.link} target="_blank" rel="noopener noreferrer">
              Ver no YouTube ↗
            </a>
          </p>
          <Markdown texto={ref.analise} />
        </>
      )}
    </section>
  )
}

const tempo = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const FILTROS = [
  ['adotada', 'Adotadas'],
  ['descartada', 'Descartadas'],
  ['depois', 'Depois'],
  ['pendente', 'Para decidir'],
]
const ACOES = { adotada: ['Adotar', 'aprovar'], descartada: ['Descartar', 'reprovar'], depois: ['Depois', ''], pendente: ['Voltar para decidir', ''] }

// Observação curta; grava ao sair do campo (ou Enter), só se mudou.
function Nota({ proposta, salvar }) {
  const [texto, setTexto] = useState(proposta.nota ?? '')
  const guardado = useRef(proposta.nota ?? '')
  const [editando, setEditando] = useState(!guardado.current)
  const gravar = () => {
    const novo = texto.trim()
    setTexto(novo)
    if (novo !== guardado.current) {
      guardado.current = novo
      salvar(novo)
    }
    if (novo) setEditando(false) // gravada: sai da caixa e fica como texto
  }
  if (!editando)
    return (
      <p className="nota-salva" tabIndex={0} title="Clique para editar" onClick={() => setEditando(true)} onKeyDown={(e) => e.key === 'Enter' && setEditando(true)}>
        {texto}
      </p>
    )
  return (
    <input
      className="nota"
      autoFocus={!!guardado.current}
      value={texto}
      maxLength={200}
      placeholder="Observação (opcional)"
      aria-label={`Observação sobre ${proposta.titulo}`}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={gravar}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}

function Propostas({ canal, formato, filtro, itens, recarregar, mudou }) {
  const [refs] = useAtualizado(() => listarReferencias(canal, formato), [canal, formato])
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState('')
  const titulo = (id) => refs?.find((r) => r.id === id)?.titulo ?? id

  const decidir = async (id, estado) => {
    setEnviando(id)
    setErro('')
    try {
      await decidirProposta(canal, formato, id, estado)
    } catch (e) {
      setErro(e.message)
    }
    await recarregar()
    mudou?.()
    setEnviando('')
  }

  const lista = itens?.filter((p) => p.estado === filtro) ?? []
  const secoes = [...new Set(lista.map((p) => p.secao))]
  return (
    <section className="referencias propostas">
      {erro &&<p className="ruim">{erro}</p>}
      {itens && lista.length === 0 && <p className="vazio">{filtro === 'pendente' ? 'Nada esperando você.' : 'Nada aqui.'}</p>}
      {secoes.map((secao) => (
        <div key={secao}>
          <h2>{secao}</h2>
          <ul>
            {lista
              .filter((p) => p.secao === secao)
              .map((p) => (
                <li key={p.id} className="regra proposta">
                  <div>
                    <strong>{p.titulo}</strong>
                    <p>{p.texto}</p>
                    <p className="origem">{p.refs.map(titulo).join(' · ')}</p>
                    {p.reaparecida && p.estado === 'pendente' && (
                      <p className="aviso">
                        Você descartou isso antes ({p.reaparecida.descartadaCom.map(titulo).join(' · ')}), e "{titulo(p.reaparecida.novoEm)}" trouxe de novo. Adote ou mantenha descartada.
                      </p>
                    )}
                    <Nota proposta={p} salvar={(nota) => anotarProposta(canal, formato, p.id, nota).catch((e) => setErro(e.message))} />
                  </div>
                  {p.clipes.length > 0 && (
                    <div className="clipes">
                      {p.clipes.map((c) => (
                        <figure key={c.arquivo}>
                          <video controls loop muted preload="metadata" src={`/api/canais/${canal}/clipes/${formato}/${c.ref}/${c.arquivo}`} />
                          <figcaption>{tempo(c.inicio)} a {tempo(c.fim)} do vídeo</figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                  <div className="acoes">
                    {Object.entries(ACOES)
                      .filter(([estado]) => estado !== filtro && (filtro !== 'pendente' || estado !== 'pendente'))
                      .map(([estado, [nome, cor]]) => (
                        <button key={estado} className={cor} disabled={enviando === p.id} onClick={() => decidir(p.id, estado)}>
                          {estado === 'descartada' && p.reaparecida ? 'Manter descartada' : nome}
                        </button>
                      ))}
                  </div>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
