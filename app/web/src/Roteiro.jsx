import { useState } from 'react'
import { aprovarRoteiro, conferirRoteiroDeNovo, decidirAchado, enviarRoteiro, verRoteiro } from './api.js'
import { useAtualizado } from './useAtualizado.js'

// As três portas do roteiro. Só a primeira existe por enquanto.
const MODOS = [
  { id: 'pronto', nome: 'Já tenho o roteiro', ajuda: 'Você envia; o estúdio confere os fatos.' },
  { id: 'tema', nome: 'A partir de um tema', ajuda: 'Em breve: o estúdio pesquisa e escreve.', bloqueado: true },
  { id: 'modelar', nome: 'Modelar um vídeo', ajuda: 'Em breve: adaptar um vídeo pronto, sem tradução 1:1.', bloqueado: true },
]

export function Roteiro({ canal, formato, video, mudou }) {
  const [r, erro, recarregar] = useAtualizado(() => verRoteiro(canal, formato, video), [canal, formato, video])
  const [texto, setTexto] = useState('')
  const [falha, setFalha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [reenviar, setReenviar] = useState(false)

  const fazer = async (acao) => {
    setFalha('')
    setOcupado(true)
    try {
      await acao()
      setReenviar(false)
    } catch (e) {
      setFalha(e.message)
    }
    setOcupado(false)
    await recarregar()
    mudou?.()
  }
  const abrirArquivo = (e) => {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    if (!/\.(txt|md)$/i.test(arquivo.name)) return setFalha('Envie um arquivo .txt (ou .md).')
    arquivo.text().then(setTexto)
    e.target.value = ''
  }

  if (erro) return <p className="ruim">{erro}</p>
  if (!r) return null
  const pendentes = r.achados.filter((a) => !a.decisao).length

  return (
    <section className="roteiro">
      <h2>Roteiro</h2>
      {falha && <p className="ruim">{falha}</p>}

      {(r.etapa === 'vazio' || reenviar) && (
        <>
          <div className="modos">
            {MODOS.map((m) => (
              <button key={m.id} className="modo" aria-pressed={m.id === 'pronto'} disabled={m.bloqueado} title={m.ajuda}>
                <b>{m.nome}</b>
                <small>{m.ajuda}</small>
              </button>
            ))}
          </div>
          <textarea
            className="roteiro-texto"
            placeholder="Cole o roteiro aqui ou escolha um arquivo .txt"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={10}
          />
          <div className="roteiro-acoes">
            <label className="botao-arquivo">
              Escolher .txt
              <input type="file" accept=".txt,.md,text/plain" onChange={abrirArquivo} hidden />
            </label>
            <button className="principal" disabled={ocupado || texto.trim().length < 200} onClick={() => fazer(() => enviarRoteiro(canal, formato, video, texto).then(() => setTexto('')))}>
              Conferir os fatos
            </button>
            {reenviar && <button onClick={() => setReenviar(false)}>Cancelar</button>}
          </div>
        </>
      )}

      {r.etapa === 'conferindo' && !reenviar && (
        <p className="roteiro-espera" role="status">
          Conferindo os fatos com a lore oficial e os materiais complementares… isso leva alguns minutos.
        </p>
      )}

      {r.etapa === 'erro' && !reenviar && (
        <>
          <p className="ruim">{r.erro}</p>
          <div className="roteiro-acoes">
            <button className="principal" disabled={ocupado} onClick={() => fazer(() => conferirRoteiroDeNovo(canal, formato, video))}>
              Conferir de novo
            </button>
            <button onClick={() => setReenviar(true)}>Enviar outro roteiro</button>
          </div>
        </>
      )}

      {r.etapa === 'revisao' && !reenviar && (
        <>
          <p className="roteiro-resumo">
            {r.achados.length} {r.achados.length === 1 ? 'ponto' : 'pontos'} para você decidir
            {pendentes ? ` · faltam ${pendentes}` : ''}. Quando decidir todos, o roteiro é atualizado.
          </p>
          <ul className="achados">
            {r.achados.map((a, n) => (
              <li key={n} className={`achado ${a.decisao ?? ''}`}>
                <blockquote>{a.trecho}</blockquote>
                <p className="observacao">{a.observacao}</p>
                <p className="sugestao">
                  <b>Sugestão:</b> {a.sugestao}
                </p>
                {a.fontes.length > 0 && (
                  <p className="fontes">
                    {a.fontes.map((u) => (
                      <a key={u} href={u} target="_blank" rel="noreferrer noopener">
                        {new URL(u).hostname.replace(/^www\./, '')}
                      </a>
                    ))}
                  </p>
                )}
                <div className="roteiro-acoes">
                  <button className={a.decisao === 'corrigir' ? 'principal' : ''} disabled={ocupado || Boolean(a.decisao)} onClick={() => fazer(() => decidirAchado(canal, formato, video, n, 'corrigir'))}>
                    {a.decisao === 'corrigir' ? '✓ Corrigir' : 'Corrigir'}
                  </button>
                  <button className={a.decisao === 'manter' ? 'principal' : ''} disabled={ocupado || Boolean(a.decisao)} onClick={() => fazer(() => decidirAchado(canal, formato, video, n, 'manter'))}>
                    {a.decisao === 'manter' ? '✓ Manter minha versão' : 'Manter minha versão'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {(r.etapa === 'conferido' || r.etapa === 'aprovado') && !reenviar && (
        <>
          {r.alteracoes.length ? (
            <>
              <p className="roteiro-resumo">O que mudou no seu roteiro:</p>
              <ul className="alteracoes">
                {r.alteracoes.map((a, n) => (
                  <li key={n}>
                    <del>{a.antes}</del>
                    <ins>{a.depois}</ins>
                    {!a.aplicada && <em className="ruim">não deu para aplicar: o trecho já tinha mudado</em>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="roteiro-resumo">{r.achados.length ? 'Você manteve o roteiro como estava.' : 'Nenhum problema de fatos encontrado. O roteiro ficou como você enviou.'}</p>
          )}
          <details className="roteiro-completo">
            <summary>Ver o roteiro inteiro</summary>
            <pre>{r.texto}</pre>
          </details>
          <div className="roteiro-acoes">
            {r.etapa === 'conferido' ? (
              <>
                <button className="principal" disabled={ocupado} onClick={() => fazer(() => aprovarRoteiro(canal, formato, video))}>
                  Aprovar roteiro
                </button>
                <button onClick={() => setReenviar(true)}>Enviar outro roteiro</button>
              </>
            ) : (
              <span className="roteiro-aprovado">✓ Roteiro aprovado</span>
            )}
          </div>
        </>
      )}
    </section>
  )
}
