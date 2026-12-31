import { useEffect, useMemo, useRef, useState } from 'react'
import { agirNaGravacao, agirNoAjuste, urlDaEscuta, urlDaEscutaDoAjuste, verAjuste, verGravacaoDoCapitulo } from './api.js'
import { devolver, duracaoDe, faixaDasPalavras, fundir, moverBorda, situacao, tirar, usarTomada } from '../../../nucleo/voz/pedacos.mjs'
import { OndaDaVoz } from './OndaDaVoz.jsx'
import { useTocador } from './tocador.js'

export const tempo = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`)
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

// De onde vem o corte: um capítulo da Gravação (horizontal) ou o áudio enviado inteiro (vertical). A edição é a mesma.
const daGravacao = { ver: verGravacaoDoCapitulo, agir: agirNaGravacao, escuta: urlDaEscuta }
const doVertical = { ver: (c, f, v) => verAjuste(c, f, v), agir: (c, f, v, _, acao, dados) => agirNoAjuste(c, f, v, acao, dados), escuta: (c, f, v, _, versao) => urlDaEscutaDoAjuste(c, f, v, versao) }

// Abre um capítulo gravado: busca os dados e só então monta o editor.
export function RevisaoDaVoz({ canal, formato, video, resumo, ultimo, avisar, mudou, complementar, vertical = false, bloqueio = '' }) {
  const meio = vertical ? doVertical : daGravacao
  const [cap, setCap] = useState(null)
  const [erro, setErro] = useState('')
  const buscar = () => meio.ver(canal, formato, video, resumo.n).then((c) => { setCap(c); setErro('') }, (e) => setErro(e.message))
  // Gravação nova, complemento ou edição feita em outra janela: a tela acompanha.
  useEffect(() => { if (resumo.revisao !== cap?.revisao) buscar() }, [resumo.revisao, resumo.n])
  if (erro) return <p className="ruim">{erro} <button type="button" onClick={buscar}>Tentar de novo</button></p>
  if (!cap) return <div className="gv-carrega"><span>{vertical ? 'Preparando a faixa de áudio (na primeira vez leva alguns segundos)…' : 'Abrindo o capítulo…'}</span><i className="barra-envio indefinida"><i style={{ width: '35%' }} /></i></div>
  return <Editor key={cap.versao} {...{ canal, formato, video, cap, setCap, ultimo, buscar, avisar, mudou, complementar, meio, vertical, bloqueio }} />
}

function Editor({ canal, formato, video, cap, setCap, ultimo, buscar, avisar, mudou, complementar, meio, vertical, bloqueio }) {
  const { n, ouvidas, frases, pedacos, duracao } = cap
  const [ocupado, setOcupado] = useState(false)
  const [aba, setAba] = useState('ouvido')
  const [vista, setVista] = useState(() => ({ de: Math.max(0, (pedacos[0]?.de ?? 0) - 1), dura: Math.min(duracao, 15) }))
  const [marcado, setMarcado] = useState(null)
  const [cursor, setCursor] = useState(pedacos[0]?.de ?? 0)
  const [agora, setAgora] = useState(null)
  const [confirmar, setConfirmar] = useState(false)
  const [aplicando, setAplicando] = useState(false)
  const caixa = useRef(null)
  const som = useTocador(meio.escuta(canal, formato, video, n, cap.versao), duracao, (t) => {
    setAgora(t)
    // A onda acompanha o que está tocando.
    if (t != null) setVista((v) => (t < v.de || t > v.de + v.dura ? { ...v, de: Math.max(0, Math.min(duracao - v.dura, t - v.dura * 0.1)) } : v))
  })
  const sit = useMemo(() => situacao(cap, pedacos), [cap, pedacos])
  const ordem = useMemo(() => ouvidas.map((w, k) => ({ ...w, k })).sort((a, b) => a.i - b.i), [ouvidas])
  const trechos = fundir(pedacos)

  const irPara = (t) => { setCursor(t); setVista((v) => (t < v.de || t > v.de + v.dura ? { ...v, de: Math.max(0, Math.min(duracao - v.dura, t - v.dura / 3)) } : v)) }

  // ---------------------------------------------------------------- mudar o corte: aparece na hora e é gravado em seguida
  const gravar = async (pedido, texto, comDesfazer = true) => {
    setOcupado(true)
    som.parar()
    try {
      const r = await pedido()
      setCap((c) => ({ ...c, ...r }))
      setConfirmar(false)
      avisar(texto, comDesfazer ? { acao: { nome: 'Desfazer', fazer: () => desfazer() } } : {})
      mudou()
      return true
    } catch (e) {
      avisar(e.message, { erro: true, titulo: 'Não deu certo' })
      await buscar()
      return false
    } finally {
      setOcupado(false)
    }
  }
  const mudar = (novos, texto) => {
    if (ocupado || JSON.stringify(novos) === JSON.stringify(pedacos)) return false
    if (!novos.length) { avisar(`${vertical ? 'O vídeo' : 'O capítulo'} ficaria sem áudio nenhum.`, { erro: true, titulo: 'Não dá para tirar tudo' }); return false }
    setCap((c) => ({ ...c, pedacos: novos }))
    return gravar(() => meio.agir(canal, formato, video, n, 'editar', { pedacos: novos, revisao: cap.revisao }), texto)
  }
  const desfazer = () => gravar(() => meio.agir(canal, formato, video, n, 'desfazer'), 'Última mudança desfeita', false)
  const automatico = () => gravar(() => meio.agir(canal, formato, video, n, 'automatico'), 'O corte automático voltou')

  const textoEm = (de, ate) => ordem.filter((w) => (w.i + w.f) / 2 >= de && (w.i + w.f) / 2 <= ate).map((w) => w.p).join(' ')
  const curto = (t) => (t.length > 60 ? `${t.slice(0, 57)}…` : t)
  const tirarFaixa = (f) => { if (mudar(tirar(pedacos, f.de, f.ate), `Tirado do áudio${textoEm(f.de, f.ate) ? `: “${curto(textoEm(f.de, f.ate))}”` : ''}`)) setMarcado(null) }
  const devolverFaixa = (f) => { if (mudar(devolver(pedacos, f.de, f.ate), `De volta ao áudio${textoEm(f.de, f.ate) ? `: “${curto(textoEm(f.de, f.ate))}”` : ''}`)) setMarcado(null) }
  const trocarTomada = (f, t, k) => mudar(usarTomada(pedacos, f.n, t), `Tomada ${k + 1} usada em “${curto(f.texto)}”`)

  // ---------------------------------------------------------------- ouvir
  const resultadoDesde = (t, lista = pedacos) => {
    const r = fundir(lista)
    let i = r.findIndex((x) => t >= x.de - 0.01 && t < x.ate - 0.05)
    if (i < 0) i = r.reduce((m, x, k) => (x.de >= t && (m < 0 || x.de < r[m].de) ? k : m), -1)
    if (i < 0) return r
    return [{ ...r[i], de: Math.max(r[i].de, t) }, ...r.slice(i + 1)]
  }
  const tocarOuParar = (nome, lista) => (som.tocando === nome ? som.parar() : som.tocar(lista, nome))
  const puxarBorda = (indice, lado, t) => mudar(moverBorda(pedacos, indice, lado, t, duracao), 'Corte ajustado')

  // ---------------------------------------------------------------- texto do que foi ouvido: clicar ou arrastar marca palavras
  const arraste = useRef(null)
  const [palavras, setPalavras] = useState(null) // [a, b] posições em `ordem`
  const marcarPalavras = (a, b) => {
    const [x, y] = [Math.min(a, b), Math.max(a, b)]
    setPalavras([x, y])
    const f = faixaDasPalavras(cap, ordem.slice(x, y + 1).map((w) => w.k))
    setMarcado(f)
    irPara(f.de)
  }
  useEffect(() => {
    const solta = () => { arraste.current = null }
    window.addEventListener('pointerup', solta)
    return () => window.removeEventListener('pointerup', solta)
  }, [])
  useEffect(() => { if (!marcado) setPalavras(null) }, [marcado])
  const grupos = useMemo(() => {
    const lista = []
    ordem.forEach((w, x) => {
      const fica = sit.dentro[w.k]
      const u = lista.at(-1)
      const silencio = u && w.i - ordem[x - 1].f > 1.2
      if (u && u.fica === fica && !silencio) u.b = x
      else lista.push({ a: x, b: x, fica })
    })
    return lista
  }, [ordem, sit])

  const atencao = [
    ...sit.frases.filter((f) => f.estado === 'falta').map((f) => ({ chave: `f${f.n}`, tipo: 'falta', titulo: 'Frase não gravada', texto: f.texto })),
    ...sit.frases.filter((f) => f.estado === 'incompleta').map((f) => {
      const t = frases[f.n].tomadas.find((x) => x.id === f.tomada)
      const troca = t?.avisos.find((a) => a.ouvido)
      return { chave: `i${f.n}`, tipo: 'incompleta', titulo: `Não achei “${curto(f.faltam.join(' '))}”`, texto: `${troca ? `No lugar ouvi “${troca.ouvido}”, que ficou de fora. ` : ''}${f.texto}`, faixa: troca && { de: troca.de, ate: troca.ate }, ouvir: t && { de: t.de, ate: t.ate } }
    }),
    ...sit.frases.filter((f) => f.repetida).map((f) => ({ chave: `r${f.n}`, tipo: 'sobra', titulo: 'Frase dita duas vezes no áudio', texto: f.texto })),
    ...sit.sobras.filter((s) => s.texto.replace(/[^\p{L}\d]/gu, '').length > 3).map((s) => ({ chave: `s${s.de}`, tipo: 'sobra', titulo: 'No áudio, mas fora do roteiro', texto: `“${s.texto}”`, ouvir: { de: Math.max(0, s.de - 1), ate: s.ate + 1 }, tirar: faixaDasPalavras(cap, s.indices) })),
    ...(cap.conferencia?.sobras ?? []).filter((s) => pedacos.some((p) => p.de < s.ate && p.ate > s.de)).map((s) => ({ chave: `c${s.de}`, tipo: 'sobra', titulo: 'Confira: a segunda escuta ouviu algo a mais', texto: `“${s.texto}”`, ouvir: { de: Math.max(0, s.de - 1), ate: s.ate + 1 } })),
    // Só do corte automático sem edição: depois de mexer, a escuta antiga não vale mais.
    ...(cap.automatico ? cap.conferencia?.faltas ?? [] : []).filter((t) => !sit.frases.some((f) => f.estado !== 'ok' && (f.texto.includes(t) || t.includes(f.texto)))).map((t) => ({ chave: `n${t}`, tipo: 'incompleta', titulo: 'Confira: a segunda escuta não ouviu este pedaço', texto: `“${t}”` })),
  ]

  const aprovar = async (aprova) => {
    if (aprova && sit.faltam && !confirmar) return setConfirmar(true)
    setOcupado(true)
    try {
      await meio.agir(canal, formato, video, n, 'aprovar', { aprovar: aprova, mesmoFaltando: confirmar, revisao: cap.revisao })
      setCap((c) => ({ ...c, aprovado: aprova }))
      setConfirmar(false)
      avisar(aprova ? (ultimo ? 'Era o último: o vídeo está sendo finalizado com a sua voz e segue sozinho até a Publicação.' : `Áudio de “${cap.titulo}” aprovado. Ele já está sendo aplicado e renderizado; acompanhe na Fila.`) : `“${cap.titulo}” voltou para revisão`, { titulo: aprova ? 'Capítulo aprovado' : undefined })
      mudou()
    } catch (e) {
      avisar(e.message, { erro: true, titulo: 'Não deu certo' })
      await buscar()
    } finally {
      setOcupado(false)
    }
  }

  // Vertical: o corte ajustado vira o áudio do vídeo.
  const aplicar = async () => {
    if (sit.faltam && !confirmar) return setConfirmar(true)
    setOcupado(true)
    setAplicando(true)
    som.parar()
    try {
      const { mudou: trocou, ...r } = await meio.agir(canal, formato, video, n, 'aplicar', { mesmoFaltando: confirmar, revisao: cap.revisao })
      setCap((c) => ({ ...c, ...r }))
      setConfirmar(false)
      avisar(trocou ? `O áudio do vídeo agora tem ${tempo(duracaoDe(pedacos))}. O vídeo está sendo acertado à voz nova.` : 'Esse corte já era o do vídeo.', { titulo: 'Corte aplicado' })
      mudou()
    } catch (e) {
      avisar(e.message, { erro: true, titulo: 'O corte não foi aplicado' })
      await buscar()
    } finally {
      setAplicando(false)
      setOcupado(false)
    }
  }
  // De que arquivo é um instante da faixa, e em que segundo dele.
  const deOnde = (t) => { const a = cap.arquivos?.length > 1 && cap.arquivos.findLast((x) => t >= x.desde - 0.15); return a ? `${a.nome} · ${tempo(Math.max(0, t - a.desde))}` : tempo(t) }

  const teclas = (e) => {
    if (/^(BUTTON|INPUT|TEXTAREA)$/.test(e.target.tagName) && e.key === ' ') return
    if (e.key === ' ') { e.preventDefault(); som.tocando ? som.parar() : som.tocar(resultadoDesde(cursor), 'resultado') }
    else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (cap.desfazer && !ocupado) desfazer() }
    else if (e.key === 'Delete' && marcado && !ocupado) tirarFaixa(marcado)
    else if (e.key === 'Escape') setMarcado(null)
  }
  const temDentro = marcado && pedacos.some((p) => Math.min(p.ate, marcado.ate) - Math.max(p.de, marcado.de) > 0.03)
  const temFora = marcado && duracaoDe(devolver(pedacos, marcado.de, marcado.ate)) - duracaoDe(pedacos) > 0.05

  return (
    <div className="gv-editor" ref={caixa} tabIndex={-1} onKeyDown={teclas}>
      <div className="gv-barra">
        <button type="button" className="principal" disabled={!som.pronto} onClick={() => tocarOuParar('resultado', resultadoDesde(cursor))} title="Toca só o que fica, a partir do cursor (espaço)">{som.tocando === 'resultado' ? '■ Parar' : '▶ Ouvir como fica'}</button>
        <button type="button" disabled={!som.pronto} onClick={() => tocarOuParar('original', [{ de: cursor, ate: duracao }])} title="Toca a gravação inteira, sem cortes, a partir do cursor">{som.tocando === 'original' ? '■ Parar' : '▶ Ouvir sem cortes'}</button>
        <button type="button" onClick={() => { som.parar(); irPara(trechos[0]?.de ?? 0) }}>Ir ao começo</button>
        <span className="gv-tempos"><b>{tempo(duracaoDe(pedacos))}</b> de {tempo(duracao)} gravados · {plural(trechos.length, 'trecho', 'trechos')}</span>
        <button type="button" disabled={ocupado || !cap.desfazer} onClick={desfazer} title="Desfaz a última mudança (Ctrl+Z)">↶ Desfazer{cap.desfazer ? ` (${cap.desfazer})` : ''}</button>
        <button type="button" disabled={ocupado || cap.automatico} onClick={automatico} title="Volta ao corte feito pela Oficina. Dá para desfazer.">Voltar ao automático</button>
      </div>
      {!som.pronto && (som.erro ? <p className="ruim">{som.erro}</p> : (
        <div className="vz-barra" role="progressbar" aria-valuenow={som.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Carregando o áudio"><i style={{ width: `${Math.max(6, som.pct)}%` }} /><span>Carregando o áudio para ouvir na hora</span></div>
      ))}

      <OndaDaVoz {...{ cap, pedacos, vista, setVista, marcado, cursor, agora, ocupado }} setMarcado={(m) => { setPalavras(null); setMarcado(m) }} setCursor={(t) => { som.parar(); setCursor(t) }} moverBorda={puxarBorda} />

      <div className={`gv-marcado${marcado ? ' vivo' : ''}`} role="status">
        {marcado ? (
          <>
            <span><b>{(marcado.ate - marcado.de).toFixed(1).replace('.', ',')} s marcados</b> {curto(textoEm(marcado.de, marcado.ate)) || 'sem fala reconhecida'}</span>
            <button type="button" disabled={!som.pronto} onClick={() => tocarOuParar('marcado', [marcado])}>{som.tocando === 'marcado' ? '■ Parar' : '▶ Ouvir'}</button>
            {temDentro && <button type="button" className="gv-tirar" disabled={ocupado} onClick={() => tirarFaixa(marcado)}>Tirar do áudio</button>}
            {temFora && <button type="button" className="gv-devolver" disabled={ocupado} onClick={() => devolverFaixa(marcado)}>Devolver ao áudio</button>}
            <button type="button" aria-label="Desmarcar" onClick={() => setMarcado(null)}>×</button>
          </>
        ) : <span>Marque um pedaço na onda ou no texto para ouvir, tirar ou devolver.</span>}
      </div>

      <div className="gv-abas" role="tablist">
        <button type="button" role="tab" aria-selected={aba === 'ouvido'} onClick={() => setAba('ouvido')}>O que foi ouvido</button>
        <button type="button" role="tab" aria-selected={aba === 'roteiro'} onClick={() => setAba('roteiro')}>Frases e tomadas</button>
      </div>
      {aba === 'ouvido' ? (
        <div className="gv-ouvido">
          {grupos.map((g) => (
            <span key={ordem[g.a].k} className={`gv-grupo ${g.fica ? 'fica' : 'sai'}`}>
              {ordem.slice(g.a, g.b + 1).map((w, d) => {
                const x = g.a + d
                return (
                  <span
                    key={w.k}
                    className={`gv-p${palavras && x >= palavras[0] && x <= palavras[1] ? ' marcada' : ''}${agora != null && agora >= w.i && agora < (ordem[x + 1]?.i ?? w.f) ? ' toca' : ''}`}
                    onPointerDown={(e) => { e.preventDefault(); caixa.current?.focus({ preventScroll: true }); arraste.current = x; marcarPalavras(e.shiftKey && palavras ? palavras[0] : x, x) }}
                    onPointerEnter={() => arraste.current != null && marcarPalavras(arraste.current, x)}
                    onDoubleClick={() => marcarPalavras(g.a, g.b)}
                  >{w.p} </span>
                )
              })}
              {!g.fica && <button type="button" disabled={ocupado} title="Devolver este pedaço ao áudio" onClick={() => devolverFaixa(faixaDasPalavras(cap, ordem.slice(g.a, g.b + 1).map((w) => w.k)))}>↩ devolver</button>}
            </span>
          ))}
          <small>Riscado saiu do áudio. Clique numa palavra, arraste por várias ou dê dois cliques para marcar o pedaço inteiro.</small>
        </div>
      ) : (
        <ol className="gv-frases">
          {frases.map((f) => {
            const s = sit.frases[f.n]
            const faltam = [...s.faltam]
            return (
              <li key={f.n} className={s.estado}>
                <p>{f.texto.split(' ').map((p, i) => { const falta = faltam[0] === p && s.faltam.includes(p); if (falta) faltam.shift(); return <span key={i} className={falta ? 'sem' : ''}>{p} </span> })}</p>
                <div>
                  {f.tomadas.length ? f.tomadas.map((t, k) => {
                    const usada = s.tomada === t.id
                    const chave = `t${f.n}-${t.id}`
                    return (
                      <span key={t.id} className={`gv-tomada${usada ? ' usada' : ''}`}>
                        <button type="button" disabled={!som.pronto} title="Ouvir esta tomada" onClick={() => { irPara(t.de); tocarOuParar(chave, t.partes) }}>{som.tocando === chave ? '■' : '▶'}</button>
                        Tomada {k + 1} · {deOnde(t.de)}{!t.completa && ' · incompleta'}{t.avisos.some((x) => x.tipo === 'nome') && <small title="Nome que a transcrição escreveu de outro jeito. Ficou no áudio."> ouvi {t.avisos.filter((x) => x.tipo === 'nome').map((x) => `“${x.ouvido}”`).join(', ')}</small>}
                        {usada ? <em>no áudio</em> : <button type="button" disabled={ocupado} onClick={() => trocarTomada(f, t, k)}>Usar esta</button>}
                      </span>
                    )
                  }) : <span className="gv-sem">Não gravada <button type="button" onClick={complementar}>Enviar complemento</button></span>}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {atencao.length > 0 && (
        <ul className="gv-atencao" aria-label="Pontos para conferir">
          {atencao.map((a) => (
            <li key={a.chave} className={a.tipo}>
              <div><b>{a.titulo}</b><p>{a.texto}</p></div>
              {(a.ouvir || a.faixa) && <button type="button" disabled={!som.pronto} onClick={() => { const f = a.faixa ?? a.ouvir; irPara(f.de); tocarOuParar(a.chave, [a.ouvir ?? f]) }}>{som.tocando === a.chave ? '■ Parar' : '▶ Ouvir'}</button>}
              {a.faixa && <button type="button" className="gv-devolver" disabled={ocupado} onClick={() => devolverFaixa(a.faixa)}>Devolver o que ouvi</button>}
              {a.tirar && <button type="button" className="gv-tirar" disabled={ocupado} onClick={() => tirarFaixa(a.tirar)}>Tirar</button>}
              {a.tipo === 'falta' && <button type="button" onClick={complementar}>Enviar complemento</button>}
            </li>
          ))}
        </ul>
      )}

      <footer className="gv-fim">
        {confirmar && <p className="ruim" role="alert">{sit.faltam === 1 ? 'Uma frase do roteiro não está' : `${sit.faltam} frases do roteiro não estão`} neste áudio. As cenas dela{sit.faltam === 1 ? '' : 's'} passam depressa no vídeo. {vertical ? 'Aplicar' : 'Aprovar'} mesmo assim?</p>}
        {aplicando && <div className="vz-barra" role="progressbar" aria-label="Aplicando o corte"><i className="gv-vaivem" style={{ width: '30%' }} /><span>Cortando o áudio e levando ao vídeo</span></div>}
        {vertical ? (cap.aprovado
          ? <b className="gv-ok">✓ É este o corte que está no vídeo</b>
          : <><button type="button" className="principal" disabled={ocupado || !!bloqueio} onClick={aplicar}>{confirmar ? 'Aplicar mesmo faltando' : 'Aplicar ao vídeo'}</button><small>{bloqueio || 'Este corte ainda não está no vídeo. Ao aplicar, o áudio é refeito e o vídeo é acertado à voz nova.'}</small></>)
          : cap.aprovado
          ? <><b className="gv-ok">✓ Áudio aprovado</b><button type="button" disabled={ocupado} onClick={() => aprovar(false)}>Voltar para revisão</button></>
          : <button type="button" className="principal" disabled={ocupado || cap.mudou} onClick={() => aprovar(true)}>{confirmar ? 'Aprovar mesmo faltando' : ultimo ? 'Aprovar e finalizar o vídeo' : 'Aprovar o áudio deste capítulo'}</button>}
        {confirmar && <button type="button" onClick={() => setConfirmar(false)}>Cancelar</button>}
      </footer>
    </div>
  )
}
