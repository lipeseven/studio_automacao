import { estadoDaFila } from './api.js'
import { useAtualizado } from './useAtualizado.js'

const tempo = (s) => (s == null ? '' : s < 60 ? `${s}s` : `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, '0')}s`)

// Uma tarefa da fila. Mostra de qual canal é, em que passo está e quanto já foi.
function Tarefa({ t }) {
  const classe = t.estado === 'rodando' ? 'andando' : t.estado === 'esperando' ? 'espera' : t.estado === 'erro' ? 'erro' : 'ok'
  return (
    <li className={`tarefa ${classe}`}>
      <div className="tarefa-topo">
        <span className="tarefa-canal">{t.canalNome ?? 'Geral'}</span>
        <b className="tarefa-nome">{t.nome}</b>
        {t.paralela && <span className="tarefa-paralela">em paralelo</span>}
        <span className="tarefa-tempo">{t.estado === 'esperando' ? 'esperando a vez' : tempo(t.decorrido)}</span>
      </div>
      {t.estado === 'rodando' && (
        <>
          <p className="tarefa-etapa">{t.etapa || 'Começando…'}</p>
          <i className={t.pct == null ? 'barra-envio indefinida' : 'barra-envio'}>
            <i style={{ width: t.pct == null ? '35%' : `${t.pct}%` }} />
          </i>
        </>
      )}
      {t.estado === 'erro' && <p className="tarefa-etapa ruim">{t.erro}</p>}
    </li>
  )
}

// Fila única de todos os canais: uma tarefa pesada por vez, na ordem de chegada.
export function Fila() {
  const [fila, erro] = useAtualizado(estadoDaFila, [])
  if (erro) return <p className="ruim">{erro}</p>
  if (!fila) return null
  const nada = !fila.rodando.length && !fila.esperando.length
  return (
    <div className="tela-fila">
      <h2>Rodando agora</h2>
      {fila.rodando.length ? (
        <ul>{fila.rodando.map((t) => <Tarefa key={t.id} t={t} />)}</ul>
      ) : (
        <p className="vazio">{fila.outroServidor ? 'Outra janela da Oficina está usando a fila agora.' : nada ? 'Fila vazia. Nada rodando nem esperando.' : 'Nada rodando.'}</p>
      )}
      {fila.esperando.length > 0 && (
        <>
          <h2>Esperando ({fila.esperando.length})</h2>
          <ul>{fila.esperando.map((t) => <Tarefa key={t.id} t={t} />)}</ul>
        </>
      )}
      {fila.terminadas.length > 0 && (
        <>
          <h2>Terminadas</h2>
          <ul>{fila.terminadas.map((t) => <Tarefa key={t.id} t={t} />)}</ul>
        </>
      )}
    </div>
  )
}
