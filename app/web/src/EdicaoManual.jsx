import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { EnquadreDaArte } from './Enquadre.jsx'

// Janela da edição manual de uma cena: tudo que o Felipe ajusta à mão, sem Claude, fica aqui dentro (hoje: enquadramento da arte).
// Recurso manual novo entra como mais uma seção desta janela, não no editor da cena. Tem o próprio "Salvar", que grava só o que mudou aqui.
export function EdicaoManual({ canal, cena, palavras, arte, aspecto, salvar, fechar, ocupado }) {
  const [patch, setPatch] = useState({})
  const [confirmando, setConfirmando] = useState(false)
  const mudou = Object.keys(patch).length > 0
  const tenta = () => { if (mudou && !confirmando) setConfirmando(true); else fechar() }
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') tenta() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
  const secoes = []
  if (arte) secoes.push(<EnquadreDaArte key="enquadre" canal={canal} item={arte[2]} props={{ ...cena.props, ...patch }} cena={cena} palavras={palavras} aspecto={aspecto} ocupado={ocupado} aoMudar={(p) => setPatch((r) => ({ ...r, ...p }))} />)
  return createPortal(
    <div className="em-fundo" role="dialog" aria-modal="true" aria-label="Edição manual da cena" onMouseDown={(e) => e.target === e.currentTarget && tenta()}>
      <div className="em-janela">
        <header className="em-topo">
          <div><b>Edição manual</b><small>Cena {Math.floor(cena.inicio / 60)}:{String(Math.floor(cena.inicio % 60)).padStart(2, '0')} · {cena.peca} · não usa o Claude</small></div>
          <button type="button" className="em-fechar" onClick={tenta} aria-label="Fechar">×</button>
        </header>
        <div className="em-corpo">
          {secoes.length ? secoes : <p className="em-vazio">Esta cena ainda não tem recursos manuais: a peça dela não usa uma arte com zoom e foco.</p>}
        </div>
        <footer className="em-pe">
          {confirmando && <span className="em-aviso">Há ajustes não salvos. Clique em "Fechar sem salvar" para descartar.</span>}
          <button type="button" className="principal" disabled={!mudou || ocupado} onClick={() => salvar({ props: patch, midia: {}, inicio: cena.inicio, fim: cena.fim }, fechar)}>Salvar</button>
          {mudou && <button type="button" disabled={ocupado} onClick={() => { setPatch({}); setConfirmando(false) }}>Desfazer</button>}
          <button type="button" onClick={() => (mudou && !confirmando ? setConfirmando(true) : fechar())}>{confirmando ? 'Fechar sem salvar' : 'Fechar'}</button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
