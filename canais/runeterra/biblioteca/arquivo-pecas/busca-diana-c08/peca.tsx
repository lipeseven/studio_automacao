import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Desenho, LUAR, Lua, mix, num, pag, Pagina, pousa, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena, X } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Busca sem encontro',
  descricao: 'Um fio tenta ligar o círculo de um personagem ao quadro de outro e é cortado; a lâmina do segundo voa até o primeiro, outro círculo desce com visões e os dois saem à procura, sem chegar. Para encontros que ainda não aconteceram.',
  motor: 'remotion',
  campos: { ...pag, ...cam('', 'Quem é procurado'), ...cam('2', 'Quem procura'), ...cam('3', 'Quem tem as visões'), fonte: txt('Fonte da informação', 'segundo a wiki'), tempoFonte: num('Fonte entra em (s)', 0.54), nome2: txt('Nome de quem procura', 'Aphelios'), tempoCirculo: num('Quem procura entra em (s)', 1.34), tempoNunca: num('O fio é cortado em (s)', 1.66), nome: txt('Nome de quem é procurado', 'Diana'), tempoNome: num('Nome do procurado em (s)', 2.48), tempoLamina: num('A lâmina voa em (s)', 3.54), nome3: txt('Nome de quem tem as visões', 'Alune'), tempoVisoes: num('As visões chegam em (s)', 5.92), tempoProcura: num('Os dois saem à procura em (s)', 7.64) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), c = useArte(campos, frame, quadros, '3')
  const tn = campos.tempoNunca ?? 1.66, tv = campos.tempoVisoes ?? 5.92, tl = campos.tempoLamina ?? 3.54
  const fonte = P(campos.tempoFonte, 0.4), circ = P(campos.tempoCirculo, 0.45, quica), fio = P((campos.tempoCirculo ?? 1.34) + 0.05, 0.4), corta = P(tn + 0.3, 0.35), solta = P(tn + 0.55, 0.8, suave), nome = P(campos.tempoNome, 0.4), lam = P(tl, 0.95, suave), pega = P(tl + 0.9, 0.3, quica), al = P(tv - 0.3, 0.8, pousa), vis = P(tv + 0.4, 0.7), vai = P(campos.tempoProcura, 1.5, suave), limpa = P(tl - 0.1, 0.7, suave)
  const ax = 300 + vai * 330, ay = 690 - Math.abs(Math.sin(T * 7)) * 16 * (vai > 0 && vai < 1 ? 1 : 0), bx = 610 + vai * 200, by = mix(-200, 385, al) + Math.sin(T * 1.8) * 9
  const qx = 1130 + vai * 60, lx = mix(1200, ax + 176, lam), ly = mix(430, ay - 30, lam) - Math.sin(lam * Math.PI) * 190
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {/* O fio: cortado, cada ponta cai para o seu lado. */}
        <g opacity={1 - limpa}>
          <Risca d={`M ${ax + 140} ${ay} Q ${mix(610, 520, solta)} ${mix(ay - 60, ay + 40, solta)} ${mix(780, 530, solta)} ${mix(ay - 20, ay + 250, solta)}`} q={Math.min(1, fio * 2)} w={11} />
          <Risca d={`M ${mix(780, 1070, solta)} ${mix(ay - 20, ay + 240, solta)} Q ${mix(950, 1080, solta)} ${mix(ay + 20, ay + 60, solta)} 1130 ${ay - 40}`} q={fio * 2 - 1} w={11} />
          <X x={780} y={ay - 20} r={74} q={corta} />
        </g>
        {/* Visões: ondas e rastro pontilhado rumo a quem é procurado. */}
        {vis > 0 ? <>
          {[0, 1, 2].map((i) => { const q = (T * 0.7 + i / 3) % 1; return <circle key={i} cx={bx} cy={by} r={130 + q * 170} fill="none" stroke="#7FA9E8" strokeWidth={9} opacity={vis * (1 - q) * 0.8} /> })}
          {Array.from({ length: 9 }, (_, i) => { const x = bx + 175 + i * 44; return x < qx - 24 ? <circle key={i} cx={x} cy={by + 20 + Math.sin(i * 0.8 + T * 3) * 13} r={9 + 4 * Math.sin(T * 7 - i)} fill="#1B1F4B" opacity={Math.max(0, Math.min(1, vis * 9 - i))} /> : null })}
        </> : null}
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={qx} y={165} w={680} h={790} origem="50% 100%" transform={`translateY(${Math.sin(T * 1.2) * 5}px) rotate(${abalo(tl, 1.6, 4) + vai * 1.2}deg)`} />
      {circ > 0 ? <Quadro redondo src={campos.imagem2} a={b} x={ax - 140} y={ay - 140} w={280} h={280} transform={`scale(${circ}) rotate(${Math.sin(T * 1.6) * 2 + pega * 0 + abalo(tl + 0.9, 5)}deg)`} /> : null}
      {al > 0 ? <Quadro redondo src={campos.imagem3} a={c} x={bx - 120} y={by - 120} w={240} h={240} /> : null}
      <Brilho x={lx} y={ly} r={170} o={lam > 0 ? 0.5 : 0} />
      <Desenho>{lam > 0 ? <g transform={`translate(${lx} ${ly}) rotate(${mix(-40, 540 + 180, lam) + Math.sin(T * 2) * 4}) scale(${mix(0.4, 0.92, Math.min(1, lam * 3)) + pega * 0.08})`}><Lua cor={LUAR} /></g> : null}</Desenho>
      <Texto x={620} y={215} tam={66} o={fonte * (1 - P(tv - 0.9, 0.7, suave))} dy={(1 - fonte) * 40}>{campos.fonte}</Texto>
      <Texto x={ax} y={890} tam={70} o={circ}>{campos.nome2}</Texto>
      <Texto x={bx} y={by + 160} tam={58} o={P(tv + 0.54, 0.4)}>{campos.nome3}</Texto>
      <Texto x={qx + 340} y={1010} tam={82} o={nome} dy={(1 - nome) * 40}>{campos.nome}</Texto>
    </Pagina>
  )
}
