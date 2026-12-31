import { useEffect, useMemo, useRef, useState } from 'react'
import {
  aprovarPedidoDoClaude, decidirVideoDoPedidoDoClaude, descartarPedidoDoClaude, pedirClaudeNaCena, aprovarRascunho, confirmarTrechosDaDirecao, segurarCorDoCartao, destravarCapituloDoRascunho, marcarCapituloProntoNoRascunho, travarCapituloDoRascunho, converterCenaDoRascunho, desfazerAlteracaoDoRascunho, editarCenaDoRascunho, editarSomDoRascunho, editarEntradaDoRascunho, gerarDirecao, gerarRascunho,
  miniaturaDoItem, procurarDirecaoDeNovo, trocarImagemDoTrecho, escolherMomentoDoTrecho, descartarImagemDoTrecho, usarLinkNoTrecho, buscarNaInternetParaOTrecho, urlDoRascunho, verDirecao, verRascunho, verVideo,
} from './api.js'
import { juntar, midiasDaCena, numerarCenas, pendente } from '../../../nucleo/edicao/cartoes.mjs'
import { Escolher } from './Capa.jsx'
import { EditorDeCena, EditorDeEntrada, MIDIA, seg } from './Rascunho.jsx'
import { Icone } from './Icone.jsx'
import { MusicaDoCapitulo, SonsDaCena, SonsParaConfirmar } from './Sons.jsx'
import { useAtualizado } from './useAtualizado.js'

const SELO = { validado: ['✓ Validada', 'sb-ok'], nao_validado: ['Confirme', 'sb-meio'], nao_encontrado: ['Não achei no acervo', 'sb-sem'], capa: ['Capa', 'sb-ok'], modelo3d: ['Modelo 3D', 'sb-3d'] }

// O rótulo vem do que a peça declara em `artes`. Nunca deduzir pelo número do campo: "nome1" pode ser o nome de "imagem2".
const rotuloDaArte = (artes, campo) => (Array.isArray(artes) ? artes.find((a) => a.campo === campo)?.rotulo : null)

// O que a voz diz entre dois instantes: o texto do cartão acompanha o começo e o fim da CENA, não o do trecho da direção.
const falaEntre = (palavras, de, ate) => (palavras ?? []).filter((w) => w.i >= de - 0.01 && w.i < ate - 0.01).map((w) => w.p).join(' ')
// Com várias falas na cena, cada uma vai do seu começo ao começo da próxima; a primeira começa e a última termina com a cena.
const recorte = (cena, falas, n) => [n === 0 ? cena.inicio : falas[n].inicio, n === falas.length - 1 ? cena.fim : falas[n + 1].inicio]

// Nomes que dizem o que a cena é (o id da peça "sem-imagem" parecia um estado, não um tipo de cena).
const NOME_DO_SISTEMA = { 'sem-imagem': 'Marcador [sem imagem]', imagem: 'Imagem simples', video: 'Vídeo simples' }
const nomeDaPeca = (nomes, id) => NOME_DO_SISTEMA[id] ?? nomes?.[id] ?? id

// Link colado no próprio trecho: baixa, entra no acervo e já fica no trecho. A barra vive fora da linha, para não sumir ao fechar.
function LinkDoTrecho({ estado, enviar, procurar, ocupado }) {
  const [link, setLink] = useState('')
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => { if (estado?.ok) setLink('') }, [estado?.ok])
  useEffect(() => {
    if (!estado?.desde) return
    const relogio = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(relogio)
  }, [estado?.desde])
  if (estado?.desde) return (
    <div className="rs-barra" role="progressbar" aria-label={estado.procurando ? 'Procurando na internet' : 'Baixando o link'}>
      <i />
      <span>{estado.procurando ? (estado.video ? 'Procurando um vídeo e conferindo os quadros' : 'O Sonnet está procurando na internet') : 'Baixando e guardando no acervo'} · {seg(Math.max(0, (agora - estado.desde) / 1000))}</span>
    </div>
  )
  return (
    <form className="sb-link" onSubmit={(e) => { e.preventDefault(); enviar(link.trim()) }}>
      <input type="url" aria-label="Link da imagem ou vídeo" placeholder="Colar link de imagem ou vídeo para usar aqui" value={link} onChange={(e) => setLink(e.target.value)} />
      <button disabled={ocupado || !link.trim()}>Baixar e usar</button>
      <button type="button" disabled={ocupado} title="O Sonnet procura na internet, baixa e deixa aqui para você confirmar. Usa a cota do Claude." onClick={procurar}>Procurar automaticamente</button>
      {estado?.erro && <p className="ruim">{estado.erro}</p>}
      {estado?.ok && <p className="rs-ed-ok">✓ {estado.ok}</p>}
    </form>
  )
}

// A miniatura mostra o que a CENA exibe (a mídia dos campos dela), não o que a direção escolheu para o trecho.
const miniDaCena = (canal, cena) => {
  for (const v of Object.values(cena.props ?? {})) {
    const m = typeof v === 'string' && MIDIA.exec(v)
    if (m) return miniaturaDoItem(canal, m[2])
  }
  return null
}

// Trecho em que o Diretor pediu uma cena filmada e só apareceu foto.
function PediuVideo({ t, dica, ocupado, procurar }) {
  return (
    <div className="sb-pediu-video" role="note">
      <span><b>Este trecho pediu vídeo e recebeu foto.</b> {t.buscouVideo ? 'Não achei vídeo que mostre isso. ' : ''}{dica}</span>
      {procurar && <button type="button" disabled={ocupado} title="Procura primeiro no canal oficial, baixa só o trecho e confere os quadros. O andamento aparece na tela Fila. Usa a cota do Claude." onClick={procurar}>Procurar vídeo</button>}
    </div>
  )
}

function Linha({ numero, sons, quantosSons, buscaVideo, pedidos, pedirClaude, aprovarPedido, descartarPedido, decidirVideo, soDiretor, rotulos, ajuda, artes, modelos, camposDeModelo, palavras, repetida, nomes, canal, cap, par, ativa, aberta, brilho, abrir, ir, ocupado, trocar, escolherMomento, confirmar, descartar, links, enviarLink, procurarImagem, salvarCena, converterCena, desde, semConfirmar, previa }) {
  const { cena, takes, principal, semMidia, midiaDaCena, propria, faltaVideo, real, situ } = par
  const daInternet = principal?.situacao === 'nao_validado' && !!principal.item && !!principal.fonte
  const podeConfirmar = pendente(par)
  const semImagem = real === 'nao_encontrado'
  const [escolhendo, setEscolhendo] = useState(null)
  const [rotulo, classe] = situ ? (SELO[situ] ?? SELO.nao_encontrado) : ['', '']
  const mini = miniDaCena(canal, cena)
  const vazia = cena.peca === 'sem-imagem'
  const direcaoTemImagem = vazia && !!principal?.item
  const chave = `${cap}-${cena.id}`
  return (
    <li className={`sb-linha${ativa ? ' ativa' : ''}${aberta ? ' aberta' : ''}${brilho ? ' sb-brilho' : ''} ${classe}`} data-cena={chave}>
      <div className="sb-linha-topo" onClick={ir} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && ir()}>
        <div className={`sb-mini${vazia ? ' vazia' : ''}`}>{mini ? <img src={mini} alt="" loading="lazy" /> : <span>{vazia ? "—" : nomeDaPeca(nomes, cena.peca)}</span>}</div>
        <div className="sb-info">
          <div className="sb-meta">
            <b className="sb-num" title="Número da cena no vídeo inteiro: é por ele que se pede um ajuste">#{numero}</b>
            <time>{seg(desde ?? cena.inicio)}–{seg(cena.fim)}</time>
            <em className="rs-peca">{nomeDaPeca(nomes, cena.peca)}</em>
            {direcaoTemImagem ? <em className="sb-selo sb-meio">a direção achou uma imagem; a cena só tem o marcador [sem imagem]</em> : principal && situ !== 'validado' && <em className={`sb-selo ${classe}`}>{rotulo}</em>}
            {faltaVideo && <em className="sb-selo sb-falta-video">Pediu vídeo, veio foto</em>}
            {principal?.manual && !principal.fonte && principal.motivo !== 'Confirmada por você.' && <em className="dr-pers">sua escolha</em>}
            {principal?.personagem && <em className="dr-pers">{principal.personagem}</em>}
            {quantosSons > 0 && <em className="sn-selo" title="Sons desta cena"><Icone nome="som" tamanho={11} /> {quantosSons}</em>}
          </div>
          <p>{falaEntre(palavras, desde ?? cena.inicio, cena.fim) || (principal?.texto ?? Object.values(cena.props ?? {}).find((v) => typeof v === 'string' && !MIDIA.test(v) && v.length > 2) ?? '')}</p>
        </div>
        {direcaoTemImagem && <button type="button" className="sb-confirmar" disabled={ocupado} title="Põe a imagem que a direção escolheu nesta cena" onClick={(e) => { e.stopPropagation(); converter({ para: 'auto', item: principal.item }) }}>Usar a imagem</button>}
        {podeConfirmar && (
          <span className="sb-decidir">
            <button type="button" className="sb-confirmar" disabled={semConfirmar} title={semImagem ? 'A cena está boa sem imagem da direção: marcar como confirmada' : 'A cena serve: marcar como confirmada'} onClick={(e) => { e.stopPropagation(); confirmar(cap, principal) }}>{semImagem ? '✓ Confirmar assim' : '✓ Confirmar'}</button>
            {daInternet && <button type="button" className="sb-descartar" disabled={ocupado} title="Não serve: apaga a imagem que veio da internet" onClick={(e) => { e.stopPropagation(); descartar(cap, principal) }}>✕ Descartar</button>}
          </span>
        )}
        <button type="button" className="sb-editar" aria-expanded={aberta} onClick={(e) => { e.stopPropagation(); abrir() }}>{aberta ? 'fechar' : 'editar'}</button>
      </div>
      {brilho && <p className="rs-ed-ok">✓ Salvo; falta renderizar.</p>}
      {aberta && (
        <div className="sb-detalhe">
          {!semMidia && !propria && takes.some((t) => t.situacao !== 'capa') && <p className="sb-secao">Fala e imagem escolhida pela direção <small>É o que o acervo achou para a fala. Ao renderizar, entra na cena sozinha.</small></p>}
          {(propria || midiasDaCena(cena).length > 1 || (midiasDaCena(cena).length === 1 && !takes.some((t) => !semMidia && t.situacao !== 'capa'))) && (
            <div className="sb-trecho">
              <p className="sb-secao">Imagens desta cena <small>{propria ? 'Esta cena tem montagem própria: trocar aqui muda só a imagem, o layout fica.' : midiasDaCena(cena).length > 1 ? 'A cena mostra mais de uma: troque qualquer uma aqui, o layout fica.' : 'Troque a imagem aqui, o layout fica.'}</small></p>
              <div className="sb-proprias">
                {midiasDaCena(cena).map(([campo, item]) => (
                  <figure key={campo}>
                    <img src={miniaturaDoItem(canal, item)} alt="" loading="lazy" />
                    <figcaption>{rotuloDaArte(artes, campo) ?? rotulos?.[campo] ?? campo}</figcaption>
                    <button type="button" disabled={ocupado} aria-expanded={escolhendo === `campo:${campo}`} onClick={() => setEscolhendo(`campo:${campo}`)}>Trocar</button>
                  </figure>
                ))}
              </div>
              {/* A caixa fica fora da miniatura: ocupa a largura toda do cartão. */}
              {midiasDaCena(cena).filter(([campo]) => escolhendo === `campo:${campo}`).map(([campo, item]) => (
                <Escolher key={campo} canal={canal} nome={midiasDaCena(cena).length > 1 ? '' : (principal?.personagem ?? '')} tipo={cena.props[campo].startsWith('vid') ? 'video' : 'imagem'} atual={item} fechar={() => setEscolhendo(null)}
                  escolheu={(id) => { setEscolhendo(null); salvarCena(cena)({ props: {}, midia: { [campo]: id }, inicio: cena.inicio, fim: cena.fim }) }} />
              ))}
            </div>
          )}
          {/* Cena com montagem própria não lista as falas: o aviso fica aqui. */}
          {propria && faltaVideo && takes.filter((t) => t.recebeuFoto).map((t) => <PediuVideo key={t.id} t={t} dica="Para trocar, use “Trocar” na imagem da cena, acima." />)}
          {(semMidia || propria ? [] : takes.filter((t) => t.situacao !== 'capa')).map((t, n, falas) => (
            <div key={t.id} className="sb-trecho">
              <div className="sb-trecho-cab">
                <b>Imagem desta fala</b>
                <time>{seg(Math.max(desde ?? 0, recorte(cena, falas, n)[0]))}–{seg(recorte(cena, falas, n)[1])}</time>
                {midiaDaCena && t === principal ? <em className="sb-selo sb-ok">Imagem da cena</em> : <em className={`sb-selo ${(SELO[t.cor ?? t.situacao] ?? SELO.nao_encontrado)[1]}`}>{(SELO[t.cor ?? t.situacao] ?? SELO.nao_encontrado)[0]}</em>}
              </div>
              <p className="dr-texto">{falaEntre(palavras, ...recorte(cena, falas, n)) || t.texto}</p>
              {t.intencao && !repetida(t) && <p className="dr-intencao">{t.intencao}</p>}
              {midiaDaCena && t === principal ? <p className="dr-motivo">A cena já usa uma imagem do acervo (escolhida ao refazer a cena). A direção não achou nada para este trecho.</p> : t.motivo && <p className="dr-motivo">{t.motivo}{t.fonte && <> <a href={t.fonte} target="_blank" rel="noreferrer">ver a fonte</a></>}</p>}
              {t.situacao === 'modelo3d' && t.modelo && <p className="sb-modelo3d">Modelo 3D: <b>{t.modelo.nome}</b>. Não precisa de imagem; escolher uma aqui troca o modelo por ela.</p>}
              {t.credito && <p className="dr-intencao">Crédito: {t.credito.autor} · {t.credito.licenca} · {t.credito.fonte}{t.credito.ate ? ` · ${seg(t.credito.de)}–${seg(t.credito.ate)} do original${t.credito.area ? ', recortado para tirar o HUD' : ''}` : ''}</p>}
              {t.recebeuFoto && <PediuVideo t={t} dica="Cole o link de um vídeo abaixo ou confirme a foto." ocupado={ocupado || !!links[`${cap}-${t.id}`]?.desde} procurar={buscaVideo && (() => procurarImagem(cap, t, 'video'))} />}
              <div className="dr-acoes">
                {t.item && (t.situacao === 'nao_validado' || (t.cor && t.cor !== 'validado')) && <button className="sb-confirmar" disabled={semConfirmar} onClick={() => confirmar(cap, t)}>✓ Confirmar imagem</button>}
                {t.situacao === 'nao_validado' && t.item && t.fonte && <button className="sb-descartar" disabled={ocupado} title="Não serve: apaga a imagem que veio da internet" onClick={() => descartar(cap, t)}>✕ Descartar</button>}
                {(t.item || (midiaDaCena && t === principal)) && <img className="sb-atual" src={miniaturaDoItem(canal, t.item ?? midiaDaCena)} alt="Imagem atual" />}
                <button disabled={ocupado} onClick={() => setEscolhendo(t.id)}>{t.item ? 'Trocar imagem' : 'Escolher imagem'}</button>
                {t.item && <button disabled={ocupado} title="Tira a imagem desta fala: a cena fica vazia no próximo render" onClick={() => trocar(cap, t, null, 'Imagem removida desta fala')}>Remover imagem</button>}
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
              {t.momentos?.length > 0 && (
                <label className="sb-momento">Momento do vídeo
                  <select value={t.videoInicio ?? ''} disabled={ocupado} onChange={(e) => escolherMomento(cap, t, Number(e.target.value))}>
                    {t.videoInicio == null && <option value="">desde o começo</option>}
                    {t.videoInicio != null && !t.momentos.some((m) => m.de === t.videoInicio) && <option value={t.videoInicio}>{seg(t.videoInicio)} · momento conferido na busca</option>}
                    {t.momentos.map((m) => <option key={m.de} value={m.de}>{seg(m.de)}–{seg(m.ate)} · {m.descricao}</option>)}
                  </select>
                </label>
              )}
              <LinkDoTrecho estado={links[`${cap}-${t.id}`]} enviar={(link) => enviarLink(cap, t, link)} procurar={() => procurarImagem(cap, t)} ocupado={ocupado} />
              {escolhendo === t.id && (
                <Escolher canal={canal} nome={t.personagem ?? t.busca} atual={t.item} fechar={() => setEscolhendo(null)}
                  escolheu={(id) => { setEscolhendo(null); trocar(cap, t, id, 'Imagem do trecho trocada') }} />
              )}
            </div>
          ))}
          {sons}
          <p className="sb-secao">Cena na tela · {nomeDaPeca(nomes, cena.peca)} <small>O que aparece no vídeo: tempos, textos e mídias da peça.</small></p>
          <EditorDeCena previa={previa} key={`${cena.inicio}-${cena.fim}-${JSON.stringify(cena.props).length}`} pedidos={(pedidos ?? []).filter((p) => p.cenaId === cena.id)} pedir={pedirClaude(cena)} aprovarPedido={aprovarPedido} descartarPedido={descartarPedido} decidirVideo={decidirVideo} soDiretor={soDiretor} rotulos={rotulos} ajuda={ajuda} artes={artes} modelos={modelos} camposDeModelo={camposDeModelo} palavras={palavras} canal={canal} cena={cena} salvar={salvarCena(cena)} converter={converterCena(cena)} ocupado={ocupado} />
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
  const [destravando, setDestravando] = useState(null)
  const [aberta, setAberta] = useState(null)
  const [brilho, setBrilho] = useState(null)
  const [filtro, setFiltro] = useState('todas')
  const [seguir, setSeguir] = useState(true)
  const [agora, setAgora] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState('')
  const [aviso, setAviso] = useState(null)
  const [confirmar, setConfirmar] = useState('')
  const [confirmar2, setConfirmar2] = useState(false)
  const [links, setLinks] = useState({})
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

  const estadosDosPedidos = useRef(null)
  useEffect(() => {
    const atuais = Object.fromEntries((rasc?.pedidos ?? []).map((p) => [p.id, p.estado]))
    const antes = estadosDosPedidos.current
    estadosDosPedidos.current = atuais
    if (!antes) return
    for (const p of rasc?.pedidos ?? []) {
      const a = antes[p.id]
      if (!a || a === p.estado) continue
      if (p.estado === 'aguardando') avisar(`O Claude fez um plano: peça nova “${p.plano?.nome}”. Abra a cena para aprovar.`, { titulo: 'Plano pronto', ms: 12000 })
      else if (p.estado === 'feito') avisar(p.plano?.resumo || 'Cena ajustada. Falta renderizar.', { titulo: 'Pedido ao Claude feito', ms: 12000 })
      else if (p.estado === 'erro') avisar(p.erro, { erro: true, titulo: 'O pedido ao Claude falhou', ms: 15000 })
    }
  }, [rasc?.pedidos])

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
  const numeros = useMemo(() => numerarCenas(rasc?.capitulos ?? []), [rasc?.capitulos])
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
    return juntar(c.cenas, takes, rasc?.pecasComMidia, rasc?.alteracoes, c.n).map((p) => ({ cap: i, par: p, de: inicios[i] + p.cena.inicio, ate: inicios[i] + p.cena.fim }))
  }), [caps, dir, inicios, rasc?.pecasComMidia, rasc?.alteracoes])
  const faltam = faixas.filter((f) => pendente(f.par)).length
  const totalSeg = caps.reduce((s, c) => s + c.duracao, 0) || 1
  const saltar = (f) => {
    setCapAtivo(f.cap)
    setFiltro('todas')
    irPara(f.cap, f.par.cena)
    setTimeout(() => listaRef.current?.querySelector(`[data-cena="${caps[f.cap].n}-${f.par.cena.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80)
  }
  const cenaAgora = caps[tocando.cap]?.cenas.find((x) => x.id === tocando.cena)
  const takeAgora = cenaAgora ? faixas.find((f) => f.cap === tocando.cap && f.par.cena.id === cenaAgora.id)?.par : null

  // Antes de qualquer alteração, o cartão guarda a cor que tem. Falhar aqui não impede a alteração.
  const segurar = async (n, acha) => {
    const c = caps.find((x) => x.n === n)
    const par = c && juntar(c.cenas, dir?.capitulos.find((d) => d.n === n)?.takes ?? [], rasc?.pecasComMidia, rasc?.alteracoes, c.n).find(acha)
    if (!par?.situ || !par.principal || par.principal.situacao === 'capa' || par.principal.cor) return
    try { await segurarCorDoCartao(canal, formato, id, { capitulo: n, trecho: par.principal.id, cor: par.situ }) } catch { /* servidor antigo aberto */ }
  }
  const segurarTrecho = (n, t) => segurar(n, (p) => p.takes.some((x) => x.id === t.id))
  const segurarCena = (n, cena) => segurar(n, (p) => p.cena.id === cena.id)
  const confirmarImagem = (cap, t) => fazer('Cena confirmada', () => confirmarTrechosDaDirecao(canal, formato, id, { capitulo: cap, trecho: t.id }))
  const confirmarCapitulo = (cap, n) => fazer(`${n} ${n === 1 ? 'trecho confirmado' : 'trechos confirmados'}`, () => confirmarTrechosDaDirecao(canal, formato, id, { capitulo: cap }))
  const trocar = (cap, t, item, texto) => fazer(texto, async () => { await segurarTrecho(cap, t); await trocarImagemDoTrecho(canal, formato, id, cap, t.id, item) })
  const escolherMomento = (cap, t, inicio) => fazer('Momento do vídeo trocado. Falta renderizar.', async () => { await segurarTrecho(cap, t); await escolherMomentoDoTrecho(canal, formato, id, cap, t.id, inicio) })
  const descartar = async (cap, t) => {
    let novo = null
    setFalha('')
    setOcupado(true)
    try {
      await segurarTrecho(cap, t)
      ;({ novo } = await descartarImagemDoTrecho(canal, formato, id, cap, t.id))
      await Promise.all([recarregarRasc(), recarregarDir()])
      setBrilho(cenaDoTrecho(cap, t))
      avisar(novo ? 'Imagem descartada. Há outra sugestão no trecho.' : 'Imagem descartada. O acervo não tem outra: cole um link no trecho.')
    } catch (e) {
      setFalha(e.message)
      avisar(e.message, { erro: true, titulo: 'Não deu certo', ms: 10000 })
    } finally {
      setOcupado(false)
    }
  }
  // Cada link roda por conta própria: o resto da tela continua livre enquanto baixa.
  const enviarLink = async (cap, t, link) => {
    const chave = `${cap}-${t.id}`
    const marcar = (estado) => setLinks((l) => ({ ...l, [chave]: estado }))
    marcar({ desde: Date.now() })
    try {
      await segurarTrecho(cap, t)
      const { nome } = await usarLinkNoTrecho(canal, formato, id, cap, t.id, link)
      await Promise.all([recarregarRasc(), recarregarDir()])
      marcar({ ok: `“${nome}” está neste trecho. Falta renderizar.` })
      setBrilho(cenaDoTrecho(cap, t))
      avisar(`“${nome}” baixada e posta no trecho`)
    } catch (e) {
      marcar({ erro: e.message })
      avisar(e.message, { erro: true, titulo: 'O link não funcionou', ms: 12000 })
    }
  }
  const procurarImagem = async (cap, t, so = null) => {
    const chave = `${cap}-${t.id}`
    const marcar = (estado) => setLinks((l) => ({ ...l, [chave]: estado }))
    marcar({ desde: Date.now(), procurando: true, video: so === 'video' })
    try {
      await segurarTrecho(cap, t)
      const { achou, nome } = await buscarNaInternetParaOTrecho(canal, formato, id, cap, t.id, so)
      await Promise.all([recarregarRasc(), recarregarDir()])
      if (!achou) {
        const nada = so === 'video' ? 'Não achei vídeo que mostre o que a fala diz.' : 'Não achei nada que sirva na internet.'
        marcar({ erro: `${nada} Cole um link.` })
        avisar(`${nada} Cole um link no trecho.`, { erro: true, titulo: 'Nada encontrado', ms: 12000 })
        return
      }
      marcar({ ok: `“${nome}” veio da internet. Confirme ou descarte acima.` })
      setBrilho(cenaDoTrecho(cap, t))
      avisar(`“${nome}” baixada: confirme ou descarte`)
    } catch (e) {
      marcar({ erro: e.message })
      avisar(e.message, { erro: true, titulo: 'A busca não funcionou', ms: 12000 })
    }
  }
  const cenaDoTrecho = (n, t) => {
    const c = caps.find((x) => x.n === n)
    const takes = dir?.capitulos.find((d) => d.n === n)?.takes ?? []
    const par = c && juntar(c.cenas, takes, rasc?.pecasComMidia, rasc?.alteracoes, c.n).find((p) => p.takes.some((x) => x.id === t.id))
    return par ? `${n}-${par.cena.id}` : null
  }
  const salvarCena = (n) => (cena) => (mudanca, depois) => fazer('Cena salva. Falta renderizar para ver no vídeo.', async () => { await segurarCena(n, cena); await editarCenaDoRascunho(canal, formato, id, n, cena.id, mudanca); depois?.() }, () => setBrilho(`${n}-${cena.id}`))
  const converterCena = (n) => (cena) => (corpo) => fazer(corpo.para === 'sem-imagem' ? 'Cena agora só com o marcador [sem imagem]. Falta renderizar.' : `Cena agora com ${corpo.para === 'imagem' ? 'imagem' : 'vídeo'}. Falta renderizar.`, async () => { await segurarCena(n, cena); await converterCenaDoRascunho(canal, formato, id, n, cena.id, corpo) }, () => setBrilho(`${n}-${cena.id}`))
  const pedirClaude = (n) => (cena) => (texto, depois, refazer = false) => fazer(refazer ? 'Pedido enviado: refazer a cena' : 'Pedido enviado ao Claude', async () => { await segurarCena(n, cena); await pedirClaudeNaCena(canal, formato, id, n, cena.id, texto, refazer); depois?.() }, () => setBrilho(`${n}-${cena.id}`))
  const aprovarPedido = (pid, modo) => fazer(modo === 'cena' ? 'Plano aprovado: o Claude vai criar uma peça só para esta cena' : 'Plano aprovado: o Claude vai criar uma peça reutilizável', () => aprovarPedidoDoClaude(canal, formato, id, pid, modo))
  const decidirVideo = (pid, confirmar) => fazer(confirmar ? 'Vídeo confirmado e guardado no acervo' : 'Vídeo descartado: a cena voltou como estava', () => decidirVideoDoPedidoDoClaude(canal, formato, id, pid, confirmar))
  const descartarPedido = (pid) => fazer('Pedido descartado', () => descartarPedidoDoClaude(canal, formato, id, pid))
  const salvarEntrada = (n) => (entrada) => fazer('Entrada salva. Falta renderizar para ver no vídeo.', () => editarEntradaDoRascunho(canal, formato, id, n, entrada))
  const salvarSom = (n, chave) => (som, texto) => fazer(texto, () => editarSomDoRascunho(canal, formato, id, n, som), () => setBrilho(chave))
  const desfazer = (a) => fazer(`Desfeito: ${a.texto}`, () => desfazerAlteracaoDoRascunho(canal, formato, id, a.id))
  const descartarTodas = () => fazer('Todas as alterações foram descartadas', () => desfazerAlteracaoDoRascunho(canal, formato, id, 'todas'))
  const renderizarComClaude = () => { lembrarCenas(); fazer('O Diretor vai refazer os capítulos que mudaram de estrutura', () => gerarRascunho(canal, formato, id, {}), () => setBrilho(null)) }
  // Cena de uma alteração (edição na cena ou imagem trocada num trecho). Sons e capítulo inteiro não têm uma cena só.
  const faixaDa = (a) => faixas.find((f) => caps[f.cap].n === a.cap && (a.cenaId ? f.par.cena.id === a.cenaId : f.par.takes.some((t) => a.id === `t:${a.cap}:${t.id}`)))
  const chaveDa = (f) => `${caps[f.cap].n}-${f.par.cena.id}`
  const alteradas = [...new Set((rasc?.alteracoes ?? []).map(faixaDa).filter(Boolean).map(chaveDa))].sort((a, b) => numeros.get(a) - numeros.get(b))
  // As cenas do último render ficam guardadas para ele voltar nelas e conferir.
  const guardaDoRender = `sb-ultimo-render:${canal}/${formato}/${id}`
  const ultimoRender = JSON.parse(localStorage.getItem(guardaDoRender) ?? '[]').filter((k) => numeros.has(k))
  const lembrarCenas = () => alteradas.length && localStorage.setItem(guardaDoRender, JSON.stringify(alteradas))
  const fichas = (chaves) => chaves.map((k) => (
    <button key={k} type="button" className="sb-ficha" title="Ir para a cena" onClick={(e) => { e.preventDefault(); const f = faixas.find((x) => chaveDa(x) === k); if (f) saltar(f) }}>#{numeros.get(k)}</button>
  ))
  const renderizar = () => { lembrarCenas(); fazer('Renderizando só o que mudou, sem o Claude', () => gerarRascunho(canal, formato, id, { semClaude: true }), () => setBrilho(null)) }
  const refazer = (chave, texto, acao) => {
    if (confirmar !== chave) { setConfirmar(chave); return }
    setConfirmar('')
    fazer(texto, acao)
  }

  if (erroRasc && !rasc) return <p className="ruim">{erroRasc}</p>
  if (!rasc) return null

  const trabalhando = rasc.gerando || dir?.gerando
  // Pedido ao Claude numa cena não mexe na direção: confirmar imagem continua liberado.
  const soPedido = !dir?.gerando && (rasc.pedidos ?? []).some((p) => ['na-fila', 'planejando', 'fazendo'].includes(p.estado))
  const semConfirmar = ocupado || (trabalhando && !soPedido)
  const editados = rasc.editados ?? []
  const alt = rasc.alteracoes ?? []
  const usaClaude = alt.filter((a) => a.claude).length
  const semClaude = alt.length - usaClaude
  const pendentes = Math.max(alt.length, editados.length)
  const resumo = dir?.resumo && { validados: faixas.filter((f) => f.par.situ === 'validado').length, naoValidados: faixas.filter((f) => f.par.situ === 'nao_validado').length, semImagem: faixas.filter((f) => f.par.situ === 'nao_encontrado').length } // conta cenas que precisam de imagem; ficha de arquivo e afins não entram como "não achadas"
  const cap = caps[Math.min(capAtivo, Math.max(caps.length - 1, 0))]
  const takesDoCap = dir?.capitulos.find((c) => c.n === cap?.n)?.takes ?? []
  // Uma fala longa dividida em vários trechos repete a mesma frase de intenção do Diretor: ela aparece só no primeiro.
  const intencaoRepetida = (t) => takesDoCap[takesDoCap.findIndex((x) => x.id === t.id) - 1]?.intencao === t.intencao
  let linhas = cap ? juntar(cap.cenas, takesDoCap, rasc.pecasComMidia, rasc.alteracoes, cap.n) : []
  // Abertura (nome + epíteto): quem aparece ali é a câmera da capa. Ela vira um cartão próprio e o roteiro começa no seguinte.
  const abertura = cap?.camera ? takesDoCap.find((t) => t.situacao === 'capa') : null
  const comecoDoRoteiro = abertura ? (takesDoCap.find((t) => t.situacao !== 'capa')?.inicio ?? abertura.fim) : 0
  const contagem = { todas: linhas.length, sem: linhas.filter((l) => l.situ === 'nao_encontrado').length, confirmar: linhas.filter((l) => pendente(l) && l.situ !== 'nao_encontrado').length, video: linhas.filter((l) => l.faltaVideo).length }
  if (filtro === 'sem') linhas = linhas.filter((l) => l.situ === 'nao_encontrado')
  if (filtro === 'confirmar') linhas = linhas.filter((l) => pendente(l) && l.situ !== 'nao_encontrado')
  if (filtro === 'video') linhas = linhas.filter((l) => l.faltaVideo)
  const estadoTexto = trabalhando ? 'Trabalhando…' : rasc.pronta ? (rasc.aprovada ? '✓ Aprovado' : 'Pronto') : rasc.erro ? 'Falhou' : 'Pendente'
  const estadoClasse = trabalhando ? 'roda' : rasc.pronta ? 'ok' : rasc.erro ? 'ruim' : ''

  return (
    <div className="sb-pagina">
      <header className="sb-topo">
        <button className="sb-voltar" onClick={voltarAoCard} title="Voltar ao card do vídeo">← {video?.titulo ?? 'Vídeo'}</button>
        <h1>Storyboard{rasc.numero > 0 && <span className="rs-versao" title="Versão do vídeo que você está vendo">v{rasc.numero}</span>}</h1>
        <span className={`rs-estado ${estadoClasse}`}>{estadoTexto}</span>
        <div className="sb-topo-acoes">
          {rasc.pronta && !rasc.aprovada && <button className="principal" disabled={ocupado || trabalhando || editados.length > 0 || faltam > 0} title={faltam ? 'Confirme todas as cenas antes de aprovar' : editados.length ? 'Renderize as alterações antes de aprovar' : ''} onClick={() => fazer('Versão aprovada', () => aprovarRascunho(canal, formato, id))}>Aprovar versão{faltam > 0 ? ` (faltam ${faltam})` : ''}</button>}
          <details className="sb-menu">
            <summary>Refazer ▾</summary>
            <div className="sb-menu-lista">
              <button disabled={ocupado || trabalhando} onClick={(e) => { e.currentTarget.closest('details').open = false; renderizar() }}>Renderizar de novo<small>Gera o vídeo outra vez com o que já está montado. Não usa o Claude.</small></button>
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
              <div className="sb-trilha">
              {faixas.map((f) => {
                const s = f.par.situ
                const ativa = tocando.cap === f.cap && tocando.cena === f.par.cena.id
                return <button key={`${f.cap}-${f.par.cena.id}`} className={`${s === 'nao_encontrado' ? 'sb-sem' : s === 'nao_validado' ? 'sb-meio' : 'sb-ok'}${ativa ? ' ativa' : ''}`} style={{ left: `${(f.de / totalSeg) * 100}%`, width: `${((f.ate - f.de) / totalSeg) * 100}%` }} title={`${seg(f.de)} · ${f.par.cena.peca}`} onClick={() => saltar(f)} />
              })}
              <i style={{ left: `${Math.min(100, (agora / totalSeg) * 100)}%` }} />
              </div>
            </div>
          )}
          {cenaAgora && (
            <div className="sb-agora">
              <small>Tocando agora · {seg(agora)}</small>
              <b>{nomeDaPeca(rasc.nomesDasPecas, cenaAgora.peca)}</b>
              <p>{(takeAgora && (falaEntre(caps[tocando.cap]?.palavras, takeAgora.cena.inicio, takeAgora.cena.fim) || takeAgora.principal?.texto)) ?? ''}</p>
            </div>
          )}
          {trabalhando && (
            <div className="rs-barra" role="progressbar" aria-label="Andamento">
              <i style={rasc.gerando && rasc.total ? { width: `${Math.max(8, Math.round((rasc.feitos / rasc.total) * 100))}%`, animation: 'none' } : undefined} />
              <span>{(rasc.gerando ? rasc.mensagem : dir?.mensagem) || 'Trabalhando'}</span>
            </div>
          )}
          {(falha || rasc.erro) && !trabalhando && <p className="ruim">{falha || rasc.erro}</p>}
          {pendentes > 0 && (
            <div className="sb-mudancas" role="status">
              {alteradas.length > 0 && <div className="sb-fichas"><span>Cenas</span>{fichas(alteradas)}</div>}
              <details>
                <summary>
                  <b>{pendentes} {pendentes === 1 ? 'alteração aguarda' : 'alterações aguardam'} o próximo render</b>
                  {semClaude > 0 && <em className="sb-tag nao">Não usa Claude · {semClaude}</em>}
                  {usaClaude > 0 && <em className="sb-tag usa">Usa Claude · {usaClaude}</em>}
                </summary>
                <ul>
                  {alt.map((a, i) => (
                    <li key={i}>
                      <span className="sb-mud-cap">{faixaDa(a) && `#${numeros.get(chaveDa(faixaDa(a)))} · `}{a.capTitulo}</span>
                      <span className="sb-mud-texto">{a.texto}</span>
                      <em className={`sb-tag ${a.claude ? 'usa' : 'nao'}`}>{a.claude ? 'Usa Claude' : 'Não usa Claude'}</em>
                      {a.desfazivel !== false ? <button type="button" className="sb-desfazer" disabled={ocupado || trabalhando} title="Volta esta alteração ao que está no vídeo" onClick={() => desfazer(a)}>Desfazer</button>   : <small className="sb-sem-volta" title="Foi feita antes do diário de alterações: não guardei como estava. O vídeo ainda mostra a versão anterior; o render atualiza.">só o render atualiza</small>}
                    </li>
                  ))}
                  {!alt.length && <li><span className="sb-mud-cap">Capítulo</span><span className="sb-mud-texto">{editados.length} {editados.length === 1 ? 'alterado' : 'alterados'} à mão</span><em className="sb-tag nao">Não usa Claude</em></li>}
                </ul>
                <small>As mudanças só aparecem no vídeo depois do próximo render.</small>
              </details>
              <div className="sb-mud-acoes">
                <button className="principal" disabled={ocupado || trabalhando} title="Refaz só os capítulos que mudaram, sem chamar o Claude" onClick={renderizar}>Renderizar (sem Claude)</button>
                {alt.length > 0 && <button disabled={ocupado || trabalhando} title="Volta todas as alterações ao que está no vídeo" onClick={() => (confirmar === 'descartar' ? (setConfirmar(''), descartarTodas()) : setConfirmar('descartar'))} className={confirmar === 'descartar' ? 'sb-confirma' : ''}>{confirmar === 'descartar' ? 'Clique de novo para descartar tudo' : 'Descartar todas'}</button>}
                {usaClaude > 0 && <button disabled={ocupado || trabalhando} title="O Diretor refaz só os capítulos cuja estrutura mudou. Usa a cota do Claude." onClick={renderizarComClaude}>Renderizar com o Claude</button>}
              </div>
              {usaClaude > 0 && <small className="sb-mud-aviso">{usaClaude === 1 ? 'Uma mudança precisa' : `${usaClaude} mudanças precisam`} do Diretor: o botão "sem Claude" renderiza as outras e deixa essa como está.</small>}
            </div>
          )}
          {ultimoRender.length > 0 && <div className="sb-fichas"><span>{trabalhando ? 'Indo para o render' : 'No último render'}</span>{fichas(ultimoRender)}</div>}
          <div className="sb-resumo">
            <span>{seg(rasc.segundos)} · {caps.length} {caps.length === 1 ? 'capítulo' : 'capítulos'}</span>
            {resumo && <><span className="sb-ok">{resumo.validados} validadas</span><span className="sb-meio">{resumo.naoValidados} a confirmar</span><span className="sb-sem">{resumo.semImagem} não achadas</span></>}
            {faixas.some((f) => f.par.faltaVideo) && <span className="sb-meio">{faixas.filter((f) => f.par.faltaVideo).length} com foto no lugar de vídeo</span>}
          </div>
          <label className="sb-seguir"><input type="checkbox" checked={seguir} onChange={(e) => setSeguir(e.target.checked)} /> Seguir o vídeo na lista</label>
          {dir && !dir.vozPronta && <p className="dr-aviso">{formato === 'vertical' ? 'O áudio ainda não foi cortado pelo roteiro.' : 'A voz guia ainda não está pronta.'}</p>}
        </aside>

        <section className="sb-direita" aria-label="Cenas">
          <nav className="sb-abas" aria-label="Capítulos">
            {caps.map((c, i) => (
              <button key={c.n} className={`${i === capAtivo ? 'ativa' : ''}${c.pronto ? ' sb-pronto' : ''}`} title={c.pronto ? 'Capítulo pronto' : undefined} onClick={() => { setCapAtivo(i); setAberta(null) }}>
                <b>{c.pronto && <Icone nome="feito" />}{c.titulo}</b><small>{c.cenas.length} cenas · {seg(c.duracao)}</small>
              </button>
            ))}
          </nav>
          <div className="sb-filtros" role="group" aria-label="Filtrar cenas">
            <button className={filtro === 'todas' ? 'ativa' : ''} onClick={() => setFiltro('todas')}>Todas ({contagem.todas})</button>
            <button className={filtro === 'sem' ? 'ativa' : ''} onClick={() => setFiltro('sem')}>Não achei ({contagem.sem})</button>
            <button className={filtro === 'confirmar' ? 'ativa' : ''} onClick={() => setFiltro('confirmar')}>A confirmar ({contagem.confirmar})</button>
            {(contagem.video > 0 || filtro === 'video') && <button className={filtro === 'video' ? 'ativa' : ''} title="O trecho pediu vídeo e recebeu foto" onClick={() => setFiltro('video')}>Pediu vídeo ({contagem.video})</button>}
            {contagem.confirmar > 0 && <button className={`sb-confirmar-todas${confirmar2 ? ' sb-confirma' : ''}`} disabled={semConfirmar} title="Confirma as imagens que o sistema escolheu para as cenas deste capítulo" onClick={() => (confirmar2 ? (setConfirmar2(false), confirmarCapitulo(cap.n, contagem.confirmar)) : setConfirmar2(true))}>{confirmar2 ? `Clique de novo: confirmar ${contagem.confirmar}` : `✓ Confirmar todas deste capítulo (${contagem.confirmar})`}</button>}
            {cap && !cap.travado && <button type="button" className={`sb-marcar${cap.pronto ? ' sb-marcado' : ''}`} aria-pressed={cap.pronto} disabled={ocupado} title="Só marca a aba: não trava nada. Se o capítulo mudar, a marca sai sozinha." onClick={() => fazer(cap.pronto ? `Marca tirada de “${cap.titulo}”` : `“${cap.titulo}” marcado como pronto`, () => marcarCapituloProntoNoRascunho(canal, formato, id, cap.n, !cap.pronto))}>✓ Capítulo pronto</button>}
          </div>
          {cap?.travado && (
            <div className="sb-travado" role="status">
              <span>{destravando === cap.n ? 'Destravar libera só a troca de imagem e vídeo. A voz continua aprovada, o card sai da Publicação e volta quando o render terminar.' : 'Capítulo travado: já renderizado com a sua voz. Dá para ver e ouvir, não para mudar.'}</span>
              <button type="button" className={destravando === cap.n ? 'sb-confirma' : ''} disabled={ocupado || trabalhando} onClick={() => (destravando === cap.n ? (setDestravando(null), fazer('Capítulo destravado para trocar imagem ou vídeo', () => destravarCapituloDoRascunho(canal, formato, id, cap.n))) : setDestravando(cap.n))}>{destravando === cap.n ? 'Clique de novo para destravar' : 'Destravar para corrigir'}</button>
              {destravando === cap.n && <button type="button" onClick={() => setDestravando(null)}>Cancelar</button>}
            </div>
          )}
          {cap?.corrigindo && (
            <div className="sb-travado" role="status">
              <span>Destravado para correção: troque a imagem ou o vídeo e use “Renderizar (sem Claude)”. Texto, tempos, som e voz continuam travados.</span>
              <button type="button" disabled={ocupado || trabalhando || editados.includes(cap.n)} title={editados.includes(cap.n) ? 'Há troca esperando o render' : 'Desistir da correção'} onClick={() => fazer('Capítulo travado de novo', () => travarCapituloDoRascunho(canal, formato, id, cap.n))}>Travar de novo</button>
            </div>
          )}
          <div className="sb-lista" ref={listaRef}>
            <fieldset className="sb-travavel" disabled={!!cap?.travado}>
            {cap && !cap.corrigindo && cap.n > 0 && !cap.camera && (
              <details className="sb-entrada"><summary>Entrada do capítulo</summary>
                <EditorDeEntrada key={JSON.stringify(cap.entrada)} cap={cap} salvar={salvarEntrada(cap.n)} ocupado={ocupado || trabalhando} />
              </details>
            )}
            {cap && rasc.som?.ligado && <SonsParaConfirmar canal={canal} formato={formato} video={id} rasc={rasc} fazer={fazer} ocupado={ocupado || trabalhando} />}
            {cap && !cap.corrigindo && rasc.som?.ligado && (rasc.som.musica || cap.som?.musica.length > 0) && <MusicaDoCapitulo key={`musica-${cap.n}`} canal={canal} formato={formato} video={id} cap={cap} info={rasc.som} ocupado={ocupado || trabalhando} salvar={salvarSom(cap.n, `${cap.n}-musica`)} fazer={fazer} salvou={brilho === `${cap.n}-musica`} />}
            <ul>
              {abertura && filtro === 'todas' && (
                <li className="sb-linha sb-abertura">
                  <div className="sb-linha-topo" onClick={() => irPara(capAtivo, { inicio: 0 })} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && irPara(capAtivo, { inicio: 0 })}>
                    <div className="sb-mini vazia"><span>Capa</span></div>
                    <div className="sb-info">
                      <div className="sb-meta"><time>{seg(0)}–{seg(comecoDoRoteiro)}</time><em className="rs-peca">Introdução: câmera da capa</em></div>
                      <p>{abertura.texto}</p>
                    </div>
                  </div>
                </li>
              )}
              {abertura && filtro === 'todas' && <li className="sb-divisor">Roteiro</li>}
              {linhas.map((par) => {
                const chave = `${cap.n}-${par.cena.id}`
                return (
                  <Linha key={par.cena.id} numero={numeros.get(chave)} quantosSons={rasc.som?.ligado ? (cap.som?.efeitos ?? []).filter((e) => e.cena === par.cena.id).length : 0}
                    sons={rasc.som?.ligado && aberta === chave && <SonsDaCena canal={canal} formato={formato} video={id} cap={cap} cena={par.cena} info={rasc.som} rotulos={rasc.rotulosDosCampos?.[par.cena.peca]} ocupado={ocupado || trabalhando} salvar={salvarSom(cap.n, chave)} fazer={fazer} />}
                    buscaVideo={dir?.buscaVideo} desde={abertura && par.cena.inicio < comecoDoRoteiro && par.cena.fim > comecoDoRoteiro ? comecoDoRoteiro : undefined} escolherMomento={escolherMomento} repetida={intencaoRepetida} pedidos={(rasc.pedidos ?? []).filter((p) => p.cap === cap.n)} pedirClaude={pedirClaude(cap.n)} aprovarPedido={aprovarPedido} descartarPedido={descartarPedido} decidirVideo={decidirVideo} soDiretor={rasc.camposDoDiretor} rotulos={rasc.rotulosDosCampos?.[par.cena.peca]} ajuda={rasc.ajudaDosCampos?.[par.cena.peca]} artes={rasc.artesDasPecas?.[par.cena.peca]} modelos={rasc.modelos3d} camposDeModelo={rasc.camposDeModelo?.[par.cena.peca]} palavras={cap.palavras} nomes={rasc.nomesDasPecas} canal={canal} previa={{ formato, video: id, cap: cap.n }} cap={cap.n} par={par}
                    ativa={tocando.cap === capAtivo && tocando.cena === par.cena.id} aberta={aberta === chave} brilho={brilho === chave}
                    abrir={() => setAberta(aberta === chave ? null : chave)} ir={() => irPara(capAtivo, abertura && par.cena.inicio < comecoDoRoteiro ? { inicio: comecoDoRoteiro } : par.cena)}
                    ocupado={ocupado || trabalhando} semConfirmar={semConfirmar} trocar={trocar} confirmar={confirmarImagem} descartar={descartar} links={links} enviarLink={enviarLink} procurarImagem={procurarImagem} salvarCena={salvarCena(cap.n)} converterCena={converterCena(cap.n)} />
                )
              })}
              {!linhas.length && <li className="sb-vazio">{caps.length ? 'Nenhuma cena neste filtro.' : 'O vídeo ainda não tem cenas.'}</li>}
            </ul>
          </fieldset>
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
