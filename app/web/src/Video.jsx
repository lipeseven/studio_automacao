import { useEffect, useRef, useState } from 'react'
import { conferirAvisos, excluirVideo, travarVideo, verDirecao, verGravacao, verPublicacao, verRascunho, verRoteiro, verVideo, verVoz } from './api.js'
import { Barras, feitos, Menu, pendencias, quando } from './Card.jsx'
import { Icone } from './Icone.jsx'
import { Capa } from './Capa.jsx'
import { Publicacao, Publicado } from './Publicacao.jsx'
import { Youtube } from './Youtube.jsx'
import { RascunhoNoCard } from './Rascunho.jsx'
import { MontagemPropria } from './MontagemPropria.jsx'
import { Roteiro } from './Roteiro.jsx'
import { sonsAConfirmar } from './Sons.jsx'
import { Voz } from './Voz.jsx'
import { Gravacao } from './Gravacao.jsx'
import { AudioEnviado } from './AudioEnviado.jsx'
import { COLUNAS, seguir } from './telas.js'
import { useAtualizado } from './useAtualizado.js'

// Hora de hoje ou dia e mês dos mais antigos.
function horaDe(iso) {
  const d = new Date(iso)
  const hoje = new Date()
  return d.toDateString() === hoje.toDateString()
    ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

// Diário do vídeo: o que aconteceu e quando, do mais novo para o mais antigo.
function Atividade({ itens }) {
  return (
    <aside className="atividade" aria-label="Atividade do vídeo">
      <h2>Atividade</h2>
      {itens.length ? (
        <ul>
          {itens.map((a, n) => (
            <li key={n} className={`ev-${a.tipo}`}>
              <time dateTime={a.quando} title={new Date(a.quando).toLocaleString('pt-BR')}>{horaDe(a.quando)}</time>
              <span>
                {a.texto}
                {a.detalhes?.length > 0 && (
                  <ul className="ev-detalhes">
                    {a.detalhes.map((d, i) => <li key={i}>{d}</li>)}
                  </ul>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="vazio">Nada aconteceu ainda.</p>
      )}
    </aside>
  )
}

// O que está esperando uma ação do Felipe, no passo em que o vídeo está. O resto segue sozinho.
// Gravação e ressincronização: o que falta da voz dele.
function avisosDaVoz(passo, g, rasc) {
  if (!g) return { itens: [], andamento: '' }
  const itens = []
  const ir = { etapa: passo === 'gravacao' ? 'gravação' : 'ressincronização', botao: 'Ir para a gravação', alvo: 'painel-gravacao' }
  const re = g.ressincronizacao
  if (passo === 'ressincronizacao') {
    if (re.rodando || rasc?.gerando) return { itens, andamento: `Levando o vídeo para a sua voz: ${(rasc?.gerando && rasc.mensagem) || re.etapa || 'preparando'}` }
    if (re.travado && !g.noVideo) return { itens, andamento: 'O vídeo está travado: a ressincronização começa quando você destravar.' }
    if (re.erro || rasc?.erro) itens.push({ titulo: 'A ressincronização parou', texto: re.erro || rasc.erro, ...ir })
    else if (rasc?.editados?.length) itens.push({ titulo: 'Renderize as alterações', texto: 'Há mudanças que ainda não estão no vídeo. Depois do render ele segue sozinho até a Publicação.', etapa: 'ressincronização', botao: 'Abrir o storyboard', alvo: 'storyboard' })
    return { itens, andamento: 'Preparando a ressincronização.' }
  }
  const de = (e) => g.capitulos.filter((c) => c.estado === e)
  const nomes = (l) => l.slice(0, 3).map((c) => `“${c.titulo}”`).join(', ') + (l.length > 3 ? ` e mais ${l.length - 3}` : '')
  if (g.pronta) itens.push({ titulo: 'Finalize o vídeo', texto: 'O áudio de todos os capítulos está aprovado. O botão leva o vídeo até a Publicação.', ...ir })
  if (de('erro').length) itens.push({ titulo: 'Uma gravação não deu certo', texto: `${de('erro')[0].titulo}: ${de('erro')[0].erro}`, ...ir })
  if (de('revisar').length + de('mudou').length) itens.push({ titulo: `Ouça e aprove ${de('revisar').length + de('mudou').length} ${de('revisar').length + de('mudou').length === 1 ? 'capítulo' : 'capítulos'}`, texto: nomes([...de('revisar'), ...de('mudou')]), ...ir })
  const faltam = g.capitulos.reduce((t, c) => t + (c.estado === 'aprovado' ? 0 : c.faltam), 0)
  if (faltam) itens.push({ titulo: `${faltam} ${faltam === 1 ? 'frase não foi gravada' : 'frases não foram gravadas'}`, texto: 'Envie um complemento só com elas, ou a gravação do capítulo de novo.', ...ir })
  if (de('vazio').length) itens.push({ titulo: `Grave ${de('vazio').length} ${de('vazio').length === 1 ? 'capítulo' : 'capítulos'}`, texto: `Um arquivo por capítulo, o vídeo do OBS mesmo: ${nomes(de('vazio'))}.`, ...ir })
  return { itens, andamento: de('preparando')[0]?.etapa ?? '' }
}

function avisosDe(video, r, voz, dir, rasc, pub, g) {
  const itens = []
  let andamento = ''
  // O que o canal não tem para este vídeo: vale em qualquer passo e some sozinho quando ele passa a ter.
  // Com botão do canal (conferir se o que falta já chegou), ele entra no primeiro aviso, no lugar do atalho para o roteiro.
  for (const [n, texto] of (video.avisos ?? []).entries()) itens.push({ titulo: 'Falta no canal', texto, etapa: 'roteiro', ...(video.conferirAvisos ? { conferir: n === 0 } : { botao: 'Ir para o roteiro' }) })
  if (video.atual === null) return { itens, andamento }
  const passo = video.passos[video.atual]?.id
  const noRascunho = video.atual >= video.passos.findIndex((p) => p.id === 'rascunho')
  const sons = noRascunho ? sonsAConfirmar(rasc).length : 0
  const avisoDosSons = sons ? [{ titulo: `Confirme ${sons} ${sons === 1 ? 'som' : 'sons'} da internet`, texto: 'Ouça e confirme ou descarte no Storyboard. O vídeo não espera por isso.', etapa: 'rascunho', botao: 'Abrir o storyboard', alvo: 'storyboard' }] : []
  if (passo === 'gravacao' || passo === 'ressincronizacao') {
    const daVoz = avisosDaVoz(passo, g, rasc)
    return { ...daVoz, itens: [...daVoz.itens, ...avisoDosSons] }
  }
  if (passo === 'roteiro' && voz?.enviada && r?.etapa === 'aprovado') {
    if (voz.erro) itens.push({ titulo: 'O áudio não serviu', texto: voz.erro, etapa: 'áudio', botao: 'Ir para o áudio', alvo: 'painel-audio' })
    else if (voz.pendente && !voz.gerando) itens.push({ titulo: 'A lista de áudios mudou', texto: 'O corte pelo roteiro começa quando você mandar. Se falta algum arquivo, acrescente antes.', etapa: 'áudio', botao: 'Ir para o áudio', alvo: 'painel-audio' })
    else if (!voz.arquivo) itens.push({ titulo: 'Envie o áudio', texto: 'O áudio pronto é a voz final do vídeo. O Rascunho começa com roteiro e áudio.', etapa: 'áudio', botao: 'Ir para o áudio', alvo: 'painel-audio' })
    else if (voz.gerando) andamento = `${voz.etapa}.`
  }
  if (passo !== 'roteiro' && voz?.ajuste?.pendente) itens.push({ titulo: 'Há um corte de áudio por aplicar', texto: 'O corte da faixa de áudio é diferente do que está no vídeo. Ouça e aplique no painel Áudio.', etapa: 'áudio', botao: 'Ir para o áudio', alvo: 'painel-audio' })
  // Direção ou montagem trabalhando: não há o que o Felipe fazer, só acompanhar.
  if (passo === 'rascunho' && (dir?.gerando || rasc?.gerando)) {
    return { itens, andamento: `O Diretor está trabalhando no vídeo: ${(rasc?.gerando ? rasc.mensagem : dir.mensagem) || 'preparando'}` }
  }
  if (passo === 'roteiro') {
    if (!r) return { itens, andamento }
    const pend = r.achados.filter((a) => !a.decisao).length
    if (r.etapa === 'vazio' || (r.etapa === 'erro' && !r.texto)) {
      itens.push({ titulo: 'Envie ou gere o roteiro', texto: r.etapa === 'erro' ? r.erro : 'No painel "Roteiro", logo abaixo: cole o texto, escolha um .txt ou peça ao Sonnet para gerar a partir de um tema.', etapa: 'roteiro', botao: 'Ir para o roteiro' })
    } else if (r.etapa === 'erro') {
      itens.push({ titulo: r.erroEm === 'gerar' ? 'A geração do roteiro falhou' : 'A conferência dos fatos falhou', texto: r.erro, etapa: 'roteiro', botao: 'Ir para o roteiro' })
    } else if (r.etapa === 'revisao') {
      itens.push({ titulo: `Decida ${pend} ${pend === 1 ? 'ponto' : 'pontos'} da conferência`, texto: 'A conferência de fatos achou pontos que dependem de você: corrija ou mantenha a sua versão.', etapa: 'roteiro', botao: 'Ir para o roteiro' })
    } else if (r.etapa === 'conferido') {
      itens.push({ titulo: 'Aprove o roteiro', texto: 'A conferência terminou e as decisões estão tomadas. Se estiver bom, aprove; senão edite ou gere de novo.', etapa: 'roteiro', botao: 'Ir para o roteiro' })
    } else if (r.etapa === 'aprovado' && video.formato !== 'vertical' && r.capa !== 'aprovada') {
      itens.push({ titulo: 'Aprove a capa', texto: `O roteiro está aprovado. O vídeo só segue para a Voz guia com a capa aprovada: confira a prévia, ajuste o que quiser e aprove.`, etapa: 'capa', botao: 'Ir para a capa', alvo: 'painel-capa' })
    }
    if (r.etapa === 'conferindo') andamento = 'O Sonnet está conferindo os fatos do roteiro.'
    if (r.etapa === 'alterando') andamento = 'O Claude está alterando o roteiro.'
    if (r.etapa === 'gerando') andamento = 'O Sonnet está escrevendo o roteiro.'
  } else if (passo === 'voz-guia' && voz && (voz.aviso || voz.erro) && !voz.gerando) {
    itens.push({ titulo: voz.erro ? 'A voz guia falhou' : 'A voz guia não pode ser gerada', texto: voz.erro || voz.aviso, etapa: 'voz-guia', botao: 'Ir para a voz guia', alvo: 'painel-voz' })
  } else if (passo === 'render' && !rasc?.gerando && rasc?.capitulos?.some((c) => c.corrigindo)) {
    itens.push({ titulo: 'Capítulo destravado para correção', texto: 'Troque a imagem ou o vídeo no Storyboard e renderize (sem Claude). O card volta sozinho para a Publicação.', etapa: passo, botao: 'Ir para o rascunho', alvo: 'painel-rascunho' })
  } else if ((passo === 'rascunho' || passo === 'render') && rasc?.erro && !rasc.gerando) {
    itens.push({ titulo: passo === 'render' ? 'O render final parou' : 'O rascunho falhou', texto: rasc.erro, etapa: passo, botao: 'Ir para o rascunho', alvo: 'painel-rascunho' })
  } else if (passo === 'rascunho' && dir?.erro && !dir.gerando) {
    itens.push({ titulo: 'A direção falhou', texto: dir.erro, etapa: 'direcao', botao: 'Abrir o storyboard', alvo: 'storyboard' })
  } else if (video.passos[video.atual]?.id === 'publicacao') {
    if (pub?.estado === 'rodando') andamento = 'A publicação está rodando.'
    else itens.push({ titulo: pub?.estado === 'erro' ? 'A publicação parou' : 'Publique o vídeo', texto: pub?.estado === 'erro' ? `${pub.erro} Nada foi apagado.` : 'Assista e publique. Quando o vídeo estiver no ar, avise a Oficina no botão "Vídeo publicado".', etapa: 'publicacao', botao: 'Ir para a publicação', alvo: 'painel-publicacao' })
  } else {
    const p = video.passos[video.atual]
    if (rasc?.propria && p?.id === 'rascunho' && p.estado === 'voce') itens.push({ titulo: 'Assista e aprove o vídeo', texto: 'Assista no painel Rascunho. Peça um ajuste por escrito ou aprove.', etapa: p.id, botao: 'Ir para o rascunho', alvo: 'painel-rascunho' })
    else if (p?.estado === 'voce') itens.push({ titulo: p.acao, texto: dir && p.id === 'direcao' ? `${dir.resumo.semImagem} ${dir.resumo.semImagem === 1 ? 'trecho está' : 'trechos estão'} sem imagem/vídeo e ${dir.resumo.naoValidados} para confirmar. Troque o que quiser e aprove.` : p.ajuda, etapa: p.id, ...(p.id === 'direcao' && { botao: 'Ir para a direção', alvo: 'painel-direcao' }), ...(p.id === 'rascunho' && { botao: 'Abrir o storyboard', alvo: 'storyboard' }) })
  }
  itens.push(...avisoDosSons)
  return { itens, andamento }
}

// Resposta do canal ao botão do aviso: enquanto confere, a barra com o tempo; depois, o que ele achou.
function RespostaDoCanal({ c }) {
  const [s, setS] = useState(0)
  useEffect(() => {
    if (!c.conferindo) return
    setS(0)
    const t = setInterval(() => setS((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [c.conferindo])
  if (c.conferindo) return <div className="av-resposta" role="status"><span>Conferindo o acervo… {s}s</span><span className="barra-conferindo"><i /></span></div>
  return <p key={c.em} className={`av-resposta ${c.ok ? 'av-ok' : c.preparando ? '' : 'av-falta'}`} role="status"><b>{c.ok ? 'Tudo certo' : c.preparando ? 'Preparando' : c.erro ? 'Não deu para conferir' : 'Ainda falta'}</b> {c.texto}</p>
}

// Preparo que o canal começou pelo botão: o andamento vem do servidor, então continua aqui ao recarregar a página.
function PreparoDoCanal({ p }) {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => {
    if (p.estado !== 'rodando') return
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [p.estado])
  if (p.estado !== 'rodando') return <p className={`av-resposta ${p.erro ? 'av-falta' : 'av-ok'}`} role="status"><b>{p.erro ? 'O preparo parou' : 'Tudo certo'}</b> {p.erro ? `${p.erro}${/[.!?]$/.test(p.erro) ? '' : '.'} Aperte o botão para tentar de novo.` : p.texto}</p>
  const s = Math.max(0, Math.round((agora - Date.parse(p.inicio)) / 1000))
  return (
    <div className="av-resposta" role="status">
      <span><b>{p.nome}</b> · {p.pct}% · {s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}s` : `${s}s`}</span>
      <span className="progresso av-progresso" role="progressbar" aria-label={p.nome} aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(3, p.pct)}%` }} /></span>
      <span>{p.etapa}</span>
    </div>
  )
}

// Quadro de avisos, acima do roteiro: só o que precisa de você.
function Avisos(props) {
  const { canal, formato, video, recarregar } = props
  const [resposta, setResposta] = useState(null)
  const [flutua, setFlutua] = useState(false)
  const [acabou, setAcabou] = useState(null)
  useEffect(() => {
    if (!flutua) return
    const t = setTimeout(() => setFlutua(false), 9000)
    return () => clearTimeout(t)
  }, [flutua, resposta])
  // O preparo terminou com a tela aberta: avisa na hora.
  const preparo = video.preparo
  const antes = useRef(preparo?.estado)
  useEffect(() => {
    if (antes.current === 'rodando' && preparo && preparo.estado !== 'rodando') {
      setResposta(null)
      setAcabou(preparo)
    }
    antes.current = preparo?.estado
  }, [preparo?.estado])
  useEffect(() => {
    if (!acabou) return
    const t = setTimeout(() => setAcabou(null), 15000)
    return () => clearTimeout(t)
  }, [acabou])
  const conferir = async () => {
    setFlutua(false)
    setAcabou(null)
    setResposta({ conferindo: true })
    const r = await conferirAvisos(canal, formato, video.id).catch((e) => ({ ok: false, erro: true, texto: e.message }))
    setResposta({ ...r, em: Date.now() })
    setFlutua(true)
    recarregar() // o aviso resolvido some e a Atividade mostra a conferência
  }
  return (
    <>
      <QuadroDeAvisos {...props} resposta={resposta} conferir={conferir} />
      {/* Resolvido, o aviso sai do quadro: a resposta fica logo abaixo dele. */}
      {!video.avisos?.length && (resposta ? <RespostaDoCanal c={resposta} /> : preparo && <PreparoDoCanal p={preparo} />)}
      {acabou && (
        <div className={`aviso-flutuante${acabou.erro ? ' erro' : ''}`} role="status">
          <span><b>{acabou.nome}:</b> {acabou.erro || acabou.texto}</span>
          <button className="fechar" aria-label="Fechar" onClick={() => setAcabou(null)}>×</button>
        </div>
      )}
      {flutua && resposta && (
        <div className={`aviso-flutuante${resposta.ok || resposta.preparando ? '' : ' erro'}`} role="status">
          <span><b>{video.conferirAvisos}:</b> {resposta.texto}</span>
          <button className="fechar" aria-label="Fechar" onClick={() => setFlutua(false)}>×</button>
        </div>
      )}
    </>
  )
}

function QuadroDeAvisos({ video, r, voz, dir, rasc, pub, g, abrirStoryboard, resposta, conferir }) {
  const { itens, andamento } = avisosDe(video, r, voz, dir, rasc, pub, g)
  const ir = (alvo = 'painel-roteiro') => (alvo === 'storyboard' ? abrirStoryboard?.() : document.getElementById(alvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  if (!itens.length) {
    return (
      <div className="avisos livre" role="status">
        <b>Nada precisa de você agora</b>
        <span>{andamento || 'o resto segue sozinho'}</span>
      </div>
    )
  }
  return (
    <section className="avisos" aria-label="Precisa de você">
      <header>
        <h2>Precisa de você ({itens.length})</h2>
        <span>revisão por exceção · o resto segue sozinho</span>
      </header>
      <ul>
        {itens.map((a, n) => (
          <li key={n}>
            <div>
              <strong>{a.titulo}</strong>
              <p>{a.texto}</p>
              <small>etapa: {a.etapa}</small>
              {a.conferir && (resposta && video.preparo?.estado !== 'rodando' ? <RespostaDoCanal c={resposta} /> : video.preparo && <PreparoDoCanal p={video.preparo} />)}
            </div>
            {a.conferir && <button className="av-conferir" disabled={resposta?.conferindo || video.preparo?.estado === 'rodando'} onClick={conferir}>{resposta?.conferindo ? 'Conferindo…' : video.preparo?.estado === 'rodando' ? 'Preparando…' : video.conferirAvisos}</button>}
            {a.botao && <button onClick={() => ir(a.alvo)}>{a.botao}</button>}
          </li>
        ))}
      </ul>
    </section>
  )
}

const RODAPE = { feito: 'Concluído', voce: 'Precisa de você', fila: 'Na fila', rodando: 'Rodando agora', parado: 'Aguardando' }

export function Video({ canal, formato, id, voltar, abrirStoryboard }) {
  const [video, erro, recarregar] = useAtualizado(() => verVideo(canal, formato, id), [canal, formato, id])
  const [falha, setFalha] = useState('')
  // O roteiro é lido aqui para alimentar tanto o quadro de avisos quanto o painel do roteiro.
  const [roteiro, erroRoteiro, recarregarRoteiro] = useAtualizado(() => verRoteiro(canal, formato, id), [canal, formato, id])

  // Voz guia: só lida a partir do passo 2; o painel e o quadro de avisos usam o mesmo dado.
  const vertical = formato === 'vertical'
  const indiceDe = (passo) => video?.passos.findIndex((p) => p.id === passo) ?? -1
  const doRascunho = indiceDe('rascunho')
  // No vertical o áudio entra no Roteiro: é lido desde o começo.
  const naVoz = !!video && (vertical || video.alcancado >= 1)
  const [voz, , recarregarVoz] = useAtualizado(() => (naVoz ? verVoz(canal, formato, id) : Promise.resolve(null)), [canal, formato, id, naVoz])

  const naDirecao = !!video && video.alcancado >= doRascunho
  const [dir] = useAtualizado(() => (naDirecao ? verDirecao(canal, formato, id) : Promise.resolve(null)), [canal, formato, id, naDirecao])

  const naRascunho = naDirecao
  const [rasc, , recarregarRasc] = useAtualizado(() => (naRascunho ? verRascunho(canal, formato, id) : Promise.resolve(null)), [canal, formato, id, naRascunho])

  // A voz do Felipe (só no horizontal: no vertical não existe esse passo).
  const daGravacao = indiceDe('gravacao')
  const naGravacao = !!video && daGravacao >= 0 && video.alcancado >= daGravacao
  const [grav, , recarregarGrav] = useAtualizado(() => (naGravacao ? verGravacao(canal, formato, id) : Promise.resolve(null)), [canal, formato, id, naGravacao])

  const naPublicacao = video?.passos[video.atual]?.id === 'publicacao'
  const [pub, , recarregarPub] = useAtualizado(() => (naPublicacao ? verPublicacao(canal, formato, id) : Promise.resolve(null)), [canal, formato, id, naPublicacao])
  // Terminou: a pasta não existe mais, então nada mais desta tela pode ser lido.
  const publicado = pub?.estado === 'publicado'

  // Vídeo nascendo (sem nenhuma versão montada e o Diretor trabalhando): o storyboard ainda não abre.
  const nascendo = !!(dir?.gerando || rasc?.gerando) && !rasc?.versao
  const temStoryboard = naDirecao && !!rasc && !nascendo && !rasc.propria

  const fazer = async (acao) => {
    setFalha('')
    try {
      await acao()
    } catch (e) {
      setFalha(e.message)
    }
    recarregar()
  }

  return (
    <>
      <nav className="trilha" aria-label="Caminho">
        <button onClick={voltar}>Quadro</button>
        <span aria-hidden="true">/</span>
        <span>{video?.titulo}</span>
      </nav>
      {publicado && <Publicado canal={canal} formato={formato} titulo={video.titulo} pub={pub} voltar={voltar} />}
      {(falha || erro) && !publicado && <p className="ruim">{falha || erro}</p>}
      {video && !publicado && (
        <>
          <header className="topo-video" style={{ '--passo': COLUNAS.find((c) => c.id === video.etapa)?.h }}>
            <div>
              <h1>{video.titulo}</h1>
              <p>
                <em className="fps">
                  {feitos(video)}/{video.passos.length} etapas
                </em>
                {pendencias(video) > 0 && (
                  <em className="pendente">
                    {pendencias(video)} {pendencias(video) === 1 ? 'pendência' : 'pendências'}
                  </em>
                )}
                {video.travado && <em className="fps">travado</em>}
                <span>atualizado {quando(video.atualizado)}</span>
              </p>
            </div>
            {!rasc?.propria && (
              <button className="principal" disabled={!temStoryboard} title={temStoryboard ? 'Vídeo, cenas e direção' : nascendo ? 'O vídeo está nascendo: o storyboard abre quando ele ficar pronto' : 'O storyboard abre quando o vídeo nascer'} onClick={abrirStoryboard}>
                Abrir storyboard
              </button>
            )}
            <Menu
              video={video}
              travar={(v, travado) => fazer(() => travarVideo(canal, formato, v, travado))}
              excluir={(v) => fazer(async () => (await excluirVideo(canal, formato, v), voltar()))}
            />
          </header>
          <Barras video={video} />
          <ol className="passos">
            {/* A cor vai do violeta ao ciano ao longo da esteira. */}
            {video.passos.map((p, i) => (
              <li key={p.id} className={p.estado} style={{ '--c': 265 - (i * 80) / Math.max(video.passos.length - 1, 1) }} onPointerMove={seguir}>
                <span className="icone">
                  <Icone nome={p.estado} tamanho={20} />
                </span>
                <span className="numero">{String(i + 1).padStart(2, '0')}</span>
                <strong>{p.nome}</strong>
                <span className="situacao">{p.estado === 'voce' || p.estado === 'rodando' ? p.situacao : p.estado === 'feito' ? 'concluído' : '—'}</span>
                <small>{p.ajuda}</small>
                <span className="rodape">{RODAPE[p.estado]}</span>
              </li>
            ))}
          </ol>
          {/* Abaixo da esteira: o trabalho do passo à esquerda e o diário à direita. */}
          <div className="video-layout">
            <div className="video-principal">
              <Avisos canal={canal} formato={formato} recarregar={recarregar} video={video} r={roteiro} voz={voz} dir={dir} rasc={rasc} pub={pub} g={grav} abrirStoryboard={abrirStoryboard} />
              {naPublicacao && <Youtube canal={canal} formato={formato} video={id} versao={rasc?.versao} creditos={pub?.creditos} />}
              {naGravacao && grav && video.atual >= daGravacao && pub?.estado !== 'rodando' && <Gravacao canal={canal} formato={formato} video={id} passo={video.passos[video.atual]?.id} g={grav} rasc={rasc} recarregar={recarregarGrav} mudou={() => { recarregar(); recarregarRasc() }} abrirStoryboard={abrirStoryboard} />}
              {naPublicacao && pub && <Publicacao canal={canal} formato={formato} video={id} titulo={video.titulo} pub={pub} recarregar={recarregarPub} mudou={recarregar} />}
              {/* Publicando, o vídeo sai da tela: tocando, ele prende o arquivo e a pasta não pode ser apagada. */}
              {video.atual !== null && video.atual >= doRascunho && rasc && pub?.estado !== 'rodando' && rasc.propria && <MontagemPropria canal={canal} formato={formato} video={id} rasc={rasc} recarregar={recarregarRasc} mudou={recarregar} />}
              {video.atual !== null && video.atual >= doRascunho && rasc && !rasc.propria && pub?.estado !== 'rodando' && <RascunhoNoCard canal={canal} formato={formato} video={id} rasc={rasc} dir={dir} recarregar={recarregarRasc} mudou={recarregar} abrirStoryboard={abrirStoryboard} />}
              {!vertical && video.atual >= 1 && voz && <Voz canal={canal} formato={formato} video={id} voz={voz} recarregar={recarregarVoz} mudou={recarregar} />}
              {video.atual !== null && (
                <Roteiro canal={canal} formato={formato} video={id} r={roteiro} erro={erroRoteiro} mudou={() => { recarregar(); recarregarRoteiro() }} recarregar={recarregarRoteiro} />
              )}
              {!vertical && indiceDe('roteiro') === video.atual && roteiro?.texto && <Capa canal={canal} formato={formato} video={id} mudou={() => { recarregar(); recarregarRoteiro() }} />}
              {vertical && video.atual !== null && voz?.enviada && <AudioEnviado canal={canal} formato={formato} video={id} voz={voz} recarregar={recarregarVoz} mudou={recarregar} liberado={roteiro?.etapa === 'aprovado'} trabalhando={video.passos.find((p) => p.estado === 'rodando')?.situacao} />}
            </div>
            <Atividade itens={video.atividade ?? []} />
          </div>
        </>
      )}
    </>
  )
}
