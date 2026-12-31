import { useEffect, useRef, useState } from 'react'
import { alterarRoteiro, aprovarRoteiro, conferirRoteiroDeNovo, decidirAchado, enviarRoteiro, gerarRoteiro, lerVersaoDoRoteiro, listarVersoesDoRoteiro, restaurarVersaoDoRoteiro, verificarPontoComLink } from './api.js'
import { useAtualizado } from './useAtualizado.js'

// Ícones de traço dos botões do cabeçalho (mesmo estilo do menu lateral).
const ICONES = {
  versoes: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',
  editar: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  gerar: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z',
  alterar: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-4.7A8.4 8.4 0 1 1 21 11.5zM8.5 11.5h7M12 8v7',
  substituir: 'M7 7h11l-3-3M17 17H6l3 3',
  aprovar: 'M5 12.5l4.5 4.5L19 7.5',
}
function Ico({ nome }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONES[nome]} />
    </svg>
  )
}

// Ponto já resolvido: manter, ou correção que já entrou no texto. Sai do cartão grande e vira uma linha da lista de resolvidos.
const resolvido = (a) => a.decisao === 'manter' || (a.decisao === 'corrigir' && a.aplicada === true)

// Escolha da estrutura do vídeo (catálogo, história corrida...), quando o canal tem mais de uma.
function Estruturas({ r, valor, mudar }) {
  if (!r.estruturas || r.estruturas.length < 2) return null
  return (
    <div className="estruturas" role="radiogroup" aria-label="Estrutura do vídeo">
      <span>Estrutura</span>
      {r.estruturas.map((e) => (
        <button key={e.id} role="radio" aria-checked={e.id === valor} aria-pressed={e.id === valor} onClick={() => mudar(e.id)}>
          {e.nome}
        </button>
      ))}
    </div>
  )
}

// Destaca, no texto do roteiro, as frases que vieram de uma correção aceita; a que acabou de mudar pisca.
function realcar(par, achados, foco) {
  let partes = [par]
  achados.forEach((a, n) => {
    if (a.decisao !== 'corrigir' || !a.sugestao || a.aplicada === false) return
    partes = partes.flatMap((p, k) => {
      if (typeof p !== 'string') return [p]
      const i = p.indexOf(a.sugestao)
      if (i < 0) return [p]
      return [p.slice(0, i), <mark key={`m${n}-${k}`} data-n={n} className={`trecho-corrigido${foco === n ? ' foco' : ''}`}>{a.sugestao}</mark>, p.slice(i + a.sugestao.length)]
    })
  })
  return partes
}

// As três portas do roteiro. Só a primeira existe por enquanto.
const MODOS = [
  { id: 'pronto', nome: 'Já tenho o roteiro', ajuda: 'Você envia; o estúdio confere os fatos.' },
  { id: 'tema', nome: 'A partir de um tema', ajuda: 'O Sonnet pesquisa as fontes e escreve no estilo do canal.' },
  { id: 'modelar', nome: 'Modelar um vídeo', ajuda: 'O Sonnet estuda um vídeo pronto e escreve um melhor, sem tradução 1:1.' },
]

// Conferência em andamento: barra que corre e o tempo desde que começou (o tamanho real não dá para saber).
function Conferindo({ desde, alvo, titulo = 'Conferindo os fatos', descricao }) {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = Math.max(0, Math.round((agora - new Date(desde ?? agora).getTime()) / 1000))
  return (
    <div className="conferindo" role="status" aria-live="polite">
      <div className="conferindo-topo">
        <b>{titulo}</b>
        <span>{s < 60 ? `${s}s` : `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, '0')}s`}</span>
      </div>
      <i className="barra-conferindo"><i /></i>
      <small>
        {descricao ?? (
          <>
            {alvo ? (alvo.novos ? `Conferindo ${alvo.novos} de ${alvo.total} parágrafos${alvo.novos < alvo.total ? ' (o resto já estava conferido)' : ''}. ` : 'Nada mudou desde a última conferência. ') : ''}
            O Sonnet confere cada afirmação nas fontes. Leva alguns minutos, mais em roteiro longo; pode sair desta tela, a conferência continua.
          </>
        )}
      </small>
    </div>
  )
}

const PARECER = { trecho_confere: 'Link: o trecho confere.', sugestao_mantida: 'Link: a sugestão se mantém.', sugestao_nova: 'Link: nova sugestão.', sem_efeito: 'Link: sem efeito.' }
const SITUACAO = { confere: 'Confirmado pelo link', diverge: 'A fonte diz diferente', em_parte: 'Confere em parte', sem_fonte: 'Sem fonte encontrada' }

// Campo para o Felipe trazer um link (o conto, a página oficial) e o Sonnet conferir este ponto com ele.
function LinkDoPonto({ a, n, enviar, ocupado }) {
  const [url, setUrl] = useState('')
  if (a.verificando) {
    return <Conferindo titulo="Sonnet lendo o link" desde={a.verificando.desde} descricao={`Lendo ${a.verificando.url} e julgando este ponto com ele. Leva de 1 a 3 minutos; pode sair desta tela.`} />
  }
  return (
    <div className="ponto-link">
      <div className="ponto-link-campo">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && url.trim() && !ocupado && enviar(n, url.trim()).then(() => setUrl(''))}
          placeholder="Tem a fonte? Cole o link aqui para o Sonnet conferir este ponto"
          aria-label="Link da fonte deste ponto"
          disabled={ocupado}
        />
        <button disabled={ocupado || !/^https?:\/\/\S{4,}$/i.test(url.trim())} onClick={() => enviar(n, url.trim()).then(() => setUrl(''))}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" /></svg> Verificar link
        </button>
      </div>
      {a.erroLink && <p className="ruim">{a.erroLink}</p>}
      {a.links?.length > 0 && <small className="ponto-link-usados">Links que você já mandou: {a.links.join(' · ')}</small>}
    </div>
  )
}

function Fontes({ fontes }) {
  if (!fontes?.length) return null
  return (
    <p className="fontes">
      {fontes.map((x) => (
        <a key={x.url} href={x.url} target="_blank" rel="noreferrer noopener">
          {x.titulo}
        </a>
      ))}
    </p>
  )
}

// Grupo recolhível da conferência (ícone, quantidade e rótulo), como na lista de afirmações conferidas.
function Grupo({ icone, classe, n, rotulo, aberto, children }) {
  if (!n) return null
  return (
    <details className={`grupo g-${classe}`} open={aberto}>
      <summary>
        <span className="icone-grupo" aria-hidden="true">{icone}</span>
        <b>{n}</b> {rotulo}
      </summary>
      {children}
    </details>
  )
}

const listaDe = (itens) => (
  <ul className="lista-conferidos">
    {itens.map((a, n) => (
      <li key={n}>
        <span className="par">¶{a.paragrafo ?? '?'}</span>
        <div>
          <b>{a.afirmacao}</b>
          {a.nota && <p>{a.nota}</p>}
          <Fontes fontes={a.fontes} />
        </div>
      </li>
    ))}
  </ul>
)

const palavras = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0)
const narrado = (p) => {
  const s = Math.round(p / 2.7) // ~2,7 palavras por segundo de fala
  return `~${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Todas as versões do roteiro: ver o texto de cada uma e voltar a ela (entra como versão nova, nada se perde).
function Versoes({ canal, formato, video, fechar, restaurou, travado }) {
  const [lista, erro] = useAtualizado(() => listarVersoesDoRoteiro(canal, formato, video), [canal, formato, video])
  const [aberta, setAberta] = useState(null)
  const [versao, setVersao] = useState(null)
  const [falha, setFalha] = useState('')
  const escolhida = aberta ?? lista?.[0]?.n
  useEffect(() => {
    if (escolhida) lerVersaoDoRoteiro(canal, formato, video, escolhida).then(setVersao).catch((e) => setFalha(e.message))
  }, [escolhida, canal, formato, video])
  const dataDe = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return (
    <div className="fundo-modal" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="modal modal-versoes" role="dialog" aria-label="Versões do roteiro">
        <div className="versoes-lista">
          <h2>Versões</h2>
          {(erro || falha) && <p className="ruim">{erro || falha}</p>}
          <ul>
            {lista?.map((v) => (
              <li key={v.n}>
                <button className={v.n === escolhida ? 'principal' : ''} onClick={() => setAberta(v.n)}>
                  <b>v{v.n}{v.atual ? ' · atual' : ''}</b>
                  <small>{dataDe(v.quando)} · {v.origem} · {v.palavras.toLocaleString('pt-BR')} palavras</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="versoes-texto">
          <div className="roteiro-leitor">{versao?.texto.split(/\n\s*\n/).filter((x) => x.trim()).map((p, i) => <p key={i}>{p}</p>)}</div>
          <div className="acoes-modal">
            {versao && !lista?.find((v) => v.n === versao.n)?.atual && (
              <button className="principal" disabled={travado} title={travado ? 'Não dá para trocar agora' : ''} onClick={() => restaurou(versao.n)}>
                Restaurar a v{versao.n}
              </button>
            )}
            <button onClick={fechar}>Fechar</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Os dados do roteiro vêm da tela do vídeo (r, erro, recarregar), que também alimenta o quadro de avisos.
export function Roteiro({ canal, formato, video, mudou, r, erro, recarregar }) {
  const [texto, setTexto] = useState('')
  const [falha, setFalha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [reenviar, setReenviar] = useState(false)
  const [editando, setEditando] = useState(null) // texto em edição, ou null
  const [versoes, setVersoes] = useState(false)
  const [modo, setModo] = useState('pronto') // porta escolhida quando ainda não há roteiro
  const [painelGerar, setPainelGerar] = useState(false) // "Gerar novamente" aberto
  const [instrucao, setInstrucao] = useState('')
  const [link, setLink] = useState(null) // null: o link do modelo que o card já tem
  const [painelAlterar, setPainelAlterar] = useState(false)
  const [pedidoAlterar, setPedidoAlterar] = useState('')
  const [aviso, setAviso] = useState(null) // aviso flutuante da última ação
  const [piscou, setPiscou] = useState(null) // cartão que acabou de ser decidido
  const [foco, setFoco] = useState(null) // frase corrigida em destaque no texto
  const timerAviso = useRef(null)
  const [estrutura, setEstrutura] = useState('') // estrutura de vídeo escolhida para gerar; vazio = a padrão do canal

  const fazer = async (acao) => {
    setFalha('')
    setOcupado(true)
    let deu = false
    try {
      await acao()
      setReenviar(false)
      deu = true
    } catch (e) {
      setFalha(e.message)
    }
    setOcupado(false)
    await recarregar()
    mudou?.()
    return deu
  }
  // Decidir um ponto: confirma na hora, onde o Felipe está olhando (aviso flutuante, brilho no cartão e destaque no texto).
  const decidir = async (n, decisao) => {
    if (!(await fazer(() => decidirAchado(canal, formato, video, n, decisao)))) return
    setPiscou({ n, t: Date.now() })
    setFoco(decisao === 'corrigir' ? n : null)
    mostrarAviso(decisao === 'corrigir' ? 'Correção aplicada ao roteiro' : 'Mantida a sua versão: o trecho original está no roteiro', decisao === 'corrigir' ? n : null)
  }
  const reabrir = async (n) => {
    if (!(await fazer(() => decidirAchado(canal, formato, video, n, 'reabrir')))) return
    setFoco(null)
    mostrarAviso('Ponto reaberto: ele voltou para os pendentes e o texto original foi restaurado', null)
  }
  const mostrarAviso = (texto, ver, extra = {}) => {
    clearTimeout(timerAviso.current)
    setAviso({ texto, ver, ...extra })
    timerAviso.current = setTimeout(() => setAviso(null), extra.ms ?? 7000)
  }
  const irAoPonto = (n) => document.querySelector(`[data-ponto="${n}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  // A leitura de um link termina sozinha, em segundo plano: quando termina, avisa na hora (mesmo que o Felipe esteja olhando outra parte).
  const verificandoAntes = useRef({})
  useEffect(() => {
    if (!r) return
    const agora = {}
    r.achados.forEach((a, n) => {
      if (a.verificando) return void (agora[n] = true)
      if (!verificandoAntes.current[n]) return
      const p = a.pareceres?.at(-1)
      setPiscou({ n, t: Date.now() })
      if (a.erroLink) mostrarAviso(a.erroLink, null, { titulo: 'O link não pôde ser verificado', ir: n, erro: true, ms: 15000 })
      else if (p) mostrarAviso(p.texto, null, { titulo: PARECER[p.veredito], ir: n, ms: 20000 })
    })
    verificandoAntes.current = agora
  }, [r])
  // A alteração pedida termina sozinha, em segundo plano: avisa na hora, com o que mudou, ou o motivo da falha.
  const etapaAntes = useRef(null)
  useEffect(() => {
    if (!r) return
    if (etapaAntes.current === 'alterando' && r.etapa !== 'alterando') {
      const u = r.ultimaAlteracao
      if (r.erroEm === 'alterar') mostrarAviso(r.erro, null, { titulo: 'A alteração não saiu', erro: true, ms: 15000 })
      else if (u) mostrarAviso(`${u.novos.length} parágrafo(s) novo(s) ou alterado(s), ${u.antes.toLocaleString('pt-BR')} → ${u.depois.toLocaleString('pt-BR')} palavras. Agora conferindo os fatos.`, null, { titulo: 'Roteiro alterado', alterado: true, ms: 20000 })
    }
    etapaAntes.current = r.etapa
  }, [r])
  const verAlterado = () => document.querySelector('.rt-alterado')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  // Leva o Felipe até a frase corrigida no texto do roteiro e a faz piscar.
  const verNoTexto = (n) => {
    setFoco(null)
    setTimeout(() => {
      setFoco(n)
      document.querySelector(`.trecho-corrigido[data-n="${n}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 30)
  }
  const abrirArquivo = (e) => {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    if (!/\.(txt|md)$/i.test(arquivo.name)) return setFalha('Envie um arquivo .txt (ou .md).')
    arquivo.text().then(setTexto)
    e.target.value = ''
  }
  // Mexer num roteiro aprovado desfaz a aprovação: pede confirmação.
  const podeMexer = () => r.etapa !== 'aprovado' || window.confirm('Alterar o roteiro desfaz a aprovação dele, e o que mudou será conferido de novo. Continuar?')

  if (erro) return <p className="ruim">{erro}</p>
  if (!r) return null
  const pendentes = r.achados.filter((a) => !a.decisao).length
  const c = r.conferencia
  const ocupadoPeloSonnet = ['gerando', 'conferindo', 'alterando'].includes(r.etapa)
  const semTexto = !r.texto && !ocupadoPeloSonnet
  const escolhendo = r.etapa === 'vazio' || reenviar || semTexto
  const travado = ocupadoPeloSonnet // só trava o que está rodando; mexer num roteiro aprovado desfaz a aprovação
  const temTexto = !escolhendo && r.texto
  const p = palavras(r.texto)
  const paragrafos = r.texto.split(/\n\s*\n/).filter((x) => x.trim()).length

  return (
    <section className="roteiro cartao-roteiro" id="painel-roteiro">
      <header className="roteiro-cab">
        <h2>Roteiro</h2>
        {temTexto && (
          <span className="roteiro-meta">
            v{r.versao} · {paragrafos} parágrafos · {p.toLocaleString('pt-BR')} palavras · {narrado(p)} narrado
          </span>
        )}
        <div className="roteiro-botoes">
          {temTexto && (
            <button disabled={ocupado} onClick={() => setVersoes(true)}><Ico nome="versoes" /> Versões</button>
          )}
          {temTexto && (
            <>
              <button disabled={ocupado || travado || editando !== null} onClick={() => podeMexer() && setEditando(r.texto.trim())}><Ico nome="editar" /> Editar</button>
              <button disabled={ocupado || travado} title="O Sonnet pesquisa e escreve uma versão nova (a atual continua em Versões)" onClick={() => podeMexer() && (setPainelAlterar(false), setPainelGerar(true))}>
                <Ico nome="gerar" /> Gerar novamente
              </button>
              <button disabled={ocupado || travado || editando !== null} title="Peça mudanças no roteiro atual: tamanho, foco, abertura..." onClick={() => podeMexer() && (setPainelGerar(false), setPainelAlterar(true))}>
                <Ico nome="alterar" /> Altere com Claude
              </button>
              <button disabled={ocupado || travado} onClick={() => podeMexer() && setReenviar(true)}><Ico nome="substituir" /> Substituir</button>
            </>
          )}
          {r.etapa === 'conferido' && !reenviar && (
            <button className="aprovar" disabled={ocupado} onClick={() => fazer(() => aprovarRoteiro(canal, formato, video))}>
              <Ico nome="aprovar" /> Aprovar roteiro
            </button>
          )}
          {r.etapa === 'aprovado' && <span className="roteiro-aprovado">✓ Roteiro aprovado</span>}
        </div>
      </header>
      {falha && <p className="ruim">{falha}</p>}

      {escolhendo && (
        <>
          <div className="modos">
            {MODOS.map((m) => (
              <button key={m.id} className="modo" aria-pressed={m.id === modo} title={m.ajuda} onClick={() => setModo(m.id)}>
                <b>{m.nome}</b>
                <small>{m.ajuda}</small>
              </button>
            ))}
          </div>
          {r.erroEm === 'gerar' && r.erro && <p className="ruim" role="alert">{r.erro}</p>}
          {modo === 'modelar' ? (
            <>
              <input type="url" className="rt-link" placeholder="Link do vídeo que vai servir de modelo (pode ser em outro idioma)" aria-label="Link do vídeo-modelo" value={link ?? r.modelo?.link ?? ''} onChange={(e) => setLink(e.target.value)} />
              <Estruturas r={r} valor={estrutura || r.estrutura} mudar={setEstrutura} />
              <textarea className="roteiro-texto" rows={4} value={instrucao} onChange={(e) => setInstrucao(e.target.value)} placeholder="O que você quer diferente do original? (opcional)" />
              <div className="roteiro-acoes">
                <button className="principal" disabled={ocupado || !/^https:\/\/\S{4,}$/i.test((link ?? r.modelo?.link ?? '').trim())} onClick={() => fazer(() => gerarRoteiro(canal, formato, video, instrucao, estrutura || r.estrutura || '', (link ?? r.modelo?.link ?? '').trim()).then(() => { setInstrucao(''); setLink(null); mostrarAviso('Modelo recebido: acompanhe aqui ou na Fila', null) }))}>
                  Modelar com o Sonnet
                </button>
                {reenviar && <button onClick={() => setReenviar(false)}>Cancelar</button>}
              </div>
            </>
          ) : modo === 'tema' ? (
            <>
              <Estruturas r={r} valor={estrutura || r.estrutura} mudar={setEstrutura} />
              <textarea
                className="roteiro-texto"
                placeholder="Diga o tema ou o que você quer (opcional: o título do vídeo já é a ideia). Ex.: foque na relação dos dois irmãos e termine com uma virada."
                value={instrucao}
                onChange={(e) => setInstrucao(e.target.value)}
                rows={5}
              />
              <div className="roteiro-acoes">
                <button className="principal" disabled={ocupado} onClick={() => fazer(() => gerarRoteiro(canal, formato, video, instrucao, estrutura || r.estrutura || '').then(() => setInstrucao('')))}>
                  Gerar roteiro com o Sonnet
                </button>
                {reenviar && <button onClick={() => setReenviar(false)}>Cancelar</button>}
              </div>
            </>
          ) : (
          <>
          <textarea
            className="roteiro-texto"
            placeholder="Cole o roteiro aqui ou escolha um arquivo .txt"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={10}
          />
          <div className="roteiro-acoes">
            <label className="botao-arquivo">
              Escolher .txt
              <input type="file" accept=".txt,.md,text/plain" onChange={abrirArquivo} hidden />
            </label>
            <button className="principal" disabled={ocupado || texto.trim().length < 200} onClick={() => fazer(() => enviarRoteiro(canal, formato, video, texto).then(() => setTexto('')))}>
              Conferir os fatos
            </button>
            {reenviar && <button onClick={() => setReenviar(false)}>Cancelar</button>}
          </div>
          </>
          )}
        </>
      )}

      {r.etapa === 'gerando' && (
        <Conferindo titulo={r.passo || 'O Sonnet está escrevendo o roteiro'} desde={r.atualizado} descricao={r.modelo ? 'O vídeo-modelo é baixado (só o áudio), ouvido e estudado; depois o Sonnet escreve o seu e os fatos são conferidos. Leva de 10 a 20 minutos; pode sair desta tela.' : 'Ele lê as referências do canal, pesquisa as fontes e escreve; depois os fatos são conferidos sozinhos. Leva de 5 a 15 minutos; pode sair desta tela, o trabalho continua.'} />
      )}

      {r.etapa === 'erro' && r.erroEm === 'gerar' && !escolhendo && <p className="ruim">{r.erro}</p>}

      {r.etapa === 'alterando' && (
        <Conferindo titulo="O Claude está alterando o roteiro" desde={r.atualizado} descricao="Ele parte do texto atual, muda o que você pediu e guarda como versão nova; depois só o que mudou é conferido. Pode sair desta tela, o trabalho continua." />
      )}
      {r.erroEm === 'alterar' && r.erro && <p className="ruim">{r.erro}</p>}

      {painelAlterar && !escolhendo && !travado && (
        <div className="gerar-painel">
          <label htmlFor="pedido-alterar">O que você quer mudar neste roteiro?</label>
          <textarea id="pedido-alterar" className="roteiro-texto" rows={4} autoFocus value={pedidoAlterar} onChange={(e) => setPedidoAlterar(e.target.value)} placeholder="Ex.: encurte para 8 minutos, foque mais na história de cada um, abertura mais forte no primeiro capítulo." />
          <div className="roteiro-acoes">
            <button className="principal" disabled={ocupado || pedidoAlterar.trim().length < 3} onClick={() => fazer(() => alterarRoteiro(canal, formato, video, pedidoAlterar).then(() => { setPedidoAlterar(''); setPainelAlterar(false); mostrarAviso('Pedido enviado: o Claude está alterando o roteiro', null) }))}>
              Alterar o roteiro
            </button>
            <button disabled={ocupado} onClick={() => setPainelAlterar(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {painelGerar && !escolhendo && (
        <div className="gerar-painel">
          <Estruturas r={r} valor={estrutura || r.estrutura} mudar={setEstrutura} />
          <label htmlFor="instrucao-gerar">O que você quer nesta nova versão? (opcional)</label>
          <textarea id="instrucao-gerar" className="roteiro-texto" rows={4} value={instrucao} onChange={(e) => setInstrucao(e.target.value)} placeholder="Ex.: abertura mais forte, corte a parte do Swain pela metade, termine com uma piada." />
          <div className="roteiro-acoes">
            <button className="principal" disabled={ocupado} onClick={() => fazer(() => gerarRoteiro(canal, formato, video, instrucao, estrutura || r.estrutura || '').then(() => { setInstrucao(''); setPainelGerar(false) }))}>
              Gerar nova versão com o Sonnet
            </button>
            <button disabled={ocupado} onClick={() => setPainelGerar(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {temTexto && editando !== null && (
        <>
          <textarea className="roteiro-texto" value={editando} onChange={(e) => setEditando(e.target.value)} rows={16} aria-label="Editar o roteiro" />
          <div className="roteiro-acoes">
            <button className="principal" disabled={ocupado || editando.trim().length < 200 || editando.trim() === r.texto.trim()} onClick={() => fazer(() => enviarRoteiro(canal, formato, video, editando, 'editado').then(() => setEditando(null)))}>
              Salvar e conferir o que mudou
            </button>
            <button disabled={ocupado} onClick={() => setEditando(null)}>Cancelar</button>
          </div>
        </>
      )}

      {temTexto && editando === null && r.modelo?.analise && (
        <details className="rt-modelo">
          <summary>O que veio do vídeo-modelo{r.modelo.titulo ? `: ${r.modelo.titulo}` : ''}</summary>
          <p><a href={r.modelo.link} target="_blank" rel="noreferrer noopener">Abrir o original</a></p>
          <pre>{r.modelo.analise}</pre>
        </details>
      )}

      {temTexto && editando === null && (
        <div className="roteiro-leitor" tabIndex={0} aria-label="Texto do roteiro">
          {r.texto.split(/\n\s*\n/).filter((x) => x.trim()).map((par, n) => (
            <p key={n} className={r.ultimaAlteracao?.novos.includes(par.trim()) ? 'rt-alterado' : undefined}>{realcar(par, r.achados, foco)}</p>
          ))}
        </div>
      )}

      {!escolhendo && r.etapa !== 'vazio' && r.etapa !== 'gerando' && r.etapa !== 'alterando' && (
        <div className="conferencia-cartao">
          <div className="conferencia-cab">
            <h3>Conferência do roteiro</h3>
            {(r.etapa === 'conferido' || r.etapa === 'revisao' || r.etapa === 'erro') && (
              <button className="link" disabled={ocupado} onClick={() => fazer(() => conferirRoteiroDeNovo(canal, formato, video, true))} title="Esquece o que já foi conferido e confere o roteiro inteiro de novo">
                ↻ conferir tudo
              </button>
            )}
          </div>

          {r.etapa === 'conferindo' && <Conferindo desde={r.atualizado} alvo={r.alvo} />}
          {r.etapa === 'erro' && <p className="ruim">{r.erro}</p>}

          {c?.total > 0 && (
            <p className="roteiro-resumo">
              Esta rodada conferiu <b>{c.total}</b> afirmações em <b>{c.fontes}</b> fontes
              {r.etapa === 'revisao' ? ` · faltam ${pendentes} de ${r.achados.length} decisões` : ''}.
            </p>
          )}

          {(r.etapa === 'revisao' || r.etapa === 'conferido') && r.achados.length > 0 && (
            <>
            <ul className="achados">
              {r.achados.map((a, n) => (resolvido(a) ? null : (
                <li key={n} data-ponto={n} className={`achado ${a.decisao ?? ''}${piscou?.n === n ? ' piscou' : ''}`} data-piscou={piscou?.n === n ? piscou.t : undefined}>
                  <span className={`situacao-achado ${a.situacao}`}>{SITUACAO[a.situacao] ?? 'Para conferir'}</span>
                  <blockquote>{a.trecho}</blockquote>
                  <p className="observacao">{a.observacao}</p>
                  {a.sugestao && (
                    <p className="sugestao">
                      <b>Sugestão:</b> {a.sugestao}
                    </p>
                  )}
                  {a.pareceres?.map((p, i) => (
                    <p key={i} className={`parecer-link ${p.veredito}`}>
                      <b>{PARECER[p.veredito]}</b> {p.texto}
                    </p>
                  ))}
                  <Fontes fontes={a.fontes} />
                  <LinkDoPonto a={a} n={n} ocupado={ocupado} enviar={(i, u) => fazer(() => verificarPontoComLink(canal, formato, video, i, u))} />
                  <div className="roteiro-acoes">
                    {a.sugestao && (
                      <button className={a.decisao === 'corrigir' ? 'principal escolhido' : ''} aria-pressed={a.decisao === 'corrigir'} disabled={ocupado || (a.decisao === 'corrigir' && a.aplicada === true)} onClick={() => decidir(n, 'corrigir')}>
                        {a.decisao === 'corrigir' ? '✓ Corrigir' : 'Corrigir'}
                      </button>
                    )}
                    <button className={a.decisao === 'manter' ? 'principal escolhido' : ''} aria-pressed={a.decisao === 'manter'} disabled={ocupado || a.decisao === 'manter'} onClick={() => decidir(n, 'manter')}>
                      {a.decisao === 'manter' ? '✓ Manter minha versão' : 'Manter minha versão'}
                    </button>
                  </div>
                  {a.decisao === 'corrigir' && (
                    <p className={`confirmacao ${a.aplicada === false ? 'falhou' : ''}`} role="status">
                      {a.aplicada === false ? '⚠ Essa correção não coube no texto: o trecho já tinha mudado.' : <>✓ Correção aplicada ao roteiro. <button className="link" onClick={() => verNoTexto(n)}>Ver no texto</button></>}
                    </p>
                  )}
                  {a.decisao === 'manter' && <p className="confirmacao" role="status">✓ Você manteve o seu texto: nada muda no roteiro.</p>}
                </li>
              )))}
            </ul>
            {r.achados.some(resolvido) && (
              <details className="resolvidos" open>
                <summary>
                  <b>Resolvidos</b> <span>{r.achados.filter(resolvido).length} de {r.achados.length}</span>
                </summary>
                <ul>
                  {r.achados.map((a, n) => !resolvido(a) ? null : (
                    <li key={n} data-ponto={n} className={`resolvido${piscou?.n === n ? ' piscou' : ''}`} data-piscou={piscou?.n === n ? piscou.t : undefined}>
                      <details>
                        <summary>
                          <span className={`selo-resolvido ${a.decisao}`}>{a.decisao === 'corrigir' ? '✓ Corrigido' : a.situacao === 'confere' ? '✓ Confirmado' : '✓ Mantido'}</span>
                          <span className="resolvido-trecho">{a.trecho}</span>
                        </summary>
                        <div className="resolvido-corpo">
                          <p className="observacao">{a.observacao}</p>
                          {a.decisao === 'corrigir' && a.sugestao && (
                            <p className="sugestao">
                              <b>Ficou:</b> {a.sugestao} <button className="link" onClick={() => verNoTexto(n)}>Ver no texto</button>
                            </p>
                          )}
                          {a.pareceres?.map((p, i) => (
                            <p key={i} className={`parecer-link ${p.veredito}`}>
                              <b>{PARECER[p.veredito]}</b> {p.texto}
                            </p>
                          ))}
                          <Fontes fontes={a.fontes} />
                          <button disabled={ocupado} onClick={() => reabrir(n)}>Reabrir este ponto</button>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            </>
          )}

          {(r.etapa === 'revisao' || r.etapa === 'conferido' || r.etapa === 'aprovado') && (
            r.alteracoes.length ? (
              <>
                <p className="roteiro-resumo">O que mudou no seu roteiro{r.etapa === 'revisao' ? ' até agora' : ''}:</p>
                <ul className="alteracoes">
                  {r.alteracoes.map((x, n) => (
                    <li key={n}>
                      <del>{x.antes}</del>
                      <ins>{x.depois}</ins>
                      {!x.aplicada && <em className="ruim">não deu para aplicar: o trecho já tinha mudado</em>}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              r.etapa !== 'revisao' && (
                <p className="roteiro-resumo">
                  {r.achados.length ? 'Você manteve o roteiro como estava.' : 'A conferência não achou nenhum erro de fatos.'}
                </p>
              )
            )
          )}

          {c?.total > 0 && (
            <div className="grupos">
              <Grupo icone="⚠" classe="aviso" n={r.etapa === 'aprovado' ? r.achados.length : 0} rotulo="decididos por você">
                {(
                  <ul className="lista-conferidos">
                    {r.achados.map((a, n) => (
                      <li key={n}>
                        <div>
                          <b>{a.afirmacao ?? a.trecho}</b>
                          <p>{a.observacao}</p>
                          <p>{{ corrigir: 'Você aceitou a correção.', manter: 'Você manteve a sua versão.' }[a.decisao] ?? ''}</p>
                          <Fontes fontes={a.fontes} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Grupo>
              <Grupo icone="✓" classe="ok" n={c.conferem.length} rotulo="conferem com as fontes">{listaDe(c.conferem)}</Grupo>
              <Grupo icone="·" classe="menor" n={c.menores.length} rotulo="detalhes menores (sem importância para decidir)">{listaDe(c.menores)}</Grupo>
            </div>
          )}

          {r.etapa === 'aprovado' && (
            <p className="roteiro-resumo">
              {formato === 'vertical' ? 'O vídeo segue para o Rascunho com o roteiro aprovado e o áudio enviado.' : r.capa === 'aprovada' ? 'Capa aprovada.' : 'Falta aprovar a capa: o vídeo só segue para a Voz guia com roteiro e capa aprovados.'}
            </p>
          )}
        </div>
      )}
      {versoes && (
        <Versoes
          canal={canal}
          formato={formato}
          video={video}
          travado={travado}
          fechar={() => setVersoes(false)}
          restaurou={(n) => fazer(() => restaurarVersaoDoRoteiro(canal, formato, video, n)).then(() => setVersoes(false))}
        />
      )}
      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.titulo ? <><b>{aviso.erro ? '⚠' : '✓'} {aviso.titulo}</b><br />{aviso.texto}</> : `✓ ${aviso.texto}`}</span>
          {aviso.alterado && <button onClick={verAlterado}>Ver no texto</button>}
          {aviso.ir !== undefined && <button onClick={() => irAoPonto(aviso.ir)}>Ir ao ponto</button>}
          {aviso.ver !== null && aviso.ver !== undefined && <button onClick={() => verNoTexto(aviso.ver)}>Ver no texto</button>}
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}
