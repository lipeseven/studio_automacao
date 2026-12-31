import { useEffect, useRef, useState } from 'react'
import { arquivoDoItem, buscarSons, confirmarSom, descartarSom, informarLicenca, trazerSom, urlDoSom, verLicenca } from './api.js'
import { Icone } from './Icone.jsx'

// Sons do vídeo: efeitos por cena, música do capítulo, busca (acervo e Freesound), confirmar e descartar. Nada aqui usa o Claude.
const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const tamanho = (s) => (s == null ? '' : s < 10 ? `${s.toFixed(1)} s` : relogio(s))
const VOLUME = { efeito: { padrao: -9, min: -30, max: 0 }, musica: { padrao: -20, min: -40, max: -6 } }
const LONGO = 6
// Gravação longa entra só com o pedaço em volta do ponto forte (a mesma conta de recorteInicial, em nucleo/edicao/sons.mjs).
const recorteInicial = (s) => {
  if (s.duracao <= LONGO) return {}
  const de = Math.max(0, Math.round((s.ataque - 0.5) * 100) / 100)
  return { de, dura: Math.round(Math.min(4, s.duracao - de) * 100) / 100 }
}

// Um som por vez: tocar outro para o anterior.
let tocando = null
export function OuvirSom({ src, de = 0, dura = null, nome }) {
  const [estado, setEstado] = useState('')
  const audio = useRef(null)
  const parar = () => { audio.current?.pause(); audio.current = null; if (tocando === parar) tocando = null; setEstado('') }
  const pararRef = useRef(parar)
  pararRef.current = parar
  useEffect(() => () => pararRef.current(), [])
  const tocar = () => {
    if (audio.current) return parar()
    tocando?.()
    const a = new Audio(src)
    audio.current = a
    tocando = parar
    setEstado('abrindo')
    a.onloadedmetadata = () => { if (de) a.currentTime = de }
    a.onplaying = () => setEstado('tocando')
    a.onended = () => { if (dura && (voltas + 1) * a.duration < de + dura) { voltas += 1; a.currentTime = 0; a.play().catch(parar) } else parar() }
    let voltas = 0 // o efeito dura mais que a gravação: ela repete, como no vídeo
    a.ontimeupdate = () => dura && voltas * a.duration + a.currentTime >= de + dura && parar()
    a.onerror = () => { parar(); setEstado('erro') }
    a.play().catch(() => { if (audio.current === a) { parar(); setEstado('erro') } })
  }
  return (
    <button type="button" className={`sn-ouvir ${estado}`} onClick={tocar} aria-label={`${estado === 'tocando' ? 'Parar' : 'Ouvir'} ${nome}`} title={estado === 'erro' ? 'Não consegui abrir este som' : estado === 'tocando' ? 'Parar' : 'Ouvir'}>
      <Icone nome={estado === 'tocando' || estado === 'abrindo' ? 'parar' : estado === 'erro' ? 'voce' : 'tocar'} tamanho={14} />
    </button>
  )
}

function Volume({ valor, tipo, ocupado, mudar }) {
  const { min, max } = VOLUME[tipo]
  const [v, setV] = useState(valor)
  useEffect(() => setV(valor), [valor])
  const gravar = () => v !== valor && mudar(v)
  return (
    <label className="sn-volume" title="Volume contra a voz: 0 dB é a altura da voz">
      <span>Volume</span>
      <input type="range" min={Math.min(min, valor)} max={Math.max(max, valor)} step="1" value={v} disabled={ocupado} onChange={(e) => setV(Number(e.target.value))} onPointerUp={gravar} onKeyUp={gravar} onBlur={gravar} />
      <output>{v} dB</output>
    </label>
  )
}

// Por quanto tempo o efeito toca, do começo dele. No máximo, o som inteiro (em gravação longa o pedaço fica declarado).
function Duracao({ valor, total, ocupado, mudar }) {
  const max = Math.max(0.2, Math.floor(total * 10) / 10)
  const atual = Math.round(Math.min(max, valor ?? Math.min(LONGO, max)) * 10) / 10
  const [v, setV] = useState(atual)
  useEffect(() => setV(atual), [atual])
  const gravar = () => v !== atual && mudar(v >= max && total <= LONGO ? null : v)
  return (
    <label className="sn-volume" title="Onde o som para: arraste para a esquerda para cortar o final">
      <span>Duração</span>
      <input type="range" min="0.2" max={max} step="0.1" value={v} disabled={ocupado} onChange={(e) => setV(Number(e.target.value))} onPointerUp={gravar} onKeyUp={gravar} onBlur={gravar} />
      <output>{v.toFixed(1)} s</output>
    </label>
  )
}

// Barra animada com o tempo decorrido, para o que não dá para medir.
function Andando({ texto }) {
  const [desde] = useState(Date.now)
  const [agora, setAgora] = useState(Date.now)
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t) }, [])
  return <div className="rs-barra" role="progressbar" aria-label={texto}><i /><span>{texto} · {relogio(Math.max(0, (agora - desde) / 1000))}</span></div>
}

// Licença de um áudio do acervo: sem ela, ele não pode ir para o vídeo.
export function FormLicenca({ canal, item, pronto }) {
  const [tipo, setTipo] = useState('')
  const [d, setD] = useState({ autor: '', link: '', versao: '4.0' })
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const gravar = async (dados) => {
    setOcupado(true)
    setErro('')
    try { pronto(await informarLicenca(canal, item, dados)) } catch (e) { setErro(e.message) } finally { setOcupado(false) }
  }
  return (
    <div className="sn-licenca">
      <div className="sn-licenca-tipos">
        <button type="button" disabled={ocupado} onClick={() => gravar({ tipo: 'propria' })}>A gravação é minha</button>
        <button type="button" className={tipo === 'cc0' ? 'ativa' : ''} disabled={ocupado} onClick={() => setTipo('cc0')}>CC0</button>
        <button type="button" className={tipo === 'cc-by' ? 'ativa' : ''} disabled={ocupado} onClick={() => setTipo('cc-by')}>CC BY</button>
        <small>Outras licenças (NC, ND, SA) não podem ser usadas.</small>
      </div>
      {tipo && (
        <form onSubmit={(e) => { e.preventDefault(); gravar({ tipo, ...d }) }}>
          <input aria-label="Autor" placeholder={`Autor${tipo === 'cc0' ? ' (opcional)' : ''}`} value={d.autor} maxLength={80} required={tipo === 'cc-by'} onChange={(e) => setD({ ...d, autor: e.target.value })} />
          <input aria-label="Link da página do som" type="url" placeholder={`Link da página do som${tipo === 'cc0' ? ' (opcional)' : ''}`} value={d.link} required={tipo === 'cc-by'} onChange={(e) => setD({ ...d, link: e.target.value })} />
          {tipo === 'cc-by' && <select aria-label="Versão da licença" value={d.versao} onChange={(e) => setD({ ...d, versao: e.target.value })}>{['4.0', '3.0', '2.5', '2.0'].map((v) => <option key={v}>{v}</option>)}</select>}
          <button className="principal" disabled={ocupado}>Salvar licença</button>
        </form>
      )}
      {ocupado && <Andando texto="Salvando a licença" />}
      {erro && <p className="ruim" role="alert">{erro}</p>}
    </div>
  )
}

// Na tela Acervo: o que se sabe da licença do áudio e, se nada, o formulário.
export function LicencaNoAcervo({ canal, item }) {
  const [l, setL] = useState(null)
  const [salvou, setSalvou] = useState(false)
  const [erro, setErro] = useState('')
  useEffect(() => { let vivo = true; verLicenca(canal, item).then((r) => vivo && setL(r), (e) => vivo && setErro(e.message)); return () => { vivo = false } }, [canal, item])
  if (erro) return <p className="ruim">{erro}</p>
  if (!l) return null
  return (
    <div className="sn-acervo">
      <div className="acervo-rotulo">Licença do som</div>
      {l.tipo ? <p className="apagado">{l.licenca}{l.autor && ` · ${l.autor}`}{l.link && <> · <a href={l.link} target="_blank" rel="noreferrer">página</a></>}{l.catalogo && ` · no catálogo de sons (${l.catalogo})`}</p>
        : <p className="sn-falta">Sem licença conhecida: este áudio não pode ir para um vídeo até você dizer de onde ele é.</p>}
      {salvou && <p className="rs-ed-ok" role="status">✓ Licença salva. O som já pode ser usado.</p>}
      {!l.tipo && <FormLicenca canal={canal} item={item} pronto={(r) => { setL(r); setSalvou(true) }} />}
    </div>
  )
}

const Credito = ({ s }) => <small>{tamanho(s.duracao)}{s.licenca && ` · ${s.licenca}`}{s.autor && ` · ${s.autor}`}{s.link && <> · <a href={s.link} target="_blank" rel="noreferrer">página</a></>}</small>

// Caixa de escolher um som, na largura toda: o que já existe aparece na hora; o Freesound, só a pedido.
export function ProcurarSom({ canal, formato, tipo, titulo, fechar, escolheu }) {
  const [texto, setTexto] = useState('')
  const [r, setR] = useState(null)
  const [fs, setFs] = useState(null) // { buscando } ou { achados, aviso, texto }
  const [trazendo, setTrazendo] = useState(null)
  const [licenciar, setLicenciar] = useState(null)
  const [erro, setErro] = useState('')
  const [volta, setVolta] = useState(0)
  useEffect(() => {
    let vivo = true
    const ler = () => buscarSons(canal, formato, { texto, tipo }).then((x) => vivo && setR(x), (e) => vivo && setErro(e.message))
    const t = setTimeout(ler, 250)
    const de4em4 = setInterval(() => !document.hidden && ler(), 4000) // arquivo posto na pasta aparece com a caixa aberta
    return () => { vivo = false; clearTimeout(t); clearInterval(de4em4) }
  }, [canal, formato, tipo, texto, volta])
  const noFreesound = async () => {
    setFs({ buscando: true })
    try {
      const x = await buscarSons(canal, formato, { texto, tipo, internet: true })
      setFs({ achados: x.internet, aviso: x.aviso, texto })
    } catch (e) { setFs({ achados: [], aviso: e.message, texto }) }
  }
  const usar = async (chave, nome, escolha) => {
    setErro('')
    setTrazendo({ chave, nome })
    try { await escolheu(await trazerSom(canal, formato, { ...escolha, tipo, uso: '' })) } catch (e) { setErro(e.message) } finally { setTrazendo(null) }
  }
  const linha = (chave, s, src, acao) => (
    <li key={chave} className="sn-achado">
      {src && <OuvirSom src={src} nome={s.nome} />}
      <div><b>{s.uso && s.uso !== s.nome ? `${s.uso} · ` : ''}{s.nome || s.id}</b><Credito s={s} /></div>
      {s.aConfirmar && <em className="sb-selo sb-meio">A confirmar</em>}
      {acao}
    </li>
  )
  const parado = !!trazendo
  return (
    <div className="sn-procurar cp-escolher" role="group" aria-label={titulo}>
      <b>{titulo}</b>
      <form className="cp-escolher-topo" onSubmit={(e) => { e.preventDefault(); if (r?.podeInternet && texto.trim().length > 1) noFreesound() }}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={tipo === 'musica' ? 'Procurar música (em inglês acha mais: dark tension drone)' : 'Procurar som (em inglês acha mais: metal impact, whoosh)'} autoFocus />
        <button disabled={parado || fs?.buscando || !r?.podeInternet || texto.trim().length < 2} title={r && !r.podeInternet ? 'Falta a FREESOUND_API_KEY no .env, ou a busca está desligada no canal.toml' : 'Só CC0 e CC BY, sem áudio feito por IA'}>Procurar no Freesound</button>
        <button type="button" onClick={fechar}>Fechar</button>
      </form>
      {trazendo && <Andando texto={`Trazendo “${trazendo.nome}”`} />}
      {erro && <p className="ruim" role="alert">{erro}</p>}
      {!r && !erro && <Andando texto="Lendo os sons do acervo" />}
      {r && (
        <>
          <p className="sb-secao">No acervo <small>{r.catalogo.length + r.acervo.length ? 'já baixados' : 'nada para essa busca'}</small></p>
          <ul>
            {r.catalogo.map((s) => linha(s.id, s, urlDoSom(canal, formato, s.id), <button type="button" disabled={parado} onClick={() => escolheu(s)}>Usar</button>))}
            {r.acervo.map((s) => linha(s.item, s, arquivoDoItem(canal, s.item), s.semLicenca
              ? <button type="button" disabled={parado} aria-expanded={licenciar === s.item} onClick={() => setLicenciar(licenciar === s.item ? null : s.item)}>Sem licença: informar</button>
              : <button type="button" disabled={parado} onClick={() => usar(s.item, s.nome, { item: s.item })}>Usar</button>))}
          </ul>
          {licenciar && <FormLicenca key={licenciar} canal={canal} item={licenciar} pronto={() => { setLicenciar(null); setVolta(volta + 1) }} />}
          {!r.podeInternet && <p className="dr-aviso">A busca no Freesound não pode rodar: falta a FREESOUND_API_KEY no .env, ou ela está desligada no canal.toml.</p>}
        </>
      )}
      {fs?.buscando && <Andando texto="Procurando no Freesound" />}
      {fs?.achados && (
        <>
          <p className="sb-secao">No Freesound <small>{fs.aviso || (fs.achados.length ? `${fs.achados.length} para “${fs.texto}”; baixa só o que você usar` : `nada com licença livre para “${fs.texto}”`)}</small></p>
          <ul>{fs.achados.map((s) => linha(s.freesound, s, s.previa, <button type="button" disabled={parado} onClick={() => usar(s.freesound, s.nome, { freesound: s.freesound })}>Baixar e usar</button>))}</ul>
        </>
      )}
    </div>
  )
}

// Confirmar ou descartar um som que veio da internet, no próprio lugar.
function Decidir({ canal, formato, video, s, fazer, ocupado }) {
  const [certeza, setCerteza] = useState(false)
  return (
    <span className="sn-decidir">
      <em className="sb-selo sb-meio">A confirmar</em>
      <button type="button" className="sb-confirmar" disabled={ocupado} title="O som serve: entra no acervo de vez" onClick={() => fazer(`Som “${s.nome}” confirmado`, () => confirmarSom(canal, formato, video, s.id))}>✓ Confirmar</button>
      <button type="button" className="sb-descartar" disabled={ocupado} title="Não serve: apaga o som e tira de todos os vídeos deste formato" onBlur={() => setCerteza(false)} onClick={() => (certeza ? fazer(`Som “${s.nome}” descartado e apagado`, () => descartarSom(canal, formato, s.id)) : setCerteza(true))}>{certeza ? 'Clique de novo para apagar' : '✕ Descartar'}</button>
    </span>
  )
}

function LinhaDeSom({ duraNaTela, canal, formato, video, tipo, item, s, ocupado, fazer, mudar, tirar, trocar, trocando, children }) {
  const nome = s ? s.uso || s.nome || s.id : item.som
  return (
    <li className={`sn-linha${s && !s.motivo ? '' : ' sn-quebrado'}`}>
      {s && !s.motivo ? <OuvirSom src={urlDoSom(canal, formato, s.id)} de={item.de && tipo === 'efeito' ? item.de : item.pula ?? 0} dura={tipo === 'efeito' ? duraNaTela ?? item.dura ?? Math.min(LONGO, s.duracao) : null} nome={nome} /> : <span className="sn-ouvir" aria-hidden="true">–</span>}
      <div className="sn-nome"><b>{nome}</b>{s ? <Credito s={s} /> : null}{item.efeito && <small className="sn-preso">Acompanha o efeito na tela{duraNaTela ? ` · ${tamanho(duraNaTela)}` : ''}</small>}{(!s || s.motivo) && <small className="ruim">Não toca: {s?.motivo || 'o som não está mais no catálogo'}</small>}</div>
      {children}
      <Volume tipo={tipo} valor={item.nivel ?? VOLUME[tipo].padrao} ocupado={ocupado} mudar={(nivel) => mudar({ ...item, nivel }, `Volume em ${nivel} dB. Falta renderizar.`)} />
      <span className="sn-acoes">
        <button type="button" disabled={ocupado} aria-expanded={trocando} onClick={trocar}>Trocar</button>
        <button type="button" disabled={ocupado} onClick={tirar}>Tirar</button>
      </span>
      {s?.aConfirmar && <Decidir canal={canal} formato={formato} video={video} s={s} fazer={fazer} ocupado={ocupado} />}
    </li>
  )
}

const copia = (som) => ({ versao: 1, efeitos: som?.efeitos ?? [], musica: som?.musica ?? [] })
const trocarEm = (lista, i, novo) => (novo ? lista.map((x, j) => (j === i ? novo : x)) : lista.filter((_, j) => j !== i))

// Instantes em que um efeito pode cair: começo, fim e cada tempo da cena, com a palavra falada ali.
function momentosDa(cena, rotulos, palavras) {
  const fala = (t) => { const w = palavras?.findLast?.((x) => x.i <= t + 0.05); return w ? ` · “${w.p.replace(/[.,;:!?]+$/, '')}”` : '' }
  const nome = (k) => (rotulos?.[k] ?? (k.replace(/^tempos?/i, '').replace(/([a-z])([A-Z0-9])/g, '$1 $2') || k)).replace(/\s*\([^)]*\)/g, '').trim()
  const lista = [['inicio', `Começo da cena${fala(cena.inicio)}`]]
  for (const [k, v] of Object.entries(cena.props ?? {})) {
    if (!/tempo/i.test(k) || /palavras$/i.test(k)) continue
    if (typeof v === 'number') lista.push([k, `${nome(k)}${fala(cena.inicio + v)}`])
    else if (typeof v === 'string' && /^tempos/i.test(k)) v.split(/\s+/).filter(Boolean).forEach((x, i) => Number.isFinite(Number(x)) && lista.push([`${k}.${i}`, `${nome(k)} ${i + 1}${fala(cena.inicio + Number(x))}`]))
  }
  return [...lista, ['fim', 'Fim da cena']]
}

export function SonsDaCena({ canal, formato, video, cap, cena, info, rotulos, ocupado, salvar, fazer }) {
  const [aberto, setAberto] = useState(null) // índice do efeito em troca, ou 'novo'
  const som = copia(cap.som)
  const doCatalogo = new Map(info.sons.map((s) => [s.id, s]))
  const meus = som.efeitos.map((e, i) => [e, i]).filter(([e]) => e.cena === cena.id)
  const momentos = momentosDa(cena, rotulos, cap.palavras)
  const gravar = (efeitos, texto) => salvar({ ...som, efeitos }, texto)
  const instante = (em) => { const [k, i] = String(em).split('.'); const v = cena.props?.[k]; return em === 'inicio' ? 0 : em === 'fim' ? cena.fim - cena.inicio : Number(i === undefined ? v : String(v ?? '').split(/\s+/)[i]) }
  const duraDoEfeito = (e) => { const d = e.ate === undefined ? e.efeito && e.dura : instante(e.ate) - instante(e.em ?? 'inicio') - (e.desvio ?? 0); return d > 0 ? d : null }
  const escolheu = async (s) => {
    const novo = aberto === 'novo'
      ? { cena: cena.id, em: 'inicio', som: s.id, nivel: VOLUME.efeito.padrao, ...recorteInicial(s) }
      : (({ de, dura, ataque, entra, sai, ...resto }) => ({ ...resto, som: s.id, ...recorteInicial(s) }))(som.efeitos[aberto]) // o recorte era da gravação antiga
    await gravar(aberto === 'novo' ? [...som.efeitos, novo] : trocarEm(som.efeitos, aberto, novo), aberto === 'novo' ? 'Som acrescentado à cena. Falta renderizar.' : 'Som trocado. Falta renderizar.')
    setAberto(null)
  }
  return (
    <div className="sn-cena">
      <p className="sb-secao">Sons desta cena <small>Entram no próximo render, que só mistura o som.</small></p>
      {meus.length > 0 && (
        <ul className="sn-lista">
          {meus.map(([e, i]) => (
            <LinhaDeSom key={i} duraNaTela={duraDoEfeito(e)} canal={canal} formato={formato} video={video} tipo="efeito" item={e} s={doCatalogo.get(e.som)} ocupado={ocupado} fazer={fazer} trocando={aberto === i} trocar={() => setAberto(aberto === i ? null : i)}
              mudar={(novo, texto) => gravar(trocarEm(som.efeitos, i, novo), texto)} tirar={() => { setAberto(null); gravar(trocarEm(som.efeitos, i, null), 'Som tirado da cena. Falta renderizar.') }}>
              <label className="sn-momento"><span>Quando</span>
                <select value={e.em ?? 'inicio'} disabled={ocupado} onChange={(x) => {
                  const { desvio, ate, ...resto } = e
                  // O fim escolhido só continua se ainda vier depois do novo começo.
                  const fica = ate !== undefined && instante(ate) - instante(x.target.value) >= 0.05
                  gravar(trocarEm(som.efeitos, i, { ...resto, em: x.target.value, ...(fica && { ate }) }), `Momento do som trocado${ate !== undefined && !fica ? '; o fim voltou a ser o do som' : ''}. Falta renderizar.`)
                }}>
                  {!momentos.some(([k]) => k === (e.em ?? 'inicio')) && <option value={e.em}>{e.em} (não existe mais na cena)</option>}
                  {momentos.map(([k, t]) => <option key={k} value={k}>{t}{k === (e.em ?? 'inicio') && e.desvio ? ` (${e.desvio > 0 ? '+' : ''}${e.desvio} s)` : ''}</option>)}
                </select>
              </label>
              {!e.efeito && doCatalogo.get(e.som) && (
                <Duracao total={doCatalogo.get(e.som).duracao - (e.de ?? 0)} valor={duraDoEfeito(e) ?? e.dura} ocupado={ocupado} mudar={(dura) => {
                  const { ate, dura: antes, ...resto } = e
                  gravar(trocarEm(som.efeitos, i, dura === null ? resto : { ...resto, dura }), `${dura === null ? 'O som toca até o fim' : `O som para em ${tamanho(dura)}`}. Falta renderizar.`)
                }} />
              )}
            </LinhaDeSom>
          ))}
        </ul>
      )}
      {aberto === null && <button type="button" className="sn-mais" disabled={ocupado} onClick={() => setAberto('novo')}>+ Acrescentar som</button>}
      {aberto !== null && <ProcurarSom key={aberto} canal={canal} formato={formato} tipo="efeito" titulo={aberto === 'novo' ? 'Acrescentar um som a esta cena' : 'Trocar o som'} fechar={() => setAberto(null)} escolheu={escolheu} />}
    </div>
  )
}

// Música de fundo do capítulo: de uma cena até outra.
export function MusicaDoCapitulo({ canal, formato, video, cap, info, ocupado, salvar, fazer, salvou }) {
  const [aberto, setAberto] = useState(null)
  const som = copia(cap.som)
  const doCatalogo = new Map(info.sons.map((s) => [s.id, s]))
  const cenas = [...cap.cenas].sort((a, b) => a.inicio - b.inicio)
  const rotuloDaCena = (c) => `${relogio(c.inicio)} · ${(cap.palavras ?? []).filter((w) => w.i >= c.inicio - 0.01).slice(0, 4).map((w) => w.p).join(' ') || c.id}`
  const gravar = (musica, texto) => salvar({ ...som, musica }, texto)
  const escolheu = async (s) => {
    let novo
    if (aberto === 'novo') {
      // Vai até a última cena que a gravação alcança.
      const de = cenas[0]
      const ate = cenas.findLast((c) => c.fim - de.inicio <= s.duracao) ?? de
      novo = { som: s.id, de: { cena: de.id, em: 'inicio' }, ate: { cena: ate.id, em: 'fim' }, nivel: VOLUME.musica.padrao, entra: 1, sai: 1.5 }
    } else novo = (({ pula, ...resto }) => ({ ...resto, som: s.id }))(som.musica[aberto])
    await gravar(aberto === 'novo' ? [...som.musica, novo] : trocarEm(som.musica, aberto, novo), aberto === 'novo' ? 'Música acrescentada. Falta renderizar.' : 'Música trocada. Falta renderizar.')
    setAberto(null)
  }
  const ponto = (m, i, qual, texto) => (
    <label className="sn-momento"><span>{texto}</span>
      <select value={m[qual].cena} disabled={ocupado} onChange={(e) => gravar(trocarEm(som.musica, i, { ...m, [qual]: { cena: e.target.value, em: qual === 'de' ? 'inicio' : 'fim' } }), 'Trecho da música trocado. Falta renderizar.')}>
        {!cenas.some((c) => c.id === m[qual].cena) && <option value={m[qual].cena}>cena que não existe mais</option>}
        {cenas.map((c) => <option key={c.id} value={c.id}>{rotuloDaCena(c)}</option>)}
      </select>
    </label>
  )
  return (
    <details className={`sb-entrada sn-musica${salvou ? ' sb-brilho' : ''}`}>
      <summary><Icone nome="som" tamanho={14} /> Música de fundo do capítulo{som.musica.length ? ` (${som.musica.length})` : ''}</summary>
      {salvou && <p className="rs-ed-ok" role="status">✓ Salvo; falta renderizar.</p>}
      {som.musica.length > 0 && (
        <ul className="sn-lista">
          {som.musica.map((m, i) => (
            <LinhaDeSom key={i} canal={canal} formato={formato} video={video} tipo="musica" item={m} s={doCatalogo.get(m.som)} ocupado={ocupado} fazer={fazer} trocando={aberto === i} trocar={() => setAberto(aberto === i ? null : i)}
              mudar={(novo, texto) => gravar(trocarEm(som.musica, i, novo), texto)} tirar={() => { setAberto(null); gravar(trocarEm(som.musica, i, null), 'Música tirada. Falta renderizar.') }}>
              {ponto(m, i, 'de', 'Da cena')}{ponto(m, i, 'ate', 'Até a cena')}
            </LinhaDeSom>
          ))}
        </ul>
      )}
      {!som.musica.length && <p className="sn-vazio">Este capítulo não tem música.</p>}
      {aberto === null && <button type="button" className="sn-mais" disabled={ocupado || !cenas.length} onClick={() => setAberto('novo')}>+ Acrescentar música</button>}
      {aberto !== null && <ProcurarSom key={aberto} canal={canal} formato={formato} tipo="musica" titulo={aberto === 'novo' ? 'Acrescentar música ao capítulo' : 'Trocar a música'} fechar={() => setAberto(null)} escolheu={escolheu} />}
    </details>
  )
}

// Sons da internet que esperam o Felipe: os deste vídeo e os baixados que nenhuma cena usa.
export const sonsAConfirmar = (rasc) => {
  const usados = new Set((rasc?.capitulos ?? []).flatMap((c) => [...(c.som?.efeitos ?? []), ...(c.som?.musica ?? [])].map((x) => x.som)))
  return (rasc?.som?.sons ?? []).filter((s) => s.aConfirmar && usados.has(s.id))
}
export function SonsParaConfirmar({ canal, formato, video, rasc, fazer, ocupado }) {
  const lista = sonsAConfirmar(rasc)
  if (!lista.length) return null
  return (
    <details className="sn-confirmar">
      <summary>{lista.length} {lista.length === 1 ? 'som da internet espera' : 'sons da internet esperam'} você confirmar</summary>
      <ul className="sn-lista">
        {lista.map((s) => (
          <li key={s.id} className="sn-linha">
            <OuvirSom src={urlDoSom(canal, formato, s.id)} nome={s.nome} />
            <div className="sn-nome"><b>{s.nome}</b><Credito s={s} /></div>
            <Decidir canal={canal} formato={formato} video={video} s={s} fazer={fazer} ocupado={ocupado} />
          </li>
        ))}
      </ul>
    </details>
  )
}

// Texto pronto para a descrição do vídeo, com os sons CC BY.
export function CreditosDosSons({ texto }) {
  const [copiou, setCopiou] = useState('')
  const caixa = useRef(null)
  if (!texto) return null
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setCopiou('✓ Copiado. Cole na descrição do vídeo.') } catch { caixa.current?.select(); setCopiou('O texto está selecionado: aperte Ctrl+C.') }
  }
  return (
    <div className="sn-creditos">
      <h3>Créditos dos sons, para a descrição do vídeo</h3>
      <p>A licença CC BY exige este texto na descrição. Os sons CC0 e os seus não precisam de crédito.</p>
      <textarea ref={caixa} readOnly rows={Math.min(8, texto.split('\n').length + 1)} value={texto} aria-label="Créditos dos sons" />
      <div><button type="button" onClick={copiar}>Copiar créditos</button>{copiou && <span className="rs-ed-ok" role="status">{copiou}</span>}</div>
    </div>
  )
}
