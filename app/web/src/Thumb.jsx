import { useEffect, useRef, useState } from 'react'
import { ajustarCapaB, ajustarThumb, aprovarCapa, decidirImagemDaCapa, miniaturaDoItem, urlDaCapa, urlDaCapaB } from './api.js'
import { Escolher } from './Capa.jsx'
import { ImagemAConfirmar, useCorrecaoDaCapa } from './CorrecaoDaCapa.jsx'

const IMA = 0.01 // a menos disso (fração da imagem) de uma borda ou meio, o elemento gruda

const CORES = ['#1dff4a', '#ffd21f', '#22d3ff', '#ff3b3b', '#ffffff']

// Barra animada com o tempo decorrido: o render 3D não informa porcentagem.
function Andamento({ texto }) {
  const [s, setS] = useState(0)
  useEffect(() => {
    const inicio = Date.now()
    const t = setInterval(() => setS(Math.round((Date.now() - inicio) / 1000)), 1000)
    return () => clearInterval(t)
  }, [])
  return <div className="cp-barra" role="progressbar" aria-label={texto}><i /><span>{texto} · {s} s</span></div>
}

// Controle deslizante que só grava quando solta.
function Deslizante({ rotulo, valor, min, max, ocupado, gravar, passo = 0.05, mostrar = (v) => `${Math.round(v * 100)}%` }) {
  const [v, setV] = useState(valor)
  useEffect(() => setV(valor), [valor])
  const fim = () => v !== valor && gravar(v)
  return (
    <label className="th-deslizante">
      <span>{rotulo} <b>{mostrar(v)}</b></span>
      <input type="range" min={min} max={max} step={passo} value={v} disabled={ocupado} onChange={(e) => setV(Number(e.target.value))} onPointerUp={fim} onKeyUp={fim} />
    </label>
  )
}

// Texto que grava no Enter ou ao sair do campo.
function Campo({ rotulo, valor, max, dica, gravar }) {
  const [v, setV] = useState(valor)
  useEffect(() => setV(valor), [valor])
  return (
    <form className="th-campo" onSubmit={(e) => { e.preventDefault(); e.target.elements[0].blur() }}>
      <label>{rotulo}<input value={v} maxLength={max} placeholder={dica} onChange={(e) => setV(e.target.value)} onBlur={() => v !== valor && gravar(v)} /></label>
    </form>
  )
}

// Capa em thumb: estilo, palavra, figura e marcas; arrastar na prévia move o que está escolhido.
// `b`: a segunda capa, para o teste A/B do YouTube (sem aprovação nem correção pelo Claude).
export function Thumb({ canal, formato, video, capa, recarregar, mudou, b }) {
  const url = b ? urlDaCapaB : urlDaCapa
  const [ocupado, setOcupado] = useState('')
  const [falha, setFalha] = useState('')
  const [aviso, setAviso] = useState(null)
  const [piscou, setPiscou] = useState(0)
  const [alvo, setAlvo] = useState('carro')
  const [arrasto, setArrasto] = useState(null)
  const [trocando, setTrocando] = useState(false)
  const [guias, setGuias] = useState(() => localStorage.getItem('thumbGuias') !== 'nao')
  useEffect(() => localStorage.setItem('thumbGuias', guias ? 'sim' : 'nao'), [guias])
  const temporizador = useRef(null)
  const t = capa.thumb
  const marca = typeof alvo === 'number' ? t.marcas[alvo] : null

  const avisar = (texto, extra = {}) => {
    clearTimeout(temporizador.current)
    setAviso({ texto, ...extra })
    temporizador.current = setTimeout(() => setAviso(null), extra.erro ? 10000 : 6000)
  }
  useEffect(() => () => clearTimeout(temporizador.current), [])

  const fazer = async (texto, acao) => {
    setFalha('')
    setOcupado(texto)
    try {
      await acao()
      await recarregar()
      mudou?.()
      setPiscou(Date.now())
      avisar(texto, { ir: true })
    } catch (e) {
      setFalha(e.message)
      avisar(e.message, { erro: true })
    } finally {
      setOcupado('')
    }
  }
  const ajustar = (mudanca, texto) => fazer(texto, () => (b ? ajustarCapaB : ajustarThumb)(canal, formato, video, mudanca))
  const marcas = (lista, texto) => ajustar({ marcas: lista }, texto)
  const correcao = useCorrecaoDaCapa({
    canal, formato, video, capa, recarregar, fazer, ocupado: !!ocupado, exemplo: 'a palavra não combina; a figura está pequena; troque a imagem.',
    terminou: (c) => {
      setPiscou(Date.now())
      avisar(c.estado === 'erro' ? c.erro : 'Correção da capa terminada', c.estado === 'erro' ? { erro: true } : { ir: true })
      mudou?.()
    },
  })

  const ponto = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }
  const caixaDe = (k) => (typeof k === 'number' ? capa.caixas?.marcas?.[k] : capa.caixas?.[k])
  const chaves = ['carro', 'texto', ...(t.rotulo ? ['rotulo'] : []), ...t.marcas.map((_, i) => i)]
  const linhas = (c, k) => { const meia = (k === 'x' ? c.w : c.h) / 2; return [c[k] - meia, c[k], c[k] + meia] }
  // Ímã em cada eixo: bordas e meio do que está sendo movido grudam nas bordas e no meio da imagem e dos outros elementos.
  const grudar = (de, ate, solto) => {
    const fim = { ...ate }
    const preso = {}
    const caixa = caixaDe(alvo)
    for (const k of ['x', 'y']) {
      if (solto || !caixa) continue
      const movendo = linhas({ ...caixa, [k]: caixa[k] + ate[k] - de[k] }, k)
      const alvos = [0, 0.5, 1, ...chaves.filter((c) => c !== alvo && caixaDe(c)).flatMap((c) => linhas(caixaDe(c), k))]
      let melhor = null
      for (const destino of alvos) {
        for (const linha of movendo) if (!melhor || Math.abs(destino - linha) < Math.abs(melhor.falta)) melhor = { falta: destino - linha, destino }
      }
      if (melhor && Math.abs(melhor.falta) <= IMA) {
        fim[k] = ate[k] + melhor.falta
        preso[k] = melhor.destino
      }
    }
    return { fim, preso }
  }
  // Alças da caixa escolhida: os cantos redimensionam (nas marcas, largura e altura soltas; Shift mantém a proporção) e a bolinha gira a marca.
  const [alca, setAlca] = useState(null)
  const limitar = (v, a, b) => Math.min(Math.max(v, a), b)
  const emTela = (e) => {
    const r = document.getElementById('cp-previa').getBoundingClientRect()
    const c = caixaDe(alvo)
    return { x: e.clientX - r.left - c.x * r.width, y: e.clientY - r.top - c.y * r.height, w: c.w * r.width, h: c.h * r.height }
  }
  const pegarAlca = (modo) => (e) => {
    e.stopPropagation()
    if (ocupado) return
    e.currentTarget.parentElement.parentElement.setPointerCapture(e.pointerId)
    const p = emTela(e)
    setAlca({ modo, de: p, fx: 1, fy: 1, giro: marca?.giro ?? 0 })
  }
  const moverAlca = (e) => {
    const p = emTela(e)
    if (alca.modo === 'giro') {
      let g = (marca.giro ?? 0) + ((Math.atan2(p.y, p.x) - Math.atan2(alca.de.y, alca.de.x)) * 180) / Math.PI
      g = ((g + 540) % 360) - 180
      return setAlca({ ...alca, giro: e.altKey ? Math.round(g) : Math.round(g / 5) * 5 })
    }
    if (marca && !e.shiftKey) {
      const a = (-(marca.giro ?? 0) * Math.PI) / 180
      const x = p.x * Math.cos(a) - p.y * Math.sin(a)
      const y = p.x * Math.sin(a) + p.y * Math.cos(a)
      return setAlca({ ...alca, fx: limitar(Math.abs(x) / (p.w / 2), 0.1, 8), fy: limitar(Math.abs(y) / (p.h / 2), 0.1, 8) })
    }
    const k = limitar(Math.hypot(p.x, p.y) / (Math.hypot(alca.de.x, alca.de.y) || 1), 0.1, 8)
    setAlca({ ...alca, fx: k, fy: k })
  }
  const soltarAlca = () => {
    const { modo, fx, fy, giro } = alca
    setAlca(null)
    if (marca) {
      const nova = modo === 'giro' ? { ...marca, giro } : { ...marca, lx: limitar((marca.lx ?? 1) * fx, 0.2, 5), ly: limitar((marca.ly ?? 1) * fy, 0.2, 5) }
      return marcas(t.marcas.map((m, i) => (i === alvo ? nova : m)), modo === 'giro' ? 'Marca girada' : 'Marca redimensionada')
    }
    if (fx === 1) return
    const [campo, atual, min, max, texto] = alvo === 'carro' ? ['tamanho', t.tamanho, 0.5, 1.8, 'Tamanho da figura ajustado']
      : alvo === 'texto' ? ['tamanhoTexto', t.tamanhoTexto, 0.5, 1.2, 'Tamanho da palavra ajustado']
        : ['tamanhoRotulo', t.tamanhoRotulo ?? 1, 0.5, 3, 'Tamanho do rótulo ajustado']
    ajustar({ [campo]: limitar(atual * fx, min, max) }, texto)
  }
  const comecar = (e) => {
    if (ocupado) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = ponto(e)
    // A marca vai até o ponteiro; figura e palavra andam o tanto que o ponteiro andou.
    setArrasto(marca ? { de: { x: marca.x, y: marca.y }, ...(({ fim, preso }) => ({ ate: fim, preso }))(grudar(marca, p, e.altKey)) } : { de: p, ate: p, preso: {} })
  }
  const soltar = (e) => {
    if (!arrasto) return
    const solta = ponto(e)
    setArrasto(null)
    // Clique sem arrastar não puxa a figura nem a palavra.
    if (!marca && Math.abs(solta.x - arrasto.de.x) + Math.abs(solta.y - arrasto.de.y) < 0.004) return
    const { fim } = grudar(arrasto.de, solta, e.altKey)
    const dx = fim.x - arrasto.de.x
    const dy = fim.y - arrasto.de.y
    if (!dx && !dy) return
    if (marca) return marcas(t.marcas.map((m, i) => (i === alvo ? { ...m, x: fim.x, y: fim.y } : m)), 'Marca movida')
    if (alvo === 'rotulo') {
      const c = caixaDe('rotulo')
      return c && ajustar({ rotuloPos: { x: c.x + dx, y: c.y + dy } }, 'Rótulo movido')
    }
    const de = t[alvo]
    ajustar({ [alvo]: { x: de.x + dx, y: de.y + dy } }, alvo === 'carro' ? 'Figura movida' : 'Palavra movida')
  }
  // Caixa com cantos e meio: a do escolhido sempre; ao arrastar, ela anda junto e as outras aparecem apagadas.
  const desenharCaixa = (k) => {
    let c = caixaDe(k)
    if (!c) return null
    const movendo = k === alvo && arrasto
    if (movendo) c = { ...c, x: c.x + arrasto.ate.x - arrasto.de.x, y: c.y + arrasto.ate.y - arrasto.de.y }
    const puxando = k === alvo && alca
    const [w, h] = puxando ? [c.w * alca.fx, c.h * alca.fy] : [c.w, c.h]
    const giro = typeof k === 'number' ? (puxando && alca.modo === 'giro' ? alca.giro : t.marcas[k]?.giro ?? 0) : 0
    return <i key={k} className={`th-caixa${k === alvo ? ' th-escolhida' : ''}`} aria-hidden="true"
      style={{ left: `${(c.x - w / 2) * 100}%`, top: `${(c.y - h / 2) * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, transform: `rotate(${giro}deg)` }}>
      <b onPointerDown={pegarAlca('tamanho')} /><b onPointerDown={pegarAlca('tamanho')} /><b onPointerDown={pegarAlca('tamanho')} /><b onPointerDown={pegarAlca('tamanho')} /><em />
      {typeof k === 'number' && k === alvo && <s className="th-girar" title="Girar" onPointerDown={pegarAlca('giro')} />}
    </i>
  }
  const linhaGuia = (eixo, onde, presa) => <i key={`${eixo}${presa}`} className={`th-guia th-guia-${eixo}${presa ? ' th-preso' : ''}`} style={eixo === 'v' ? { left: `${onde * 100}%` } : { top: `${onde * 100}%` }} aria-hidden="true" />

  return (
    <section className="roteiro cartao-roteiro cp-painel" id={b ? 'painel-capa-b' : 'painel-capa'} aria-label={b ? 'Capa B do teste A/B' : 'Capa do vídeo'}>
      <header className="cp-topo">
        <div>
          <h2>{b ? 'Capa B (teste A/B)' : 'Thumb'}</h2>
          <p>{b ? 'A segunda capa, para o “Testar e comparar” do YouTube. Vai para a pasta do vídeo junto com a outra.' : 'O roteiro é uma história (sem capítulos de catálogo): a capa é uma palavra gigante com a figura na frente.'}</p>
        </div>
        {!b && <><span className={`cp-selo ${capa.aprovada ? 'ok' : ''}`}>{capa.aprovada ? '✓ Capa aprovada' : 'Aguardando aprovação'}</span>
        {correcao.botao}
        {capa.aprovada ? (
          <button disabled={!!ocupado} onClick={() => fazer('Aprovação da capa desfeita', () => aprovarCapa(canal, formato, video, false))}>Desfazer aprovação</button>
        ) : (
          <button className="principal" disabled={!!ocupado || !capa.tem} onClick={() => fazer('Capa aprovada', () => aprovarCapa(canal, formato, video, true))}>Aprovar capa</button>
        )}</>}
      </header>
      {capa.renderizando && <Andamento texto={capa.recortando ? 'Tirando o fundo da arte (acompanhe também na Fila)' : 'Renderizando o modelo 3D no Blender (acompanhe também na Fila)'} />}
      {ocupado && <div className="cp-barra" role="progressbar" aria-label="Refazendo a thumb"><i /><span>Refazendo a thumb…</span></div>}
      {capa.erro && (
        <p className="ruim">O render falhou: {capa.erro} <button onClick={() => ajustar({ tentar: true }, 'Render pedido de novo')} disabled={!!ocupado}>Tentar de novo</button></p>
      )}
      {falha && <p className="ruim">{falha}</p>}
      {correcao.painel}
      {t.aConfirmar && <ImagemAConfirmar pagina={t.aConfirmar.pagina} ocupado={!!ocupado} decidir={(ok) => fazer(`Imagem ${ok ? 'confirmada' : 'descartada'}`, () => decidirImagemDaCapa(canal, formato, video, null, ok))} />}
      {t.figura === 'acervo' && !t.item && <p className="vazio">Sem figura: escolha uma imagem do acervo abaixo, ou aprove só com a palavra.</p>}

      {capa.temImagem ? (
        <div id="cp-previa" className={`cp-previa th-previa${piscou ? ' cp-piscou' : ''}${capa.tem ? '' : ' th-velha'}`} key={piscou}
          onPointerDown={comecar}
          onPointerMove={(e) => { if (alca) return moverAlca(e); if (!arrasto) return; const { fim, preso } = grudar(arrasto.de, ponto(e), e.altKey); setArrasto({ de: arrasto.de, ate: fim, preso }) }}
          onPointerUp={(e) => (alca ? soltarAlca() : soltar(e))} onPointerCancel={() => { setArrasto(null); setAlca(null) }}>
          <img src={url(canal, formato, video, capa.versao)} alt="Prévia da thumb" draggable={false} />
          {/* Só na prévia: nada disto entra na imagem final. */}
          {guias && <>{linhaGuia('v', 0.5, false)}{linhaGuia('h', 0.5, false)}</>}
          {guias && (arrasto ? chaves : [alvo]).map(desenharCaixa)}
          {arrasto?.preso.x !== undefined && linhaGuia('v', arrasto.preso.x, true)}
          {arrasto?.preso.y !== undefined && linhaGuia('h', arrasto.preso.y, true)}
        </div>
      ) : (
        <p className="vazio">A primeira imagem aparece quando o render terminar.</p>
      )}

      <div className="th-fichas" role="group" aria-label="O que arrastar na prévia">
        <small>Arrastar na imagem move:</small>
        <button className={alvo === 'carro' ? 'th-on' : ''} onClick={() => setAlvo('carro')}>Figura</button>
        <button className={alvo === 'texto' ? 'th-on' : ''} onClick={() => setAlvo('texto')}>Palavra</button>
        {t.rotulo && <button className={alvo === 'rotulo' ? 'th-on' : ''} onClick={() => setAlvo('rotulo')}>Rótulo</button>}
        {t.marcas.map((m, i) => <button key={i} className={alvo === i ? 'th-on' : ''} onClick={() => setAlvo(i)}>{capa.tiposDeMarca[m.tipo]} {i + 1}</button>)}
        <button className={capa.vazado ? 'th-on' : ''} aria-pressed={capa.vazado} disabled={!!ocupado} onClick={() => ajustar({ vazado: !capa.vazado }, capa.vazado ? 'Palavra escondida atrás da figura' : 'Palavra vazada sobre a figura')}>Palavra vazada na figura</button>
        <button className={guias ? 'th-on' : ''} aria-pressed={guias} onClick={() => setGuias(!guias)}>Guias</button>
      </div>

      <h3 className="cp-sub">Estilo</h3>
      <div className="th-fichas">
        {capa.estilos.map((e) => <button key={e.id} className={t.estilo === e.id ? 'th-on' : ''} disabled={!!ocupado} onClick={() => ajustar({ estilo: e.id }, `Estilo: ${e.nome}`)}>{e.nome}</button>)}
      </div>

      <h3 className="cp-sub">Texto</h3>
      <div className="th-linha">
        <Campo rotulo="Palavra gigante" valor={t.palavra} max={24} dica="LENTO, POR QUÊ?  (a barra / quebra em duas linhas)" gravar={(v) => ajustar({ palavra: v }, `Palavra: ${v || 'nenhuma'}`)} />
        <Campo rotulo="Rótulo pequeno (opcional)" valor={t.rotulo} max={30} dica="CAMPEÃO" gravar={(v) => ajustar({ rotulo: v }, `Rótulo: ${v || 'nenhum'}`)} />
        <Deslizante rotulo="Tamanho da palavra" valor={t.tamanhoTexto} min={0.5} max={1.2} ocupado={!!ocupado} gravar={(v) => ajustar({ tamanhoTexto: v }, 'Tamanho da palavra ajustado')} />
      </div>

      {t.rotulo && (
        <div className="th-linha">
          <Deslizante rotulo="Tamanho do rótulo" valor={t.tamanhoRotulo ?? 1} min={0.5} max={3} ocupado={!!ocupado} gravar={(v) => ajustar({ tamanhoRotulo: v }, 'Tamanho do rótulo ajustado')} />
          <div className="th-fichas">
            <small>Cor do rótulo:</small>
            {CORES.map((c) => <button key={c} className={`th-cor${t.corRotulo === c ? ' th-on' : ''}`} style={{ background: c }} aria-label={`Cor do rótulo ${c}`} disabled={!!ocupado} onClick={() => ajustar({ corRotulo: c }, 'Cor do rótulo trocada')} />)}
          </div>
          {t.rotuloPos && <button disabled={!!ocupado} onClick={() => ajustar({ rotuloPos: null }, 'Rótulo voltou para cima da palavra')}>Prender na palavra</button>}
        </div>
      )}
      {capa.cores?.length > 0 && (
        <div className="th-fichas">
          <small>Cor da palavra:</small>
          {capa.cores.map((c) => <button key={c} className={`th-cor${capa.cor === c ? ' th-on' : ''}`} style={{ background: c }} aria-label={`Cor da palavra ${c}`} disabled={!!ocupado} onClick={() => ajustar({ cor: c }, 'Cor da palavra trocada')} />)}
        </div>
      )}

      <h3 className="cp-sub">Figura</h3>
      <div className="th-fichas">
        {capa.modelos.map((m) => <button key={m.id} className={t.figura === 'modelo' && t.modelo === m.id ? 'th-on' : ''} disabled={!!ocupado} onClick={() => ajustar({ modelo: m.id }, `Modelo: ${m.nome}`)}>{m.nome}</button>)}
        <button className={t.figura === 'acervo' ? 'th-on' : ''} disabled={!!ocupado} onClick={() => setTrocando(!trocando)}>
          {t.figura === 'acervo' && t.item && <img src={miniaturaDoItem(canal, t.item)} alt="" />}Imagem do acervo
        </button>
        {t.figura === 'acervo' && <button className={capa.recorte ? 'th-on' : ''} aria-pressed={capa.recorte} disabled={!!ocupado} onClick={() => ajustar({ recorte: !capa.recorte }, capa.recorte ? 'Fundo da arte mantido' : 'Fundo da arte retirado')}>Tirar o fundo</button>}
      </div>
      {trocando && (
        <Escolher canal={canal} nome="" atual={t.item} fechar={() => setTrocando(false)}
          escolheu={(id) => { setTrocando(false); ajustar({ item: id }, 'Imagem da thumb trocada') }} />
      )}
      {t.figura === 'modelo' && (
        <div className="th-fichas">
          {Object.entries(capa.vistas).map(([id, nome]) => <button key={id} className={t.vista === id ? 'th-on' : ''} disabled={!!ocupado} onClick={() => ajustar({ vista: id }, `Vista: ${nome}`)}>{nome}</button>)}
          <button className={t.virar ? 'th-on' : ''} aria-pressed={t.virar} disabled={!!ocupado} onClick={() => ajustar({ virar: !t.virar }, 'Bico virado')}>Virar o bico</button>
        </div>
      )}
      <div className="th-fichas">
        <button className={t.espelhar ? 'th-on' : ''} aria-pressed={!!t.espelhar} disabled={!!ocupado} onClick={() => ajustar({ espelhar: !t.espelhar }, 'Figura espelhada')}>Espelhar a figura</button>
      </div>
      <Deslizante rotulo="Tamanho da figura" valor={t.tamanho} min={0.5} max={1.8} ocupado={!!ocupado} gravar={(v) => ajustar({ tamanho: v }, 'Tamanho da figura ajustado')} />

      <h3 className="cp-sub">Marcas de destaque</h3>
      <div className="th-fichas">
        {Object.entries(capa.tiposDeMarca).map(([tipo, nome]) => (
          <button key={tipo} disabled={!!ocupado || t.marcas.length >= 8} onClick={() => { setAlvo(t.marcas.length); marcas([...t.marcas, { tipo, x: 0.5, y: 0.65, t: 1 }], `${nome} acrescentado: arraste na imagem`) }}>+ {nome}</button>
        ))}
        {CORES.map((c) => <button key={c} className={`th-cor${t.destaque === c ? ' th-on' : ''}`} style={{ background: c }} aria-label={`Cor dos cantos (todos) ${c}`} title="Cor de todos os cantos" disabled={!!ocupado} onClick={() => ajustar({ destaque: c }, 'Cor dos cantos trocada')} />)}
      </div>
      {marca && (
        <div className="th-linha">
          <Deslizante rotulo={`Tamanho de ${capa.tiposDeMarca[marca.tipo]} ${alvo + 1}`} valor={marca.t} min={0.4} max={2.5} ocupado={!!ocupado} gravar={(v) => marcas(t.marcas.map((m, i) => (i === alvo ? { ...m, t: v } : m)), 'Tamanho da marca ajustado')} />
          <Deslizante rotulo="Giro" valor={marca.giro ?? 0} min={-180} max={180} passo={5} mostrar={(v) => `${v}°`} ocupado={!!ocupado} gravar={(v) => marcas(t.marcas.map((m, i) => (i === alvo ? { ...m, giro: v } : m)), 'Marca girada')} />
          <div className="th-fichas">
            <small>Cor desta marca:</small>
            {CORES.map((c) => <button key={c} className={`th-cor${marca.cor === c ? ' th-on' : ''}`} style={{ background: c }} aria-label={`Cor desta marca ${c}`} disabled={!!ocupado} onClick={() => marcas(t.marcas.map((m, i) => (i === alvo ? { ...m, cor: c } : m)), 'Cor da marca trocada')} />)}
          </div>
          <button className="cp-perigo" disabled={!!ocupado} onClick={() => { setAlvo('carro'); marcas(t.marcas.filter((_, i) => i !== alvo), 'Marca tirada') }}>Tirar marca</button>
        </div>
      )}

      <div className="cp-acoes th-rodape">
        <button disabled={!!ocupado} onClick={() => { setAlvo('carro'); ajustar({ automatico: true }, 'Voltou à escolha automática') }}>Escolha automática</button>
      </div>

      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.erro ? `⚠ ${aviso.texto}` : `✓ ${aviso.texto}`}</span>
          {aviso.ir && <button onClick={() => document.getElementById('cp-previa')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Ver a capa</button>}
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}
