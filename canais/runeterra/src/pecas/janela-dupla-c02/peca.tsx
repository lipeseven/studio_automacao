import React from 'react'
import { AbsoluteFill } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Filme, Pagina, Texto, mix, num, pag, quica, solta, suave, txt, useArte, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Janela de vídeo que cede ou cresce',
  descricao: 'Página branca: um vídeo limpo roda num quadro com legenda embaixo; depois ele cresce até tomar a tela, ou um segundo vídeo o empurra para fora e fica no lugar.',
  motor: 'remotion',
  campos: {
    ...pag,
    video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0),
    zoomDe: num('Zoom inicial', 1), zoomAte: num('Zoom final', 1), focoX: num('Foco X', 0.5), focoY: num('Foco Y', 0.5),
    largura: num('Largura do quadro (px)', 1240), altura: num('Altura do quadro (px)', 698),
    rotulo: txt('Legenda'), tempoRotulo: num('Legenda entra em (s)', 0.5), tempoCresce: num('Vídeo toma a tela em (s; -1 = não)', -1),
    video2: { tipo: 'video', rotulo: 'Segundo vídeo', padrao: '' }, video2Inicio: num('Início no segundo vídeo (s)', 0),
    largura2: num('Largura do segundo quadro (px)', 1240), altura2: num('Altura do segundo quadro (px)', 698),
    tempoTroca: num('Segundo vídeo empurra o primeiro em (s)', 2), rotulo2: txt('Legenda do segundo'), tempoRotulo2: num('Legenda do segundo em (s)', 3),
    tamanho: num('Tamanho das legendas (px)', 84),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.5)
  const tt = campos.tempoTroca ?? 2, tem2 = !!campos.video2, tam = campos.tamanho ?? 84
  const entra = P(0, 0.5, quica), k = P(campos.tempoCresce, 0.6, suave), e = tem2 ? P(tt, 0.55, solta) : 0
  const caixa = (w: number, h: number) => ({ x: 960 - w / 2, y: 520 - h / 2, w, h })
  const c1 = caixa(campos.largura ?? 1240, campos.altura ?? 698), c2 = caixa(campos.largura2 ?? 1240, campos.altura2 ?? 698)
  const n1 = P(campos.tempoRotulo, 0.35, quica), n2 = P(campos.tempoRotulo2, 0.35, quica)
  const janela = (c: typeof c1, cresce: number, transform: string, dentro: React.ReactNode) => (
    <div style={{ position: 'absolute', left: mix(c.x, 0, cresce), top: mix(c.y, 0, cresce), width: mix(c.w, 1920, cresce), height: mix(c.h, 1080, cresce), transform }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10 * (1 - cresce), background: '#111' }}>{dentro}</div>
      {cresce < 1 ? <div style={{ position: 'absolute', inset: 0, border: '4px solid #111', borderRadius: 10 * (1 - cresce), opacity: 1 - cresce }} /> : null}
    </div>
  )
  return (
    <AbsoluteFill>
      <Pagina campos={campos} identidade={identidade} T={T}>
        <Texto x={960} y={c1.y + c1.h + 85} tam={tam} o={n1} dy={(1 - n1) * 60} dx={-e * 1800}>{campos.rotulo}</Texto>
        {tem2 ? <Texto x={960} y={c2.y + c2.h + 85} tam={tam} o={n2} dy={(1 - n2) * 60}>{campos.rotulo2}</Texto> : null}
      </Pagina>
      {e < 1 ? janela(c1, k, `translate(${-e * 1800}px, ${(1 - entra) * 1100}px) rotate(${(1 - entra) * 5}deg)`, <Filme src={campos.video} inicio={campos.videoInicio} fps={fps} a={a} />) : null}
      {tem2 && T >= tt ? janela(c2, 0, `translateX(${(1 - e) * 1800}px)`, <Filme src={campos.video2} inicio={campos.video2Inicio} fps={fps} a={{ z: 1, origem: '50% 50%' }} de={tt} />) : null}
    </AbsoluteFill>
  )
}
