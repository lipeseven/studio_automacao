import { Fragment, useEffect, useRef, useState } from 'react'
import { gerarRascunho } from './api.js'
import { Escolher } from './Capa.jsx'
import { EdicaoManual } from './EdicaoManual.jsx'
import { Gatilho } from './Gatilho.jsx'
import { PreviaDaCena } from './PreviaDaCena.jsx'

export const seg = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const resumoDosCampos = (props) =>
  Object.entries(props ?? {}).slice(0, 6).map(([k, v]) => `${k}: ${typeof v === 'string' ? v.slice(0, 28) : JSON.stringify(v).slice(0, 28)}`).join(' · ')

// Campos que só a janela de edição manual mexe (câmera por pontos e foco no fim): não aparecem na lista de campos da cena.
const CAMPOS_MANUAIS = ['temposEnquadre', 'pontosEnquadre', 'focoXAte', 'focoYAte']
export const MIDIA = /^(img|vid)\/([0-9a-f]{12})\.(jpg|png|gif|mp4)$/
const textoDe = (v) => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join('\n') : typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v))

// Editor de uma cena: campos do tipo certo (texto, número, sim/não, lista, mídia do acervo) e tempos. Grava direto no linha.json, sem o Claude.
const limpa = (p) => String(p).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || String(p)
const ehTempoNum = (k, v) => typeof v === 'number' && /tempo/i.test(k) && !/palavras$/i.test(k)
const ehTempoLista = (k, v) => typeof v === 'string' && /^tempos/i.test(k)
const rotuloGatilho = (k) => k.replace(/Tempo/g, 'Gatilho').replace(/tempo/g, 'gatilho')
const fmt = (t) => `${seg(t)}.${Math.floor((t % 1) * 10)}`

// Lista de instantes ("0.46 0.92", em segundos desde o começo da cena): uma palavra gatilho por instante, com + e ×.
function GatilhosLista({ palavras, cena, valor, aoMudar, ocupado }) {
  const ts = String(valor).split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite)
  const grava = (novos) => aoMudar(novos.map((x) => Math.max(0, Math.round(x * 100) / 100)).join(' '))
  return (
    <span className="rs-gat-lista">
      {ts.map((t, k) => (
        <span key={k} className="rs-gat-item">
          <Gatilho palavras={palavras} t={cena.inicio + t} de={cena.inicio} ate={cena.fim} ocupado={ocupado} aoMudar={(s) => grava(ts.map((x, j) => (j === k ? s - cena.inicio : x)))} />
          <button type="button" disabled={ocupado} title="Tirar este gatilho" onClick={() => grava(ts.filter((_, j) => j !== k))}>×</button>
        </span>
      ))}
      <button type="button" className="rs-gat-mais" disabled={ocupado} onClick={() => grava([...ts, (ts.length ? ts[ts.length - 1] : 0) + 0.3])}>+ gatilho</button>
    </span>
  )
}

const segundos = (de) => Math.max(0, Math.round((Date.now() - new Date(de).getTime()) / 1000))
const ROTULO_DO_PEDIDO = { planejando: 'O Claude está lendo a cena e planejando', fazendo: 'O Claude está criando a peça e conferindo' }

// Pedido especial ao Claude para esta cena: ele planeja primeiro; peça nova só é criada depois do OK do Felipe.
function PedidoAoClaude({ pedidos, pedir, aprovar, descartar, decidirVideo, ocupado }) {
  const [texto, setTexto] = useState('')
  const vivos = pedidos.filter((p) => p.estado !== 'descartado' && p.estado !== 'desfeito' && (!p.renderizado || p.video?.estado === 'a confirmar'))
  const pendente = (p) => ['na-fila', 'planejando', 'fazendo', 'aguardando'].includes(p.estado)
  // O que está na fila, rodando ou esperando resposta aparece sempre; do resto, os 3 últimos.
  const antigos = new Set(vivos.filter((p) => !pendente(p)).slice(-3))
  const recentes = vivos.filter((p) => pendente(p) || antigos.has(p)).reverse()
  return (
    <div className="rs-ped">
      <div className="rs-ped-cab"><b>Pedido especial ao Claude</b><em>Usa Claude</em></div>
      <small>Descreva o que você quer nesta cena. O Claude planeja primeiro e só mexe nesta cena.</small>
      <textarea rows={2} value={texto} maxLength={700} disabled={ocupado} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: uma lousa onde o texto aparece em giz, ou uma blueprint de invenção com ele fazendo planos" />
      <div className="rs-ped-acoes">
        <button type="button" className="principal" disabled={ocupado || texto.trim().length < 8} onClick={() => pedir(texto.trim(), () => setTexto(''))}>Pedir ao Claude</button>
        <button type="button" disabled={ocupado} title="Sem texto: o Claude refaz esta cena do zero com outra solução, decidida pelo que a frase diz (peça e disposição diferentes, sem repetir as vizinhas). Usa Claude. Dá para desfazer nas alterações pendentes." onClick={() => pedir('', null, true)}>Refazer esta cena</button>
        <small>{texto.trim().length}/700</small>
      </div>
      {recentes.map((p) => (
        <div key={p.id} className={`rs-ped-item ${p.estado}`}>
          <p className="rs-ped-texto">{p.refazer ? p.texto : `“${p.texto}”`}</p>
          {(p.estado === 'planejando' || p.estado === 'fazendo') && (
            <>
              <div className="cp-barra" role="progressbar" aria-label={ROTULO_DO_PEDIDO[p.estado]}><i /></div>
              <small>{p.etapa ?? ROTULO_DO_PEDIDO[p.estado]} · {segundos(p.quando)} s</small>
            </>
          )}
          {p.estado === 'na-fila' && (
            <div className="rs-ped-acoes">
              <small>Na fila: começa sozinho quando o trabalho anterior deste vídeo terminar.</small>
              <button type="button" disabled={ocupado} onClick={() => descartar(p.id)}>Tirar da fila</button>
            </div>
          )}
          {p.estado === 'aguardando' && (
            <div className="rs-ped-plano">
              <b>Plano do Claude: peça nova “{p.plano.nome}”</b>
              <p>{p.plano.resumo}</p>
              <p className="rs-ped-como">{p.plano.como}</p>
              <div className="rs-ped-acoes">
                <button type="button" className="principal" disabled={ocupado} title="Genérica, com todos os campos editáveis. Entra na biblioteca do canal quando o vídeo for publicado." onClick={() => aprovar(p.id, 'reutilizavel')}>Gerar uma peça a partir disso</button>
                <button type="button" className="principal" disabled={ocupado} title="Feita só para esta cena, com os detalhes dela. Não entra na biblioteca do canal." onClick={() => aprovar(p.id, 'cena')}>Gerar exclusivamente para esta cena</button>
                <button type="button" disabled={ocupado} onClick={() => descartar(p.id)}>Descartar</button>
                <small>Usa Claude de novo (alguns minutos). Passe o mouse nos botões para ver a diferença. Se falhar, a cena fica como está.</small>
              </div>
            </div>
          )}
          {p.estado === 'feito' && <p className="rs-ped-ok">✓ {p.plano?.abordagem === 'peca-nova' ? `Peça “${p.plano.nome}” criada e posta na cena.` : p.refazer ? 'Cena refeita.' : 'Cena ajustada.'} {p.plano?.resumo} <small>Falta renderizar; dá para desfazer nas alterações pendentes.</small></p>}
          {p.estado === 'erro' && <p className="ruim">{p.erro}</p>}
          {p.estado === 'feito' && p.video && (
            <div className="rs-ped-acoes">
              <small>Vídeo da internet: <a href={p.video.fonte} target="_blank" rel="noreferrer">{p.video.nome}</a>{p.video.estado === 'a confirmar' ? ' · confirme' : ` · ${p.video.estado}`}</small>
              {p.video.estado === 'a confirmar' && decidirVideo && (
                <>
                  <button type="button" className="principal" disabled={ocupado} onClick={() => decidirVideo(p.id, true)}>Confirmar vídeo</button>
                  <button type="button" disabled={ocupado} title="Devolve a cena como estava e apaga o vídeo baixado." onClick={() => decidirVideo(p.id, false)}>Descartar</button>
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Campo de modelo 3D: a lista do canal no lugar do caminho do arquivo (modelos/<chave>-<conteúdo>.glb).
function EscolherModelo({ modelos, valor, vazio, aoMudar, ocupado }) {
  const atual = modelos.find((m) => m.arquivo === valor || new RegExp(`^modelos/${m.chave}-[0-9a-f]{8}\\.glb$`).test(valor))
  return (
    <select value={atual?.arquivo ?? ''} disabled={ocupado} onChange={(e) => aoMudar(e.target.value)}>
      {vazio ? <option value="">Nenhum</option> : !atual && <option value="" disabled>Escolha um modelo</option>}
      {[...new Set(modelos.map((m) => m.tipo))].map((tipo) => (
        <optgroup key={tipo} label={tipo}>{modelos.filter((m) => m.tipo === tipo).map((m) => <option key={m.arquivo} value={m.arquivo}>{m.nome}</option>)}</optgroup>
      ))}
    </select>
  )
}

export function EditorDeCena({ modelos = [], camposDeModelo = [], artes = [], pedidos = [], previa, pedir, aprovarPedido, descartarPedido, decidirVideo, soDiretor = [], rotulos = {}, ajuda = {}, palavras = [], canal, cena, salvar, converter, ocupado }) {
  const [convertendo, setConvertendo] = useState(null)
  const [nomeSem, setNomeSem] = useState(cena.props.nome ?? '')
  const [rascunho, setRascunho] = useState({})
  const [inicio, setInicio] = useState(cena.inicio)
  const [fim, setFim] = useState(cena.fim)
  const [erroJson, setErroJson] = useState('')
  const valor = (k) => (k in rascunho ? rascunho[k] : cena.props[k])
  // Edição manual (janela à parte): o enquadramento da arte e os recursos manuais que vierem. Só há enquadramento quando a peça lê zoom/foco e tem uma imagem.
  const [manual, setManual] = useState(false)
  const [vendo, setVendo] = useState(false)
  const [camera, setCamera] = useState(null) // ajuste de câmera 3D ainda não salvo (null = como está gravado)
  const cameraMudou = camera !== null && ['giro', 'altura', 'zoom', 'x', 'y'].some((k) => (camera[k] ?? (k === 'zoom' ? 1 : 0)) !== (cena.camera3d?.[k] ?? (k === 'zoom' ? 1 : 0)))
  const arte = Object.values(cena.props).map((x) => typeof x === 'string' && MIDIA.exec(x)).find((m) => m && m[1] === 'img')
  const temEnquadre = !!arte && ('zoomDe' in cena.props || 'focoX' in cena.props)
  // Peça com várias artes: uma entrada por imagem presente, com a moldura e os nomes de campo dela.
  const numero = (d) => (typeof d === 'number' ? d : typeof cena.props[d?.campo] === 'number' ? cena.props[d.campo] : d?.padrao)
  const largura = (d) => {
    if (!d?.total) return numero(d)
    if (!Object.entries(d.quando ?? {}).every(([k, v]) => cena.props[k] === v)) return d.total
    const fatia = typeof cena.props[d.fatia] === 'number' ? cena.props[d.fatia] : d.padrao
    return d.total * (d.resto ? 1 - fatia : fatia)
  }
  const varias = artes.map((a) => {
    const m = typeof cena.props[a.campo] === 'string' && MIDIA.exec(cena.props[a.campo])
    return m && m[1] === 'img' ? { rotulo: a.rotulo, item: m[2], nomes: a.nomes, aspecto: largura(a.largura) / numero(a.altura) || undefined } : null
  }).filter(Boolean)
  const nomesDeArte = artes.flatMap((a) => Object.values(a.nomes))
  const aspectoDaMoldura = typeof cena.props.largura === 'number' && typeof cena.props.altura === 'number' && cena.props.largura > 2 && cena.props.altura > 2 ? cena.props.largura / cena.props.altura : undefined
  const mudou = cameraMudou || Object.keys(rascunho).length > 0 || Number(inicio) !== cena.inicio || Number(fim) !== cena.fim
  const aoSalvar = () => {
    const props = {}
    const midia = {}
    const novosModelos = {}
    for (const [k, v] of Object.entries(rascunho)) {
      if (v && typeof v === 'object' && 'item' in v) { midia[k] = v.item; continue }
      if (camposDeModelo.includes(k)) { novosModelos[k] = v; continue }
      const orig = cena.props[k]
      try {
        if (Array.isArray(orig)) props[k] = orig.every((x) => typeof x === 'string') ? String(v).split('\n').filter((l) => l.trim() !== '') : JSON.parse(v)
        else if (typeof orig === 'object' && orig !== null) props[k] = JSON.parse(v)
        else if (typeof orig === 'number') props[k] = Number(v)
        else props[k] = v
      } catch { setErroJson(`O campo "${k}" não é um JSON válido.`); return }
    }
    setErroJson('')
    salvar({ props, midia, ...(Object.keys(novosModelos).length && { modelos: novosModelos }), ...(cameraMudou && { camera3d: camera }), inicio: Number(inicio), fim: Number(fim) }, () => { setRascunho({}); setCamera(null) })
  }
  // A cena como ficaria se salvasse agora: os campos digitados por cima dos gravados (mídia e modelo trocados só depois de salvar).
  const cenaDaPrevia = () => {
    const props = { ...cena.props }
    for (const [k, v] of Object.entries(rascunho)) {
      const orig = cena.props[k]
      if ((v && typeof v === 'object') || camposDeModelo.includes(k)) continue
      try { props[k] = typeof orig === 'number' ? Number(v) : typeof orig === 'object' && orig !== null ? (Array.isArray(orig) && orig.every((x) => typeof x === 'string') ? String(v).split('\n').filter((l) => l.trim()) : JSON.parse(v)) : v } catch { /* JSON pela metade: fica o gravado */ }
    }
    return { ...cena, props, ...(camera && { camera3d: camera }), inicio: Number(inicio), fim: Number(fim) }
  }
  return (
    <div className="rs-ed">
      {previa && (
        <>
          <button type="button" className="rs-ed-manual pv-abrir" aria-expanded={vendo} onClick={() => setVendo(!vendo)}>{vendo ? 'Fechar a prévia' : 'Ver prévia ao vivo'}</button>
          {vendo && <PreviaDaCena canal={canal} {...previa} cena={cenaDaPrevia()} rotulos={rotulos} aoMoverCamera={setCamera} salvar={mudou && !ocupado ? aoSalvar : null} aoMudar={(p) => setRascunho((r) => ({ ...r, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) }))} />}
        </>
      )}
      <div className="rs-ed-tempos">
        <small className="rs-ed-ancora">⚓ Os tempos ficam presos às palavras do roteiro: com a sua voz, eles acompanham a fala.</small>
        {palavras.length ? (
          <>
            <label>Começa em <Gatilho palavras={palavras} t={Number(inicio)} de={cena.inicio} ate={cena.fim} ocupado={ocupado} aoMudar={(s) => setInicio(s)} /></label>
            <label>Termina em <Gatilho palavras={palavras} modo="fim" t={Number(fim)} de={cena.inicio} ate={cena.fim} ocupado={ocupado} aoMudar={(s) => setFim(s)} /></label>
          </>
        ) : (
          <>
            <label>Início (s)<input type="number" step="0.01" min="0" value={inicio} onChange={(e) => setInicio(e.target.value)} /></label>
            <label>Fim (s)<input type="number" step="0.01" min="0" value={fim} onChange={(e) => setFim(e.target.value)} /></label>
          </>
        )}
        <button type="button" className="rs-ed-manual" disabled={ocupado} title="Ajustes feitos à mão, sem Claude: enquadramento da arte e o que vier depois." onClick={() => setManual(true)}>Abrir edição manual</button>
      </div>
      {Object.entries(cena.props).filter(([k, orig]) => !soDiretor.includes(k) && !CAMPOS_MANUAIS.includes(k) && !nomesDeArte.includes(k) && !(typeof orig === 'string' && MIDIA.test(orig))).map(([k, orig]) => {
        const v = valor(k)
        return (
          <Fragment key={k}>
          <label className="rs-ed-campo">
            <span title={ajuda[k] ?? rotulos[k]?.match(/\(([^)]+)\)/)?.[1]}>{rotulos[k] ? rotulos[k].replace(/\s*\([^)]*\)/g, '').trim() : palavras.length && (ehTempoNum(k, orig) || ehTempoLista(k, orig)) ? rotuloGatilho(k) : k}</span>
            {camposDeModelo.includes(k) ? (
              <EscolherModelo modelos={modelos} valor={v} vazio={orig === ''} ocupado={ocupado} aoMudar={(m) => setRascunho({ ...rascunho, [k]: m })} />
            ) : palavras.length && ehTempoNum(k, orig) ? (
              <Gatilho palavras={palavras} t={cena.inicio + Number(v)} de={cena.inicio} ate={cena.fim} ocupado={ocupado} aoMudar={(s) => setRascunho({ ...rascunho, [k]: String(Math.max(0, Math.round((s - cena.inicio) * 100) / 100)) })} />
            ) : palavras.length && ehTempoLista(k, orig) ? (
              <GatilhosLista palavras={palavras} cena={cena} valor={v} ocupado={ocupado} aoMudar={(s) => setRascunho({ ...rascunho, [k]: s })} />
            ) : typeof orig === 'boolean' ? (
              <input type="checkbox" checked={!!v} onChange={(e) => setRascunho({ ...rascunho, [k]: e.target.checked })} />
            ) : typeof orig === 'number' ? (
              <input type="number" step="any" value={v} onChange={(e) => setRascunho({ ...rascunho, [k]: e.target.value })} />
            ) : typeof orig === 'string' && orig.length <= 40 && !orig.includes('\n') ? (
              <input type="text" value={v} onChange={(e) => setRascunho({ ...rascunho, [k]: e.target.value })} />
            ) : (
              <textarea rows={Math.min(8, Math.max(2, textoDe(v).split('\n').length))} value={k in rascunho ? rascunho[k] : textoDe(orig)} onChange={(e) => setRascunho({ ...rascunho, [k]: e.target.value })} />
            )}
          </label>
          </Fragment>
        )
      })}
      <div className="rs-ed-tipo">
        <span>Mudar o tipo da cena (o layout atual é trocado por algo simples):</span>
        <button type="button" disabled={ocupado} onClick={() => setConvertendo('imagem')}>Só uma imagem…</button>
        <button type="button" disabled={ocupado} onClick={() => setConvertendo('video')}>Só um vídeo…</button>
        <input type="text" placeholder="nome no marcador (opcional)" value={nomeSem} onChange={(e) => setNomeSem(e.target.value)} />
        <button type="button" disabled={ocupado} onClick={() => converter({ para: 'sem-imagem', nome: nomeSem })}>Só o marcador [sem imagem]</button>
      </div>
      {pedir && <PedidoAoClaude pedidos={pedidos} pedir={pedir} aprovar={aprovarPedido} descartar={descartarPedido} decidirVideo={decidirVideo} ocupado={ocupado} />}
      {convertendo && <Escolher canal={canal} nome="" tipo={convertendo} atual={null} fechar={() => setConvertendo(null)} escolheu={(item) => { setConvertendo(null); converter({ para: convertendo, item }) }} />}
      {manual && <EdicaoManual canal={canal} cena={cena} palavras={palavras} arte={temEnquadre ? arte : null} aspecto={aspectoDaMoldura} artes={varias} videos={Object.entries(cena.props).flatMap(([campo, x]) => { const m = typeof x === 'string' && MIDIA.exec(x); return m && m[1] === 'vid' ? [{ campo, arquivo: x, item: m[2], rotulo: rotulos?.[campo] ?? 'Vídeo da cena' }] : [] })} salvar={salvar} fechar={() => setManual(false)} ocupado={ocupado} />}
      {erroJson && <p className="ruim">{erroJson}</p>}
      <div className="rs-ed-acoes">
        <button className="principal" disabled={!mudou || ocupado} onClick={aoSalvar}>Salvar cena</button>
        {mudou && <button disabled={ocupado} onClick={() => { setRascunho({}); setCamera(null); setInicio(cena.inicio); setFim(cena.fim); setErroJson('') }}>Desfazer</button>}
      </div>
    </div>
  )
}

export function EditorDeEntrada({ cap, salvar, ocupado }) {
  const e = cap.entrada
  const [tipo, setTipo] = useState(e?.tipo ?? 'corte')
  const [de, setDe] = useState(e?.de ?? 'direita')
  const [duracao, setDuracao] = useState(e?.duracao ?? 0.7)
  return (
    <div className="rs-ed rs-ed-entrada">
      <b>Entrada do capítulo</b>
      <small>Este capítulo não tem ícone na capa, então entra por esta configuração.</small>
      <div className="rs-ed-tempos">
        <label>Tipo<select value={tipo} onChange={(x) => setTipo(x.target.value)}><option value="corte">Corte seco</option><option value="deslizar">Deslizar</option><option value="fusao">Fusão</option></select></label>
        {tipo === 'deslizar' && <label>De onde<select value={de} onChange={(x) => setDe(x.target.value)}>{['direita', 'esquerda', 'cima', 'baixo'].map((d) => <option key={d}>{d}</option>)}</select></label>}
        {tipo !== 'corte' && <label>Duração (s)<input type="number" step="0.1" min="0.3" max="1" value={duracao} onChange={(x) => setDuracao(x.target.value)} /></label>}
        <button className="principal" disabled={ocupado} onClick={() => salvar(tipo === 'corte' ? null : { tipo, de, duracao: Number(duracao) })}>Salvar entrada</button>
      </div>
    </div>
  )
}

// Rascunho na tela do card: só o resumo (estado, versão, andamento), a identidade e as peças novas.
// O vídeo, as cenas e a direção moram no Storyboard.
export function RascunhoNoCard({ canal, formato, video, rasc, dir, recarregar, mudou, abrirStoryboard }) {
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState('')
  const [aviso, setAviso] = useState(null)
  const temporizador = useRef(null)
  const gerandoAntes = useRef(false)

  const avisar = (texto, extra = {}) => {
    clearTimeout(temporizador.current)
    setAviso({ texto, ...extra })
    temporizador.current = setTimeout(() => setAviso(null), extra.ms ?? 8000)
  }
  useEffect(() => () => clearTimeout(temporizador.current), [])
  useEffect(() => {
    if (!rasc) return
    if (gerandoAntes.current && !rasc.gerando) {
      if (rasc.erro) avisar(rasc.erro, { erro: true, titulo: 'O rascunho falhou', ms: 20000 })
      else if (rasc.pronta) avisar(`${rasc.capitulos.length} ${rasc.capitulos.length === 1 ? 'capítulo' : 'capítulos'}, ${seg(rasc.segundos)}, 1080p a 60 fps`, { titulo: `Rascunho v${rasc.numero} pronto` })
      mudou?.()
    }
    gerandoAntes.current = rasc.gerando
  }, [rasc])

  const fazer = async (texto, acao) => {
    setFalha('')
    setOcupado(true)
    try {
      await acao()
      await recarregar()
      mudou?.()
      avisar(texto)
    } catch (e) {
      setFalha(e.message)
      avisar(e.message, { erro: true, titulo: 'Não deu certo', ms: 10000 })
    } finally {
      setOcupado(false)
    }
  }
  if (!rasc) return null
  const id = rasc.identidade
  // A direção roda antes da montagem: para o Felipe, o vídeo já está sendo feito.
  const gerando = rasc.gerando || !!dir?.gerando
  const nascendo = gerando && !rasc.versao
  return (
    <section className="roteiro cartao-roteiro rs-painel" id="painel-rascunho" aria-label="Rascunho">
      <header className="rs-topo">
        <div>
          <h2>Rascunho{rasc.numero > 0 && <span className="rs-versao" title="Versão do vídeo que você está vendo">v{rasc.numero}</span>}</h2>
          <p>O vídeo montado pelo Diretor em 1080p a 60 fps. Assista, ajuste e aprove no Storyboard.</p>
        </div>
        <span className={`rs-estado ${gerando ? 'roda' : rasc.pronta ? 'ok' : rasc.erro ? 'ruim' : ''}`}>{gerando ? 'Montando…' : rasc.pronta ? (rasc.aprovada ? '✓ Aprovado' : 'Pronto para assistir') : rasc.erro ? 'Falhou' : 'Pendente'}</span>
        <button className="principal" disabled={nascendo} title={nascendo ? 'O vídeo está nascendo: o storyboard abre quando ele ficar pronto' : 'Vídeo, cenas e direção'} onClick={abrirStoryboard}>Abrir storyboard</button>
      </header>
      {gerando && (
        <div className="rs-barra" role="progressbar" aria-label="Montando o rascunho">
          <i style={rasc.gerando && rasc.total ? { width: `${Math.max(8, Math.round((rasc.feitos / rasc.total) * 100))}%`, animation: 'none' } : undefined} />
          <span>{(rasc.gerando ? rasc.mensagem : dir?.mensagem) || 'Montando o rascunho'}</span>
        </div>
      )}
      {(falha || rasc.erro) && !gerando && <p className="ruim">{falha || rasc.erro}</p>}
      <div className="dr-botoes">
        {!gerando && !rasc.pronta && !rasc.capitulos.length && <button className="principal" disabled={ocupado} onClick={() => fazer('O Diretor começou a montar o rascunho', () => gerarRascunho(canal, formato, video))}>Montar rascunho</button>}
        {rasc.erro && !gerando && <button disabled={ocupado} onClick={() => fazer('Continuando de onde parou', () => gerarRascunho(canal, formato, video, { semClaude: rasc.aprovada }))}>Tentar de novo</button>}
      </div>
      {id && (
        <div className="rs-identidade">
          <h3>Identidade deste vídeo · {id.nome}</h3>
          <div className="rs-paleta">{Object.entries(id.paleta).map(([k, v]) => <span key={k} title={`${k} ${v}`} style={{ background: v }}><b>{k}</b></span>)}</div>
          {id.movimento && <p><b>Movimento:</b> {id.movimento}</p>}
          {id.ritmo && <p><b>Ritmo:</b> {id.ritmo}</p>}
          {id.notas && <p><b>Notas:</b> {id.notas}</p>}
          {id.tecnicas?.length > 0 && <p className="rs-tecnicas">{id.tecnicas.map((t) => <em key={t}>{t}</em>)}</p>}
        </div>
      )}
      {rasc.pecasNovas.length > 0 && (
        <div className="rs-novas">
          <h3>Peças novas que podem ser reaproveitadas</h3>
          <p>São moldes candidatos: se o vídeo for publicado com eles, entram na biblioteca do canal. As peças feitas só para uma cena não aparecem aqui.</p>
          <ul>{rasc.pecasNovas.map((p) => <li key={p.id}><b>{p.nome}</b> <code>{p.id}</code> {p.descricao}</li>)}</ul>
        </div>
      )}
      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.titulo ? <><b>{aviso.erro ? '⚠' : '✓'} {aviso.titulo}</b><br />{aviso.texto}</> : `✓ ${aviso.texto}`}</span>
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}
