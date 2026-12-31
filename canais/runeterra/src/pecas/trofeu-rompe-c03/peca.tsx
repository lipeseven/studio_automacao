import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, cai, cam, Desenho, mix, num, pag, Pagina, Quadro, quica, Risca, Solto, solta, suave, Texto, txt, useArte, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Troféu que se liberta',
  descricao: 'Dois finais na mesma página: no primeiro, a cabeça do rival cai numa placa de madeira ao lado do vencedor; no segundo, a placa racha, o rival cresce, empurra o outro para fora e completa quatro evoluções marcadas à mão. Para prêmios opostos de uma mesma disputa.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem2: { tipo: 'imagem', rotulo: 'Primeiro vencedor (recorte de fundo branco)', padrao: '' }, ...cam('', 'Rival no troféu'),
    tempoPlaca: num('A placa cai em (s)', 1.74), tempoTrofeu: num('A placa ganha o nome em (s)', 3.3), rotulo: txt('Nome na placa', 'troféu'),
    tempoRacha: num('A placa racha em (s)', 4), tempoRompe: num('O rival se liberta em (s)', 4.46),
    itens: txt('Quatro evoluções (separadas por |)'), tempoItens: num('As três primeiras são marcadas em (s)', 4.94), tempoExtra: num('A vaga extra se preenche em (s)', 6.1), tempoCompleta: num('As quatro se completam em (s)', 7.34),
    tamanho: num('Tamanho das evoluções (px)', 78),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tp = campos.tempoPlaca ?? 1.74, trc = campos.tempoRacha ?? 4, tl = campos.tempoRompe ?? 4.46, te = campos.tempoExtra ?? 6.1, ti = campos.tempoItens ?? 4.94, tf = campos.tempoCompleta ?? 7.34
  const chega = P(0, 0.45, quica), placa = P(tp, 0.42, quica), racha = P(trc, 0.35), livre = P(tl, 0.6, suave), quebra = P(tl, 0.7, cai), tam = campos.tamanho ?? 78
  const forca = T >= trc && T < tl ? Math.sin(T * 60) * 9 * racha : 0
  const py = (1 - placa) * -1000, balanco = abalo(tp + 0.25, 3, 4)
  const itens = String(campos.itens ?? '').split('|').filter(Boolean)
  const madeira = (lado: number) => (
    <g transform={`translate(${1350 + forca + lado * quebra * 260} ${540 + py + quebra * 1050}) rotate(${balanco + lado * quebra * 38})`} stroke="#111" strokeWidth={9} strokeLinejoin="round">
      <path d={lado < 0 ? 'M 0 -350 Q -150 -345 -270 -290 Q -300 120 0 385 L -22 250 L 18 110 L -20 -40 L 16 -190 Z' : 'M 0 -350 Q 150 -345 270 -290 Q 300 120 0 385 L -22 250 L 18 110 L -20 -40 L 16 -190 Z'} fill="#8A5A2B" />
      <path d={lado < 0 ? 'M -220 -230 Q -240 20 -110 190 M -160 -290 Q -185 -270 -190 -200' : 'M 220 -230 Q 240 20 110 190 M 160 -290 Q 185 -270 190 -200'} fill="none" stroke="#5E3A18" strokeWidth={8} strokeLinecap="round" />
    </g>
  )
  const w = mix(390, 840, livre), h = mix(390, 760, livre), cx = mix(1350 + forca, 570, livre), cy = mix(500 + py, 555, livre), nome = P(campos.tempoTrofeu, 0.3, quica)
  const completo = P(tf, 0.35, quica)

  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Solto src={campos.imagem2} x={mix(-420, 560, chega) - livre * 1250} y={965 - Math.sin(Math.min(1, placa) * Math.PI) * 40} h={770} giro={-livre * 16 + balanco} esc={1 + nome * (1 - racha) * 0.03} />
      <Desenho>
        {placa > 0 && quebra < 1 ? <>{madeira(-1)}{madeira(1)}<Risca d={`M ${1350 + forca} ${190 + py} L ${1366 + forca} 350 L ${1330 + forca} 500 L ${1368 + forca} 650 L ${1328 + forca} 790 L ${1350 + forca} 925`} q={racha} w={15} o={1 - Math.min(1, quebra * 4)} /></> : null}
      </Desenho>
      {placa > 0 ? (
        <div style={{ position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: `rotate(${balanco - Math.sin(livre * Math.PI) * 7}deg) scale(${1 + completo * 0.02})` }}>
          <Molda src={campos.imagem} a={a} w={w} h={h} r={mix(50, 1.4, livre)} />
        </div>
      ) : null}
      <Texto x={1350} y={775} tam={74} claro o={nome * (1 - P(trc, 0.35))} esc={mix(1.6, 1, nome)}>{campos.rotulo}</Texto>
      <Desenho>
        {itens.map((_, i) => {
          const extra = i === 3, y = 185 + i * 190, vaga = P(tl + 0.25 + i * 0.08, 0.35, quica), cheia = extra ? P(te, 0.35, quica) : vaga, certo = extra ? P(tf, 0.35, solta) : P(ti + i * 0.16, 0.3, solta)
          return (
            <g key={i} transform={`translate(${(1 - vaga) * 900} 0)`}>
              <rect x={1070} y={y} width={700} height={155} rx={14} fill="none" stroke="#8A8A8A" strokeWidth={6} strokeDasharray="24 17" opacity={1 - Math.min(1, cheia)} />
              {cheia > 0 ? <rect x={1070} y={y} width={700} height={155} rx={14} fill={extra ? ABISMO : '#fff'} stroke="#111" strokeWidth={7} opacity={Math.min(1, cheia)} /> : null}
              <Risca d={`M 1106 ${y + 82} Q 1124 ${y + 98} 1138 ${y + 122} Q 1164 ${y + 62} 1206 ${y + 28}`} q={certo} cor="#8E3BD6" w={17} />
            </g>
          )
        })}
      </Desenho>
      {itens.map((t, i) => {
        const p = i === 3 ? P(te, 0.35, quica) : P(tl + 0.25 + i * 0.08, 0.35, quica)
        return <Texto key={t} x={1480} y={185 + i * 190 + 77} tam={tam} claro={i === 3} o={p} dx={i === 3 ? 0 : (1 - p) * 900} esc={i === 3 ? mix(1.6, 1, p) + completo * 0.05 : 1}>{t}</Texto>
      })}
    </Pagina>
  )
}

// Quadro que vai de círculo a retângulo, com a borda desenhada por cima.
function Molda({ src, a, w, h, r }: { src: string; a: ReturnType<typeof useArte>; w: number; h: number; r: number }) {
  const borda = `${r}%`
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, borderRadius: borda, overflow: 'hidden' }}><Quadro src={src} a={a} x={0} y={0} w={w} h={h} /></div>
      <div style={{ position: 'absolute', inset: 0, borderRadius: borda, border: '8px solid #111' }} />
    </>
  )
}
