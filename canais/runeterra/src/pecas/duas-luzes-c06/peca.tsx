import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, img, Midia, num, OURO, pousa, quica, ROXO, suave, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Duas luzes no ventre',
  descricao: 'Arte em tela cheia: duas luzes pequenas acendem no corpo da personagem, uma coluna celestial desce sobre ela e as luzes saem com um pedaço do poder. Para gravidez, herança e escolha divina.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem' as const, rotulo: 'Arte', padrao: '' }, ...cam(), pontoX: num('Ponto das luzes, X (0 a 1)', 0.5), pontoY: num('Ponto das luzes, Y (0 a 1)', 0.55), tempoLuzes: num('As luzes acendem em (s)', 2), tempoSegue: num('Ela segue subindo em (s)', 3), tempoRaio: num('A coluna de luz desce em (s)', 5), tempoNascem: num('As luzes saem em (s)', 6.5), tempoPedaco: num('O fio de poder liga as três em (s)', 7.5) },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const px = (campos.pontoX ?? 0.5) * 1920, py = (campos.pontoY ?? 0.55) * 1080
  const tr = campos.tempoRaio ?? 5, ts = campos.tempoSegue ?? 3
  const acende = P(campos.tempoLuzes, 0.6, quica), raio = P(tr, 0.75, pousa), sai = P(campos.tempoNascem, 0.95, suave), fio = P(campos.tempoPedaco, 0.7)
  // Passos da subida: a tela inteira arranca e assenta, até a coluna descer.
  const passos = Math.max(0, Math.min(1, (T - ts) / Math.max(0.5, tr - ts)))
  const sobe = Math.abs(Math.sin(passos * Math.PI * 4)) * 20 * (passos < 1 ? 1 : 0)
  const bate = Math.pow(Math.max(0, Math.sin(T * 6.4)), 6)
  const luz = (k: number) => ({ x: px + k * (26 + sai * 440), y: py + sai * 210 - Math.sin(sai * Math.PI) * 210 + Math.sin(T * 2.6 + k) * 9 * sai })
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: `translateY(${sobe + abalo(tr + 0.35, 16)}px) scale(1.045)` }}>
        <Midia src={campos.imagem} a={a} filtro={`brightness(${1 - acende * 0.2 * (1 - raio) + raio * 0.12})`} />
        <div style={{ position: 'absolute', left: px - 250, top: -60, width: 500, height: (py + 160) * raio, opacity: raio * (0.85 - sai * 0.35), mixBlendMode: 'screen', background: 'linear-gradient(90deg, rgba(255,210,90,0) 0%, rgba(255,226,140,0.7) 32%, #fff 50%, rgba(255,226,140,0.7) 68%, rgba(255,210,90,0) 100%)', borderRadius: '0 0 250px 250px' }} />
        <Desenho>
          {fio > 0 ? [-1, 1].map((k) => { const l = luz(k); return <path key={k} d={`M ${px} ${py - 60} Q ${(px + l.x) / 2} ${py - 210} ${l.x} ${l.y}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - fio} stroke="#FFE9A8" strokeWidth={11} fill="none" strokeLinecap="round" opacity={0.9} /> }) : null}
        </Desenho>
        {[-1, 1].map((k) => { const l = luz(k); return (
          <React.Fragment key={k}>
            <Brilho x={l.x} y={l.y} r={(95 + bate * 34 + sai * 130 + fio * 40) * acende} o={acende} cor={k < 0 ? '255,194,61' : '155,77,224'} />
            <div style={{ position: 'absolute', left: l.x - 60, top: l.y - 60, width: 120, height: 120, borderRadius: '50%', opacity: acende, transform: `scale(${(0.17 + bate * 0.05 + sai * 0.5) * acende})`, background: '#fff', border: `16px solid ${k < 0 ? OURO : ROXO}`, boxSizing: 'border-box' }} />
          </React.Fragment>
        ) })}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
