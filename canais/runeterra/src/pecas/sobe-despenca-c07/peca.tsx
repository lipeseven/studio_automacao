import React from 'react'
import { Easing } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, num, pag, Pagina, Pt, Quadro, quica, suave, Texto, Traco, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Sobe e despenca',
  descricao: 'O quadro do personagem sobe na ponta de uma linha riscada à mão, chega ao auge, despenca com ela e arrebenta a corda que o prendia a uma placa, virando a versão nova dele. Para fama curta e rompimento.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Versão antiga'), ...cam('2', 'Versão nova'),
    tempoSobe: num('Dispara para cima em (s)', 0.62),
    auge: txt('Texto do auge'), tempoAuge: num('Texto do auge entra em (s)', 1.56),
    carimbo: txt('Carimbo do auge'), tempoCarimbo: num('Carimbo bate em (s)', 2.26),
    tempoCai: num('Despenca em (s)', 3.3),
    placa: txt('Placa presa pela corda'), tempoSolta: num('A corda arrebenta em (s)', 4.16),
  },
}

const W = 400, H = 440

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2')
  const tc = campos.tempoCai ?? 3.3, ts = campos.tempoSolta ?? 4.16
  const u = 0.45 * P(0, 0.62, Easing.linear) + 0.55 * P(campos.tempoSobe ?? 0.62, 0.55, Easing.out(Easing.back(1.1)))
  const v = P(tc, 0.45, cai)
  const sobe = (k: number): Pt => [120 + 740 * k, 1200 - 610 * Math.pow(Math.max(0, k), 2.2)]
  const desce = (k: number): Pt => [860 + 190 * k, 590 + 370 * k]
  const pts: Pt[] = Array.from({ length: 41 }, (_, i) => sobe((u * i) / 40))
  if (v > 0) for (let i = 1; i <= 12; i++) pts.push(desce((v * i) / 12))
  const linha = pts.map(([x, y], i) => `${x.toFixed(1)},${(y + Math.sin(i * 2.1) * 3).toFixed(1)}`).join(' ')
  const [px, py] = v > 0 ? desce(v) : sobe(u)
  const d = Math.max(0, T - tc - 0.45)
  const quique = d > 0 ? Math.abs(Math.sin(d * 13)) * Math.exp(-d * 7) * 70 : 0
  const solta = P(ts, 0.5, quica), vira = P(ts + 0.12, 0.45, suave), cos = Math.cos(vira * Math.PI)
  const paira = v > 0 ? 0 : Math.sin(T * 5) * 6
  const giro = -7 * (1 - u) * 2 + 13 * v * (1 - solta) + Math.sin(T * 3) * 0.8
  const x = px - solta * 190, y = py - quique + paira - Math.sin(solta * Math.PI) * 40
  const auge = P(campos.tempoAuge ?? 1.56, 0.4, quica), car = P(campos.tempoCarimbo ?? 2.26, 0.22, cai), some = P(tc, 0.8, suave)
  const pl = P(tc + 0.4, 0.4, quica), foge = P(ts + 0.1, 0.9, cai)
  const cor = identidade.paleta.texto ?? '#111'
  const mao: Pt = [x + W / 2 - 8, y - H / 2], prego: Pt = [1600 - 236 + (1 - pl) * 700 + foge * 800, 760]
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <polyline points={linha} fill="none" stroke={cor} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
        {campos.placa && pl > 0 && T < ts ? <Traco de={mao} ate={prego} q={1} s={3} cor="#8A5A2B" w={11} /> : null}
        {campos.placa && T >= ts ? (
          <g fill="none" stroke="#8A5A2B" strokeWidth={11} strokeLinecap="round">
            <path d={`M ${mao[0]} ${mao[1]} q ${22} ${50 * solta} ${10} ${90 * solta}`} opacity={1 - vira} />
            <path d={`M ${prego[0]} ${prego[1]} q ${-34} ${40 * solta} ${-18} ${96 * solta}`} />
          </g>
        ) : null}
      </Desenho>
      {campos.placa ? (
        <div style={{ position: 'absolute', left: 1360, top: 690, width: 480, height: 140, transform: `translate(${(1 - pl) * 700 + foge * 800}px, ${foge * 60}px) rotate(${foge * 16 + abalo(ts, 5)}deg)`, border: `6px solid ${cor}`, borderRadius: 14, background: '#F1E2C4', display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', fontSize: 76, fontWeight: 700, lineHeight: 1.3, color: cor }}>{campos.placa}</div>
      ) : null}
      <Texto x={1470} y={330} tam={100} o={auge * (1 - some)} dx={(1 - auge) * 260} dy={some * 300} giro={some * 7}>{campos.auge}</Texto>
      {campos.carimbo && car > 0 ? (
        <div style={{ position: 'absolute', left: 1470, top: 500, transform: `translate(-50%, -50%) translateY(${some * 420}px) rotate(${-6 - some * 14}deg) scale(${2 - car})`, opacity: Math.min(1, car * 2) * (1 - some), border: `8px solid ${cor}`, borderRadius: 14, padding: '6px 30px', fontSize: 88, fontWeight: 700, lineHeight: 1.3, color: cor, whiteSpace: 'nowrap' }}>{campos.carimbo}</div>
      ) : null}
      <div style={{ position: 'absolute', left: x - W / 2, top: y - H, width: W, height: H, transform: `rotate(${giro}deg) scale(${Math.max(0.012, Math.abs(cos)) * (1 + solta * 0.12)}, ${1 + solta * 0.12})`, transformOrigin: '50% 100%' }}>
        {cos > 0 ? <Quadro src={campos.imagem} a={a} x={0} y={0} w={W} h={H} filtro={`saturate(${1 - v * 0.75}) brightness(${1 - v * 0.2})`} /> : <Quadro src={campos.imagem2} a={b} x={0} y={0} w={W} h={H} />}
      </div>
    </Pagina>
  )
}
