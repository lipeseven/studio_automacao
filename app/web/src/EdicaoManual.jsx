import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { EnquadreDaArte } from './Enquadre.jsx'
import { InicioDoVideo } from './InicioDoVideo.jsx'

// Janela da edição manual de uma cena: tudo que o Felipe ajusta à mão, sem Claude, fica aqui dentro (hoje: enquadramento da arte).
// Recurso manual novo entra como mais uma seção desta janela, não no editor da cena. Tem o próprio "Salvar", que grava só o que mudou aqui.
export function EdicaoManual({ canal, cena, palavras, arte, aspecto, artes = [], videos = [], salvar, fechar, ocupado }) {
  const [patch, setPatch] = useState({})
  const [confirmando, setConfirmando] = useState(false)
  const [aba, setAba] = useState(0)
  const [cortes, setCortes] = useState({})
  const mudou = Object.keys(patch).length > 0 || Object.keys(cortes).length > 0
  const tenta = () => { if (mudou && !confirmando) setConfirmando(true); else fechar() }
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') tenta() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
  const secoes = []
  if (arte) secoes.push(<EnquadreDaArte key="enquadre" canal={canal} item={arte[2]} props={{ ...cena.props, ...patch }} cena={cena} palavras={palavras} aspecto={aspecto} ocupado={ocupado} aoMudar={(p) => setPatch((r) => ({ ...r, ...p }))} />)
  // Várias artes: uma aba por imagem. O enquadramento fala sempre os nomes comuns; aqui eles viram os campos daquela imagem.
  if (artes.length) {
    const a = artes[Math.min(aba, artes.length - 1)]
    const atuais = { ...cena.props, ...patch }
    const dela = Object.fromEntries(Object.entries(a.nomes).filter(([, real]) => atuais[real] !== undefined).map(([base, real]) => [base, atuais[real]]))
    secoes.length = 0
    secoes.push(
      <div key="abas" className="em-abas" role="tablist" aria-label="Imagens da cena">
        {artes.map((x, i) => <button key={x.rotulo} type="button" role="tab" aria-selected={x === a} className={x === a ? 'ativa' : ''} onClick={() => setAba(i)}>{x.rotulo}</button>)}
      </div>,
      <EnquadreDaArte key={`enquadre-${a.rotulo}`} canal={canal} item={a.item} props={dela} cena={cena} palavras={palavras} aspecto={a.aspecto} ocupado={ocupado}
        aoMudar={(p) => setPatch((r) => ({ ...r, ...Object.fromEntries(Object.entries(p).map(([base, v]) => [a.nomes[base], v])) }))} />,
    )
  }
  // O vídeo vem primeiro: quando a cena tem um, é ele que aparece.
  for (const v of [...videos].reverse()) {
    const inicio = cena.inicios?.[v.arquivo] ?? (['video', 'midia'].includes(v.campo) ? cena.props.videoInicio : cena.props[`${v.campo}Inicio`]) ?? 0
    const atuais = cortes[v.campo] ?? cena.trechos?.[v.arquivo] ?? [{ de: inicio, ate: inicio + (cena.fim - cena.inicio) }]
    secoes.unshift(<InicioDoVideo key={`inicio-${v.campo}`} canal={canal} item={v.item} rotulo={v.rotulo} trechos={atuais} duracaoDaCena={cena.fim - cena.inicio} ocupado={ocupado} aoMudar={(lista) => setCortes((r) => ({ ...r, [v.campo]: lista }))} />)
  }
  return createPortal(
    <div className="em-fundo" role="dialog" aria-modal="true" aria-label="Edição manual da cena" onMouseDown={(e) => e.target === e.currentTarget && tenta()}>
      <div className="em-janela">
        <header className="em-topo">
          <div><b>Edição manual</b><small>Cena {Math.floor(cena.inicio / 60)}:{String(Math.floor(cena.inicio % 60)).padStart(2, '0')} · {cena.peca} · não usa o Claude</small></div>
          <button type="button" className="em-fechar" onClick={tenta} aria-label="Fechar">×</button>
        </header>
        <div className="em-corpo">
          {secoes.length ? secoes : <p className="em-vazio">Esta cena ainda não tem recursos manuais: a peça dela não usa vídeo nem uma arte com zoom e foco.</p>}
        </div>
        <footer className="em-pe">
          {confirmando && <span className="em-aviso">Há ajustes não salvos. Clique em "Fechar sem salvar" para descartar.</span>}
          <button type="button" className="principal" disabled={!mudou || ocupado} onClick={() => salvar({ props: patch, midia: {}, inicios: Object.fromEntries(Object.entries(cortes).map(([c, l]) => [c, l[0].de])), trechos: cortes, inicio: cena.inicio, fim: cena.fim }, fechar)}>Salvar</button>
          {mudou && <button type="button" disabled={ocupado} onClick={() => { setPatch({}); setCortes({}); setConfirmando(false) }}>Desfazer</button>}
          <button type="button" onClick={() => (mudou && !confirmando ? setConfirmando(true) : fechar())}>{confirmando ? 'Fechar sem salvar' : 'Fechar'}</button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
