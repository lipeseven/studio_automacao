import { useCallback, useEffect, useState } from 'react'
import { listarCanais } from './api.js'
import { Inicio } from './Inicio.jsx'
import { Canal } from './Canal.jsx'
import { Chat } from './Chat.jsx'
import { Fila } from './Fila.jsx'
import { AtalhoCorrecoes, Correcoes } from './Correcoes.jsx'
import { Indicadores } from './Indicadores.jsx'
import { Contas } from './Contas.jsx'
import { telasDe } from './telas.js'

// Opções do menu lateral: trecho que vai depois do endereço do canal, nome e ícone.
const SECOES = [
  { id: '', nome: 'Quadro de vídeos', icone: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v11h-4z' },
  { id: 'acervo', nome: 'Acervo', icone: 'M3 7V5h6l2 2h10v12H3V7z' },
  { id: 'regras', nome: 'Regras aprendidas', icone: 'M5 4h14v16H5zM8.5 9l1.5 1.5L13 8M8.5 15h7' },
  { id: 'fila', nome: 'Fila', icone: 'M4 6h16M4 12h16M4 18h10' },
  { id: 'referencias', nome: 'Vídeos para referência', icone: 'M4 5h16v14H4zM10 9l5 3-5 3z' },
  { id: 'configuracoes', nome: 'Configurações', icone: 'M4 7h9M17 7h3M13 5v4h4V5zM4 17h3M11 17h9M7 15v4h4v-4z' },
]

export function App() {
  const [rota, setRota] = useState(location.pathname)
  const [canais, setCanais] = useState(null)
  const [erro, setErro] = useState('')

  // Lateral sempre recolhida; "dinâmico" abre enquanto o ponteiro está nela.
  const [aberto, setAberto] = useState(false)
  const [dinamico, setDinamico] = useState(() => localStorage.getItem('menu') !== 'fixo')
  useEffect(() => localStorage.setItem('menu', dinamico ? 'dinamico' : 'fixo'), [dinamico])

  const carregar = useCallback(() => {
    listarCanais()
      .then((lista) => {
        setCanais(lista)
        setErro('')
      })
      .catch((e) => setErro(e.message))
  }, [])

  useEffect(carregar, [carregar])
  // Proposta nova aparece sozinha.
  useEffect(() => {
    const t = setInterval(carregar, 30000)
    return () => clearInterval(t)
  }, [carregar])
  useEffect(() => {
    const voltar = () => setRota(location.pathname)
    addEventListener('popstate', voltar)
    return () => removeEventListener('popstate', voltar)
  }, [])

  // Sem resposta do servidor, tenta de novo sozinho.
  useEffect(() => {
    if (!erro) return
    const t = setTimeout(carregar, 3000)
    return () => clearTimeout(t)
  }, [erro, carregar])

  const ir = (para) => {
    setAberto(false)
    history.pushState(null, '', para)
    setRota(para)
  }

  const telas = canais ? telasDe(canais) : []
  const video = rota.match(/\/video\/([a-z0-9-]+)(\/storyboard)?$/)
  const secao = video ? '' : (SECOES.find((s) => s.id && rota.endsWith(`/${s.id}`))?.id ?? '')
  const base = video ? rota.slice(0, video.index) : secao ? rota.slice(0, -(secao.length + 1)) : rota
  const tela = telas.find((t) => t.caminho === base)
  const pendentes = tela?.canal.pendentes?.[tela.formato] ?? 0
  const propostas = tela?.canal.propostas?.[tela.formato] ?? 0

  const filaGeral = rota === '/fila'
  const topo = (
    <header
      className="topo"
      onPointerEnter={() => setAberto(true)}
      onFocus={(e) => e.target.matches(':focus-visible') && setAberto(true)}
    >
      <button className="marca" title={tela ? 'Voltar ao início' : undefined} onClick={() => ir('/')}>
        <span className="selo" aria-hidden="true" />
        <span className="rotulo">OFICINA DO LIPESET</span>
      </button>
      {!tela && (
        <button className="atalho-fila" aria-current={filaGeral ? 'page' : undefined} onClick={() => ir('/fila')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            <path d={SECOES.find((s) => s.id === 'fila').icone} />
          </svg>
          Fila
        </button>
      )}
      {!tela && <AtalhoCorrecoes ativo={rota === '/correcoes'} abrir={() => ir('/correcoes')} />}
      {tela && (
        <nav aria-label="Seções do canal">
          {SECOES.map((s) => (
            <button
              key={s.id}
              className="item"
              title={s.nome}
              aria-current={s.id === secao ? 'page' : undefined}
              onClick={() => ir(s.id ? `${tela.caminho}/${s.id}` : tela.caminho)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
                <path d={s.icone} />
              </svg>
              <span className="rotulo">{s.nome}</span>
              {(s.id === 'regras' ? pendentes : s.id === 'referencias' ? propostas : 0) > 0 && (
                <b className="contagem" aria-label="esperando decisão">
                  {s.id === 'regras' ? pendentes : propostas}
                </b>
              )}
            </button>
          ))}
        </nav>
      )}
    </header>
  )

  // Na tela inicial o menu fica em cima; dentro de um canal, ao lado.
  return (
    <div className={tela ? 'com-lateral' : undefined}>
      {tela ? (
        <div
          className={dinamico && aberto ? 'lateral aberta' : 'lateral'}
          onPointerLeave={() => setAberto(false)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setAberto(false)}
        >
          {topo}
          <button
            className="pino"
            aria-pressed={!dinamico}
            aria-label="Fixar menu recolhido"
            title={dinamico ? 'Fixar menu recolhido' : 'Soltar: abrir ao passar o mouse'}
            onClick={() => {
              setAberto(false)
              setDinamico((v) => !v)
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill={dinamico ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 4h6l-1 6 3 3v1H7v-1l3-3-1-6zM12 14v7" />
            </svg>
          </button>
        </div>
      ) : (
        topo
      )}
      <main>
        {erro && <p className="aviso">Sem resposta do servidor ({erro}). Tentando de novo.</p>}
        {!canais ? null : rota === '/correcoes' ? (
          <Correcoes />
        ) : filaGeral && !tela ? (
          <>
            <header className="cabecalho"><h1>Fila</h1><em>todos os canais</em></header>
            <Fila />
          </>
        ) : tela ? (
          <Canal
            key={tela.caminho}
            tela={tela}
            secao={secao}
            video={video?.[1]}
            storyboard={!!video?.[2]}
            abrirStoryboard={(id) => ir(`${tela.caminho}/video/${id}/storyboard`)}
            abrir={(id) => ir(`${tela.caminho}/video/${id}`)}
            voltar={() => ir(tela.caminho)}
            mudou={carregar}
          />
        ) : (
          <Inicio
            mudou={carregar}
            telas={telas}
            abrir={ir}
            criado={(id) => {
              carregar()
              ir(`/${id}`)
            }}
          />
        )}
      </main>
      <Indicadores />
      <Contas />
      <Chat canal={tela?.canal.id} formato={tela?.formato} video={video?.[1]} />
    </div>
  )
}
