import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Boneco, Desenho, OlhoFenda, Pasta, Quadro, Risca, Tentaculo, Texto, Topo, VIOLETA, cam, mix, num, pag, quica, rabisco, solta, suave, tempos, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'O texto muda de lado',
  descricao: 'Metade página, metade escuro: o narrador escreve no branco até um tentáculo o alcançar; então o escuro avança, as linhas atravessam a divisa e viram a escrita do outro, e o que ele observa é guardado em pastas.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), narrador: txt('Nome do narrador', 'narrador'), tempoAlcanca: num('O tentáculo alcança em (s)', 0.88), tempoNarrador: num('Nome do narrador em (s)', 1.48),
    tempoMuda: num('O texto muda de lado em (s)', 2.72), cabecalho: txt('Título do arquivo'), tempoCabecalho: num('Título do arquivo em (s)', 5.6), itens: txt('Pastas (separadas por |)'), temposItens: txt('Cada pasta em (s)', '6.5 7.48 8.22'),
  },
}

export function Peca({ campos, quadros, fps }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ta = campos.tempoAlcanca ?? 0.88, tm = campos.tempoMuda ?? 2.72, ts = tempos(campos.temposItens)
  const estica = P(0.2, Math.max(0.2, ta - 0.2), solta), muda = P(tm, 0.95, suave), nome = P(campos.tempoNarrador, 0.35, quica), cab = P(campos.tempoCabecalho, 0.4, quica)
  const divisa = mix(1170, -40, muda), escrito = P((campos.tempoCabecalho ?? 5.6) - 0.5, 0.7, suave)
  const qx = mix(1235, 90, muda), qy = mix(130, 230, muda), qw = mix(620, 800, muda), qh = mix(420, 620, muda)
  const px = mix(330, qx + qw * 0.55, muda), py = mix(985, qy + qh * 0.62, muda), pega = T > ta ? Math.sin(T * 46) * 3 * (1 - muda) : 0
  const linhas = [0, 1, 2, 3, 4], tx = mix(230, 1010, muda), ty = mix(290, 330, muda)
  const itens = String(campos.itens ?? '').split('|').map((s) => s.trim()).filter(Boolean)
  const escrita = (cor: string) => linhas.map((i) => <Risca key={i} d={rabisco(tx, ty + i * mix(78, 118, muda) + Math.sin(muda * Math.PI) * (i % 2 ? 46 : -46), i === 4 ? 430 : 790, i + 2)} q={P(i < 3 ? -0 : 0.25 + (i - 3) * 0.55, 0.6 + (i < 3 ? 0 : 0.2))} w={9} cor={cor} />)
  return (
    <AbsoluteFill style={{ background: '#fff', overflow: 'hidden' }}>
      <Topo campos={campos} o={1 - P(tm, 0.45)} />
      <Desenho>{escrita('#3A3A3A')}</Desenho>
      <div style={{ position: 'absolute', inset: 0, background: ABISMO, clipPath: `polygon(${Array.from({ length: 13 }, (_, i) => `${divisa + (i % 2 ? 24 : -20) + Math.sin(T * 2 + i) * 7}px ${i * 90}px`).join(', ')}, 1920px 1080px, 1920px 0px)` }}>
        <Desenho><g opacity={1 - escrito}>{escrita(VIOLETA)}</g></Desenho>
      </div>
      <Desenho><path d={`M ${Array.from({ length: 13 }, (_, i) => `${divisa + (i % 2 ? 24 : -20) + Math.sin(T * 2 + i) * 7} ${i * 90}`).join(' L ')}`} fill="none" stroke="#111" strokeWidth={13} strokeLinejoin="round" /></Desenho>
      <Quadro src={campos.imagem} a={a} x={qx} y={qy} w={qw} h={qh} transform={`translate(${abalo(tm + 0.9, 8)}px, 0)`} />
      <Desenho>
        {muda < 1 ? <g opacity={1 - P(tm + 0.55, 0.38)}>
          <Boneco x={px + pega} y={py - (T > ta ? P(ta, 0.4, quica) * 34 * (1 - muda) : 0)} s={mix(1.75, 0.2, muda)} pose={T > ta ? 'bracos' : 'pe'} giro={muda * 40} linha={muda > 0.3 ? VIOLETA : undefined} />
          <Tentaculo p={[[qx + 40, qy + qh * 0.8], [mix(1000, qx + 60, muda), mix(420, qy + qh, muda)], [mix(720, px + 90, muda), mix(960, py, muda)], [px + 85 * (1 - muda), py - 190 * (1 - muda)]]} q={estica} w={mix(72, 26, muda)} T={T} />
        </g> : null}
        <OlhoFenda x={1790} y={140} r={78} abre={cab} o={cab} olhar={-0.6 + Math.sin(T * 1.6) * 0.3} />
      </Desenho>
      <Texto x={700} y={905} tam={84} o={nome * (1 - P(tm - 0.1, 0.6, suave))} dy={(1 - nome) * 50}>{campos.narrador}</Texto>
      <Texto x={1255} y={140} tam={80} claro o={cab} dx={(1 - cab) * 120}>{campos.cabecalho}</Texto>
      {itens.map((t, i) => { const q = P(ts[i], 0.42, quica); return <Pasta key={i} x={985} y={270 + i * 262} w={850} h={196} texto={t} tam={78} o={P(ts[i], 0.12)} transform={`translate(${(1 - q) * -520}px, ${(1 - q) * 60}px) rotate(${(1 - q) * -12 + (i % 2 ? 1.2 : -1)}deg) scale(${mix(0.4, 1, q)})`} carimbo={P((ts[i] ?? 0) + 0.32, 0.22, quica)} /> })}
    </AbsoluteFill>
  )
}
