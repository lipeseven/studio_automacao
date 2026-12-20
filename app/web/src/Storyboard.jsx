import { useEffect, useMemo, useRef, useState } from 'react'
import {
  aprovarRascunho, converterCenaDoRascunho, editarCenaDoRascunho, editarEntradaDoRascunho, gerarDirecao, gerarRascunho,
  miniaturaDoItem, procurarDirecaoDeNovo, trocarImagemDoTrecho, urlDoRascunho, verDirecao, verRascunho, verVideo,
} from './api.js'
import { Escolher } from './Capa.jsx'
import { EditorDeCena, EditorDeEntrada, MIDIA, seg } from './Rascunho.jsx'
import { useAtualizado } from './useAtualizado.js'

const SELO = { validado: ['✓ Validada', 'sb-ok'], nao_validado: ['Confirme', 'sb-meio'], nao_encontrado: ['Sem imagem', 'sb-sem'], capa: ['Capa', 'sb-ok'] }

// Cena do rascunho + trechos da direção que cobrem o mesmo tempo, numa linha só.
function juntar(cenas, takes) {
  const lista = [...cenas].sort((a, b) => a.inicio - b.inicio)
  return lista.map((x) => {
    const cobre = takes
      .map((t) => ({ t, sobra: Math.min(x.fim, t.fim) - Math.max(x.inicio, t.inicio) }))
      .filter((o) => o.sobra > 0.01)
      .sort((a, b) => b.sobra - a.sobra)
      .map((o) => o.t)
    return { cena: x, takes: cobre, principal: cobre[0] ?? null }
  })
}

const miniDaCena = (canal, cena, principal) => {
  for (const v of Object.values(cena.props ?? {})) {
    const m = typeof v === 'string' && MIDIA.exec(v)
    if (m && m[1] === 'img') return miniaturaDoItem(canal, m[2])
  }
  return principal?.item ? miniaturaDoItem(canal, principal.item) : null
}

function Linha({ canal, cap, par, ativa, aberta, brilho, abrir, ir, ocupado, trocar, salvarCena, converterCena }) {
  const { cena, takes, principal } = par
  const [escolhendo, setEscolhendo] = useState(null)
  const [rotulo, classe] = principal ? (SELO[principal.situacao] ?? SELO.nao_encontrado) : ['', '']
  const mini = miniDaCena(canal, cena, principal)
  const chave = `${cap}-${cena.id}`
  return (
    <li className={`sb-linha${ativa ? ' ativa' : ''}${aberta ? ' aberta' : ''}${brilho ? ' sb-brilho' : ''} ${classe}`} data-cena={chave}>
      <div className="sb-linha-topo" onClick={ir} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && ir()}>
        <div className="sb-mini">{mini ? <img src={mini} alt="" loading="lazy" /> : <span>{cena.peca.slice(0, 2)}</span>}</div>
        <div className="sb-info">
          <div className="sb-meta">
            <time>{seg(cena.inicio)}–{seg(cena.fim)}</time>
            <em className="rs-peca">{cena.peca}</em>
            {principal && principal.situacao !== 'validado' && <em className={`sb-selo ${classe}`}>{rotulo}</em>}
            {principal?.manual && <em className="dr-pers">sua escolha</em>}
            {principal?.personagem && <em className="dr-pers">{principal.personagem}</em>}
          </div>
          <p>{principal?.texto ?? Object.values(cena.props ?? {}).find((v) => typeof v === 'string' && !MIDIA.test(v) && v.length > 2) ?? ''}</p>
        </div>
        <button type="button" className="sb-editar" aria-expanded={aberta} onClick={(e) => { e.stopPropagation(); abrir() }}>{aberta ? 'fechar' : 'editar'}</button>
      </div>
      {brilho && <p className="rs-ed-ok">✓ Salvo; falta renderizar.</p>}
      {aberta && (
        <div className="sb-detalhe">
          {takes.filter((t) => t.situacao !== 'capa').map((t) => (
            <div key={t.id} className="sb-trecho">
              <div className="sb-trecho-cab">
                <b>Imagem do trecho</b>
                <time>{seg(t.inicio)}–{seg(t.fim)}</time>
                <em className={`sb-selo ${(SELO[t.situacao] ?? SELO.nao_encontrado)[1]}`}>{(SELO[t.situacao] ?? SELO.nao_encontrado)[0]}</em>
              </div>
              <p className="dr-texto">{t.texto}</p>
              {t.intencao && <p className="dr-intencao">{t.intencao}</p>}
              {t.motivo && <p className="dr-motivo">{t.motivo}</p>}
              <div className="dr-acoes">
                {t.item && <img className="sb-atual" src={miniaturaDoItem(canal, t.item)} alt="Imagem atual" />}
                <button disabled={ocupado} onClick={() => setEscolhendo(t.id)}>{t.item ? 'Trocar imagem' : 'Escolher imagem'}</button>
                {t.item && <button disabled={ocupado} onClick={() => trocar(cap, t, null, 'Trecho marcado sem imagem/vídeo')}>Sem imagem</button>}
                {t.alternativas?.length > 0 && (
                  <span className="dr-alts" aria-label="Outras opções do acervo">
                    {t.alternativas.slice(0, 8).map((a) => (
                      <button key={a.id} className="dr-alt" disabled={ocupado} title="Usar esta" onClick={() => trocar(cap, t, a.id, 'Imagem do trecho trocada')}>
                        <img src={miniaturaDoItem(canal, a.id)} alt="" loading="lazy" />
                      </button>
                    ))}
                  </span>
                )}
              </div>
              {escolhendo === t.id && (
                <Escolher canal={canal} nome={t.personagem ?? t.busca} atual={t.item} fechar={() => setEscolhendo(null)}
                  escolheu={(id) => { setEscolhendo(null); trocar(cap, t, id, 'Imagem do trecho trocada') }} />
              )}
            </div>
          ))}
          <EditorDeCena key={`${cena.inicio}-${cena.fim}-${JSON.stringify(cena.props).length}`} canal={canal} cena={cena} salvar={salvarCena(cena)} converter={converterCena(cena)} ocupado={ocupado} />
        </div>
      )}
    </li>
  )
}

export function Storyboard({ canal, formato, id, voltarAoCard }) {
  const [video] = useAtualizado(() => verVideo(canal, formato, id), [canal, formato, id])
  const [rasc, erroRasc, recarregarRasc] = useAtualizado(() => verRascunho(canal, formato, id), [canal, formato, id])
  const [dir, , recarregarDir] = useAtualizado(() => verDirecao(canal, formato, id), [canal, formato, id])
  const [capAtivo, setCapAtivo] = useState(0)
  const [aberta, setAberta] = useState(null)
  const [brilho, setBrilho] = useState(null)
  const [filtro, setFiltro] = useState('todas')
  const [seguir, setSeguir] = useState(true)
  const [agora, setAgora] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState('')
  const [aviso, setAviso] = useState(null)
  const [confirmar, setConfirmar] = useState('')
  const playerRef = useRef(null)
  const listaRef = useRef(null)
  const temporizador = useRef(null)
  const gerandoAntes = useRef(false)

  const avisar = (texto, extra = {}) => {
    clearTimeout(temporizador.current)
    setAviso({ texto, ...extra })
    temporizador.current = setTimeout(() => setAviso(null), extra.ms ?? 7000)
  }
  useEffect(() => () => clearTimeout(temporizador.current), [])
  useEffect(() => {
    if (!rasc) return
    if (gerandoAntes.current && !rasc.gerando) {
      if (rasc.erro) avisar(rasc.erro, { erro: true, titulo: 'O rascunho falhou', ms: 20000 })
      else if (rasc.pronta) avisar(`${seg(rasc.segundos)}, 1080p a 60 fps`, { titulo: `Rascunho v${rasc.numero} pronto` })
    }
    gerandoAntes.current = rasc.gerando
  }, [rasc])

  const fazer = async (texto, acao, depois) => {
    setFalha('')
    setOcupado(true)
    try {
      await acao()
      await Promise.all([recarregarRasc(), recarregarDir()])
      depois?.()
      avisar(texto)
    } catch (e) {
      setFalha(e.message)
      avisar(e.message, { erro: true, titulo: 'Não deu certo', ms: 10000 })
    } finally {
      setOcupado(false)
    }
  }

  const caps = rasc?.capitulos ?? []
  // Onde cada capítulo começa no vídeo inteiro (blocos emendados em sequência).
  const inicios = useMemo(() => {
    let soma = 0
    return caps.map((c) => { const i = soma; soma += c.duracao; return i })
  }, [caps])

  // Cena e capítulo que estão tocando.
  const tocando = useMemo(() => {
    for (let i = caps.length - 1; i >= 0; i--) {
      if (agora >= inicios[i]) {
        const t = agora - inicios[i]
        const c = caps[i].cenas.find((x) => t >= x.inicio && t < x.fim)
        return { cap: i, cena: c?.id ?? null }
      }
    }
    return { cap: 0, cena: null }
  }, [agora, caps, inicios])

  useEffect(() => {
    if (!seguir || !tocando.cena) return
    if (playerRef.current?.paused) return
    if (tocando.cap !== capAtivo) { setCapAtivo(tocando.cap); return }
    listaRef.current?.querySelector(`[data-cena="${tocando.cap}-${tocando.cena}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [tocando.cena, tocando.cap, seguir])

  const irPara = (cap, cena) => {
    const p = playerRef.current
    if (!p || !rasc?.versao) return
    p.currentTime = (inicios[cap] ?? 0) + cena.inicio + 0.02
    setAgora(p.currentTime)
  }

  // Linha do tempo do vídeo inteiro: uma faixa por cena, colorida pela situação; clicar leva o vídeo e a lista até ela.
  const faixas = useMemo(() => caps.flatMap((c, i) => {
    const takes = dir?.capitulos.find((d) => d.n === c.n)?.takes ?? []
    return juntar(c.cenas, takes).map((p) => ({ cap: i, par: p, de: inicios[i] + p.cena.inicio, ate: inicios[i] + p.cena.fim }))
  }), [caps, dir, inicios])
  const totalSeg = caps.reduce((s, c) => s + c.duracao, 0) || 1
  const saltar = (f) => {
    setCapAtivo(f.cap)
    setFiltro('todas')
    irPara(f.cap, f.par.cena)
    setTimeout(() => listaRef.current?.querySelector(`[data-cena="${caps[f.cap].n}-${f.par.cena.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80)
  }
  const cenaAgora = caps[tocando.cap]?.cenas.find((x) => x.id === tocando.cena)
  const takeAgora = cenaAgora ? faixas.find((f) => f.cap === tocando.cap && f.par.cena.id === cenaAgora.id)?.par : null

  const trocar = (cap, t, item, texto) => fazer(texto, () => trocarImagemDoTrecho(canal, formato, id, cap, t.id, item))
  const salvarCena = (n) => (cena) => (mudanca, depois) => fazer('Cena salva. Falta renderizar para ver no vídeo.', async () => { await editarCenaDoRascunho(canal, formato, id, n, cena.id, mudanca); depois?.() }, () => setBrilho(`${n}-${cena.id}`))
  const converterCena = (n) => (cena) => (corpo) => fazer(corpo.para === 'sem-imagem' ? 'Cena agora sem imagem. Falta renderizar.' : `Cena agora com ${corpo.para === 'imagem' ? 'imagem' : 'vídeo'}. Falta renderizar.`, () => converterCenaDoRascunho(canal, formato, id, n, cena.id, corpo), () => setBrilho(`${n}-${cena.id}`))
  const salvarEntrada = (n) => (entrada) => fazer('Entrada salva. Falta renderizar para ver no vídeo.', () => editarEntradaDoRascunho(canal, formato, id, n, entrada))
  const renderizar = () => fazer('Renderizando só o que mudou, sem o Claude', () => gerarRascunho(canal, formato, id, { semClaude: true }), () => setBrilho(null))
  const refazer = (chave, texto, acao) => {
    if (confirmar !== chave) { setConfirmar(chave); return }
    setConfirmar('')
    fazer(texto, acao)
  }

  if (erroRasc && !rasc) return <p className="ruim">{erroRasc}</p>
  if (!rasc) return null

  const trabalhando = rasc.gerando || dir?.gerando
  const editados = rasc.editados ?? []
  const resumo = dir?.resumo
  const cap = caps[Math.min(capAtivo, Math.max(caps.length - 1, 0))]
  const takesDoCap = dir?.capitulos.find((c) => c.n === cap?.n)?.takes ?? []
  let linhas = cap ? juntar(cap.cenas, takesDoCap) : []
  const contagem = { todas: linhas.length, sem: linhas.filter((l) => l.principal?.situacao === 'nao_encontrado').length, confirmar: linhas.filter((l) => l.principal?.situacao === 'nao_validado').length }
  if (filtro === 'sem') linhas = linhas.filter((l) => l.principal?.situacao === 'nao_encontrado')
  if (filtro === 'confirmar') linhas = linhas.filter((l) => l.principal?.situacao === 'nao_validado')
  const estadoTexto = trabalhando ? 'Trabalhando…' : rasc.pronta ? (rasc.aprovada ? '✓ Aprovado' : 'Pronto') : rasc.erro ? 'Falhou' : 'Pendente'
  const estadoClasse = trabalhando ? 'roda' : rasc.pronta ? 'ok' : rasc.erro ? 'ruim' : ''

  return (
    <div className="sb-pagina">
      <header className="sb-topo">
        <button className="sb-voltar" onClick={voltarAoCard} title="Voltar ao card do vídeo">← {video?.titulo ?? 'Vídeo'}</button>
        <h1>Storyboard{rasc.numero > 0 && <span className="rs-versao" title="Versão do vídeo que você está vendo">v{rasc.numero}</span>}</h1>
        <span className={`rs-estado ${estadoClasse}`}>{estadoTexto}</span>
        <div className="sb-topo-acoes">
          {rasc.pronta && !rasc.aprovada && <button className="principal" disabled={ocupado || trabalhando || editados.length > 0} title={editados.length ? 'Renderize as alterações antes de aprovar' : ''} onClick={() => fazer('Versão aprovada', () => aprovarRascunho(canal, formato, id))}>Aprovar versão</button>}
          <details className="sb-menu">
            <summary>Refazer ▾</summary>
            <div className="sb-menu-lista">
              <button disabled={ocupado || trabalhando} onClick={() => fazer('Acervo procurado de novo (o que você escolheu ficou como está)', () => procurarDirecaoDeNovo(canal, formato, id))}>Procurar no acervo de novo<small>Mantém trechos e as suas escolhas. Não usa o Claude.</small></button>
              <button className={confirmar === 'montar' ? 'sb-confirma' : ''} disabled={ocupado || trabalhando} onClick={() => refazer('montar', 'O Diretor vai montar tudo de novo', () => gerarRascunho(canal, formato, id, { tudo: true }))}>{confirmar === 'montar' ? 'Clique de novo para confirmar' : 'Montar tudo de novo'}<small>Refaz as cenas com o Diretor. Usa a cota do Claude.</small></button>
              <button className={confirmar === 'dirigir' ? 'sb-confirma' : ''} disabled={ocupado || trabalhando} onClick={() => refazer('dirigir', 'O Diretor vai refazer a direção', () => gerarDirecao(canal, formato, id, { tudo: true }))}>{confirmar === 'dirigir' ? 'Clique de novo: as suas trocas de imagem se perdem' : 'Dirigir de novo'}<small>Refaz o que aparece em cada trecho (perde as suas trocas). Usa o Claude.</small></button>
              {rasc.erro && <button disabled={ocupado || trabalhando} onClick={() => fazer('Continuando de onde parou', () => gerarRascunho(canal, formato, id))}>Tentar de novo</button>}
            </div>
          </details>
        </div>
      </header>

      <div className="sb-corpo">
        <aside className="sb-esquerda">
          <div className="sb-player">
            {rasc.versao > 0 ? (
              <video ref={playerRef} controls preload="metadata" src={urlDoRascunho(canal, formato, id, rasc.versao)} onTimeUpdate={(e) => setAgora(e.currentTarget.currentTime)} onSeeked={(e) => setAgora(e.currentTarget.currentTime)} />
            ) : (
              <div className="sb-sem-video">{trabalhando ? 'O vídeo está nascendo…' : 'Ainda não há vídeo montado.'}</div>
            )}
            {trabalhando && rasc.versao > 0 && <span className="sb-selo-render">Montando uma versão nova…</span>}
          </div>
          {rasc.versao > 0 && (
            <div className="sb-tempo" role="group" aria-label="Linha do tempo do vídeo">
              {faixas.map((f) => {
                const s = f.par.principal?.situacao
                const ativa = tocando.cap === f.cap && tocando.cena === f.par.cena.id
                return <button key={`${f.cap}-${f.par.cena.id}`} className={`${s === 'nao_encontrado' ? 'sb-sem' : s === 'nao_validado' ? 'sb-meio' : 'sb-ok'}${ativa ? ' ativa' : ''}`} style={{ flexGrow: f.ate - f.de }} title={`${seg(f.de)} · ${f.par.cena.peca}`} onClick={() => saltar(f)} />
              })}
              <i style={{ left: `${Math.min(100, (agora / totalSeg) * 100)}%` }} />
            </div>
          )}
          {cenaAgora && (
            <div className="sb-agora">
              <small>Tocando agora · {seg(agora)}</small>
              <b>{cenaAgora.peca}</b>
              <p>{takeAgora?.principal?.texto ?? ''}</p>
            </div>
          )}
          {trabalhando && (
            <div className="rs-barra" role="progressbar" aria-label="Andamento">
              <i style={rasc.gerando && rasc.total ? { width: `${Math.max(8, Math.round((rasc.feitos / rasc.total) * 100))}%`, animation: 'none' } : undefined} />
              <span>{(rasc.gerando ? rasc.mensagem : dir?.mensagem) || 'Trabalhando'}</span>
            </div>
          )}
          {(falha || rasc.erro) && !trabalhando && <p className="ruim">{falha || rasc.erro}</p>}
          {editados.length > 0 && (
            <div className="rs-ed-pendente" role="status">
              <span><b>{editados.length} {editados.length === 1 ? 'capítulo alterado' : 'capítulos alterados'}</b> ainda sem render.</span>
              <button className="principal" disabled={ocupado || trabalhando} onClick={renderizar}>Renderizar alterações</button>
            </div>
          )}
          <div className="sb-resumo">
            <span>{seg(rasc.segundos)} · {caps.length} {caps.length === 1 ? 'capítulo' : 'capítulos'}</span>
            {resumo && <><span className="sb-ok">{resumo.validados} validadas</span><span className="sb-meio">{resumo.naoValidados} a confirmar</span><span className="sb-sem">{resumo.semImagem} sem imagem</span></>}
          </div>
          <label className="sb-seguir"><input type="checkbox" checked={seguir} onChange={(e) => setSeguir(e.target.checked)} /> Seguir o vídeo na lista</label>
          {dir && !dir.vozPronta && <p className="dr-aviso">A voz guia ainda não está pronta.</p>}
        </aside>

        <section className="sb-direita" aria-label="Cenas">
          <nav className="sb-abas" aria-label="Capítulos">
            {caps.map((c, i) => (
              <button key={c.n} className={i === capAtivo ? 'ativa' : ''} onClick={() => { setCapAtivo(i); setAberta(null) }}>
                <b>{c.titulo}</b><small>{c.cenas.length} cenas · {seg(c.duracao)}</small>
              </button>
            ))}
          </nav>
          <div className="sb-filtros" role="group" aria-label="Filtrar cenas">
            <button className={filtro === 'todas' ? 'ativa' : ''} onClick={() => setFiltro('todas')}>Todas ({contagem.todas})</button>
            <button className={filtro === 'sem' ? 'ativa' : ''} onClick={() => setFiltro('sem')}>Sem imagem ({contagem.sem})</button>
            <button className={filtro === 'confirmar' ? 'ativa' : ''} onClick={() => setFiltro('confirmar')}>A confirmar ({contagem.confirmar})</button>
          </div>
          <div className="sb-lista" ref={listaRef}>
            {cap && cap.n > 0 && cap.camera && <p className="rs-ed-info">Entrada do capítulo: câmera da capa (feita pelo sistema).</p>}
            {cap && cap.n > 0 && !cap.camera && (
              <details className="sb-entrada"><summary>Entrada do capítulo</summary>
                <EditorDeEntrada key={JSON.stringify(cap.entrada)} cap={cap} salvar={salvarEntrada(cap.n)} ocupado={ocupado || trabalhando} />
              </details>
            )}
            <ul>
              {linhas.map((par) => {
                const chave = `${cap.n}-${par.cena.id}`
                return (
                  <Linha key={par.cena.id} canal={canal} cap={cap.n} par={par}
                    ativa={tocando.cap === capAtivo && tocando.cena === par.cena.id} aberta={aberta === chave} brilho={brilho === chave}
                    abrir={() => setAberta(aberta === chave ? null : chave)} ir={() => irPara(capAtivo, par.cena)}
                    ocupado={ocupado || trabalhando} trocar={trocar} salvarCena={salvarCena(cap.n)} converterCena={converterCena(cap.n)} />
                )
              })}
              {!linhas.length && <li className="sb-vazio">{caps.length ? 'Nenhuma cena neste filtro.' : 'O vídeo ainda não tem cenas.'}</li>}
            </ul>
          </div>
        </section>
      </div>

      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.titulo ? <><b>{aviso.erro ? '⚠' : '✓'} {aviso.titulo}</b><br />{aviso.texto}</> : `✓ ${aviso.texto}`}</span>
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </div>
  )
}
