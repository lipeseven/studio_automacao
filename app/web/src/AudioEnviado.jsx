import { useState } from 'react'
import { enviarAudioDoVideo, urlDoAudio } from './api.js'

const tempo = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

// Vertical: o áudio pronto é a voz final. Envio, andamento do corte e o que saiu.
export function AudioEnviado({ canal, formato, video, voz, recarregar, mudou, liberado }) {
  const [pct, setPct] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [alvo, setAlvo] = useState(false)
  const enviar = async (arquivo) => {
    if (!liberado || !arquivo || pct !== null) return
    setPct(0)
    setAviso(null)
    try {
      await enviarAudioDoVideo(canal, formato, video, arquivo, setPct)
      setAviso({ texto: `“${arquivo.name}” recebido` })
    } catch (e) {
      setAviso({ texto: e.message, erro: true })
    } finally {
      setPct(null)
      recarregar()
      mudou()
    }
  }
  const ocupado = pct !== null || voz.gerando
  return (
    <section className="roteiro cartao-roteiro" id="painel-audio" aria-label="Áudio">
      <div className="roteiro-cab">
        <h2>Áudio</h2>
        {voz.pronta && <em className="fps">{tempo(voz.duracao)}{voz.original ? ` de ${tempo(voz.original)} enviados` : ''}</em>}
      </div>
      {!liberado && <p className="apagado">Liberado depois que o roteiro for conferido e aprovado.{voz.arquivo ? ` O áudio já enviado (${voz.arquivo.nome}) continua guardado.` : ''}</p>}
      {liberado && !ocupado && (
        <label
          className={`vt-soltar${alvo ? ' alvo' : ''}`}
          onDragOver={(e) => (e.preventDefault(), setAlvo(true))}
          onDragLeave={() => setAlvo(false)}
          onDrop={(e) => (e.preventDefault(), setAlvo(false), enviar(e.dataTransfer.files[0]))}
        >
          <b>{voz.arquivo ? 'Trocar o áudio' : 'Enviar o áudio pronto'}</b>
          <small>{voz.arquivo ? `Atual: ${voz.arquivo.nome}` : 'Clique ou solte aqui. É a voz final; o que estiver fora do roteiro é cortado e o original fica guardado.'}</small>
          <input type="file" accept="audio/*,.m4a,.opus,.mp4,.webm" hidden onChange={(e) => (enviar(e.target.files[0]), (e.target.value = ''))} />
        </label>
      )}
      {pct !== null && (
        <div className="vz-barra" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Enviando o áudio">
          <i style={{ width: `${Math.max(pct, 4)}%` }} />
          <span>Enviando · {pct}%</span>
        </div>
      )}
      {voz.gerando && (
        <>
          <p className="apagado">{voz.etapa}…</p>
          <i className="barra-envio indefinida"><i style={{ width: '35%' }} /></i>
        </>
      )}
      {voz.erro && <p className="ruim">{voz.erro}</p>}
      {liberado && voz.arquivo && !voz.gerando && !voz.pronta && !voz.erro && <p className="apagado">Recebido. O corte pelo roteiro começa com a capa aprovada.</p>}
      {voz.avisos.map((a) => <p key={a} className="ruim">{a}</p>)}
      {voz.capitulos.filter((c) => c.estado === 'pronto').map((c) => (
        <div key={c.n} className="vt-capitulo">
          <span>{c.titulo} · {tempo(c.duracao)}</span>
          <audio controls preload="none" src={urlDoAudio(canal, formato, video, c.n, c.versao)} />
        </div>
      ))}
      {aviso && <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">{aviso.texto}</div>}
    </section>
  )
}
