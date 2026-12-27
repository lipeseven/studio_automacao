import { useEffect, useState } from 'react'
import { agirNaCorrecao, criarCorrecao, excluirCorrecao, listarCorrecoes } from './api.js'
import { useAtualizado } from './useAtualizado.js'

const COLUNAS = [
  { id: 'nova', nome: 'Nova correção', h: 225 },
  { id: 'andamento', nome: 'Correção em andamento', h: 186 },
  { id: 'precisa', nome: 'Precisa de você', h: 36 },
  { id: 'feita', nome: 'Correção feita', h: 262 },
  { id: 'testando', nome: 'Testando correção', h: 305 },
  { id: 'implementada', nome: 'Correção implementada', h: 145 },
]
const RODANDO = ['andamento', 'feita', 'testando']
const ICONE = 'M14.5 5.5a4 4 0 0 0-5 5L4 16v4h4l5.5-5.5a4 4 0 0 0 5-5l-3 3-3.5-.5-.5-3.5z'

const quando = (d) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const haQuanto = (d) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(d)) / 1000))
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, '0')}s`
}
const lerImagem = (arquivo) =>
  new Promise((ok, falha) => {
    const leitor = new FileReader()
    leitor.onload = () => ok({ tipo: arquivo.type, base64: leitor.result.split(',')[1], url: leitor.result })
    leitor.onerror = () => falha(leitor.error)
    leitor.readAsDataURL(arquivo)
  })

// Botão do menu de cima, com a contagem do que espera o Felipe.
export function AtalhoCorrecoes({ ativo, abrir }) {
  const [lista] = useAtualizado(listarCorrecoes, [])
  const paradas = lista?.filter((c) => c.estado === 'precisa').length ?? 0
  return (
    <button className="atalho-fila" aria-current={ativo ? 'page' : undefined} onClick={abrir}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
        <path d={ICONE} />
      </svg>
      Correções
      {paradas > 0 && <b className="cor-contagem" aria-label="esperando você">{paradas}</b>}
    </button>
  )
}

function Formulario({ enviar, fechar }) {
  const [texto, setTexto] = useState('')
  const [imagens, setImagens] = useState([])
  const [enviando, setEnviando] = useState(false)
  const juntar = async (arquivos) => {
    const novas = await Promise.all([...arquivos].filter((a) => /^image\/(png|jpeg|webp)$/.test(a.type)).map(lerImagem))
    if (novas.length) setImagens((v) => [...v, ...novas].slice(0, 4))
  }
  return (
    <form
      className="cor-form"
      onSubmit={async (e) => {
        e.preventDefault()
        setEnviando(true)
        await enviar({ texto, imagens: imagens.map(({ tipo, base64 }) => ({ tipo, base64 })) })
        setEnviando(false)
      }}
    >
      <textarea
        className="roteiro-texto"
        autoFocus
        value={texto}
        placeholder="O que está errado? Pode colar prints aqui (Ctrl+V)."
        onChange={(e) => setTexto(e.target.value)}
        onPaste={(e) => juntar(e.clipboardData.files)}
      />
      {imagens.length > 0 && (
        <div className="cor-imagens">
          {imagens.map((img, i) => (
            <button type="button" key={i} title="Tirar esta imagem" onClick={() => setImagens((v) => v.filter((_, x) => x !== i))}>
              <img src={img.url} alt={`Anexo ${i + 1}`} />
            </button>
          ))}
        </div>
      )}
      <div className="cor-acoes">
        <label className="cor-anexar">
          Anexar imagem
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => (juntar(e.target.files), (e.target.value = ''))} />
        </label>
        <button type="button" onClick={fechar}>Cancelar</button>
        <button type="submit" className="cor-principal" disabled={enviando || texto.trim().length < 5}>{enviando ? 'Enviando…' : 'Pedir correção'}</button>
      </div>
      {enviando && <i className="barra-envio indefinida"><i style={{ width: '35%' }} /></i>}
    </form>
  )
}

const tituloDe = (c) => c.titulo || c.texto.split('\n')[0].slice(0, 70)
const Barra = () => <i className="barra-envio indefinida"><i style={{ width: '35%' }} /></i>

// No quadro vai só o número e o título; o resto fica na tela da correção.
function Cartao({ c, brilha, abrir }) {
  return (
    <article className={`card cor-card${brilha ? ' brilha' : ''}`} onClick={() => abrir(c.id)}>
      <header>
        <button className="titulo">{tituloDe(c)}</button>
      </header>
      {RODANDO.includes(c.estado) && <Barra />}
      <footer>Nº {c.numero}</footer>
    </article>
  )
}

function Detalhe({ c, voltar, agir, apagar }) {
  const [resposta, setResposta] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const rodando = RODANDO.includes(c.estado)
  const coluna = COLUNAS.find((x) => x.id === c.estado)
  return (
    <div className="cor-detalhe" style={{ '--h': coluna?.h }}>
      <nav className="trilha" aria-label="Caminho">
        <button onClick={voltar}>Correções</button>
        <span aria-hidden="true">/</span>
        <span>Nº {c.numero}</span>
      </nav>
      <header className="cabecalho"><h1>{tituloDe(c)}</h1><em>{coluna?.nome}</em></header>
      <section className="cartao-roteiro">
        <h2>Pedido</h2>
        <p className="cor-texto">{c.texto}</p>
        {c.imagens.length > 0 && (
          <div className="cor-imagens">
            {c.imagens.map((n) => (
              <a key={n} href={`/api/correcoes/${c.id}/imagem/${n}`} target="_blank" rel="noreferrer">
                <img src={`/api/correcoes/${c.id}/imagem/${n}`} alt={`Anexo ${n}`} />
              </a>
            ))}
          </div>
        )}
      </section>
      <section className="cartao-roteiro">
        <h2>Solução</h2>
        {rodando && (
          <>
            <p className="cor-etapa">{c.etapa || 'Começando…'} · {haQuanto(c.inicio ?? c.atualizada)}</p>
            <Barra />
          </>
        )}
        {c.estado === 'nova' && <p className="cor-etapa">Esperando a vez.</p>}
        {c.estado === 'implementada' && (
          <>
            <p className="cor-texto">{c.resumo || 'Sem resumo.'}</p>
            {c.avisos.map((a) => <p key={a} className="cor-alerta">{a}</p>)}
          </>
        )}
        {c.estado === 'precisa' && (
          <>
            <p className="cor-pergunta">{c.pergunta}</p>
            {c.motivo === 'autorizar' ? (
              <div className="cor-acoes">
                <button className="cor-principal" onClick={() => agir(c, 'autorizar')}>Autorizar</button>
              </div>
            ) : (
              <>
                <textarea className="roteiro-texto cor-resposta" value={resposta} placeholder="Sua resposta" onChange={(e) => setResposta(e.target.value)} />
                <div className="cor-acoes">
                  <button className="cor-principal" disabled={!resposta.trim()} onClick={() => agir(c, 'responder', { texto: resposta })}>Responder</button>
                  {c.motivo === 'erro' && <button onClick={() => agir(c, 'tentar')}>Tentar de novo</button>}
                </div>
              </>
            )}
          </>
        )}
      </section>
      {!rodando && (
        <button className="cor-excluir" onClick={() => (confirmar ? apagar(c) : setConfirmar(true))} onBlur={() => setConfirmar(false)}>
          {confirmar ? 'Clique de novo para excluir' : 'Excluir'}
        </button>
      )}
    </div>
  )
}

export function Correcoes() {
  const [lista, erro, recarregar] = useAtualizado(listarCorrecoes, [])
  const [abrindo, setAbrindo] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [brilho, setBrilho] = useState('')
  const [aberta, setAberta] = useState('')
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => (setAviso(null), setBrilho('')), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  const fazer = async (texto, acao) => {
    try {
      const r = await acao()
      setBrilho(r?.id ?? '')
      setAviso({ texto })
      await recarregar()
      return true
    } catch (e) {
      setAviso({ texto: e.message, erro: true })
      return false
    }
  }

  const atual = (lista ?? []).find((c) => c.id === aberta)

  return (
    <div className="cor-tela">
      {erro && <p className="aviso">Não consegui ler as correções: {erro}</p>}
      {atual ? (
        <Detalhe
          key={atual.id}
          c={atual}
          voltar={() => setAberta('')}
          agir={(x, acao, dados) => fazer(`Correção ${x.numero} segue em frente`, () => agirNaCorrecao(x.id, acao, dados))}
          apagar={async (x) => (await fazer(`Correção ${x.numero} excluída`, () => excluirCorrecao(x.id))) && setAberta('')}
        />
      ) : (
        <>
          <header className="cabecalho"><h1>Correções</h1><em>a Oficina corrige sozinha</em></header>
          {abrindo && <Formulario fechar={() => setAbrindo(false)} enviar={async (dados) => (await fazer('Correção pedida', () => criarCorrecao(dados))) && setAbrindo(false)} />}
          <div className="quadro-de-producao">
            {COLUNAS.map((col) => {
              const itens = (lista ?? []).filter((c) => c.estado === col.id)
              if (col.id === 'implementada') itens.reverse()
              return (
                <section key={col.id} className="coluna" style={{ '--h': col.h }} aria-label={col.nome}>
                  <header>
                    <h2>{col.nome}</h2>
                    <span>{itens.length}</span>
                  </header>
                  {col.id === 'nova' && <button className="nova-ideia" onClick={() => setAbrindo(true)}>+ Nova correção</button>}
                  {itens.map((c) => <Cartao key={c.id} c={c} brilha={c.id === brilho} abrir={setAberta} />)}
                  {itens.length === 0 && col.id !== 'nova' && <p className="vazio">Nenhuma correção</p>}
                </section>
              )
            })}
          </div>
        </>
      )}
      {aviso && <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">{aviso.texto}</div>}
    </div>
  )
}
