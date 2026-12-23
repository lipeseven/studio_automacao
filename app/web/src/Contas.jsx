import { useCallback, useEffect, useRef, useState } from 'react'
import { mudarConta, verContas } from './api.js'

const nome = (c) => c?.email || (c?.id === 'principal' ? 'Conta do PC' : 'Conta sem login')
const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

// Conta do Claude: botão fixo em toda tela, janela com as contas e aviso quando a cota de uma acaba.
export function Contas() {
  const [dados, setDados] = useState(null)
  const [aberto, setAberto] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [fazendo, setFazendo] = useState('')
  const [erro, setErro] = useState('')
  const [feito, setFeito] = useState('')
  const [visto, setVisto] = useState(() => Number(sessionStorage.getItem('contaVista')) || 0)
  const vivo = useRef(true)

  const ler = useCallback(() => verContas().then((d) => vivo.current && setDados(d)).catch(() => {}), [])
  const rapido = dados?.login?.rodando || dados?.esperando.length > 0
  useEffect(() => {
    vivo.current = true
    ler()
    const t = setInterval(ler, rapido ? 1500 : 5000)
    return () => {
      vivo.current = false
      clearInterval(t)
    }
  }, [ler, rapido])

  const fazer = async (acao, corpo, aviso) => {
    setFazendo(acao)
    setErro('')
    setFeito('')
    try {
      setDados(await mudarConta(acao, corpo))
      if (aviso) setFeito(aviso)
    } catch (e) {
      setErro(e.message)
    }
    setFazendo('')
  }

  if (!dados) return null
  const conta = (id) => dados.contas.find((c) => c.id === id)
  const ativa = conta(dados.ativa)
  const espera = dados.esperando[0]
  const outra = espera && dados.contas.find((c) => c.logada && c.id !== espera.conta)
  const evento = dados.eventos.findLast((e) => e.n > visto && Date.now() - e.quando < 3_600_000)
  const lido = () => {
    sessionStorage.setItem('contaVista', evento.n)
    setVisto(evento.n)
  }

  return (
    <>
      <button className="ct-botao" title={`Conta do Claude: ${nome(ativa)}`} aria-label={`Conta do Claude: ${nome(ativa)}`} onClick={() => setAberto(true)}>
        <i className={ativa?.logada ? 'ct-ponto ligado' : 'ct-ponto'} />
        {nome(ativa)}
      </button>

      {espera ? (
        <div className="aviso-flutuante erro" role="alert">
          <span>
            <b>A cota de {nome(conta(espera.conta))} acabou.</b> {dados.esperando.length > 1 ? `${dados.esperando.length} tarefas paradas` : 'Uma tarefa parada'}{/retomo sozinho às (\d\d:\d\d)/.test(espera.motivo) ? `; retomo sozinho às ${/retomo sozinho às (\d\d:\d\d)/.exec(espera.motivo)[1]}.` : ' esperando você.'}
          </span>
          {outra && <button disabled={!!fazendo} onClick={() => fazer('ativar', { id: outra.id }, `Continuando em ${nome(outra)}.`)}>Trocar para {nome(outra)} e continuar</button>}
          <button disabled={!!fazendo} onClick={() => fazer('desistir', {}, 'Tarefa encerrada.')}>Desistir</button>
        </div>
      ) : evento ? (
        <div className={evento.tipo === 'trocou' ? 'aviso-flutuante' : 'aviso-flutuante erro'} role="status">
          <span>
            {evento.tipo === 'trocou'
              ? <><b>Cota de {nome(conta(evento.de))} acabou.</b> Troquei para {nome(conta(evento.para))} às {hora(evento.quando)} e a tarefa segue.</>
              : <><b>Cota de {nome(conta(evento.de))} acabou</b> e não há outra conta disponível. {evento.motivo}</>}
          </span>
          <button onClick={() => { lido(); setAberto(true) }}>Ver contas</button>
          <button className="fechar" aria-label="Fechar aviso" onClick={lido}>×</button>
        </div>
      ) : feito && !aberto ? (
        <div className="aviso-flutuante" role="status">
          <span>{feito}</span>
          <button className="fechar" aria-label="Fechar aviso" onClick={() => setFeito('')}>×</button>
        </div>
      ) : null}

      {aberto && (
        <div className="em-fundo" onClick={(e) => e.target === e.currentTarget && setAberto(false)}>
          <section className="em-janela ct-janela" role="dialog" aria-label="Conta do Claude">
            <header className="em-topo">
              <div>
                <strong>Conta do Claude</strong>
                <small>Vale só para a Oficina. O Claude Code do PC não muda.</small>
              </div>
              <button onClick={() => setAberto(false)}>Fechar</button>
            </header>
            <div className="ct-corpo">
              <label className="ct-chave">
                <input type="checkbox" checked={dados.automatica} disabled={!!fazendo} onChange={(e) => fazer('automatica', { ligada: e.target.checked }, e.target.checked ? 'Troca automática ligada.' : 'Troca automática desligada.')} />
                Trocar sozinha quando a cota acabar
              </label>
              <ul className="ct-lista">
                {dados.contas.map((c) => (
                  <li key={c.id} className={c.id === dados.ativa ? 'ct-ativa' : undefined}>
                    <div>
                      <strong>{nome(c)}</strong>
                      <small>{[c.id === 'principal' && 'login do PC', c.logada ? c.plano : 'desconectada'].filter(Boolean).join(' · ')}</small>
                    </div>
                    {c.id === dados.ativa && <em>em uso</em>}
                    {c.id !== dados.ativa && c.logada && <button disabled={!!fazendo} onClick={() => fazer('ativar', { id: c.id }, `Agora usando ${nome(c)}.`)}>Usar esta</button>}
                    {!c.logada && <button disabled={!!fazendo} onClick={() => fazer('entrar', { id: c.id })}>Entrar</button>}
                    {c.id !== 'principal' && <button disabled={!!fazendo} onClick={() => confirm(`Remover ${nome(c)} da Oficina?`) && fazer('remover', { id: c.id }, 'Conta removida.')}>Remover</button>}
                  </li>
                ))}
              </ul>

              {dados.login?.rodando ? (
                <div className="ct-login">
                  <div className="ct-barra" />
                  <p>Esperando o login no navegador. <b>Confira se ele entra na outra conta</b>: se já abrir logado na atual, abra o link numa janela anônima e cole o código.</p>
                  {dados.login.url && (
                    <p>
                      <a href={dados.login.url} target="_blank" rel="noreferrer">Abrir o link de login</a>
                      <button onClick={() => navigator.clipboard.writeText(dados.login.url).then(() => setFeito('Link copiado.'))}>Copiar link</button>
                    </p>
                  )}
                  <form onSubmit={(e) => { e.preventDefault(); fazer('codigo', { codigo }, 'Código enviado.'); setCodigo('') }}>
                    <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Código, se o site mostrar um" />
                    <button disabled={!codigo.trim() || !!fazendo}>Enviar</button>
                  </form>
                </div>
              ) : (
                <button disabled={!!fazendo} onClick={() => fazer('adicionar')}>+ Adicionar outra conta</button>
              )}
              {fazendo && <div className="ct-barra" />}
              {dados.login?.erro && !dados.login.rodando && <p className="ruim">{dados.login.erro}</p>}
              {erro && <p className="ruim">{erro}</p>}
              {feito && <p className="ct-feito">{feito}</p>}
            </div>
          </section>
        </div>
      )}
    </>
  )
}
