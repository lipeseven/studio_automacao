import { useState } from 'react'
import { excluirVideo, travarVideo, verDirecao, verPublicacao, verRascunho, verRoteiro, verVideo, verVoz } from './api.js'
import { Barras, feitos, Menu, pendencias, quando } from './Card.jsx'
import { Icone } from './Icone.jsx'
import { Capa } from './Capa.jsx'
import { Publicacao, Publicado } from './Publicacao.jsx'
import { RascunhoNoCard } from './Rascunho.jsx'
import { MontagemPropria } from './MontagemPropria.jsx'
import { Roteiro } from './Roteiro.jsx'
import { sonsAConfirmar } from './Sons.jsx'
import { Voz } from './Voz.jsx'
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
function avisosDe(video, r, voz, dir, rasc, pub) {
  const itens = []
  let andamento = ''
  if (video.atual === null) return { itens, andamento }
  const passo = video.passos[video.atual]?.id
  const noRascunho = video.atual >= video.passos.findIndex((p) => p.id === 'rascunho')
  if (passo === 'roteiro' && voz?.enviada && r?.etapa === 'aprovado') {
    if (voz.erro) itens.push({ titulo: 'O áudio não serviu', texto: voz.erro, etapa: 'áudio', botao: 'Ir para o áudio', alvo: 'painel-audio' })
    else if (!voz.arquivo) itens.push({ titulo: 'Envie o áudio', texto: 'O áudio pronto é a voz final do vídeo. O Rascunho começa com roteiro, capa e áudio.', etapa: 'áudio', botao: 'Ir para o áudio', alvo: 'painel-audio' })
    else if (voz.gerando) andamento = `${voz.etapa}.`
  }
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
    } else if (r.etapa === 'aprovado' && r.capa !== 'aprovada') {
      itens.push({ titulo: 'Aprove a capa', texto: `O roteiro está aprovado. O vídeo só segue para ${voz?.enviada ? 'o Rascunho' : 'a Voz guia'} com a capa aprovada: confira a prévia, ajuste o que quiser e aprove.`, etapa: 'capa', botao: 'Ir para a capa', alvo: 'painel-capa' })
    }
    if (r.etapa === 'conferindo') andamento = 'O Sonnet está conferindo os fatos do roteiro.'
    if (r.etapa === 'alterando') andamento = 'O Claude está alterando o roteiro.'
    if (r.etapa === 'gerando') andamento = 'O Sonnet está escrevendo o roteiro.'
  } else if (passo === 'voz-guia' && voz && (voz.aviso || voz.erro) && !voz.gerando) {
    itens.push({ titulo: voz.erro ? 'A voz guia falhou' : 'A voz guia não pode ser gerada', texto: voz.erro || voz.aviso, etapa: 'voz-guia', botao: 'Ir para a voz guia', alvo: 'painel-voz' })
  } else if (passo === 'rascunho' && rasc?.erro && !rasc.gerando) {
    itens.push({ titulo: 'O rascunho falhou', texto: rasc.erro, etapa: 'rascunho', botao: 'Ir para o rascunho', alvo: 'painel-rascunho' })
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
  const sons = noRascunho ? sonsAConfirmar(rasc).length : 0
  if (sons) itens.push({ titulo: `Confirme ${sons} ${sons === 1 ? 'som' : 'sons'} da internet`, texto: 'Ouça e confirme ou descarte no Storyboard. O vídeo não espera por isso.', etapa: 'rascunho', botao: 'Abrir o storyboard', alvo: 'storyboard' })
  return { itens, andamento }
}

// Quadro de avisos, acima do roteiro: só o que precisa de você.
function Avisos({ video, r, voz, dir, rasc, pub, abrirStoryboard }) {
  const { itens, andamento } = avisosDe(video, r, voz, dir, rasc, pub)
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
            </div>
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
      {publicado && <Publicado titulo={video.titulo} pub={pub} voltar={voltar} />}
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
              <Avisos video={video} r={roteiro} voz={voz} dir={dir} rasc={rasc} pub={pub} abrirStoryboard={abrirStoryboard} />
              {naPublicacao && pub && <Publicacao canal={canal} formato={formato} video={id} titulo={video.titulo} pub={pub} recarregar={recarregarPub} mudou={recarregar} />}
              {/* Publicando, o vídeo sai da tela: tocando, ele prende o arquivo e a pasta não pode ser apagada. */}
              {video.atual !== null && video.atual >= doRascunho && rasc && pub?.estado !== 'rodando' && rasc.propria && <MontagemPropria canal={canal} formato={formato} video={id} rasc={rasc} recarregar={recarregarRasc} mudou={recarregar} />}
              {video.atual !== null && video.atual >= doRascunho && rasc && !rasc.propria && pub?.estado !== 'rodando' && <RascunhoNoCard canal={canal} formato={formato} video={id} rasc={rasc} dir={dir} recarregar={recarregarRasc} mudou={recarregar} abrirStoryboard={abrirStoryboard} />}
              {!vertical && video.atual >= 1 && voz && <Voz canal={canal} formato={formato} video={id} voz={voz} recarregar={recarregarVoz} mudou={recarregar} />}
              {video.atual !== null && (
                <Roteiro canal={canal} formato={formato} video={id} r={roteiro} erro={erroRoteiro} mudou={() => { recarregar(); recarregarRoteiro() }} recarregar={recarregarRoteiro} />
              )}
              {indiceDe('roteiro') === video.atual && roteiro?.texto && <Capa canal={canal} formato={formato} video={id} mudou={() => { recarregar(); recarregarRoteiro() }} />}
              {vertical && video.atual !== null && voz?.enviada && <AudioEnviado canal={canal} formato={formato} video={id} voz={voz} recarregar={recarregarVoz} mudou={recarregar} liberado={roteiro?.etapa === 'aprovado'} />}
            </div>
            <Atividade itens={video.atividade ?? []} />
          </div>
        </>
      )}
    </>
  )
}
