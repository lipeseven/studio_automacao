import { useEffect, useRef, useState } from 'react'
import { ajustarCapa, aprovarCapa, buscarAcervo, decidirImagemDaCapa, miniaturaDoItem, mudarItensDaCapa, urlDaCapa, verCapa } from './api.js'
import { ImagemAConfirmar, useCorrecaoDaCapa } from './CorrecaoDaCapa.jsx'
import { Thumb } from './Thumb.jsx'
import { useAtualizado } from './useAtualizado.js'

const PAGINA = 60

// Escolha de outra imagem do acervo para um item da capa.
export function Escolher({ canal, nome, atual, fechar, escolheu, tipo = 'imagem' }) {
  const [texto, setTexto] = useState(nome)
  const [achados, setAchados] = useState(null)
  const [erro, setErro] = useState('')
  const [total, setTotal] = useState(0)
  const [carregando, setCarregando] = useState(false)
  const [novos, setNovos] = useState(() => new Set())
  const busca = useRef(0) // número da busca atual: página que chega de uma busca antiga é ignorada
  const filtros = () => ({ texto, tipo, limite: PAGINA, ordem: texto.trim() ? '' : 'recentes' })
  useEffect(() => {
    let vivo = true
    busca.current++
    setAchados(null)
    setNovos(new Set())
    setCarregando(false)
    const t = setTimeout(() => {
      buscarAcervo(canal, filtros()).then(
        (r) => vivo && (setAchados(r.itens), setTotal(r.total), setErro('')),
        (e) => vivo && setErro(e.message),
      )
    }, 250)
    return () => { vivo = false; clearTimeout(t) }
  }, [canal, texto, tipo])
  const mostrarMais = async () => {
    const minha = busca.current
    setCarregando(true)
    try {
      const r = await buscarAcervo(canal, { ...filtros(), pular: achados.length })
      if (minha !== busca.current) return
      const tem = new Set(achados.map((i) => i.id))
      const chegaram = r.itens.filter((i) => !tem.has(i.id))
      // O que já está na tela não muda de lugar: o que chega vai para o fim, marcado como novo.
      setAchados([...achados, ...chegaram])
      setNovos(new Set([...novos, ...chegaram.map((i) => i.id)]))
      setTotal(r.total)
      setErro('')
    } catch (e) {
      if (minha === busca.current) setErro(e.message)
    }
    if (minha === busca.current) setCarregando(false)
  }
  return (
    <div className="cp-escolher">
      <div className="cp-escolher-topo">
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar no acervo (nome, etiqueta, descrição)" autoFocus />
        <button onClick={fechar}>Fechar</button>
      </div>
      {erro && <p className="ruim">{erro}</p>}
      {achados === null && !erro && <div className="cp-barra" role="progressbar" aria-label="Buscando no acervo"><i /></div>}
      {achados?.length === 0 && <p className="vazio">Nada no acervo passa da nota mínima para essa busca.</p>}
      <ul>
        {achados?.map((i) => (
          <li key={i.id} className={novos.has(i.id) ? 'cp-novo' : undefined}>
            <button className={i.id === atual ? 'cp-atual' : ''} onClick={() => escolheu(i.id)} title={i.descricao || i.nome}>
              <img src={miniaturaDoItem(canal, i.id)} alt={i.descricao || i.nome} loading="lazy" />
              <span>{i.nome}</span>
            </button>
          </li>
        ))}
      </ul>
      {carregando && <div className="cp-barra" role="progressbar" aria-label="Buscando mais no acervo"><i /></div>}
      {achados?.length > 0 && (
        <div className="cp-escolher-rodape">
          <span>{achados.length} de {total}</span>
          {achados.length < total && <button disabled={carregando} onClick={mostrarMais}>{carregando ? 'Buscando…' : `Mostrar mais (${total - achados.length})`}</button>}
        </div>
      )}
    </div>
  )
}

// Círculo arrastável sobre a arte: mostra o recorte exato que vai para a capa e a refaz enquanto se arrasta.
function Recorte({ canal, item, n, ocupado, vivo, final }) {
  const [pos, setPos] = useState({ x: item.x ?? 0.5, y: item.y ?? 0.5, zoom: item.zoom })
  const [medidas, setMedidas] = useState(null) // tamanho natural da arte
  const [arrastando, setArrastando] = useState(false)
  const caixa = useRef(null)
  useEffect(() => { if (!arrastando) setPos({ x: item.x ?? 0.5, y: item.y ?? 0.5, zoom: item.zoom }) }, [item.x, item.y, item.zoom, item.item, arrastando])
  // Círculo em porcentagem da largura da imagem: o lado do recorte é o menor lado da arte dividido pelo zoom.
  const forma = () => {
    if (!medidas) return null
    const lado = Math.min(medidas.w, medidas.h) / Math.max(pos.zoom, 1)
    const cx = Math.min(Math.max(pos.x * medidas.w, lado / 2), medidas.w - lado / 2)
    const cy = Math.min(Math.max(pos.y * medidas.h, lado / 2), medidas.h - lado / 2)
    return { left: ((cx - lado / 2) / medidas.w) * 100, top: ((cy - lado / 2) / medidas.h) * 100, w: (lado / medidas.w) * 100, h: (lado / medidas.h) * 100 }
  }
  const dePonto = (e) => {
    const r = caixa.current.getBoundingClientRect()
    return { x: Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1), y: Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1) }
  }
  const mover = (e) => {
    const novo = { ...pos, ...dePonto(e) }
    setPos(novo)
    vivo(n, { x: novo.x, y: novo.y, zoom: novo.zoom })
  }
  const f = forma()
  return (
    <div className="cp-recorte">
      <div className={`cp-foco${arrastando ? ' arrastando' : ''}`} ref={caixa}
        onPointerDown={(e) => { if (ocupado) return; e.currentTarget.setPointerCapture(e.pointerId); setArrastando(true); mover(e) }}
        onPointerMove={(e) => arrastando && mover(e)}
        onPointerUp={() => { setArrastando(false); final(n, { x: pos.x, y: pos.y, zoom: pos.zoom }, `Recorte de ${item.nome} reposicionado`) }}
        title="Arraste: o círculo mostra o recorte que vai para a capa">
        <img src={`/api/canais/${canal}/acervo/arquivo/${item.item}`} alt={`Arte de ${item.nome}`} draggable={false}
          onLoad={(e) => setMedidas({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
        {f && <i className="cp-janela" style={{ left: `${f.left}%`, top: `${f.top}%`, width: `${f.w}%`, height: `${f.h}%` }} />}
      </div>
      <label>
        Zoom <b>{pos.zoom.toFixed(1)}×</b>
        <input type="range" min="1" max="3" step="0.1" value={pos.zoom} disabled={ocupado}
          onChange={(e) => { const novo = { ...pos, zoom: Number(e.target.value) }; setPos(novo); vivo(n, novo) }}
          onPointerUp={() => final(n, { x: pos.x, y: pos.y, zoom: pos.zoom }, `Zoom de ${item.nome}: ${pos.zoom.toFixed(1)}×`)}
          onKeyUp={() => final(n, { x: pos.x, y: pos.y, zoom: pos.zoom }, `Zoom de ${item.nome}: ${pos.zoom.toFixed(1)}×`)} />
      </label>
    </div>
  )
}

// Ajuste de um item: arraste o círculo sobre a arte e use o zoom.
function Item({ canal, item, n, ocupado, ajustar, vivo, remover, piscando, capaUrl, decidir }) {
  const [aberto, setAberto] = useState(false)
  const [trocando, setTrocando] = useState(false)
  return (
    <li className={`cp-item${piscando ? ' cp-piscou' : ''}${item.item ? '' : ' cp-vazio'}`} data-cp={n}>
      <button className="cp-resumo" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        {item.item ? <img src={miniaturaDoItem(canal, item.item)} alt="" /> : <span className="cp-sem">?</span>}
        <b>{item.nome}</b>
        <small>{item.item ? (item.manual ? 'ajustado por você' : 'escolhida automaticamente') : 'sem imagem no acervo'}</small>
        <span className="cp-seta" aria-hidden="true">{aberto ? '▴' : '▾'}</span>
      </button>
      {item.aConfirmar && <ImagemAConfirmar pagina={item.aConfirmar.pagina} ocupado={ocupado} decidir={(ok) => decidir(n, ok, `${item.nome}: imagem ${ok ? 'confirmada' : 'descartada'}`)} />}
      {aberto && (
        <div className="cp-editor">
          {item.item && (
            <div className="cp-lado-a-lado">
              <Recorte canal={canal} item={item} n={n} ocupado={ocupado} vivo={vivo} final={ajustar} />
              <figure className="cp-mini"><img src={capaUrl} alt="Capa ao vivo" /><figcaption>Capa ao vivo</figcaption></figure>
            </div>
          )}
          <div className="cp-acoes">
            <button onClick={() => setTrocando(!trocando)} disabled={ocupado}>Trocar imagem</button>
            <button onClick={() => ajustar(n, { automatico: true }, `${item.nome}: voltou à escolha automática`)} disabled={ocupado}>Escolha automática</button>
            {item.extra && <button className="cp-perigo" onClick={() => remover(n)} disabled={ocupado}>Tirar item</button>}
          </div>
          {trocando && (
            <Escolher canal={canal} nome={item.nome} atual={item.item} fechar={() => setTrocando(false)}
              escolheu={(id) => { setTrocando(false); ajustar(n, { item: id }, `Imagem de ${item.nome} trocada`) }} />
          )}
        </div>
      )}
    </li>
  )
}

export function Capa({ canal, formato, video, mudou }) {
  const [capa, erro, recarregar] = useAtualizado(() => verCapa(canal, formato, video), [canal, formato, video])
  const [ocupado, setOcupado] = useState('')
  const [falha, setFalha] = useState('')
  const [aviso, setAviso] = useState(null)
  const [piscou, setPiscou] = useState(null)
  const [novo, setNovo] = useState('')
  const temporizador = useRef(null)

  const avisar = (texto, extra = {}) => {
    clearTimeout(temporizador.current)
    setAviso({ texto, ...extra })
    temporizador.current = setTimeout(() => setAviso(null), extra.ms ?? 6000)
  }
  useEffect(() => () => clearTimeout(temporizador.current), [])

  const fazer = async (texto, acao, n = null) => {
    setFalha('')
    setOcupado(texto)
    try {
      await acao()
      await recarregar()
      mudou?.()
      setPiscou({ n, t: Date.now() })
      avisar(texto, { ir: true })
    } catch (e) {
      setFalha(e.message)
      avisar(e.message, { erro: true, titulo: 'Não deu certo', ms: 10000 })
    } finally {
      setOcupado('')
    }
  }
  const decidir = (n, aceitar, texto) => fazer(texto, () => decidirImagemDaCapa(canal, formato, video, n, aceitar), n)
  const ajustar = (n, mudanca, texto) => fazer(texto, () => ajustarCapa(canal, formato, video, n, mudanca), n)
  // Enquanto arrasta: refaz a capa em silêncio, um pedido por vez, sempre com a última posição.
  const fila = useRef({ rodando: false, proximo: null })
  const vivo = (n, mudanca) => {
    fila.current.proximo = { n, mudanca }
    if (fila.current.rodando) return
    fila.current.rodando = true
    ;(async () => {
      while (fila.current.proximo) {
        const { n: i, mudanca: m } = fila.current.proximo
        fila.current.proximo = null
        try { await ajustarCapa(canal, formato, video, i, { ...m, vivo: true }); await recarregar() } catch { /* o pedido final mostra o erro */ }
      }
      fila.current.rodando = false
    })()
  }
  const irParaCapa = () => document.getElementById('cp-previa')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const correcao = useCorrecaoDaCapa({
    canal, formato, video, capa, recarregar, fazer, ocupado: !!ocupado, exemplo: 'a arte do K/DA não mostra o grupo; faltam imagens.',
    terminou: (c) => {
      setPiscou({ n: null, t: Date.now() })
      avisar(c.estado === 'erro' ? c.erro : 'Correção da capa terminada', c.estado === 'erro' ? { erro: true, titulo: 'Não deu certo', ms: 10000 } : { ir: true })
      mudou?.()
    },
  })

  if (erro && !capa) return <section className="roteiro cartao-roteiro cp-painel" id="painel-capa"><p className="ruim">{erro}</p></section>
  if (!capa) return null
  if (!capa.disponivel) {
    return (
      <section className="roteiro cartao-roteiro cp-painel" id="painel-capa">
        <header className="cp-topo"><h2>Capa</h2></header>
        <p className="vazio">{capa.motivo}</p>
      </section>
    )
  }
  if (capa.tipo === 'thumb') return <Thumb key={`${canal}/${video}`} canal={canal} formato={formato} video={video} capa={capa} recarregar={recarregar} mudou={mudou} />
  return (
    <section className="roteiro cartao-roteiro cp-painel" id="painel-capa" aria-label="Capa do vídeo">
      <header className="cp-topo">
        <div>
          <h2>Capa</h2>
          <p>Um círculo por capítulo, com a arte do acervo. Cada capítulo do vídeo nasce deste item.</p>
        </div>
        <span className={`cp-selo ${capa.aprovada ? 'ok' : ''}`}>{capa.aprovada ? '✓ Capa aprovada' : 'Aguardando aprovação'}</span>
        {correcao.botao}
        {capa.aprovada ? (
          <button disabled={!!ocupado} onClick={() => fazer('Aprovação da capa desfeita', () => aprovarCapa(canal, formato, video, false))}>Desfazer aprovação</button>
        ) : (
          <button className="principal" disabled={!!ocupado || !capa.tem} onClick={() => fazer('Capa aprovada', () => aprovarCapa(canal, formato, video, true))}>Aprovar capa</button>
        )}
      </header>
      {ocupado && <div className="cp-barra" role="progressbar" aria-label="Refazendo a capa"><i /><span>Refazendo a capa…</span></div>}
      {falha && <p className="ruim">{falha}</p>}
      {correcao.painel}
      {capa.tem ? (
        <div id="cp-previa" className={`cp-previa${piscou ? ' cp-piscou' : ''}`} key={piscou?.t ?? 0}>
          <img src={urlDaCapa(canal, formato, video, capa.versao)} alt="Prévia da capa em grade" />
        </div>
      ) : (
        <p className="vazio">O roteiro não tem capítulos com título. Acrescente os itens abaixo.</p>
      )}
      <h3 className="cp-sub">Itens ({capa.itens.length})</h3>
      <ul className="cp-itens">
        {capa.itens.map((it, n) => (
          <Item key={`${it.nome}-${n}`} canal={canal} item={it} n={n} ocupado={!!ocupado} ajustar={ajustar} vivo={vivo} capaUrl={urlDaCapa(canal, formato, video, capa.versao)} piscando={piscou?.n === n} decidir={decidir}
            remover={(i) => fazer(`Item "${it.nome}" tirado da capa`, () => mudarItensDaCapa(canal, formato, video, { remover: i }))} />
        ))}
      </ul>
      <form className="cp-novo" onSubmit={(e) => { e.preventDefault(); if (novo.trim()) fazer(`Item "${novo.trim()}" acrescentado`, () => mudarItensDaCapa(canal, formato, video, { adicionar: novo.trim() })).then(() => setNovo('')) }}>
        <input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Acrescentar um item à mão (ex.: Menção honrosa)" maxLength={60} />
        <button disabled={!novo.trim() || !!ocupado}>Acrescentar</button>
      </form>
      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.titulo ? <><b>{aviso.erro ? '⚠' : '✓'} {aviso.titulo}</b><br />{aviso.texto}</> : `✓ ${aviso.texto}`}</span>
          {aviso.ir && <button onClick={irParaCapa}>Ver a capa</button>}
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}
