import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Pagina, Pai, Texto, Tela, cai, cam, fileira, mix, num, pag, partes, quica, solta, suave, torto, txt, useArte, useCena, type C } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Palavras que viram nome',
  descricao: 'Página branca: palavras tortas pairam sobre um homem de bolsos vazios; elas se espremem numa bola, caem nele e a arte do personagem se abre em tela cheia com o nome pronto. Para a origem de um apelido.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), palavras: txt('Palavras de origem (separadas por |)'), tempoPosses: num('Mostra os bolsos vazios em (s)', 1.54), tempoVira: num('As palavras se espremem em (s)', 2.02), nome: txt('Nome'), tempoNome: num('O nome e a arte aparecem em (s)', 2.5) },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tn = campos.tempoNome ?? 2.5, tv = campos.tempoVira ?? 2.02
  const ws = partes(campos.palavras), xs = fileira(ws, 150)
  const junta = P(tv, Math.max(0.15, (tn - tv) * 0.6), suave), desce = P(tv + (tn - tv) * 0.6, Math.max(0.1, (tn - tv) * 0.4), cai)
  const bolso = P(campos.tempoPosses, 0.3, quica), abre = P(tn, 0.45, solta), nome = P(tn, 0.4, quica), chega = P(0, 0.4, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        <ellipse cx={960} cy={1012} rx={210} ry={20} fill="#E6C28A" />
        <Pai x={960} y={1010 + (1 - chega) * 500} s={2} giro={Math.sin(T * 2.2) * 1.5 - bolso * 3}>
          {bolso > 0 ? [-1, 1].map((k) => <path key={k} transform={`translate(${k * 29} -62) scale(${k * bolso} ${bolso})`} d="M 0 -14 Q 34 -16 38 12 Q 24 30 2 14 Z" fill="#F4EAD2" stroke="#111" strokeWidth={4} strokeLinejoin="round" />) : null}
        </Pai>
        {bolso > 0 ? <g transform={`translate(${1130 + (T - (campos.tempoPosses ?? 1.54)) * 90} ${830 - (T - (campos.tempoPosses ?? 1.54)) * 130}) rotate(${Math.sin(T * 9) * 16})`} stroke="#111" strokeWidth={5}>{[-1, 1].map((l) => <path key={l} transform={`scale(${l * (0.5 + 0.5 * Math.abs(Math.sin(T * 17)))} 1)`} d="M 2 0 Q 26 -46 54 -30 Q 58 -4 30 8 Q 44 26 24 34 Q 8 28 2 8 Z" fill="#B9A88C" />)}</g> : null}
      </Desenho>
      {desce < 1 ? ws.map((w, i) => { const t = torto(i); return <Texto key={i} x={mix(xs[i], 960, junta)} y={mix(mix(360 + t.dy + Math.sin(T * 2.5 + i) * 10, 360, junta), 720, desce)} tam={150} giro={t.giro * (1 + junta * 4)} esc={mix(1, 0.42, junta) * (1 - desce * 0.5)}>{w}</Texto> }) : null}
      {abre > 0 ? (
        <div style={{ position: 'absolute', inset: 0, clipPath: `circle(${(abre * 1260).toFixed(1)}px at 960px 640px)` }}>
          <Tela src={campos.imagem} a={a} dx={abalo(tn, 10)}><Texto x={960} y={890} tam={230} claro o={nome} esc={mix(1.7, 1, nome)}>{campos.nome}</Texto></Tela>
        </div>
      ) : null}
    </Pagina>
  )
}
