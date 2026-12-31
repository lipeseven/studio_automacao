import { useEffect, useRef, useState } from 'react'
import { corrigirCapa } from './api.js'

// "Pedir correção ao Claude", igual na grade e na thumb: o botão do topo e o painel (campo, andamento e resposta).
export function useCorrecaoDaCapa({ canal, formato, video, capa, recarregar, fazer, ocupado, exemplo, terminou }) {
  const [pedindo, setPedindo] = useState(false)
  const [pedido, setPedido] = useState('')
  const correcao = capa?.correcao
  const corrigindo = correcao?.estado === 'rodando'
  const antes = useRef(false)
  useEffect(() => {
    if (!corrigindo) {
      if (antes.current && correcao) terminou(correcao)
      antes.current = false
      return undefined
    }
    antes.current = true
    const t = setInterval(recarregar, 2000)
    return () => clearInterval(t)
  }, [corrigindo])

  const botao = <button disabled={ocupado || corrigindo} aria-expanded={pedindo} onClick={() => setPedindo(!pedindo)}>Pedir correção ao Claude</button>
  const painel = (
    <>
      {pedindo && (
        <form className="cp-pedido" onSubmit={(e) => { e.preventDefault(); fazer('Pedido enviado ao Claude', () => corrigirCapa(canal, formato, video, pedido)).then(() => { setPedindo(false); setPedido('') }) }}>
          <textarea value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder={`O que está errado na capa? Ex.: ${exemplo}`} maxLength={2000} rows={3} autoFocus />
          <div className="cp-acoes">
            <button className="principal" disabled={!pedido.trim() || ocupado}>Enviar</button>
            <button type="button" onClick={() => setPedindo(false)}>Cancelar</button>
          </div>
        </form>
      )}
      {corrigindo && <div className="cp-barra" role="progressbar" aria-label="Claude corrigindo a capa"><i /><span>{correcao.etapa}… {Math.max(0, Math.round((Date.now() - correcao.inicio) / 1000))} s</span></div>}
      {correcao && !corrigindo && !capa.aprovada && (
        <div className={`cp-resposta${correcao.estado === 'erro' ? ' cp-resposta-erro' : ''}`}>
          <b>Seu pedido:</b> {correcao.pedido}<br />
          {correcao.estado === 'erro' ? <><b>Falhou:</b> {correcao.erro}</> : <><b>Claude:</b> {correcao.resposta}</>}
        </div>
      )}
    </>
  )
  return { botao, painel }
}

// Imagem que a correção trouxe da internet e ainda espera o Felipe.
export function ImagemAConfirmar({ pagina, ocupado, decidir }) {
  return (
    <div className="cp-confirmar">
      <span>Imagem da internet, a confirmar{pagina && <> · <a href={pagina} target="_blank" rel="noreferrer">ver origem</a></>}</span>
      <button className="principal" disabled={ocupado} onClick={() => decidir(true)}>Confirmar</button>
      <button className="cp-perigo" disabled={ocupado} onClick={() => decidir(false)}>Descartar</button>
    </div>
  )
}
