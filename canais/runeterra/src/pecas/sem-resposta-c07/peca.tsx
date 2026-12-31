import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, Midia, num, Quadro, quica, rnd, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Mensagens sem resposta',
  descricao: 'Arte da pessoa famosa em tela cheia, sob flashes; um celular sobe com a conversa: as mensagens se empilham, o "digitando" aparece e some, e ninguém responde. Para quem foi deixado no vácuo.',
  motor: 'remotion',
  campos: {
    ...cam('', 'Quem não responde'), ...cam('2', 'Foto do contato'), ...cam('3', 'Quem manda as mensagens'),
    contato: txt('Nome do contato'), remetente: txt('Nome de quem manda'),
    tempoCelular: num('O celular sobe em (s)', 0.1), tempoRemetente: num('Quem manda aparece em (s)', 1.46),
    mensagens: txt('Mensagens (separadas por |)'), temposMensagens: txt('Instante de cada mensagem (s, separados por espaço)'),
    tempoFama: num('Flashes em (s)', 3.26), tempoDigita: num('"Digitando" aparece em (s)', 3.3), tempoPara: num('"Digitando" some em (s)', 3.94),
  },
}

const X = 130, Y = 60, W = 640, H = 960

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), c = useArte(campos, frame, quadros, '3')
  const msgs = String(campos.mensagens ?? '').split('|').map((m) => m.trim()).filter(Boolean), tempos = String(campos.temposMensagens ?? '').split(/\s+/).filter(Boolean).map(Number)
  const sobe = P(campos.tempoCelular ?? 0.1, 0.5, quica), rem = P(campos.tempoRemetente ?? 1.46, 0.4, quica)
  const tf = campos.tempoFama ?? 3.26
  const dig = P(campos.tempoDigita ?? 3.3, 0.25, quica) * (1 - P(campos.tempoPara ?? 3.94, 0.35, suave))
  const vibra = tempos.reduce((s, t) => (T > t ? s + Math.exp(-(T - t) * 9) * Math.sin((T - t) * 80) * 6 : s), 0)
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Midia src={campos.imagem} a={a} />
      <Desenho>
        {Array.from({ length: 11 }, (_, i) => {
          const t = T - tf - i * 0.13, o = t > 0 ? Math.exp(-t * 6) : 0
          if (o < 0.02) return null
          const r = 70 + rnd(i + 3) * 90
          return <g key={i} transform={`translate(${900 + rnd(i) * 960} ${90 + rnd(i + 30) * 880}) rotate(${rnd(i + 60) * 40})`} opacity={o} fill="#fff"><circle r={r * 0.35} /><path d={`M 0 ${-r} L 12 -12 L ${r} 0 L 12 12 L 0 ${r} L -12 12 L ${-r} 0 L -12 -12 Z`} /></g>
        })}
      </Desenho>
      <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, transform: `translate(${vibra}px, ${(1 - sobe) * 1100}px) rotate(${-2 + (1 - sobe) * 8}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 64, background: '#fff', border: '16px solid #111', boxSizing: 'border-box' }} />
        <Quadro src={campos.imagem2} a={b} x={50} y={44} w={120} h={120} redondo />
        <div style={{ position: 'absolute', left: 196, top: 62, fontSize: 64, fontWeight: 700, lineHeight: 1.3, color: '#111' }}>{campos.contato}</div>
        <div style={{ position: 'absolute', left: 16, right: 16, top: 184, height: 5, background: '#111' }} />
        {msgs.map((m, i) => {
          const e = P(tempos[i] ?? 1.5 + i * 0.7, 0.32, quica)
          return e > 0 ? <div key={i} style={{ position: 'absolute', right: 46, top: 222 + i * 118, padding: '8px 30px', borderRadius: 34, background: '#DDE3EE', border: '4px solid #111', fontSize: 50, fontWeight: 700, lineHeight: 1.4, color: '#111', whiteSpace: 'nowrap', opacity: Math.min(1, e), transform: `translateY(${(1 - e) * 60}px) scale(${0.7 + 0.3 * e})`, transformOrigin: '100% 100%' }}>{m}</div> : null
        })}
        {dig > 0 ? (
          <svg width={170} height={90} style={{ position: 'absolute', left: 46, top: 826, overflow: 'visible', opacity: Math.min(1, dig), transform: `scale(${dig})`, transformOrigin: '0% 100%' }}>
            <rect width={170} height={84} rx={36} fill="#fff" stroke="#111" strokeWidth={5} />
            {[0, 1, 2].map((i) => <circle key={i} cx={46 + i * 39} cy={42 - Math.max(0, Math.sin(T * 11 - i * 0.9)) * 13} r={11} fill="#111" />)}
          </svg>
        ) : null}
      </div>
      {rem > 0 ? <Quadro src={campos.imagem3} a={c} x={X + W - 60} y={700} w={240} h={240} redondo transform={`translateY(${vibra * 1.5}px) scale(${rem})`} /> : null}
      <Texto x={X + W + 60} y={990} tam={84} claro o={rem} dy={(1 - rem) * 70}>{campos.remetente}</Texto>
    </AbsoluteFill>
  )
}
