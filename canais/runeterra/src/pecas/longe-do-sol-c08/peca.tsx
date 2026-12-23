import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Rasura } from '../_comum/Rasura'
import { C, cam, Desenho, Estrela, mix, num, pag, Pagina, pousa, Quadro, quica, Sol, suave, Texto, Traco, txt, useArte, useCena } from '../alinhamento-c08/base'

export const meta: MetaDaPeca = {
  nome: 'Longe do sol',
  descricao: 'Uma estrela com uma palavra desce até o quadro e é recusada; depois o nome aparece, um sol nasce e o quadro se afasta dele enquanto o significado se escreve. Para negar um título e explicar um nome.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), palavra: txt('Palavra negada', 'Aspecto'), tempoEstrela: num('A estrela desce em (s)', 0.2), tempoNega: num('É recusada em (s)', 1.3), nome: txt('Nome explicado', 'Aphelios'), tempoNome: num('Nome entra em (s)', 2.46), significado: txt('Significado', 'longe do sol'), temposSignificado: txt('Tempo de cada palavra do significado (s)', '4.66 5.04 5.26'), tempoSol: num('O sol aponta em (s)', 3.68), tempoAfasta: num('O quadro se afasta em (s)', 4.66) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tn = campos.tempoNega ?? 1.3, tf = campos.tempoAfasta ?? 4.66
  const desce = P(campos.tempoEstrela, 0.75, pousa), nega = P(tn, 0.35), vai = P(tn + 0.35, 0.85, suave), nome = P(campos.tempoNome, 0.45, quica), sol = P(campos.tempoSol, 0.9, pousa), afasta = P(tf, 0.7, quica), cheio = P(tf + 0.6, 0.4, quica)
  const ts = String(campos.temposSignificado ?? '').split(/\s+/).map(Number)
  const ex = mix(1440, 1160, P((campos.tempoEstrela ?? 0.2) + 0.55, 0.5, suave)) + nega * 170 + vai * 200, ey = mix(-260, 470, desce) - vai * 900
  const recua = P(tn - 0.15, 0.25) * (1 - P(tn + 0.35, 0.5, suave))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {sol > 0 ? <g transform={`translate(1560 ${mix(1260, 905, sol)}) scale(${1.15 + cheio * 0.2 + Math.sin(T * 4) * 0.02})`}><Sol T={T} /></g> : null}
        <Traco de={[1330, 850]} ate={[840, 850]} q={P(tf + 0.1, 0.5)} s={5} w={14} />
        <Traco de={[840, 850]} ate={[900, 806]} q={P(tf + 0.55, 0.15)} s={6} w={14} /><Traco de={[840, 850]} ate={[898, 898]} q={P(tf + 0.65, 0.15)} s={8} w={14} />
      </Desenho>
      <Quadro src={campos.imagem} a={a} x={330} y={185} w={690} h={830} transform={`translate(${-recua * 60 - afasta * 260 + abalo(tn, 9)}px, ${Math.sin(T * 1.2) * 5}px) rotate(${-recua * 4 - Math.sin(afasta * Math.PI) * 4}deg)`} origem="50% 100%" />
      {vai < 1 ? <>
        <Desenho><g transform={`translate(${ex} ${ey}) rotate(${Math.sin(T * 2) * 8 + vai * 120}) scale(2.6)`}><Estrela /></g></Desenho>
        <div style={{ position: 'absolute', left: ex + 30, top: ey + 170, transform: `translate(-20%, -50%) rotate(${nega * 5}deg)`, fontSize: 118, fontWeight: 700, color: '#111', lineHeight: 1.1, opacity: Math.min(1, desce * 1.4) }}>{campos.palavra}<Rasura progresso={P(tn, 0.3)} cor="#D62828" semente={5} espessura={14} /></div>
      </> : null}
      <Texto x={1410} y={330} tam={150} o={nome} dy={(1 - nome) * 120}>{campos.nome}</Texto>
      <div style={{ position: 'absolute', left: 1410, top: 540, transform: 'translate(-50%, -50%)', whiteSpace: 'pre', fontSize: 118, fontWeight: 700, color: '#111', lineHeight: 1.1 }}>
        {String(campos.significado ?? '').split(' ').map((p, i) => { const q = P(ts[i] ?? 0, 0.3); return <span key={i} style={{ display: 'inline-block', opacity: q, transform: `translateX(${(1 - q) * 90}px)` }}>{i ? ' ' : ''}{p}</span> })}
      </div>
    </Pagina>
  )
}
