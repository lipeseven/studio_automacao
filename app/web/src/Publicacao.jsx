import { useEffect, useRef, useState } from 'react'
import { publicarVideo } from './api.js'
import { CreditosDosSons } from './Sons.jsx'
import { DocumentoDeArte } from './DocumentoDeArte.jsx'

const SELO = { feito: '✓ feito', rodando: 'rodando…', erro: 'falhou', parado: 'na espera' }

// Último passo: o Felipe diz que o vídeo foi ao ar e a Oficina aprende, guarda e só no fim apaga a pasta.
export function Publicacao({ canal, formato, video, titulo, pub, recarregar, mudou }) {
  const [confirmando, setConfirmando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [link, setLink] = useState(pub.link ?? '')
  const antes = useRef(pub.estado)

  // Falha avisa ali, onde o Felipe está olhando. O sucesso troca a tela inteira (ver Video.jsx).
  useEffect(() => {
    if (antes.current === 'rodando' && pub.estado === 'erro') setAviso(pub.erro)
    if (pub.estado === 'rodando') setAviso(null)
    antes.current = pub.estado
  }, [pub])

  const publicar = async () => {
    setOcupado(true)
    setAviso(null)
    try {
      await publicarVideo(canal, formato, video, link)
      setConfirmando(false)
    } catch (e) {
      setAviso(e.message)
    }
    await recarregar()
    mudou()
    setOcupado(false)
  }

  const rodando = pub.estado === 'rodando'
  const feitos = pub.passos.filter((p) => p.estado === 'feito').length
  const agora = pub.passos.find((p) => p.estado === 'rodando')
  return (
    <section className="roteiro cartao-roteiro vz-painel" id="painel-publicacao" aria-label="Publicação">
      <header className="vz-topo">
        <div>
          <h2>Publicação</h2>
          <p>Depois que o vídeo foi ao ar: a Oficina aprende com o que você mudou, guarda o resumo e as peças novas e, só no fim, apaga a pasta.</p>
        </div>
        <span className={`vz-selo ${rodando ? 'roda' : ''}`}>{rodando ? 'Publicando…' : pub.estado === 'erro' ? 'Parou' : 'Esperando você'}</span>
        {!confirmando && <button className="principal" disabled={rodando || ocupado} onClick={() => setConfirmando(true)}>{pub.estado === 'erro' ? 'Continuar de onde parou' : 'Vídeo publicado'}</button>}
      </header>
      <label className="pb-link">
        <span>Link do vídeo publicado</span>
        <input type="url" value={link} disabled={rodando || ocupado} placeholder="https://youtu.be/…" onChange={(e) => setLink(e.target.value)} />
      </label>
      {confirmando && !rodando && (
        <div className="pb-confirma" role="alertdialog" aria-label="Confirmar publicação">
          <p>
            No fim, a pasta inteira de <b>{titulo}</b> é apagada, inclusive o vídeo renderizado e os áudios, e <b>não dá para desfazer</b>. Ficam {formato !== 'vertical' && 'a capa, '}o resumo em texto, as regras propostas e as peças novas. Se algum passo falhar, nada é apagado.
          </p>
          <button className="perigo" disabled={ocupado} onClick={publicar}>{ocupado ? 'Começando…' : 'Já foi ao ar: concluir e apagar a pasta'}</button>
          <button disabled={ocupado} onClick={() => setConfirmando(false)}>Cancelar</button>
        </div>
      )}
      {rodando && (
        <div className="vz-barra" role="progressbar" aria-valuenow={feitos} aria-valuemin={0} aria-valuemax={pub.passos.length} aria-label="Publicando">
          <i style={{ width: `${Math.max(6, (feitos / pub.passos.length) * 100)}%` }} />
          <span>{agora?.nome ?? 'Começando'} · {feitos}/{pub.passos.length}</span>
        </div>
      )}
      {pub.estado === 'erro' && <p className="ruim" role="alert">{pub.erro} Nada foi apagado.</p>}
      <CreditosDosSons texto={pub.creditos} />
      <ol className="vz-lista">
        {pub.passos.map((p) => (
          <li key={p.id} className={`vz-cap ${{ feito: 'pronto', rodando: 'gerando', erro: 'erro' }[p.estado] ?? ''}`}>
            <div className="vz-cap-topo"><b>{p.nome}</b><small /><span className="vz-estado">{SELO[p.estado]}</span></div>
          </li>
        ))}
      </ol>
      {aviso && (
        <div className="aviso-flutuante erro" role="status">
          <span><b>⚠ A publicação parou</b><br />{aviso}</span>
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </section>
  )
}

export function Publicado({ canal, formato, titulo, pub, voltar }) {
  return (
    <section className="roteiro cartao-roteiro vz-painel pb-fim" role="status">
      <h2>✓ {titulo} publicado</h2>
      <p>{pub.regras ? `${pub.regras} ${pub.regras === 1 ? 'regra nova espera' : 'regras novas esperam'} você em "Regras aprendidas".` : 'Nenhuma regra nova desta vez.'} {pub.pecas ? `${pub.pecas} ${pub.pecas === 1 ? 'peça entrou' : 'peças entraram'} na biblioteca.` : 'Nenhuma peça nova entrou na biblioteca.'}</p>
      <p>{formato === 'vertical' ? 'O resumo ficou guardado' : 'O resumo e a capa ficaram guardados'} e a pasta do vídeo foi apagada.</p>
      {pub.link && <p><a href={pub.link} target="_blank" rel="noreferrer">Abrir o vídeo no ar</a></p>}
      <CreditosDosSons texto={pub.creditos} />
      <DocumentoDeArte canal={canal} formato={formato} />
      <button className="principal" onClick={voltar}>Voltar ao quadro</button>
    </section>
  )
}
