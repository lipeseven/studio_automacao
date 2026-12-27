import { useEffect, useRef, useState } from 'react'
import { aprovarRascunho, gerarRascunho, urlDoRascunho } from './api.js'

// Rascunho de um formato com montagem própria: andamento, prévia, pedido de ajuste ao Diretor e aprovação.
export function MontagemPropria({ canal, formato, video, rasc, recarregar, mudou }) {
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(null)
  const temporizador = useRef(null)
  const gerandoAntes = useRef(rasc.gerando)

  const avisar = (texto, erro = false) => {
    clearTimeout(temporizador.current)
    setAviso({ texto, erro })
    temporizador.current = setTimeout(() => setAviso(null), erro ? 15000 : 7000)
  }
  useEffect(() => () => clearTimeout(temporizador.current), [])
  useEffect(() => {
    if (gerandoAntes.current && !rasc.gerando) {
      avisar(rasc.erro || `Rascunho v${rasc.numero} pronto`, !!rasc.erro)
      mudou?.()
    }
    gerandoAntes.current = rasc.gerando
  }, [rasc])

  const fazer = async (feito, acao) => {
    setOcupado(true)
    try {
      await acao()
      await recarregar()
      mudou?.()
      avisar(feito)
    } catch (e) {
      avisar(e.message, true)
    } finally {
      setOcupado(false)
    }
  }
  const gerar = (opcoes, feito) => fazer(feito, () => gerarRascunho(canal, formato, video, opcoes))
  const parado = !rasc.gerando && !ocupado
  return (
    <section className="roteiro cartao-roteiro rs-painel" id="painel-rascunho" aria-label="Rascunho">
      <header className="rs-topo">
        <div>
          <h2>Rascunho{rasc.numero > 0 && <span className="rs-versao">v{rasc.numero}</span>}</h2>
          <p>O vídeo é escrito pelo Diretor a partir do roteiro e do áudio. Assista, peça ajustes e aprove.</p>
        </div>
        <span className={`rs-estado ${rasc.gerando ? 'roda' : rasc.pronta ? 'ok' : rasc.erro ? 'ruim' : ''}`}>{rasc.gerando ? 'Montando…' : rasc.pronta ? (rasc.aprovada ? '✓ Aprovado' : 'Pronto para assistir') : rasc.erro ? 'Falhou' : 'Pendente'}</span>
      </header>
      {rasc.gerando && (
        <div className="rs-barra" role="progressbar" aria-label="Montando o vídeo">
          <i style={rasc.feitos ? { width: `${Math.max(8, rasc.feitos)}%`, animation: 'none' } : undefined} />
          <span>{rasc.mensagem || 'Montando o vídeo'}</span>
        </div>
      )}
      {rasc.erro && !rasc.gerando && <p className="ruim">{rasc.erro}</p>}
      {rasc.versao > 0 && !rasc.gerando && <video className="mp-video" controls preload="metadata" src={urlDoRascunho(canal, formato, video, rasc.versao)} />}
      {rasc.numero > 0 && (
        <div className="mp-ajuste">
          <b>Pedir um ajuste ao Diretor</b>
          <textarea rows={3} maxLength={1500} value={texto} disabled={!parado} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: aos 0:12 a câmera passa rápido demais; o número 1962 pode ficar maior" />
          <button disabled={!parado || texto.trim().length < 8} onClick={() => gerar({ ajuste: texto.trim() }, 'Pedido enviado ao Diretor').then(() => setTexto(''))}>Pedir ajuste (usa Claude)</button>
        </div>
      )}
      {rasc.ajustes.length > 0 && (
        <ul className="mp-pedidos">
          {rasc.ajustes.slice(-4).reverse().map((a) => <li key={a.quando} className={a.feito ? 'feito' : ''}><span>{a.feito ? '✓ Feito' : rasc.gerando ? 'Fazendo…' : 'Pendente'}</span> {a.texto}</li>)}
        </ul>
      )}
      <div className="dr-botoes">
        {!rasc.gerando && !rasc.numero && !rasc.erro && <button className="principal" disabled={ocupado} onClick={() => gerar({}, 'O Diretor começou a escrever o vídeo')}>Montar o vídeo</button>}
        {!rasc.gerando && rasc.erro && <button disabled={ocupado} onClick={() => gerar({}, 'Continuando de onde parou')}>Tentar de novo</button>}
        {rasc.numero > 0 && <button disabled={!parado} onClick={() => gerar({ semClaude: true }, 'Renderizando o que mudou')}>Renderizar alterações (sem Claude)</button>}
        {rasc.pronta && !rasc.aprovada && <button className="principal" disabled={ocupado} onClick={() => fazer('Vídeo aprovado', () => aprovarRascunho(canal, formato, video))}>Aprovar o vídeo</button>}
      </div>
      {aviso && (
        <div className={`aviso-flutuante${aviso.erro ? ' erro' : ''}`} role="status">
          <span>{aviso.erro ? '⚠' : '✓'} {aviso.texto}</span>
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}
