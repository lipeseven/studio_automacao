import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, OURO, Pagina, Quadro, Seta, Texto, Traco, cai, cam, limita, mix, num, pag, quebra, quica, suave, txt, useArte, useCena, type Arte, type C, type Pt } from '../pergunta-embola-c07/base'

export const meta: MetaDaPeca = {
  nome: 'Duas provas lacradas',
  descricao: 'Página branca: um quadro se divide em dois, cada um trancado com cadeado e numerado; o primeiro pula para o próximo capítulo, o segundo cai pesado, racha o chão e é guardado por uma figura recortada que sobe atrás dele. Para promessas que serão cobradas depois.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Arte das provas'), guardia: { tipo: 'imagem', rotulo: 'Quem guarda a segunda (.png sem fundo)', padrao: '' }, proporcaoGuardia: num('Proporção de quem guarda (largura ÷ altura)', 0.66),
    tempoDivide: num('Vira duas em (s)', 0.56), tempoTranca: num('Os cadeados fecham em (s)', 0.94), tempoPrimeira: num('A primeira se destaca em (s)', 2.56), destino: txt('Destino da primeira (linhas com |)'), tempoDestino: num('A primeira vai embora em (s)', 3.86),
    tempoSegunda: num('A segunda vai ao centro em (s)', 5.38), tempoPesada: num('A segunda cai pesada em (s)', 6.54), tempoGuarda: num('A figura sobe em (s)', 7.4), nome: txt('Nome de quem guarda'), tempoNome: num('Nome em (s)', 8.36),
  },
}

const L = 470
const Prova = ({ src, a, n, tranca, x, y, esc = 1, giro = 0 }: { src?: string; a: Arte; n: string; tranca: number; x: number; y: number; esc?: number; giro?: number }) => (
  <div style={{ position: 'absolute', left: x - L / 2, top: y - L, width: L, height: L, transformOrigin: '50% 100%', transform: `rotate(${giro}deg) scale(${esc})` }}>
    <Quadro src={src} a={a} x={0} y={0} w={L} h={L} />
    <svg width={L} height={L} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {[[[-12, 60], [L + 12, L - 60]], [[L + 12, 60], [-12, L - 60]]].map(([de, ate], i) => <g key={i}><Traco de={de as Pt} ate={ate as Pt} q={limita(tranca * 1.6 - i * 0.3)} s={i + 4} w={30} /><Traco de={de as Pt} ate={ate as Pt} q={limita(tranca * 1.6 - i * 0.3)} s={i + 4} w={15} cor="#B9C0CC" /></g>)}
      {tranca > 0 ? <g transform={`translate(${L / 2} ${L / 2}) scale(${mix(1.8, 1, tranca)})`} stroke="#111" strokeWidth={9} strokeLinejoin="round" opacity={limita(tranca * 3)}><path d="M -46 -30 L -46 -72 Q -44 -124 0 -124 Q 44 -124 46 -72 L 46 -30" fill="none" strokeWidth={34} /><path d="M -46 -30 L -46 -72 Q -44 -124 0 -124 Q 44 -124 46 -72 L 46 -30" fill="none" stroke="#B9C0CC" strokeWidth={16} /><path d="M -84 -40 L 84 -42 L 80 92 L -82 90 Z" fill={OURO} /></g> : null}
    </svg>
    <Texto x={L / 2} y={L / 2 + 24} tam={112} o={limita(tranca)}>{n}</Texto>
  </div>
)

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPesada ?? 6.54, t1 = campos.tempoPrimeira ?? 2.56, td = campos.tempoDestino ?? 3.86, impacto = tp + 0.24
  const entra = P(0, 0.4, quica), divide = P(campos.tempoDivide, 0.42, quica), tranca = P(campos.tempoTranca, 0.32, quica)
  const pula = Math.sin(limita((T - t1) / 0.45) * Math.PI), vai = P(td, 0.95, suave), meio = P(campos.tempoSegunda, 0.6, suave), dest = P(td, 0.4, quica), saiDest = P((campos.tempoSegunda ?? 5.38) - 0.1, 0.7, suave)
  const ergue = P(tp - 0.35, 0.33, suave), queda = P(tp, 0.24, cai), racha = P(impacto, 0.35), sobe = P(campos.tempoGuarda, 0.75, quica), nome = P(campos.tempoNome, 0.4, quica), treme = abalo(impacto, 20, 5)
  const H = 850, CHAO = 850, x2 = mix(mix(960, 1330, divide), 960, meio), y2 = CHAO - ergue * 190 * (1 - queda) + sobe * 170
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${treme}px)` }}>
        {campos.guardia && sobe > 0 ? <Img src={staticFile(campos.guardia)} style={{ position: 'absolute', height: H, width: H * (campos.proporcaoGuardia || 0.66), left: 960 - (H * (campos.proporcaoGuardia || 0.66)) / 2, top: mix(1120, 150, sobe), transform: `rotate(${Math.sin(T * 1.6) * 1.2}deg)`, transformOrigin: '50% 100%' }} /> : null}
        <Desenho>
          <Traco de={[-20, CHAO + 6]} ate={[1940, CHAO + 4]} q={entra * (1 - sobe)} s={8} w={10} />
          {racha > 0 && sobe < 1 ? <g opacity={1 - sobe}>{([[[960, 860], [760, 960]], [[760, 960], [560, 930]], [[960, 860], [980, 1010]], [[980, 1010], [900, 1100]], [[960, 860], [1190, 950]], [[1190, 950], [1390, 1050]]] as [Pt, Pt][]).map(([de, ate], i) => <Traco key={i} de={de} ate={ate} q={limita(racha * 2 - (i % 2) * 0.8)} s={i + 1} w={13} />)}</g> : null}
          <Seta de={[330, 950]} ate={[900, 950]} q={dest * (1 - saiDest)} s={5} cor={OURO} />
        </Desenho>
        {divide > 0 && vai < 1 ? <Prova src={campos.imagem} a={a} n="1" tranca={tranca} x={mix(mix(960, 590, divide), 2300, vai)} y={CHAO - pula * 70 - Math.sin(vai * Math.PI) * 270} esc={1 + pula * 0.06 - vai * 0.25} giro={-2 + vai * 26} /> : null}
        <Prova src={campos.imagem} a={a} n="2" tranca={tranca} x={x2} y={y2 + (1 - entra) * 1000} esc={mix(1, 1.18, meio) * mix(1, 0.6, sobe) * (1 - Math.abs(abalo(impacto, 0.04, 6)))} giro={2 * (1 - meio) + Math.sin(T * 1.8) * 0.7} />
      </div>
      <Texto x={620} y={1010} tam={76} o={dest * (1 - saiDest)} dy={saiDest * 60}>{quebra(campos.destino)}</Texto>
      <Texto x={1545} y={560} tam={102} o={nome} esc={mix(1.5, 1, nome)} giro={-3}>{campos.nome}</Texto>
    </Pagina>
  )
}
