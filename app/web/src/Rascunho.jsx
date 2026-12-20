import { Fragment, useEffect, useRef, useState } from 'react'
import { gerarRascunho, miniaturaDoItem } from './api.js'
import { Escolher } from './Capa.jsx'

export const seg = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const resumoDosCampos = (props) =>
  Object.entries(props ?? {}).slice(0, 6).map(([k, v]) => `${k}: ${typeof v === 'string' ? v.slice(0, 28) : JSON.stringify(v).slice(0, 28)}`).join(' · ')

export const MIDIA = /^(img|vid)\/([0-9a-f]{12})\.(jpg|mp4)$/
const textoDe = (v) => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join('\n') : typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v))

// Editor de uma cena: campos do tipo certo (texto, número, sim/não, lista, mídia do acervo) e tempos. Grava direto no linha.json, sem o Claude.
const limpa = (p) => String(p).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || String(p)
const ehTempoNum = (k, v) => typeof v === 'number' && /tempo/i.test(k) && !/palavras$/i.test(k)
const ehTempoLista = (k, v) => typeof v === 'string' && /^tempos/i.test(k)
const rotuloGatilho = (k) => k.replace(/Tempo/g, 'Gatilho').replace(/tempo/g, 'gatilho')
const fmt = (t) => `${seg(t)}.${Math.floor((t % 1) * 10)}`

// Palavra gatilho: em vez de segundos, o Felipe escolhe a palavra do roteiro em que algo acontece. modo "fim": termina quando a palavra termina.
function Gatilho({ palavras, t, aoMudar, de, ate, modo = 'inicio', ocupado }) {
  const cima = (x) => (modo === 'fim' ? palavras.reduce((r, w, k) => (w.i < x - 0.01 ? k : r), 0) : palavras.reduce((r, w, k) => (w.i <= x + 0.005 ? k : r), 0))
  const atual = cima(t)
  const lista = []
  palavras.forEach((w, k) => { if (k === atual || (w.i >= de - 0.01 && w.i < ate - 0.01)) lista.push(k) })
  return (
    <span className="rs-gat">
      <select value={atual} disabled={ocupado} onChange={(e) => { const w = palavras[Number(e.target.value)]; aoMudar(Math.round((modo === 'fim' ? w.f : w.i) * 100) / 100) }}>
        {lista.map((k) => <option key={k} value={k}>{limpa(palavras[k].p)} · {fmt(palavras[k].i)}</option>)}
      </select>
      <small>{Number(t).toFixed(2).replace('.', ',')} s</small>
    </span>
  )
}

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

export function EditorDeCena({ palavras = [], canal, cena, salvar, converter, ocupado }) {
  const [convertendo, setConvertendo] = useState(null)
  const [nomeSem, setNomeSem] = useState(cena.props.nome ?? '')
  const [rascunho, setRascunho] = useState({})
  const [inicio, setInicio] = useState(cena.inicio)
  const [fim, setFim] = useState(cena.fim)
  const [escolhendo, setEscolhendo] = useState(null)
  const [erroJson, setErroJson] = useState('')
  const valor = (k) => (k in rascunho ? rascunho[k] : cena.props[k])
  const mudou = Object.keys(rascunho).length > 0 || Number(inicio) !== cena.inicio || Number(fim) !== cena.fim
  const aoSalvar = () => {
    const props = {}
    const midia = {}
    for (const [k, v] of Object.entries(rascunho)) {
      if (v && typeof v === 'object' && 'item' in v) { midia[k] = v.item; continue }
      const orig = cena.props[k]
      try {
        if (Array.isArray(orig)) props[k] = orig.every((x) => typeof x === 'string') ? String(v).split('\n').filter((l) => l.trim() !== '') : JSON.parse(v)
        else if (typeof orig === 'object' && orig !== null) props[k] = JSON.parse(v)
        else if (typeof orig === 'number') props[k] = Number(v)
        else props[k] = v
      } catch { setErroJson(`O campo "${k}" não é um JSON válido.`); return }
    }
    setErroJson('')
    salvar({ props, midia, inicio: Number(inicio), fim: Number(fim) }, () => setRascunho({}))
  }
  return (
    <div className="rs-ed">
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
      </div>
      {Object.entries(cena.props).map(([k, orig]) => {
        const m = typeof orig === 'string' && MIDIA.exec(orig)
        const v = valor(k)
        return (
          <Fragment key={k}>
          <label className="rs-ed-campo">
            <span>{palavras.length && (ehTempoNum(k, orig) || ehTempoLista(k, orig)) ? rotuloGatilho(k) : k}</span>
            {palavras.length && ehTempoNum(k, orig) ? (
              <Gatilho palavras={palavras} t={cena.inicio + Number(v)} de={cena.inicio} ate={cena.fim} ocupado={ocupado} aoMudar={(s) => setRascunho({ ...rascunho, [k]: String(Math.max(0, Math.round((s - cena.inicio) * 100) / 100)) })} />
            ) : palavras.length && ehTempoLista(k, orig) ? (
              <GatilhosLista palavras={palavras} cena={cena} valor={v} ocupado={ocupado} aoMudar={(s) => setRascunho({ ...rascunho, [k]: s })} />
            ) : m ? (
              <span className="rs-ed-midia">
                <img src={miniaturaDoItem(canal, (v && v.item) || m[2])} alt="" />
                <button type="button" disabled={ocupado} onClick={() => setEscolhendo(k)}>Trocar {m[1] === 'img' ? 'a imagem' : 'o vídeo'} da peça</button>
              </span>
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
          {escolhendo === k && (
            <Escolher canal={canal} nome="" tipo={m && m[1] === 'vid' ? 'video' : 'imagem'} atual={null} fechar={() => setEscolhendo(null)} escolheu={(item) => { setEscolhendo(null); setRascunho({ ...rascunho, [k]: { item } }) }} />
          )}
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
      {convertendo && <Escolher canal={canal} nome="" tipo={convertendo} atual={null} fechar={() => setConvertendo(null)} escolheu={(item) => { setConvertendo(null); converter({ para: convertendo, item }) }} />}
      {erroJson && <p className="ruim">{erroJson}</p>}
      <div className="rs-ed-acoes">
        <button className="principal" disabled={!mudou || ocupado} onClick={aoSalvar}>Salvar cena</button>
        {mudou && <button disabled={ocupado} onClick={() => { setRascunho({}); setInicio(cena.inicio); setFim(cena.fim); setErroJson('') }}>Desfazer</button>}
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
export function RascunhoNoCard({ canal, formato, video, rasc, recarregar, mudou, abrirStoryboard }) {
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
  return (
    <section className="roteiro cartao-roteiro rs-painel" id="painel-rascunho" aria-label="Rascunho">
      <header className="rs-topo">
        <div>
          <h2>Rascunho{rasc.numero > 0 && <span className="rs-versao" title="Versão do vídeo que você está vendo">v{rasc.numero}</span>}</h2>
          <p>O vídeo montado pelo Diretor em 1080p a 60 fps. Assista, ajuste e aprove no Storyboard.</p>
        </div>
        <span className={`rs-estado ${rasc.gerando ? 'roda' : rasc.pronta ? 'ok' : rasc.erro ? 'ruim' : ''}`}>{rasc.gerando ? 'Montando…' : rasc.pronta ? (rasc.aprovada ? '✓ Aprovado' : 'Pronto para assistir') : rasc.erro ? 'Falhou' : 'Pendente'}</span>
        <button className="principal" onClick={abrirStoryboard}>Abrir storyboard</button>
      </header>
      {rasc.gerando && (
        <div className="rs-barra" role="progressbar" aria-label="Montando o rascunho">
          <i style={rasc.total ? { width: `${Math.max(8, Math.round((rasc.feitos / rasc.total) * 100))}%`, animation: 'none' } : undefined} />
          <span>{rasc.mensagem || 'Montando o rascunho'}</span>
        </div>
      )}
      {(falha || rasc.erro) && !rasc.gerando && <p className="ruim">{falha || rasc.erro}</p>}
      <div className="dr-botoes">
        {!rasc.gerando && !rasc.pronta && !rasc.capitulos.length && <button className="principal" disabled={ocupado} onClick={() => fazer('O Diretor começou a montar o rascunho', () => gerarRascunho(canal, formato, video))}>Montar rascunho</button>}
        {rasc.erro && !rasc.gerando && <button disabled={ocupado} onClick={() => fazer('Continuando de onde parou', () => gerarRascunho(canal, formato, video))}>Tentar de novo</button>}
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
          <h3>Peças novas criadas neste vídeo</h3>
          <p>Elas ficam como candidatas: se o vídeo for publicado com elas, entram na biblioteca do canal.</p>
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
