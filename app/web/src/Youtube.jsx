// Quadro "Para o YouTube": o arquivo final, a descrição com os capítulos e as hashtags, prontos para copiar.
import { useEffect, useRef, useState } from 'react'
import { abrirPastaDoFinal, gerarTextosDoYoutube, verCapaB, verYoutube } from './api.js'
import { Thumb } from './Thumb.jsx'
import { useAtualizado } from './useAtualizado.js'

function Gerando({ desde }) {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t) }, [])
  return (
    <div className="conferindo" role="status">
      <div className="conferindo-topo"><b>O Sonnet está escrevendo os textos da publicação</b><span>{Math.max(0, Math.round((agora - new Date(desde).getTime()) / 1000))}s</span></div>
      <i className="barra-conferindo"><i /></i>
    </div>
  )
}

function CapaB({ canal, formato, video }) {
  const [capa, erro, recarregar] = useAtualizado(() => verCapaB(canal, formato, video), [canal, formato, video])
  if (erro) return <p className="ruim" role="alert">{erro}</p>
  if (!capa) return <div className="cp-barra" role="progressbar" aria-label="Montando a capa B"><i /><span>Montando a capa B…</span></div>
  return <Thumb b canal={canal} formato={formato} video={video} capa={capa} recarregar={recarregar} />
}

export function Youtube({ canal, formato, video, versao, creditos }) {
  const [y, erro, recarregar] = useAtualizado(() => verYoutube(canal, formato, video), [canal, formato, video, versao])
  const [aviso, setAviso] = useState('')
  const [falha, setFalha] = useState('')
  const [capaB, setCapaB] = useState(false)
  const pediu = useRef('')
  const gerar = () => { setFalha(''); gerarTextosDoYoutube(canal, formato, video).then(recarregar).catch((e) => setFalha(e.message)) }
  // Sem textos (ou de antes do comentário e das tags): escreve sozinho, uma vez.
  useEffect(() => {
    if (y && y.pronto && (!y.descricao || y.comentario === '') && !y.gerando && !y.erro && pediu.current !== video) { pediu.current = video; gerar() }
  }, [y])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 5000); return () => clearTimeout(t) }, [aviso])
  if (erro) return <p className="ruim">{erro}</p>
  if (!y || !y.pronto) return null

  const tempos = y.capitulos.map((c) => `${c.tempo} ${c.nome}`).join('\n')
  const tags = y.hashtags.join(' ')
  const palavras = (y.tags ?? []).join(', ')
  const tudo = [y.descricao, creditos, tempos, tags && `----------- hashtags -----------\n${tags}`].filter(Boolean).join('\n\n')
  const copiar = (texto, oque) => navigator.clipboard.writeText(texto).then(() => setAviso(`${oque} copiado`), () => setFalha('O navegador não deixou copiar: selecione o texto e copie.'))
  const pasta = () => { setFalha(''); abrirPastaDoFinal(canal, formato, video).then((r) => setAviso(`Pasta aberta com “${r.arquivo}” selecionado`)).catch((e) => setFalha(e.message)) }
  const bloco = (titulo, texto, oque) => texto && (
    <div className="yt-bloco">
      <div className="yt-cab"><h3>{titulo}</h3><button type="button" onClick={() => copiar(texto, oque)}>Copiar</button></div>
      <pre>{texto}</pre>
    </div>
  )

  return (
    <>
    <section className="roteiro yt" id="painel-youtube">
      <header className="roteiro-cab">
        <h2>Para o YouTube</h2>
        <div className="roteiro-botoes">
          <button type="button" onClick={pasta}>Ir para a pasta do vídeo</button>
          {formato !== 'vertical' && <button type="button" aria-expanded={capaB} onClick={() => setCapaB(!capaB)}>{capaB ? 'Fechar a capa B' : y.capaB ? 'Ver a capa B' : 'Criar capa B (teste A/B)'}</button>}
          <button type="button" disabled={!!y.gerando} onClick={gerar}>Escrever de novo</button>
          <button type="button" className="principal" disabled={!y.descricao} onClick={() => copiar(tudo, 'Descrição completa')}>Copiar descrição completa</button>
        </div>
      </header>
      {(falha || y.erro) && <p className="ruim" role="alert">{falha || y.erro}</p>}
      {y.gerando && <Gerando desde={y.gerando.desde} />}
      {y.desatualizado && !y.gerando && <p className="ruim">O roteiro mudou depois destes textos: use “Escrever de novo”.</p>}
      <div className="yt-grade">
        <div className="yt-descricao">{bloco('Descrição completa', tudo, 'Descrição completa')}</div>
        <div className="yt-lado">
          {bloco('Tags (campo "Tags" do YouTube)', palavras, 'Tags')}
          {bloco('Comentário fixado', y.comentario, 'Comentário')}
        </div>
      </div>
      {aviso && <div className="aviso-flutuante" role="status"><span>✓ {aviso}</span></div>}
    </section>
    {capaB && <CapaB canal={canal} formato={formato} video={video} />}
    </>
  )
}
