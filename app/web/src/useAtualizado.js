import { useCallback, useEffect, useState } from 'react'

// Busca e refaz a busca sozinho, só com a aba visível. Devolve [dado, erro, recarregar].
export function useAtualizado(buscar, chaves) {
  const [dado, setDado] = useState(null)
  const [erro, setErro] = useState('')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recarregar = useCallback(
    () =>
      buscar().then(
        (novo) => (setDado(novo), setErro('')),
        (e) => setErro(e.message),
      ),
    chaves,
  )
  useEffect(() => {
    recarregar()
    const t = setInterval(() => !document.hidden && recarregar(), 3000)
    return () => clearInterval(t)
  }, [recarregar])
  return [dado, erro, recarregar]
}
