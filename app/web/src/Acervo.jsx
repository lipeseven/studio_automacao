import { useCallback, useEffect, useRef, useState } from 'react'
import { LicencaNoAcervo } from './Sons.jsx'
import {
  arquivoDoItem, baixarLinkDoAcervo, buscarAcervo, editarItemDoAcervo, enviarArquivoAoAcervo, estadoDoAcervo,
  etiquetasDoAcervo, excluirItemDoAcervo, miniaturaDoItem,
} from './api.js'

const PAGINA = 24
const ORDENS = [['', 'Padrão (A–Z; com texto, por relevância)'], ['relevancia', 'Mais relevantes'], ['recentes', 'Mais recentes'], ['qualidade', 'Maior qualidade'], ['nome', 'Nome']]
const VAZIO = { texto: '', etiquetas: [], qualquer: false, tipo: '', larguraMin: '', duracaoMin: '', duracaoMax: '', ordem: '' }

const duracao = (s) => (s == null ? '' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`)
const tamanho = (b) => (b > 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(1)} GB` : b > 1024 ** 2 ? `${(b / 1024 ** 2).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

export function Acervo({ canal }) {
  const [filtros, setFiltros] = useState(VAZIO)
  const [aberto, setAberto] = useState(false)
  const [itens, setItens] = useState(null)
  const [total, setTotal] = useState(0)
  const [geral, setGeral] = useState(0)
  const [etiquetavel, setEtiquetavel] = useState(true)
  const [novos, setNovos] = useState(() => new Set())
  const [andamento, setAndamento] = useState(null)
  const [grupos, setGrupos] = useState([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [detalhe, setDetalhe] = useState(null)
  const [link, setLink] = useState('')
  // Os envios sobrevivem ao F5 (só nesta aba); o que estava subindo quando a página fechou vira erro.
  const chaveEnvios = `acervo-envios-${canal}`
  const [envios, setEnvios] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(chaveEnvios) || '[]').map((x) => (x.fase === 'enviando' ? { ...x, fase: 'erro', msg: 'O envio foi interrompido ao atualizar a página. Envie de novo.' } : x))
    } catch { return [] }
  })
  useEffect(() => { sessionStorage.setItem(chaveEnvios, JSON.stringify(envios)) }, [envios, chaveEnvios])
  const [arrastando, setArrastando] = useState(false)
  const versao = useRef(null)
  const [colada, setColada] = useState(false) // a barra só ganha fundo quando está colada no topo, com a lista rolando por baixo
  const marca = useRef(null)
  useEffect(() => {
    const ob = new IntersectionObserver(([e]) => setColada(!e.isIntersecting))
    ob.observe(marca.current)
    return () => ob.disconnect()
  }, [])
  const atual = useRef(filtros)
  atual.current = filtros

  const primeira = useCallback(async () => {
    try {
      const r = await buscarAcervo(canal, { ...atual.current, limite: PAGINA, pular: 0 })
      versao.current = r.versao
      setItens(r.itens)
      setTotal(r.total)
      setGeral(r.geral)
      setEtiquetavel(r.etiquetavel)
      setAndamento(r.andamento)
      setNovos(new Set())
      setErro('')
    } catch (e) {
      setErro(e.message)
    }
  }, [canal])

  const recarregarEtiquetas = useCallback(() => etiquetasDoAcervo(canal).then((r) => setGrupos(r.grupos), () => {}), [canal])

  // Mudou um filtro: refaz a busca depois de uma pausa curta, para não buscar a cada letra.
  useEffect(() => {
    const t = setTimeout(primeira, 250)
    return () => clearTimeout(t)
  }, [filtros, primeira])

  useEffect(() => {
    recarregarEtiquetas()
  }, [recarregarEtiquetas])

  // Acompanha a indexação, o download e a etiquetagem; quando o índice muda, refaz a lista.
  useEffect(() => {
    const t = setInterval(async () => {
      if (document.hidden) return
      try {
        const e = await estadoDoAcervo(canal)
        setAndamento(e.andamento)
        setGeral(e.geral)
        if (versao.current != null && e.versao !== versao.current) {
          primeira()
          recarregarEtiquetas()
        }
      } catch {
        /* a próxima rodada tenta de novo */
      }
    }, 2500)
    return () => clearInterval(t)
  }, [canal, primeira, recarregarEtiquetas])

  const mostrarMais = async () => {
    setCarregando(true)
    try {
      const r = await buscarAcervo(canal, { ...filtros, limite: PAGINA, pular: itens.length })
      const tem = new Set(itens.map((i) => i.id))
      const chegaram = r.itens.filter((i) => !tem.has(i.id))
      // O que já está na tela não muda de lugar: o que chega vai para o fim, marcado como novo.
      setItens([...itens, ...chegaram])
      // Só marca como novo o que veio de uma página seguinte de verdade (a lista já tinha uma página cheia).
      if (itens.length >= PAGINA) setNovos(new Set([...novos, ...chegaram.map((i) => i.id)]))
      setTotal(r.total)
    } catch (e) {
      setErro(e.message)
    }
    setCarregando(false)
  }

  const mudar = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }))
  const alternar = (nome) => mudar('etiquetas', filtros.etiquetas.includes(nome) ? filtros.etiquetas.filter((t) => t !== nome) : [...filtros.etiquetas, nome])
  const usandoFiltro = JSON.stringify(filtros) !== JSON.stringify(VAZIO)

  const atualizarEnvio = (id, dados) => setEnvios((lista) => lista.map((x) => (x.id === id ? { ...x, ...dados } : x)))
  const enviar = async (arquivos) => {
    const lista = [...arquivos]
    const lote = `lote-${Date.now()}`
    const entradas = lista.map((a, n) => ({ id: `${lote}-${n}`, lote, nome: a.name, fase: 'enviando', pct: 0 }))
    setEnvios((atual) => [...atual, ...entradas])
    for (const [n, arquivo] of lista.entries()) {
      const { id } = entradas[n]
      try {
        const r = await enviarArquivoAoAcervo(canal, arquivo, (pct) => atualizarEnvio(id, { pct }))
        atualizarEnvio(id, { fase: 'enviado', pct: 100, arquivo: r.arquivo })
      } catch (e) {
        atualizarEnvio(id, { fase: 'erro', msg: e.message })
      }
    }
    primeira()
  }
  const baixar = async (e) => {
    e.preventDefault()
    const entrada = { id: `${Date.now()}-link`, lote: `link-${Date.now()}`, nome: link.trim(), fase: 'baixando', base: andamento?.falhasTotal ?? 0, desde: Date.now() }
    try {
      await baixarLinkDoAcervo(canal, link)
      setEnvios((atual) => [...atual, entrada])
      setLink('')
      setErro('')
    } catch (x) {
      setEnvios((atual) => [...atual, { ...entrada, fase: 'erro', msg: x.message }])
    }
  }
  const soltar = (e) => {
    e.preventDefault()
    setArrastando(false)
    if (e.dataTransfer.files.length) enviar(e.dataTransfer.files)
  }

  const trocou = (item) => setItens((lista) => lista.map((i) => (i.id === item.id ? { ...i, ...item } : i)))
  const sumiu = (id) => {
    setItens((lista) => lista.filter((i) => i.id !== id))
    setTotal((t) => t - 1)
    setGeral((g) => g - 1)
    recarregarEtiquetas()
  }

  // A cada andamento novo: fecha os links que terminaram e some com o que já foi conferido há um tempo.
  useEffect(() => {
    if (!andamento) return
    setEnvios((lista) =>
      lista
        .map((x) => {
          if (x.fase === 'baixando' && andamento.baixando === 0 && Date.now() - x.desde > 1500) {
            return andamento.falhasTotal > x.base
              ? { ...x, fase: 'erro', msg: andamento.falhas.at(-1) ?? 'O download falhou.' }
              : { ...x, fase: 'baixado', fim: Date.now() }
          }
          if (x.fase === 'enviado' && !x.fim && andamento.recentes?.some((r) => r.arquivo === x.arquivo && r.situacao !== 'lendo')) return { ...x, fim: Date.now() }
          return x
        })
        .filter((x, _, todas) => {
          const doLote = todas.filter((y) => y.lote === x.lote)
          return !(doLote.every((y) => y.fim) && Date.now() - Math.max(...doLote.map((y) => y.fim)) > 30_000)
        }),
    )
  }, [andamento])

  const ocupado = andamento && (andamento.fase !== 'ocioso' || andamento.baixando > 0)
  return (
    <section
      className={`acervo${arrastando ? ' arrastando' : ''}`}
      onDragOver={(e) => (e.preventDefault(), setArrastando(true))}
      onDragLeave={(e) => e.currentTarget.contains(e.relatedTarget) || setArrastando(false)}
      onDrop={soltar}
    >
      <div ref={marca} aria-hidden="true" style={{ height: 1, marginBottom: -1 }} />
      <div className={`barra-fixa${colada ? ' colada' : ''}`}>
        <div className="busca">
          <input
            type="search"
            aria-label="Buscar no acervo"
            placeholder="Buscar no acervo: fogo, mapa, Noxus, Jinx…"
            value={filtros.texto}
            onChange={(e) => mudar('texto', e.target.value)}
          />
          <button aria-expanded={aberto} onClick={() => setAberto(!aberto)}>Filtros{usandoFiltro && ' •'}</button>
          {usandoFiltro && <button onClick={() => setFiltros(VAZIO)}>Limpar</button>}
        </div>
        {filtros.etiquetas.length > 0 && (
          <div className="etiquetas escolhidas">
            {filtros.etiquetas.map((t) => (
              <button key={t} className="chip ligada" onClick={() => alternar(t)} title="Tirar do filtro">{t} ×</button>
            ))}
          </div>
        )}
        {aberto && (
          <div className="painel-filtros">
            <div className="campos">
              <label>Tipo
                <select value={filtros.tipo} onChange={(e) => mudar('tipo', e.target.value)}>
                  <option value="">Todos</option><option value="imagem">Imagem</option><option value="video">Vídeo</option><option value="audio">Áudio</option>
                </select>
              </label>
              <label>Largura mínima
                <select value={filtros.larguraMin} onChange={(e) => mudar('larguraMin', e.target.value)}>
                  <option value="">Qualquer</option><option value="1280">1280 px</option><option value="1920">1920 px (Full HD)</option><option value="2560">2560 px</option><option value="3840">3840 px (4K)</option>
                </select>
              </label>
              <label>Duração mín. (s)
                <input type="number" min="0" value={filtros.duracaoMin} onChange={(e) => mudar('duracaoMin', e.target.value)} disabled={filtros.tipo === 'imagem'} />
              </label>
              <label>Duração máx. (s)
                <input type="number" min="0" value={filtros.duracaoMax} onChange={(e) => mudar('duracaoMax', e.target.value)} disabled={filtros.tipo === 'imagem'} />
              </label>
              <label>Ordenar
                <select value={filtros.ordem} onChange={(e) => mudar('ordem', e.target.value)}>
                  {ORDENS.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                </select>
              </label>
              <label className="marca-caixa">
                <input type="checkbox" checked={filtros.qualquer} onChange={(e) => mudar('qualquer', e.target.checked)} />
                Qualquer uma das etiquetas
              </label>
            </div>
            {grupos.map((g) => (
              <details key={g.nome} open={g.etiquetas.some((t) => filtros.etiquetas.includes(t.nome))}>
                <summary>{g.nome} <span>{g.etiquetas.length}</span></summary>
                <div className="etiquetas">
                  {g.etiquetas.length === 0 && <span className="apagado">Ainda sem nomes. Aparecem conforme o Claude os reconhece.</span>}
                  {g.etiquetas.map((t) => (
                    <button key={t.nome} className={`chip${filtros.etiquetas.includes(t.nome) ? ' ligada' : ''}${t.qtd === 0 ? ' vazia' : ''}`} aria-pressed={filtros.etiquetas.includes(t.nome)} onClick={() => alternar(t.nome)}>
                      {t.nome} <span>{t.qtd}</span>
                    </button>
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}
      </div>

      <div className="entrada">
        <form onSubmit={baixar}>
          <input aria-label="Link para baixar" placeholder="Colar link de imagem ou vídeo para baixar" value={link} onChange={(e) => setLink(e.target.value)} />
          <button disabled={!link.trim()}>Baixar</button>
        </form>
        <label className="botao">
          Enviar arquivos
          <input type="file" multiple hidden accept="image/*,video/*,audio/*" onChange={(e) => (enviar(e.target.files), (e.target.value = ''))} />
        </label>
      </div>

      {envios.length > 0 && (
        <ul className="envios">
          {[...new Set(envios.map((x) => x.lote))].map((lote) => {
            const doLote = envios.filter((x) => x.lote === lote)
            const fechar = () => setEnvios((l) => l.filter((y) => y.lote !== lote))
            return doLote.length === 1 ? (
              <Envio key={lote} envio={doLote[0]} resultado={achar(andamento, doLote[0])} fechar={fechar} />
            ) : (
              <Lote key={lote} envios={doLote} andamento={andamento} fechar={fechar} />
            )
          })}
        </ul>
      )}
      <p className="acervo-situacao">
        <b>{geral}</b> {geral === 1 ? 'item' : 'itens'} no acervo
        {itens && usandoFiltro && <> · <b>{total}</b> na busca</>}
        {andamento?.fase === 'indexando' && <span className="ocupado"> · lendo arquivos {andamento.feitos}/{andamento.total}</span>}
        {andamento?.fase === 'etiquetando' && <span className="ocupado"> · etiquetando {andamento.total} {andamento.total === 1 ? 'item' : 'itens'}</span>}
        {andamento?.baixando > 0 && <span className="ocupado"> · baixando {andamento.baixando}</span>}
        {!ocupado && andamento?.ultimo?.repetidas > 0 && <span> · {andamento.ultimo.repetidas} repetida(s) recusada(s) e apagada(s) (ficou a de melhor qualidade)</span>}
      </p>
      {!etiquetavel && (
        <p className="ac-sem-etiquetas" role="alert">
          <b>Este canal não etiqueta o acervo sozinho.</b> Falta a seção <code>[etiquetas]</code>, com ao menos um grupo, no <code>canais/{canal}/canal.toml</code>.
          Enquanto isso, item novo entra sem etiqueta e os momentos dos vídeos não são analisados. Dá para etiquetar à mão em cada item.
        </p>
      )}
      {(erro || andamento?.aviso) && <p className="ruim">{erro || andamento.aviso}</p>}
      {andamento?.falhas?.length > 0 && <p className="ruim">Não baixou: {andamento.falhas.join(' · ')}</p>}

      {itens && itens.length === 0 && (
        <p className="vazio">
          {geral === 0
            ? <>O acervo está vazio. Arraste imagens e vídeos para esta tela, cole um link ou coloque os arquivos na pasta <code>canais/{canal}/acervo/</code>: a Oficina indexa sozinha.</>
            : 'Nada passou da nota mínima para essa busca.'}
        </p>
      )}
      <ul className="grade-acervo">
        {itens?.map((i) => (
          <li key={i.id} className={novos.has(i.id) ? 'chegou' : ''}>
            <button onClick={() => setDetalhe(i)} aria-label={`Abrir ${i.nome}`}>
              <img loading="lazy" src={miniaturaDoItem(canal, i.id)} alt="" />
              {i.tipo !== 'imagem' && <b className="selo-video">{i.tipo === 'audio' ? '♪' : '▶'} {duracao(i.duracao)}</b>}
              {filtros.texto.trim() && i.nota < 1 && <b className="selo-nota">{Math.round(i.nota * 100)}%</b>}
              <span className="nome">{i.nome}</span>
              <span className="tags">{i.etiquetado || !etiquetavel || i.tipo === 'audio' ? i.etiquetas.slice(0, 3).join(' · ') || 'sem etiqueta' : 'etiquetando…'}</span>
            </button>
          </li>
        ))}
      </ul>
      {itens && itens.length < total && (
        <button className="mais-itens" disabled={carregando} onClick={mostrarMais}>
          {carregando ? 'Buscando…' : `Mostrar mais (${total - itens.length})`}
        </button>
      )}
      {arrastando && <div className="solte">Solte as imagens e vídeos aqui</div>}
      {detalhe && <Detalhe canal={canal} item={itens.find((i) => i.id === detalhe.id) ?? detalhe} grupos={grupos} fechar={() => setDetalhe(null)} trocou={trocou} sumiu={(id) => (setDetalhe(null), sumiu(id))} />}
    </section>
  )
}

function Detalhe({ canal, item, grupos, fechar, trocou, sumiu }) {
  const [erro, setErro] = useState('')
  const [nova, setNova] = useState('')
  const [descricao, setDescricao] = useState(item.descricao ?? '')
  const [excluindo, setExcluindo] = useState(false)
  const [nome, setNome] = useState(item.nome)
  const [renomeado, setRenomeado] = useState(false)
  const sugestoes = grupos.flatMap((g) => g.etiquetas.map((t) => t.nome))

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && fechar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [fechar])

  const salvar = async (dados) => {
    try {
      trocou({ id: item.id, ...(await editarItemDoAcervo(canal, item.id, dados)) })
      setErro('')
    } catch (e) {
      setErro(e.message)
    }
  }
  const renomear = async () => {
    const novo = nome.trim()
    if (!novo || novo === item.nome) return setNome(item.nome)
    setRenomeado(false)
    try {
      const feito = await editarItemDoAcervo(canal, item.id, { nome: novo })
      trocou({ id: item.id, ...feito })
      setNome(feito.nome)
      setRenomeado(true)
      setErro('')
    } catch (e) {
      setErro(e.message)
    }
  }
  const adicionar = (e) => {
    e.preventDefault()
    const t = nova.trim()
    if (t && !item.etiquetas.some((x) => x.toLowerCase() === t.toLowerCase())) salvar({ etiquetas: [...item.etiquetas, t] })
    setNova('')
  }
  const excluir = async () => {
    try {
      await excluirItemDoAcervo(canal, item.id)
      sumiu(item.id)
    } catch (e) {
      setErro(e.message)
    }
  }

  return (
    <div className="fundo-modal" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="modal" role="dialog" aria-label={item.nome}>
        <div className="midia">
          {item.tipo === 'video' ? <video controls src={arquivoDoItem(canal, item.id)} poster={miniaturaDoItem(canal, item.id)} /> : item.tipo === 'audio' ? (
            <div className="audio-modal"><img src={miniaturaDoItem(canal, item.id)} alt="" /><audio controls src={arquivoDoItem(canal, item.id)} /></div>
          ) : <img src={arquivoDoItem(canal, item.id)} alt="" />}
        </div>
        <div className="dados">
          <h2>{item.nome}</h2>
          <p className="apagado">
            {{ video: 'Vídeo', audio: 'Áudio', imagem: 'Imagem' }[item.tipo]}{item.largura ? ` · ${item.largura}×${item.altura}` : ''}{item.duracao ? ` · ${duracao(item.duracao)}` : ''} · {tamanho(item.bytes)} · {item.origem}
          </p>
          {item.link && <p className="apagado origem-link">{item.link}</p>}
          <p className="apagado caminho">{item.arquivo}</p>
          {item.tipo === 'video' && (item.trechos ? (
            <details className="ac-momentos">
              <summary>Momentos ({item.trechos.length})</summary>
              <ul>
                {item.trechos.map((m) => (
                  <li key={m.de}>
                    <button type="button" onClick={(e) => { const v = e.currentTarget.closest('.modal').querySelector('video'); v.currentTime = m.de; v.play() }}>
                      <time>{duracao(m.de)}</time> {m.descricao}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          ) : <p className="apagado">Momentos ainda não analisados.</p>)}
          {item.tipo === 'audio' && <LicencaNoAcervo canal={canal} item={item.id} />}
          <label className="acervo-rotulo">Nome do arquivo
            <input value={nome} maxLength={100} onChange={(e) => (setNome(e.target.value), setRenomeado(false))} onBlur={renomear} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          {renomeado && <p className="ac-renomeado" role="status">✓ Arquivo renomeado.</p>}
          <label className="acervo-rotulo">Descrição
            <input value={descricao} maxLength={200} onChange={(e) => setDescricao(e.target.value)} onBlur={() => descricao !== (item.descricao ?? '') && salvar({ descricao })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <div className="acervo-rotulo">Etiquetas {item.etiquetado === 'manual' && <span className="apagado">(suas)</span>}</div>
          <div className="etiquetas">
            {item.etiquetas.map((t) => (
              <button key={t} className="chip ligada" onClick={() => salvar({ etiquetas: item.etiquetas.filter((x) => x !== t) })} title="Tirar">{t} ×</button>
            ))}
            {item.etiquetas.length === 0 && <span className="apagado">{item.etiquetado ? 'Nenhuma.' : 'O Claude ainda está etiquetando.'}</span>}
          </div>
          <form onSubmit={adicionar} className="nova-etiqueta">
            <input list="sugestoes-etiqueta" placeholder="Adicionar etiqueta" value={nova} maxLength={40} onChange={(e) => setNova(e.target.value)} />
            <datalist id="sugestoes-etiqueta">{sugestoes.map((t) => <option key={t} value={t} />)}</datalist>
            <button disabled={!nova.trim()}>Adicionar</button>
          </form>
          {erro && <p className="ruim">{erro}</p>}
          <div className="acoes-modal">
            {item.tipo !== 'audio' && <button onClick={() => salvar({ reetiquetar: true })}>Etiquetar de novo</button>}
            <button className="reprovar" onClick={() => (excluindo ? excluir() : setExcluindo(true))} onBlur={() => setExcluindo(false)}>
              {excluindo ? 'Mover para a lixeira?' : 'Excluir'}
            </button>
            <button onClick={fechar}>Fechar</button>
          </div>
        </div>
      </div>
    </div>
  )
}

const achar = (andamento, x) => andamento?.recentes?.find((r) => r.arquivo === x.arquivo)

// Situação de um arquivo enviado ou link: classe (andando, ok, repetida, erro) e texto.
function situacaoDe(x, resultado) {
  if (x.fase === 'enviando') return { classe: 'andando', texto: `Enviando… ${x.pct}%` }
  if (x.fase === 'erro') return { classe: 'erro', texto: x.msg }
  if (x.fase === 'baixando') return { classe: 'andando', texto: 'Baixando…' }
  if (x.fase === 'baixado') return { classe: 'ok', texto: 'Baixado. Ele entra na lista assim que for lido.' }
  if (resultado?.situacao === 'novo') return { classe: 'ok', texto: `Entrou no acervo. ${resultado.nota ?? ''}` }
  if (resultado?.situacao === 'repetida') return { classe: 'repetida', texto: `Repetida, recusada e apagada. ${resultado.nota ?? ''}` }
  if (resultado?.situacao === 'erro') return { classe: 'erro', texto: resultado.nota }
  return { classe: 'andando', texto: 'Enviado. Lendo o arquivo…' }
}
const ICONES = { ok: '✓', erro: '✕', repetida: '↺', andando: '…' }

// Um arquivo (ou link) sozinho: do envio até o resultado da leitura.
function Envio({ envio: x, resultado, fechar }) {
  const { classe, texto } = situacaoDe(x, resultado)
  return (
    <li className={`envio ${classe}`}>
      <span className="icone-envio" aria-hidden="true">{ICONES[classe]}</span>
      <span className="nome-envio">{x.nome}</span>
      <span className="texto-envio" role={classe === 'erro' ? 'alert' : 'status'}>{texto}</span>
      {x.fase === 'enviando' && <i className="barra-envio"><i style={{ width: `${x.pct}%` }} /></i>}
      {classe !== 'andando' && <button className="fechar-envio" aria-label="Dispensar" onClick={fechar}>×</button>}
    </li>
  )
}

// Vários arquivos de uma vez: uma linha só com a contagem; só os que deram erro aparecem pelo nome.
function Lote({ envios, andamento, fechar }) {
  const situacoes = envios.map((x) => ({ x, ...situacaoDe(x, achar(andamento, x)) }))
  const conta = (c) => situacoes.filter((s) => s.classe === c).length
  const [ok, repetidas, erros, andando] = [conta('ok'), conta('repetida'), conta('erro'), conta('andando')]
  const enviando = envios.filter((x) => x.fase === 'enviando')
  const feitos = envios.length - andando
  const classe = andando ? 'andando' : erros ? 'erro' : repetidas ? 'repetida' : 'ok'
  const partes = [
    ok && `${ok} entraram no acervo`,
    repetidas && `${repetidas} repetida${repetidas > 1 ? 's' : ''} (recusadas e apagadas)`,
    erros && `${erros} com erro`,
  ].filter(Boolean)
  const texto = andando
    ? `${feitos} de ${envios.length} concluídos${enviando.length ? `, enviando ${enviando.length}` : ', lendo os arquivos…'}${partes.length ? ` · ${partes.join(' · ')}` : ''}`
    : partes.join(' · ')
  return (
    <li className={`envio lote ${classe}`}>
      <span className="icone-envio" aria-hidden="true">{ICONES[classe]}</span>
      <span className="nome-envio">{envios.length} arquivos</span>
      <span className="texto-envio" role="status">{texto}</span>
      {andando > 0 && <i className="barra-envio"><i style={{ width: `${(feitos / envios.length) * 100}%` }} /></i>}
      {!andando && <button className="fechar-envio" aria-label="Dispensar" onClick={fechar}>×</button>}
      {erros > 0 && (
        <ul className="erros-lote">
          {situacoes.filter((s) => s.classe === 'erro').slice(0, 6).map((s) => <li key={s.x.id}><b>{s.x.nome}</b> {s.texto}</li>)}
        </ul>
      )}
    </li>
  )
}
