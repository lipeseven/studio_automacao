import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, Desenho, LinhaCitada, Midia, OlhoFenda, cam, num, quica, rnd, suave, tempos, txt, useArte, useCena, type C } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Citação que desmonta a arte',
  descricao: 'Arte em tela cheia que recebe linhas de corte e se desmonta em peças que flutuam, como vista explodida, enquanto a citação é dita; no fim um olho se abre no vazio atrás das peças.',
  motor: 'remotion',
  campos: {
    ...cam(), tempoCorte: num('As linhas de corte surgem em (s)', 1.26), tempoDesmonta: num('A arte se desmonta em (s)', 2.28), tempoOlho: num('O olho se abre em (s)', 4.2),
    linha1: txt('Citação, linha 1'), tempos1: txt('Instante de cada palavra da linha 1'), linha2: txt('Citação, linha 2'), tempos2: txt('Instante de cada palavra da linha 2'), destaques: txt('Palavras em vermelho (separadas por |)'), tamanho: num('Tamanho da citação (px)', 104),
  },
}

const N = 5, M = 3, L = 1920 / N, A = 1080 / M

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const td = campos.tempoDesmonta ?? 2.28, solto = P(td, 1.1, quica), abre = P((campos.tempoOlho ?? 4.2) - 0.5, 0.7, suave), olho = P(campos.tempoOlho, 0.35, quica)
  const corte = P(campos.tempoCorte, 0.8, suave), tam = campos.tamanho ?? 104, vermelho = identidade.paleta.destaque ?? '#E3172D'
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: ABISMO }}>
      <Desenho><OlhoFenda x={960} y={410} r={360} abre={olho} o={olho} olhar={Math.sin(T * 1.8) * 0.25} /></Desenho>
      {Array.from({ length: N * M }, (_, i) => {
        const c = i % N, l = Math.floor(i / N), dx = c - (N - 1) / 2, dy = l - (M - 1) / 2, lado = dx === 0 ? (dy || 0) : dx
        const x = dx * 92 * solto + (dx === 0 ? 0 : Math.sign(lado) * 230) * abre + Math.sin(T * 1.3 + i) * 9 * solto, y = dy * 80 * solto + (dx === 0 ? (l === 2 ? 1 : -1) * 620 * abre : 0) + Math.cos(T * 1.1 + i * 2) * 9 * solto
        return (
          <div key={i} style={{ position: 'absolute', inset: 0, transformOrigin: `${(c + 0.5) * L}px ${(l + 0.5) * A}px`, transform: `translate(${x + abalo(td, 8)}px, ${y}px) rotate(${(rnd(i + 3) - 0.5) * 17 * solto}deg) scale(${1 - 0.13 * solto})` }}>
            <div style={{ position: 'absolute', inset: 0, clipPath: `inset(${l * A - 0.6}px ${1920 - (c + 1) * L - 0.6}px ${1080 - (l + 1) * A - 0.6}px ${c * L - 0.6}px)` }}><Midia src={campos.imagem} a={a} /></div>
            {solto > 0 ? <div style={{ position: 'absolute', left: c * L, top: l * A, width: L, height: A, border: '5px solid #0A0412', opacity: solto }} /> : null}
          </div>
        )
      })}
      <Desenho>
        <g stroke="#fff" strokeWidth={6} strokeDasharray="24 18" strokeLinecap="round" opacity={1 - P(td, 0.3)}>
          {[1, 2, 3, 4].map((i) => <path key={i} d={`M ${i * L} 0 L ${i * L} ${1080 * corte}`} />)}{[1, 2].map((i) => <path key={i} d={`M 0 ${i * A} L ${1920 * corte} ${i * A}`} />)}
        </g>
      </Desenho>
      <AbsoluteFill style={{ background: 'linear-gradient(to top, rgba(8,3,16,0.88) 0%, rgba(8,3,16,0.55) 26%, rgba(8,3,16,0) 48%)' }} />
      <LinhaCitada texto={campos.linha1} ts={tempos(campos.tempos1)} y={760} tam={tam} T={T} destaques={campos.destaques} vermelho={vermelho} />
      <LinhaCitada texto={campos.linha2} ts={tempos(campos.tempos2)} y={900} tam={tam} T={T} destaques={campos.destaques} vermelho={vermelho} />
    </AbsoluteFill>
  )
}
