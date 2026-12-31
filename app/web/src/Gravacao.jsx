import { useEffect, useRef, useState } from 'react'
import { agirNaGravacao, enviarGravacao, ressincronizarVideo, urlDoRascunho, abrirPastaDoFinal } from './api.js'
import { RevisaoDaVoz, tempo } from './RevisaoDaVoz.jsx'

const ACEITA = '.mp4,.mkv,.mov,.webm,.flv,.ts,.m4v,.avi,.mp3,.wav,.flac,.ogg,.opus,.m4a,.aac'
const SELO = { vazio: 'sem gravação', preparando: 'preparando…', revisar: 'ouça e aprove', aprovado: '✓ aprovado', erro: 'não deu certo', mudou: 'o roteiro mudou' }
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

// Passos Gravação e Ressincronização: a voz do Felipe, um arquivo por capítulo. Nada vai para o vídeo antes de todos os capítulos aprovados e do
// botão de ressincronizar.
export function Gravacao({ canal, formato, video, passo, g, rasc, recarregar, mudou, abrirStoryboard }) {
  const [aberto, setAberto] = useState(null)
  const [enviando, setEnviando] = useState({}) // n -> { pct, nome }
  const [ocupado, setOcupado] = useState('')
  const [aviso, setAviso] = useState(null)
  const relogio = useRef(null)
  const avisar = (texto, extra = {}) => {
    clearTimeout(relogio.current)
    setAviso({ texto, ...extra })
    relogio.current = setTimeout(() => setAviso(null), extra.erro ? 12000 : 7000)
  }
  useEffect(() => () => clearTimeout(relogio.current), [])

  // Terminou de preparar: avisa onde ele está olhando.
  const antes = useRef({})
  useEffect(() => {
    for (const c of g.capitulos) {
      if (antes.current[c.n] === 'preparando' && c.estado === 'revisar') avisar(`“${c.titulo}”: ${tempo(c.gravado)} viraram ${tempo(c.duracao)}. ${c.faltam ? `${plural(c.faltam, 'frase não foi gravada', 'frases não foram gravadas')}.` : 'Ouça e aprove.'}`, { titulo: 'Gravação cortada pelo roteiro', acao: { nome: 'Abrir', fazer: () => setAberto(c.n) } })
      if (antes.current[c.n] === 'preparando' && c.estado === 'erro') avisar(c.erro, { erro: true, titulo: `“${c.titulo}” não deu certo` })
      antes.current[c.n] = c.estado
    }
  }, [g])

  const atualizar = async () => { await recarregar(); mudou() }
  const enviar = async (c, arquivo, complemento = false) => {
    if (!arquivo || enviando[c.n]) return
    setEnviando((e) => ({ ...e, [c.n]: { pct: 0, nome: arquivo.name } }))
    try {
      await enviarGravacao(canal, formato, video, c.n, arquivo, complemento, (pct) => setEnviando((e) => ({ ...e, [c.n]: { pct, nome: arquivo.name } })))
      avisar(`“${arquivo.name}” recebido em “${c.titulo}”. O corte pelo roteiro começou.`)
    } catch (e) {
      avisar(e.message, { erro: true, titulo: 'O envio não deu certo' })
    } finally {
      await atualizar()
      setEnviando((e) => { const { [c.n]: _, ...resto } = e; return resto })
    }
  }
  const fazer = async (nome, acao, texto) => {
    setOcupado(nome)
    try { await acao(); avisar(texto) } catch (e) { avisar(e.message, { erro: true, titulo: 'Não deu certo' }) }
    await atualizar()
    setOcupado('')
  }
  const agir = (c, acao, texto) => fazer(`${acao}${c.n}`, () => agirNaGravacao(canal, formato, video, c.n, acao), texto)
  const escolher = (c, complemento) => {
    const campo = document.createElement('input')
    campo.type = 'file'
    campo.accept = ACEITA
    campo.onchange = () => enviar(c, campo.files[0], complemento)
    campo.click()
  }

  const naRessinc = passo === 'ressincronizacao'
  const re = g.ressincronizacao
  const rodando = naRessinc && (re.rodando || rasc?.gerando)
  const erroDoVideo = naRessinc && !rodando ? re.erro || rasc?.erro : ''
  const paraAssistir = !rodando && !erroDoVideo && g.pronta && g.noVideo && rasc?.pronta
  const pct = rasc?.gerando && rasc.total ? Math.max(8, Math.round((rasc.feitos / rasc.total) * 100)) : null
  return (
    <section className="roteiro cartao-roteiro gv-painel" id="painel-gravacao" aria-label="Gravação">
      <header className="vz-topo">
        <div>
          <h2>Gravação</h2>
          <p>Um arquivo por capítulo: o vídeo do OBS ou um áudio, em qualquer ordem. A Oficina corta pelo roteiro; você ouve, acerta e aprova. Com o último capítulo aprovado, o vídeo é finalizado sozinho e o card chega à Publicação.</p>
        </div>
        <span className={`vz-selo ${g.pronta ? 'ok' : g.preparando ? 'roda' : ''}`}>{g.aprovados} de {g.total} aprovados</span>
      </header>

      {rodando && (
        <div className="vz-barra" role="progressbar" aria-label="Ressincronizando o vídeo" {...(pct && { 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 })}>
          <i className={pct ? '' : 'gv-vaivem'} style={{ width: `${pct ?? 30}%` }} />
          <span>{(rasc?.gerando && rasc.mensagem) || re.etapa || 'Ressincronizando com a sua voz'}</span>
        </div>
      )}
      {erroDoVideo && <div className="gv-chamada erro"><p className="ruim" role="alert">A ressincronização parou: {erroDoVideo}</p><button type="button" className="principal" disabled={!!ocupado || !g.pronta} onClick={() => fazer('re', () => ressincronizarVideo(canal, formato, video), 'Ressincronizando de novo')}>Tentar de novo</button></div>}
      {paraAssistir && (
        <div className="gv-assistir">
          <h3>O vídeo com a sua voz · v{rasc.numero}</h3>
          <video controls preload="metadata" src={urlDoRascunho(canal, formato, video, rasc.versao)} />
          {rasc.editados?.length > 0 && <p className="ruim">Há alterações que ainda não estão neste vídeo. Renderize no Storyboard.</p>}
          <div className="gv-acoes">
            <button type="button" onClick={abrirStoryboard}>Abrir storyboard</button>
            <button type="button" onClick={() => abrirPastaDoFinal(canal, formato, video).then((r) => avisar(`Pasta aberta com “${r.arquivo}” selecionado`), (e) => avisar(e.message))}>Ir para a pasta do vídeo</button>
            <small>Assista se quiser: não há mais o que aprovar. Capítulo já renderizado com a sua voz fica travado.</small>
          </div>
        </div>
      )}
      {!naRessinc && g.pronta && passo === 'gravacao' && (
        <div className="gv-chamada">
          <p><b>Todos os capítulos aprovados.</b> Falta só finalizar: as cenas vão para a sua fala, o que mudou é renderizado e o card segue sozinho até a Publicação.</p>
          <button type="button" className="principal" disabled={!!ocupado} onClick={() => fazer('re', () => ressincronizarVideo(canal, formato, video), 'O vídeo está sendo finalizado com a sua voz')}>{ocupado === 're' ? 'Começando…' : 'Finalizar o vídeo'}</button>
        </div>
      )}

      <ul className="gv-lista">
        {g.capitulos.map((c) => (
          <Capitulo key={c.n} {...{ c, re, ocupado: ocupado || rodando, escolher, enviar, agir }} envio={enviando[c.n]} aberto={aberto === c.n} abrir={() => setAberto(aberto === c.n ? null : c.n)}>
            <RevisaoDaVoz {...{ canal, formato, video, avisar }} ultimo={passo === 'gravacao' && g.capitulos.every((x) => x.n === c.n || x.estado === 'aprovado')} resumo={c} mudou={atualizar} complementar={() => escolher(c, true)} />
          </Capitulo>
        ))}
      </ul>
      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.titulo ? <><b>{aviso.erro ? '⚠' : '✓'} {aviso.titulo}</b><br />{aviso.texto}</> : `✓ ${aviso.texto}`}</span>
          {aviso.acao && <button type="button" onClick={() => { setAviso(null); aviso.acao.fazer() }}>{aviso.acao.nome}</button>}
          <button type="button" className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}

// O caminho do áudio aprovado até o vídeo.
function NoVideo({ c, re }) {
  if (c.travado) return <div className="vz-barra gv-caminho pronto" role="status"><i style={{ width: '100%' }} /><span>✓ Renderizado com a sua voz · travado</span></div>
  if (re.ativo === undefined) return null
  const r = re.capitulos?.[c.n]
  const pronto = c.noVideo && (r?.feito || (!r && re.renderizado))
  const pct = pronto ? 100 : c.noVideo && r ? r.pct : null
  const texto = pronto ? '✓ Renderizado no vídeo com a sua voz'
    : !c.noVideo ? (re.ativo ? 'Aplicando a sua voz ao vídeo' : 'Aprovado: esperando para entrar no vídeo')
    : r?.etapa ?? (re.ativo ? 'Na fila do render' : 'Falta renderizar')
  const vaivem = !pronto && pct === null && re.ativo
  return (
    <div className={`vz-barra gv-caminho${pronto ? ' pronto' : ''}`} role="progressbar" aria-label={texto} {...(pct !== null && { 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 })}>
      <i className={vaivem ? 'gv-vaivem' : ''} style={{ width: `${vaivem ? 30 : (pct ?? 0)}%` }} />
      <span>{texto}{!pronto && pct > 0 ? ` · ${pct}%` : ''}</span>
    </div>
  )
}

function Capitulo({ c, re, envio, ocupado, aberto, abrir, escolher, enviar, agir, children }) {
  const [alvo, setAlvo] = useState(false)
  const [, relogio] = useState(0)
  const preparando = c.estado === 'preparando'
  useEffect(() => { if (!preparando) return; const t = setInterval(() => relogio((x) => x + 1), 1000); return () => clearInterval(t) }, [preparando])
  const livre = !envio && !preparando && !ocupado && !c.travado
  const soltar = (e) => { e.preventDefault(); setAlvo(false); if (livre) enviar(c, e.dataTransfer.files[0]) }
  return (
    <li className={`gv-cap ${c.estado}${alvo ? ' alvo' : ''}`} onDragOver={(e) => { e.preventDefault(); if (livre) setAlvo(true) }} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setAlvo(false)} onDrop={soltar}>
      <div className="gv-cap-topo">
        <b>{c.titulo}</b>
        <small>
          {c.temAudio ? `${tempo(c.duracao)} de ${tempo(c.gravado)} gravados · ${c.arquivos.map((a) => a.nome).join(' + ')}` : `${c.palavras} palavras · solte aqui o vídeo do OBS`}
        </small>
        {c.faltam > 0 && <em className="gv-falta">{plural(c.faltam, 'frase não gravada', 'frases não gravadas')}</em>}
        {c.sobras > 0 && c.estado !== 'aprovado' && <em className="gv-sobra">{plural(c.sobras, 'sobra', 'sobras')}</em>}
        {c.noVideo && !ocupado && <em className="gv-video">no vídeo</em>}
        <span className="gv-selo">{SELO[c.estado]}</span>
      </div>
      {envio && <div className="vz-barra" role="progressbar" aria-valuenow={envio.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Enviando ${envio.nome}`}><i style={{ width: `${Math.max(4, envio.pct)}%` }} /><span>{envio.pct < 100 ? `Enviando ${envio.nome} · ${envio.pct}%` : 'Recebido, guardando'}</span></div>}
      {preparando && <div className="vz-barra" role="progressbar" aria-label={c.etapa}><i className="gv-vaivem" style={{ width: '30%' }} /><span>{c.etapa} · {tempo(Math.max(0, (Date.now() - c.desde) / 1000))}</span></div>}
      {c.estado === 'erro' && <p className="ruim" role="alert">{c.erro}</p>}
      {c.estado === 'mudou' && <p className="gv-nota">O texto deste capítulo mudou depois da gravação. Corte de novo a mesma gravação ou envie outra.</p>}
      {!c.travado && <div className="gv-acoes">
        {c.temAudio && c.estado !== 'mudou' && <button type="button" className={aberto || c.estado === 'aprovado' ? '' : 'principal'} disabled={preparando} onClick={abrir}>{aberto ? 'Fechar' : c.estado === 'aprovado' ? 'Ouvir e ajustar' : 'Ouvir e revisar'}</button>}
        {c.estado === 'erro' && <button type="button" disabled={!livre} onClick={() => agir(c, 'preparar', 'Tentando de novo')}>Tentar de novo</button>}
        {c.estado === 'erro' && <button type="button" disabled={!livre} onClick={() => agir(c, 'descartar', c.temAudio ? 'Envio descartado: vale a gravação anterior' : 'Envio descartado')}>Descartar este envio</button>}
        {c.estado === 'mudou' && <button type="button" className="principal" disabled={!livre} onClick={() => agir(c, 'preparar', 'Cortando de novo pelo roteiro de agora')}>Cortar de novo</button>}
        <button type="button" className={c.temAudio || c.estado === 'erro' ? '' : 'principal'} disabled={!livre} onClick={() => escolher(c, false)}>{c.temAudio ? 'Trocar a gravação' : 'Enviar a gravação'}</button>
        {c.temAudio && ['revisar', 'aprovado'].includes(c.estado) && <button type="button" disabled={!livre} title="Um arquivo só com as frases que faltaram ou que você quer refazer. O resto fica como está." onClick={() => escolher(c, true)}>Enviar complemento</button>}
      </div>}
      {c.estado === 'aprovado' && !envio && <NoVideo c={c} re={re} />}
      {aberto && !c.travado && c.temAudio && !preparando && c.estado !== 'mudou' && children}
    </li>
  )
}
