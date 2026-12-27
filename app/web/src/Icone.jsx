const DESENHOS = {
  tocar: 'M8 5l11 7-11 7z',
  parar: 'M7 7h10v10H7z',
  som: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z',
  feito: 'M5 12.5l4.5 4.5L19 7.5',
  voce: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  fila: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2',
  rodando: 'M12 3a9 9 0 109 9M12 7v5l3 2',
  parado: 'M12 9a3 3 0 100 6 3 3 0 000-6z',
  trava: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',
  lixo: 'M5 7h14M10 4h4M7 7l1 13h8l1-13M10 11v5M14 11v5',
  mais: 'M6 12h.01M12 12h.01M18 12h.01',
}

export function Icone({ nome, tamanho = 16 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={nome === 'mais' ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={DESENHOS[nome]} />
    </svg>
  )
}
