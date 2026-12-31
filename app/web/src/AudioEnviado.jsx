import { useEffect, useRef, useState } from 'react'
import { cortarAudios, enviarAudioDoVideo, mudarAudios, urlDoAudio } from './api.js'
import { RevisaoDaVoz } from './RevisaoDaVoz.jsx'

const tempo = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`
const gravadoEm = (a) => (a.gravado ? `gravado em ${new Date(a.gravado).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : `enviado em ${new Date(a.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`)

// Clique ou solte: aceita quantos arquivos vierem.
function Soltar({ titulo, texto, menor, aoReceber }) {
  const [alvo, setAlvo] = useState(false)
  return (
    <label
      className={`vt-soltar${menor ? ' menor' : ''}${alvo ? ' alvo' : ''}`}
      onDragOver={(e) => (e.preventDefault(), setAlvo(true))}
      onDragLeave={() => setAlvo(false)}
      onDrop={(e) => (e.preventDefault(), setAlvo(false), aoReceber([...e.dataTransfer.files]))}
    >
      <b>{titulo}</b>
      <small>{texto}</small>
      <Escolher aoReceber={aoReceber} />
    </label>
  )
}
const Escolher = ({ aoReceber, ref }) => <input ref={ref} type="file" multiple accept="audio/*,.m4a,.opus,.mp4,.webm" hidden onChange={(e) => { const lista = [...e.target.files]; e.target.value = ''; aoReceber(lista) }} />

// O que cada arquivo da lista deu no último corte.
function situacaoDe(a, voz) {
  if (a.novo) return { classe: 'vt-novo', texto: voz.depois ? 'entra no próximo corte' : 'ainda não foi cortado' }
  if (a.usado === undefined) return { classe: '', texto: voz.gerando ? 'no corte de agora' : '' }
  if (a.usado > 0) return { classe: 'vt-usado', texto: `${tempo(a.usado)} de ${tempo(a.duracao)} aproveitados` }
  return { classe: 'vt-novo', texto: 'nada deste arquivo entrou: não tem frase do roteiro, ou outra tomada mais nova valeu' }
}

// Vertical: o áudio pronto é a voz final, num arquivo ou em vários que se completam. Envio, lista, andamento do corte e o que saiu.
export function AudioEnviado({ canal, formato, video, voz, recarregar, mudou, liberado, trabalhando = '' }) {
  const [envios, setEnvios] = useState([]) // { arquivo, estado: espera | enviando | ok | repetido | erro, pct, motivo }
  const [enviando, setEnviando] = useState(false)
  const [ocupado, setOcupado] = useState('')
  const [mexeu, setMexeu] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [ajustando, setAjustando] = useState(false)
  const relogio = useRef(null)
  const trocarTudo = useRef(null)
  const complemento = useRef(null)
  const avisar = (texto, extra = {}) => {
    clearTimeout(relogio.current)
    setAviso({ texto, ...extra })
    relogio.current = setTimeout(() => setAviso(null), extra.erro ? 12000 : 7000)
  }
  useEffect(() => () => clearTimeout(relogio.current), [])

  // Terminou de cortar: avisa onde ele está olhando.
  const gerandoAntes = useRef(voz.gerando)
  useEffect(() => {
    if (gerandoAntes.current && !voz.gerando) {
      if (voz.erro) avisar(voz.erro, { erro: true })
      else if (voz.pronta) avisar(`Áudio cortado pelo roteiro: ${tempo(voz.duracao)} prontos`)
    }
    gerandoAntes.current = voz.gerando
  }, [voz.gerando])

  const atualizar = async () => { await recarregar(); mudou() }
  const fazer = async (nome, acao, texto) => {
    setOcupado(nome)
    try {
      await acao()
      avisar(texto)
    } catch (e) {
      avisar(e.message, { erro: true })
    } finally {
      await atualizar()
      setOcupado('')
    }
  }
  const cortar = () => fazer('cortar', async () => { await cortarAudios(canal, formato, video); setEnvios([]) }, voz.gerando ? 'Entra assim que o corte de agora terminar' : 'Corte pelo roteiro pedido')

  // Um arquivo por vez; o corte só é pedido depois do último, e só se todos chegaram.
  const enviar = async (arquivos, substituir = false) => {
    if (!liberado || !arquivos.length || enviando) return
    const lista = arquivos.map((arquivo) => ({ arquivo, estado: 'espera', pct: 0, substituir }))
    const mudarEnvio = (i, dados) => { Object.assign(lista[i], dados); setEnvios([...lista]) }
    setEnviando(true)
    setAviso(null)
    setEnvios([...lista])
    let recomecar = substituir
    for (const [i, { arquivo }] of lista.entries()) {
      mudarEnvio(i, { estado: 'enviando' })
      try {
        const r = await enviarAudioDoVideo(canal, formato, video, arquivo, (pct) => mudarEnvio(i, { pct }), recomecar)
        recomecar = false
        for (const e of lista) e.substituir = false // a lista já recomeçou: tentar de novo só acrescenta
        mudarEnvio(i, { estado: r.repetido ? 'repetido' : 'ok', pct: 100 })
        recarregar()
      } catch (e) {
        mudarEnvio(i, { estado: 'erro', motivo: e.message })
      }
    }
    const falhas = lista.filter((e) => e.estado === 'erro').length
    if (falhas) {
      avisar(`${plural(falhas, 'arquivo não chegou', 'arquivos não chegaram')}. O corte espera você decidir.`, { erro: true })
      await atualizar()
    } else {
      const repetidos = lista.filter((e) => e.estado === 'repetido').length
      await fazer('cortar', async () => { await cortarAudios(canal, formato, video); setEnvios([]) }, `${plural(lista.length - repetidos, 'áudio recebido', 'áudios recebidos')}${repetidos ? `, ${plural(repetidos, 'repetido', 'repetidos')}` : ''}`)
    }
    setEnviando(false)
  }

  const arquivos = voz.arquivos ?? []
  const mover = (i, para) => {
    const ordem = arquivos.map((a) => a.id)
    ordem.splice(para, 0, ...ordem.splice(i, 1))
    setMexeu(arquivos[i].id)
    fazer('ordem', () => mudarAudios(canal, formato, video, { ordem }), `“${arquivos[i].nome}” agora é o ${para + 1}º`)
  }
  const falharam = enviando ? [] : envios.filter((e) => e.estado === 'erro')
  const parado = !enviando && !ocupado
  if (!voz.arquivos) return <section className="roteiro cartao-roteiro" id="painel-audio" aria-label="Áudio"><h2>Áudio</h2><p className="apagado">A Oficina foi atualizada: feche e abra de novo para enviar o áudio.</p></section>
  return (
    <section className="roteiro cartao-roteiro" id="painel-audio" aria-label="Áudio">
      <div className="roteiro-cab">
        <h2>Áudio</h2>
        {voz.pronta && <em className="fps">{tempo(voz.duracao)}{voz.original ? ` de ${tempo(voz.original)} enviados` : ''}</em>}
      </div>
      {!liberado && <p className="apagado">Liberado depois que o roteiro for conferido e aprovado.{arquivos.length ? ` O que já foi enviado (${arquivos.map((a) => a.nome).join(', ')}) continua guardado.` : ''}</p>}

      {arquivos.length > 0 && (
        <>
          {arquivos.length > 1 && <p className="apagado">Os arquivos se completam. Frase repetida em mais de um: vale a última tomada, na ordem abaixo.</p>}
          <ol className="vt-arquivos" aria-label="Áudios enviados">
            {arquivos.map((a, i) => {
              const s = situacaoDe(a, voz)
              return (
                <li key={a.id} className={`vt-arquivo ${s.classe}${mexeu === a.id ? ' vt-mexeu' : ''}`}>
                  <div className="vt-linha">
                    <div>
                      <b>{arquivos.length > 1 ? `${i + 1}. ` : ''}{a.nome}</b>
                      <small>{gravadoEm(a)}{s.texto ? ` · ${s.texto}` : ''}</small>
                    </div>
                    {liberado && arquivos.length > 1 && (
                      <>
                        <button disabled={!parado || i === 0} aria-label={`Subir ${a.nome}`} title="Subir" onClick={() => mover(i, i - 1)}>↑</button>
                        <button disabled={!parado || i === arquivos.length - 1} aria-label={`Descer ${a.nome}`} title="Descer" onClick={() => mover(i, i + 1)}>↓</button>
                      </>
                    )}
                    {liberado && <button disabled={!parado} onClick={() => fazer('tirar', () => mudarAudios(canal, formato, video, { tirar: a.id }), `“${a.nome}” saiu da lista; o original fica guardado`)}>Tirar</button>}
                  </div>
                </li>
              )
            })}
          </ol>
        </>
      )}

      {envios.length > 0 && (
        <ul className="vt-arquivos" aria-label="Envio">
          {envios.map((e, i) => (
            <li key={i} className={`vt-arquivo${e.estado === 'erro' ? ' vt-falhou' : e.estado === 'ok' ? ' vt-usado' : ''}`}>
              <div className="vt-linha">
                <div>
                  <b>{e.arquivo.name}</b>
                  {e.estado === 'erro' && <small className="ruim">{e.motivo}</small>}
                  {e.estado === 'ok' && <small>recebido</small>}
                  {e.estado === 'repetido' && <small>já estava na lista</small>}
                  {e.estado === 'espera' && <small>na vez</small>}
                </div>
              </div>
              {e.estado === 'enviando' && (
                <div className="vz-barra" role="progressbar" aria-valuenow={e.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Enviando ${e.arquivo.name}`}>
                  <i style={{ width: `${Math.max(e.pct, 4)}%` }} />
                  <span>{e.pct < 100 ? `Enviando · ${e.pct}%` : 'Guardando'}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {falharam.length > 0 && (
        <div className="vt-acoes">
          <button className="principal" disabled={!parado} onClick={() => enviar(falharam.map((e) => e.arquivo), falharam.some((e) => e.substituir))}>Enviar de novo</button>
          <button disabled={!parado} onClick={() => setEnvios([])}>Esquecer {falharam.length === 1 ? 'esse arquivo' : 'esses arquivos'}</button>
        </div>
      )}

      {voz.gerando && (
        <>
          <p className="apagado">{voz.etapa}…</p>
          <i className="barra-envio indefinida"><i style={{ width: '35%' }} /></i>
        </>
      )}
      {voz.erro && <p className="ruim">{voz.erro}</p>}
      {liberado && !enviando && voz.pendente && !voz.depois && (
        <div className="vt-acoes">
          <p>{arquivos.length ? 'A lista mudou e ainda não foi cortada.' : 'A lista está vazia.'}{voz.arquivo ? ' Até lá, vale o áudio anterior.' : ''}</p>
          {arquivos.length > 0 && <button className="principal" disabled={!parado} onClick={cortar}>Cortar com {arquivos.length === 1 ? 'este arquivo' : `estes ${arquivos.length} arquivos`}</button>}
          {voz.arquivo && <button disabled={!parado} onClick={() => fazer('desfazer', () => mudarAudios(canal, formato, video, { desfazer: true }), 'A lista voltou ao que estava valendo')}>Desfazer</button>}
        </div>
      )}
      {liberado && !enviando && !voz.pendente && !voz.gerando && voz.erro && arquivos.length > 0 && (
        <div className="vt-acoes"><button disabled={!parado} onClick={cortar}>Tentar o corte de novo</button></div>
      )}
      {liberado && voz.arquivo && !voz.pendente && !voz.gerando && !voz.pronta && !voz.erro && <p className="apagado">Recebido. O corte pelo roteiro começa em instantes.</p>}

      {liberado && !enviando && (
        arquivos.length ? (
          <>
            <Soltar menor titulo="Acrescentar áudio" texto={voz.gerando ? 'Um ou vários. Entra assim que o corte de agora terminar.' : 'Um ou vários: complemento, frase que faltou ou regravação.'} aoReceber={(l) => enviar(l)} />
            <div className="vt-acoes">
              <button disabled={!parado} onClick={() => trocarTudo.current.click()}>Substituir tudo</button>
              <Escolher ref={trocarTudo} aoReceber={(l) => enviar(l, true)} />
            </div>
          </>
        ) : (
          <Soltar titulo="Enviar o áudio pronto" texto="Clique ou solte aqui, um arquivo ou vários que se completam. É a voz final; o que estiver fora do roteiro é cortado e os originais ficam guardados." aoReceber={(l) => enviar(l)} />
        )
      )}

      {/* O corte à mão: disponível assim que houve um corte, mesmo recusado, e em qualquer passo depois dele. */}
      {liberado && voz.arquivo && voz.ajuste && !voz.gerando && !voz.pendente && (voz.pronta || voz.erro) && (
        <div className={`vt-ajuste${voz.ajuste.pendente ? ' vt-novo' : ''}`}>
          <div className="vt-linha">
            <div>
              <b>Faixa de áudio</b>
              <small>{voz.ajuste.pendente ? 'Há um corte que ainda não está no vídeo: ouça e aplique.' : 'O corte saiu errado? Arraste as bordas, devolva o que faltou, tire o que sobrou ou troque a tomada de uma frase.'}</small>
            </div>
            <button className={ajustando ? '' : 'principal'} aria-expanded={ajustando} onClick={() => setAjustando(!ajustando)}>{ajustando ? 'Fechar o ajuste' : 'Ajustar o corte'}</button>
          </div>
          {ajustando && <RevisaoDaVoz vertical {...{ canal, formato, video, avisar }} resumo={{ n: 0, revisao: voz.ajuste.revisao }} mudou={atualizar} complementar={() => complemento.current?.click()} bloqueio={trabalhando ? `O vídeo está em trabalho agora (${trabalhando}). O ajuste fica guardado: aplique quando terminar.` : ''} />}
          <Escolher ref={complemento} aoReceber={(l) => enviar(l)} />
        </div>
      )}

      {voz.avisos.map((a) => <p key={a} className="ruim">{a}</p>)}
      {voz.capitulos.filter((c) => c.estado === 'pronto').map((c) => (
        <div key={c.n} className="vt-capitulo">
          <span>{c.titulo} · {tempo(c.duracao)}</span>
          <audio controls preload="none" src={urlDoAudio(canal, formato, video, c.n, c.versao)} />
        </div>
      ))}
      {aviso && <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.titulo ? <><b>{aviso.erro ? '⚠' : '✓'} {aviso.titulo}</b><br />{aviso.texto}</> : aviso.texto}</span>
          {aviso.acao && <button type="button" onClick={() => { setAviso(null); aviso.acao.fazer() }}>{aviso.acao.nome}</button>}
        </div>}
    </section>
  )
}
