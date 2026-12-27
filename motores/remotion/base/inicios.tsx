// Instante em que cada vídeo da cena começa, escolhido à mão (cena.inicios: { "vid/<item>.mp4": segundos }). Vale para qualquer peça:
// o <Video> que as peças enxergam (media.tsx) lê daqui e passa por cima do que a peça pediria.
import React, { createContext } from 'react'

// Cena com corte no vídeo guarda também cena.trechos: { "vid/<item>.mp4": [{ de, ate }, ...] }, tocados em sequência.
type Escolhas = { inicios?: Record<string, number>; trechos?: Record<string, { de: number; ate: number }[]> }
export const Inicios = createContext<Escolhas | undefined>(undefined)

export const comInicios = (Peca: React.ComponentType<any>) => (props: { cena: Escolhas }) => (
  <Inicios.Provider value={props.cena}><Peca {...props} /></Inicios.Provider>
)
