import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, num, quica, solta, suave, Tela, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { numeros, partes } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Mensagens sem resposta',
  descricao: 'Arte em tela cheia: mensagens de gente pedindo ajuda chegam e empurram as anteriores para cima, enquanto o personagem só responde com reticências. Para o mestre enigmático que todo mundo procura.',
  motor: 'remotion',
  campos: {
    ...cam(), nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 0.3), nomeX: num('Nome: X (0 a 1)', 0.7), nomeY: num('Nome: Y (0 a 1)', 0.88),
    mensagens: txt('Mensagens (separadas por |)'), temposMensagens: txt('Cada mensagem chega em (s, separados por espaço)', '3.4 3.9 4.5'), mensagensX: num('Mensagens: borda esquerda (0 a 1)', 0.05),
    tempoResposta: num('As reticências aparecem em (s)', 5.3), respostaX: num('Reticências: X (0 a 1)', 0.52), respostaY: num('Reticências: Y (0 a 1)', 0.18),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ts = numeros(campos.temposMensagens), lista = partes(campos.mensagens).filter(Boolean)
  const nome = P(campos.tempoNome ?? 0.3, 0.35, quica), resp = P(campos.tempoResposta ?? 5.3, 0.3, quica)
  return (
    <AbsoluteFill>
      <Tela src={campos.imagem} a={a} />
      <Texto claro x={(campos.nomeX ?? 0.7) * 1920} y={(campos.nomeY ?? 0.88) * 1080} tam={140} o={nome} dy={(1 - nome) * 80}>{campos.nome}</Texto>
      {lista.map((m, i) => {
        const t = ts[i] ?? 3.4 + i * 0.5, e = P(t, 0.3, quica)
        if (T < t) return null
        const sobe = lista.reduce((s, _, k) => (k > i ? s + P(ts[k] ?? 3.4 + k * 0.5, 0.28, suave) : s), 0)
        return (
          <div key={i} style={{ position: 'absolute', left: (campos.mensagensX ?? 0.05) * 1920 + (i % 2) * 46, top: 860 - sobe * 142, opacity: Math.min(1, e * 1.4), transform: `translateX(${(1 - e) * -620}px) rotate(${(i % 2 ? 1 : -1) * 1.2 + Math.sin(T * 2 + i) * 0.5}deg)`, transformOrigin: '0 100%', background: '#fff', border: '6px solid #111', borderRadius: '42px 42px 42px 8px', padding: '12px 38px', fontSize: 60, fontWeight: 700, lineHeight: 1.35, color: '#111', whiteSpace: 'nowrap' }}>{m}</div>
        )
      })}
      {resp > 0 ? (
        <div style={{ position: 'absolute', left: (campos.respostaX ?? 0.52) * 1920, top: (campos.respostaY ?? 0.18) * 1080, transform: `translate(-50%, -50%) scale(${resp})`, transformOrigin: '100% 100%', background: '#fff', border: '6px solid #111', borderRadius: '50px 50px 8px 50px', width: 230, height: 116, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ width: 28, height: 28, borderRadius: '50%', background: '#111', transform: `translateY(${-solta(Math.max(0, Math.sin(T * 8 - i * 0.9))) * 16}px)` }} />)}
        </div>
      ) : null}
    </AbsoluteFill>
  )
}
