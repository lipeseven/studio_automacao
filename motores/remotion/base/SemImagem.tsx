import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { PropsDaPeca } from './tipos'

// Peça do sistema: trecho para o qual não há imagem ou vídeo no acervo. Nunca entra um substituto.
export function SemImagem({ campos, identidade }: PropsDaPeca<{ texto?: string; nome?: string }>) {
  return (
    <AbsoluteFill style={{ background: '#16161d', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18 }}>
      <div style={{ fontSize: 88, fontWeight: 700, color: '#ff7a7a', textAlign: 'center', padding: '0 80px' }}>{campos.texto ?? '[sem imagem/vídeo]'}</div>
      {campos.nome && <div style={{ fontSize: 44, color: identidade.paleta.texto ?? '#fff', opacity: 0.8 }}>{campos.nome}</div>}
    </AbsoluteFill>
  )
}
