import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, Desenho, num, pag, Pagina, quica, Texto, txt, useCena } from '../nega-pergunta-c09/base'
import { Coracao, imagem } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Meme pede comentário',
  descricao: 'Um meme de fundo branco dança solto na página ao lado de um livro que se abre; uma caixa de comentário sobe, o texto é digitado e corações saltam no envio. Para pedir comentários sem parar o vídeo.',
  motor: 'remotion',
  campos: { ...pag, imagem: imagem('Meme (fundo branco)'), chamada: txt('Texto acima da caixa'), tempoChamada: num('Texto acima entra em (s)', 0.7), comentario: txt('Comentário digitado'), tempoDigita: num('A caixa sobe e a digitação começa em (s)', 1.8), tempoEnvia: num('O comentário é enviado em (s)', 3) },
}

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const td = campos.tempoDigita ?? 1.8, te = campos.tempoEnvia ?? 3
  const entra = P(0, 0.5, quica), ch = P(campos.tempoChamada ?? 0.7, 0.4, quica), caixa = P(td - 0.3, 0.45, quica), envia = P(te, 0.25, quica)
  const texto = String(campos.comentario ?? ''), letras = Math.floor(P(td, Math.max(0.3, te - td - 0.1), (t) => t) * texto.length)
  const passo = Math.sin(T * 9), pulo = Math.abs(passo) * 34
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho><ellipse cx={450} cy={1000} rx={215 - pulo * 1.5} ry={20} fill="#D9D7DF" opacity={Math.min(1, entra)} /></Desenho>
      {campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 170, top: 270, width: 560, height: 722, objectFit: 'contain', mixBlendMode: 'multiply', filter: 'brightness(1.09) contrast(1.06)', transformOrigin: '50% 100%', transform: `translate(${(1 - entra) * -800}px, ${-pulo}px) rotate(${passo * 5}deg) scale(1, ${0.97 + Math.abs(passo) * 0.04})` }} /> : null}
      <Texto x={1290} y={370} tam={104} o={ch} esc={0.6 + ch * 0.4} giro={Math.sin(T * 3) * 1.2}>{campos.chamada}</Texto>
      {caixa > 0 ? <div style={{ position: 'absolute', left: 780, top: 530 + (1 - caixa) * 600 - abalo(te, 10), width: 1040, height: 220, transform: `rotate(-1.2deg) scale(${1 + Math.sin(envia * Math.PI) * 0.05})` }}>
        <div style={{ position: 'absolute', inset: 0, boxSizing: 'border-box', background: '#fff', border: '8px solid #111', borderRadius: 40 }} />
        <svg width={140} height={140} viewBox="-70 -70 140 140" style={{ position: 'absolute', left: 28, top: 40 }}><circle r={62} fill="#F6B8D4" stroke="#111" strokeWidth={7} /><circle cy={-12} r={19} fill="#fff" stroke="#111" strokeWidth={6} /><path d="M -34 38 Q -28 10 0 10 Q 28 10 34 38" fill="#fff" stroke="#111" strokeWidth={6} strokeLinecap="round" /></svg>
        <div style={{ position: 'absolute', left: 190, right: 20, top: 0, height: 220, display: 'flex', alignItems: 'center', fontSize: 60, lineHeight: 1.2, fontWeight: 700, color: '#111', whiteSpace: 'pre' }}>{texto.slice(0, letras)}<span style={{ display: 'inline-block', width: 7, height: 66, marginLeft: 5, background: '#111', opacity: Math.floor(T * 3.4) % 2 ? 0 : 1 }} /></div>
      </div> : null}
      <Desenho>{T > te ? Array.from({ length: 7 }, (_, i) => { const q = Math.min(1, (T - te - i * 0.04) / 0.95); return q > 0 && q < 1 ? <g key={i} transform={`translate(${1000 + i * 105} ${540 - q * (120 + (i % 3) * 70)}) rotate(${(i - 3) * 7}) scale(${(0.7 + (i % 3) * 0.3) * Math.min(1, q * 5)})`} opacity={Math.min(1, (1 - q) * 3)}><Coracao /></g> : null }) : null}</Desenho>
    </Pagina>
  )
}
