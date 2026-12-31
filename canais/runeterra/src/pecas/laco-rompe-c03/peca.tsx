import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Brilho, C, cam, Corrente, Desenho, mix, num, OURO, pag, Pagina, Pt, Quadro, quica, Risca, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { Centelha } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Laço que rompe as correntes',
  descricao: 'Um vídeo preso por correntes que saem do rival; dois amigos em círculo são ligados por um laço à mão, uma estrela acende no meio dele, as correntes arrebentam, o vídeo cresce até a tela cheia e o rival despenca. Para amizade que liberta todo mundo.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo preso', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0),
    ...cam('', 'Amigo da esquerda'), nome: txt('Nome da esquerda'), tempoNome: num('Nome da esquerda entra em (s)', 3.4), ...cam('2', 'Amigo da direita'), nome2: txt('Nome da direita'), tempoNome2: num('Nome da direita entra em (s)', 4), ...cam('3', 'Rival'), nome3: txt('Nome do rival'), tempoNome3: num('Nome do rival entra em (s)', 0.2),
    tempoPrende: num('As correntes prendem em (s)', 0.8), tempoLaco: num('O laço se desenha em (s)', 2.8), tempoEstrela: num('A estrela acende em (s)', 5.5), tempoSolta: num('As correntes arrebentam em (s)', 6.8), tempoCai: num('O rival cai em (s)', 8.9),
  },
}

const PONTAS: Pt[] = [[590, 215], [1330, 215], [570, 560], [1350, 560]]
const LACO = 'M 345 480 Q 480 660 700 655 Q 905 650 960 668 Q 1015 690 1230 655 Q 1450 640 1575 480'

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros), b = useArte(campos, frame, quadros, '2'), c = useArte(campos, frame, quadros, '3')
  const tp = campos.tempoPrende ?? 0.8, tl = campos.tempoLaco ?? 2.8, te = campos.tempoEstrela ?? 5.5, ts = campos.tempoSolta ?? 6.8, tc = campos.tempoCai ?? 8.9
  const chega = P(0, 0.5, quica), g = P(ts, 0.55, suave), f = Math.max(0, T - ts), estrela = P(te, 0.5, quica), forca = P(tl + 1.2, Math.max(0.4, ts - tl - 1.2), suave), cai = Math.max(0, T - tc)
  const treme = (Math.sin(T * 50) * 5 * P(tp + 0.4, 0.3) * (1 - forca * 0.4) + abalo(tp + 0.35, 10)) * (1 - g)
  const lado = suave(Math.min(1, f / 0.7)) * 620
  const ry = 790 + cai * cai * 2300 + abalo(ts, 16, 4)
  const n = (k: string, d: number) => P(campos[k] ?? d, 0.35, quica)
  return (
    <Pagina campos={campos} identidade={identidade} T={T} some={Math.min(1, g * 2.2)}>
      <Quadro src={campos.video} videoInicio={campos.videoInicio ?? 0} fps={fps} a={{ z: 1, origem: '50% 50%' }} x={mix(580, 0, g)} y={mix(170, 0, g) - (1 - chega) * 800} w={mix(760, 1920, g)} h={mix(428, 1080, g)} raio={10 * (1 - g)} borda={1 - g} transform={`translate(${treme}px, 0)`} />
      <Desenho>
        {f < 1.1 ? PONTAS.map(([x, y], i) => {
          const s = x < 960 ? -1 : 1
          return <g key={i} transform={`translate(${s * f * 700} ${f * f * 1500 - f * 260}) rotate(${s * f * 40} 960 700)`} opacity={Math.max(0, 1 - f)}><Corrente de={[960, 800]} ate={[x + treme, y]} q={P(tp + i * 0.06, 0.45, suave)} arco={i < 2 ? -20 * s : 30} /></g>
        }) : null}
        <g opacity={1 - P(ts + 0.1, 0.5)}>
          <Risca d={LACO} q={P(tl, 1.15, suave)} w={26 + forca * 8} /><Risca d={LACO} q={P(tl, 1.15, suave)} cor={forca > 0 ? OURO : '#F2B632'} w={13 + forca * 8} />
        </g>
      </Desenho>
      <Brilho x={960} y={600} r={mix(60, 520, estrela) + f * 1500} o={estrela * 0.85 * (1 - P(ts + 0.12, 0.6))} />
      <Desenho>{estrela > 0 && f < 0.6 ? <g transform={`translate(960 600) rotate(${T * 40}) scale(${estrela * (1.9 + Math.sin(T * 8) * 0.12) + f * 9})`} opacity={1 - P(ts + 0.05, 0.45)}><Centelha borda={OURO} w={5} /></g> : null}</Desenho>
      {f < 0.75 ? <>
        <Quadro redondo src={campos.imagem} a={a} x={90 - (1 - chega) * 500 - lado} y={280 + Math.sin(T * 2.2) * 7} w={330} h={330} transform={`scale(${1 + forca * 0.06})`} />
        <Quadro redondo src={campos.imagem2} a={b} x={1500 + (1 - chega) * 500 + lado} y={280 + Math.sin(T * 2.2 + 1) * 7} w={330} h={330} transform={`scale(${1 + forca * 0.06})`} />
        <Texto x={255 - lado} y={680} tam={78} o={n('tempoNome', 3.4)}>{campos.nome}</Texto>
        <Texto x={1665 + lado} y={680} tam={78} o={n('tempoNome2', 4)}>{campos.nome2}</Texto>
      </> : null}
      <Quadro redondo src={campos.imagem3} a={c} x={835} y={ry - 125 + (1 - chega) * 600} w={250} h={250} transform={`rotate(${Math.sin(T * 24) * 3 * P(ts, 0.3) + cai * 150}deg)`} />
      <Texto x={960} y={ry + 180} tam={78} claro o={n('tempoNome3', 0.2)}>{campos.nome3}</Texto>
    </Pagina>
  )
}
