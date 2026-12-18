import { useEffect, useState } from 'react'
import { lerMaquina } from './api.js'

const valor = (v, unidade) => (v == null ? '–' : `${v}${unidade}`)

export function Indicadores() {
  const [maquina, setMaquina] = useState(null)

  useEffect(() => {
    let vivo = true
    let t
    const ler = async () => {
      // Aba escondida não gasta leitura.
      if (!document.hidden) {
        const nova = await lerMaquina().catch(() => null)
        if (vivo) setMaquina(nova)
      }
      if (vivo) t = setTimeout(ler, 3000)
    }
    ler()
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [])

  return (
    <ul className="indicadores" aria-label="Uso da máquina">
      <li>
        GPU <b>{valor(maquina?.gpu, '%')}</b>
      </li>
      <li>
        RAM <b>{valor(maquina?.ram, '%')}</b>
      </li>
      <li>
        Disco livre <b>{valor(maquina?.discoLivreGB, ' GB')}</b>
      </li>
    </ul>
  )
}
