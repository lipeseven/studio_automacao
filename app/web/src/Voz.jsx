import { useEffect, useRef, useState } from 'react'
import { gerarVoz, urlDoAudio } from './api.js'

const tempo = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`)

export function Voz({ canal, formato, video, voz, recarregar, mudou }) {
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState('')
  const [aviso, setAviso] = useState(null)
  const [piscou, setPiscou] = useState(null)
  const temporizador = useRef(null)
  const gerandoAntes = useRef(false)

  const avisar = (texto, extra = {}) => {
    clearTimeout(temporizador.current)
    setAviso({ texto, ...extra })
    temporizador.current = setTimeout(() => setAviso(null), extra.ms ?? 7000)
  }
  useEffect(() => () => clearTimeout(temporizador.current), [])

  // Quando a geração termina (com sucesso ou erro) avisa ali, onde o Felipe está olhando.
  useEffect(() => {
    if (!voz) return
    if (gerandoAntes.current && !voz.gerando) {
      if (voz.erro) avisar(voz.erro, { erro: true, titulo: 'A voz guia falhou', ms: 15000 })
      else if (voz.pronta) { avisar(`${voz.total} ${voz.total === 1 ? 'capítulo' : 'capítulos'} narrados, ${tempo(voz.duracao)} no total, uma voz só`, { titulo: 'Voz guia pronta' }); setPiscou({ n: null, t: Date.now() }) }
      mudou?.()
    }
    gerandoAntes.current = voz.gerando
  }, [voz])

  const gerar = async (opcoes, texto) => {
    setFalha('')
    setOcupado(true)
    try {
      await gerarVoz(canal, formato, video, opcoes)
      await recarregar()
      avisar(texto)
    } catch (e) {
      setFalha(e.message)
      avisar(e.message, { erro: true, titulo: 'Não deu certo', ms: 10000 })
    } finally {
      setOcupado(false)
    }
  }

  if (!voz) return null
  const pct = voz.total ? Math.round((voz.prontos / voz.total) * 100) : 0
  return (
    <section className="roteiro cartao-roteiro vz-painel" id="painel-voz" aria-label="Voz guia">
      <header className="vz-topo">
        <div>
          <h2>Voz guia</h2>
          <p>
            Um áudio por capítulo, sempre com a mesma voz
            {voz.voz && <> · <code>{voz.voz.motor}</code> <code>{voz.voz.modelo}</code></>}
          </p>
        </div>
        <span className={`vz-selo ${voz.pronta ? 'ok' : voz.gerando ? 'roda' : ''}`}>
          {voz.pronta ? `✓ Pronta · ${tempo(voz.duracao)}` : voz.gerando ? 'Gerando…' : 'Pendente'}
        </span>
        <button disabled={ocupado || voz.gerando || !voz.configurada || !!voz.aviso} onClick={() => gerar(voz.pronta ? { tudo: true } : {}, voz.pronta ? 'Refazendo todos os capítulos' : 'Gerando a voz guia')}>
          {voz.pronta ? 'Refazer tudo' : voz.prontos ? 'Continuar' : 'Gerar voz guia'}
        </button>
      </header>
      {voz.aviso && <p className="vz-aviso" role="alert">{voz.aviso}</p>}
      {(voz.gerando || ocupado) && (
        <div className="vz-barra" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Gerando a voz guia">
          <i style={{ width: `${Math.max(pct, 6)}%` }} />
          <span>Gerando a voz guia · {voz.prontos}/{voz.total} capítulos</span>
        </div>
      )}
      {(falha || voz.erro) && !voz.gerando && <p className="ruim">{falha || voz.erro}</p>}
      <ul className={`vz-lista${piscou ? ' vz-piscou' : ''}`} key={piscou?.t ?? 0}>
        {voz.capitulos.map((c) => (
          <li key={c.n} className={`vz-cap ${c.estado}`}>
            <div className="vz-cap-topo">
              <b>{c.titulo}</b>
              <small>{c.palavras} palavras</small>
              <span className="vz-estado">{c.refazendo ? 'gerando…' : { pronto: `✓ ${tempo(c.duracao)}`, gerando: 'gerando…', erro: 'falhou', pendente: 'na espera' }[c.estado]}</span>
              <button disabled={ocupado || c.refazendo || !!voz.aviso} onClick={() => gerar({ refazer: c.n }, `Refazendo o capítulo "${c.titulo}"`)}>Refazer</button>
            </div>
            {c.estado === 'pronto' && <audio controls preload="none" src={urlDoAudio(canal, formato, video, c.n, c.versao)} />}
            {c.erro && <p className="ruim">{c.erro}</p>}
          </li>
        ))}
      </ul>
      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.titulo ? <><b>{aviso.erro ? '⚠' : '✓'} {aviso.titulo}</b><br />{aviso.texto}</> : `✓ ${aviso.texto}`}</span>
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}
