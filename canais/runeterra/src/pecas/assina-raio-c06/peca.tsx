import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Desenho, Filme, PARADO, Pagina, Quadro, Risca, Texto, VIOLETA, limita, num, pag, quica, rabisco, txt, useCena, type C, type Pt } from '../expressao-literal-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Documento assinado a raio',
  descricao: 'Página branca: um vídeo limpo roda num quadro grande; na comparação, um documento sobe por cima dele e um raio de luz assina na linha pontilhada.',
  motor: 'remotion',
  campos: {
    ...pag, video: { tipo: 'video', rotulo: 'Vídeo', padrao: '' }, videoInicio: num('Início no vídeo (s)', 0), largura: num('Largura do quadro (px)', 1420), altura: num('Altura do quadro (px)', 799),
    tempoDocumento: num('O documento sobe em (s)', 4.6), cabecalho: txt('Título do documento', 'documento'), tempoAssina: num('O raio assina em (s)', 4.98), duracaoAssina: num('Duração da assinatura (s)', 0.95),
  },
}

// Assinatura: uma letra grande em V e um rabisco que vai perdendo altura, com um arremate por baixo.
const ASSINA: Pt[] = Array.from({ length: 121 }, (_, i): Pt => {
  const t = i / 120
  if (t < 0.2) { const u = t / 0.2; return u < 0.5 ? [600 + u * 150, 640 + u * 340] : [675 + (u - 0.5) * 260, 810 - (u - 0.5) * 420] }
  if (t < 0.8) { const u = (t - 0.2) / 0.6; return [805 + u * 470, 720 + Math.sin(u * 34 - 1.4) * 82 * (1 - u * 0.55) - 20 * u] }
  const u = (t - 0.8) / 0.2
  return [1275 - u * 560 + Math.sin(u * Math.PI) * 110, 700 + Math.sin(u * Math.PI * 0.6) * 150]
})

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const td = campos.tempoDocumento ?? 4.6, ta = campos.tempoAssina ?? 4.98, W = campos.largura ?? 1420, H = campos.altura ?? 799
  const entra = P(0, 0.45, quica), doc = P(td, 0.42, quica), q = limita((T - ta) / (campos.duracaoAssina ?? 0.95)), n = Math.floor(q * 120)
  const [px, py] = ASSINA[n], traco = `M ${ASSINA.slice(0, n + 1).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}`, ligado = T >= ta && q < 1
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {doc < 0.999 || T < td + 0.42 ? <Quadro a={PARADO} x={960 - W / 2} y={170} w={W} h={H} transform={`translate(${(1 - entra) * 1700}px, 0) scale(${1 - Math.min(1, doc) * 0.35})`} dentro={<Filme src={campos.video} inicio={campos.videoInicio} fps={fps} a={PARADO} />} /> : null}
      {T >= td ? (
        <div style={{ position: 'absolute', inset: 0, transform: `translate(0, ${(1 - doc) * 1050}px) rotate(${(1 - doc) * 7 - 1.2}deg)` }}>
          <Desenho>
            <path d="M 420 160 Q 960 150 1502 162 L 1508 1010 Q 960 1020 414 1008 Z" fill="#FFFDF4" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
            {[0, 1, 2, 3].map((i) => <Risca key={i} d={rabisco(520, 370 + i * 62, i === 3 ? 470 : 850, i + 5)} q={1} w={7} cor="#8B8778" />)}
            <path d="M 540 850 L 1380 846" stroke="#111" strokeWidth={8} strokeDasharray="22 16" strokeLinecap="round" />
            {T >= ta ? <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={traco} stroke="#1B0B2E" strokeWidth={26} /><path d={traco} stroke={VIOLETA} strokeWidth={14} /><path d={traco} stroke="#F3CFFF" strokeWidth={5} opacity={ligado ? 1 : 1 - P(ta + (campos.duracaoAssina ?? 0.95), 0.4)} /></g> : null}
          </Desenho>
          <Texto x={960} y={256} tam={92}>{campos.cabecalho}</Texto>
        </div>
      ) : null}
      {ligado ? <Desenho><g strokeLinecap="round"><path d={`M 1990 90 L ${px} ${py}`} stroke="#111" strokeWidth={62 + Math.sin(T * 70) * 8} /><path d={`M 1990 90 L ${px} ${py}`} stroke={VIOLETA} strokeWidth={46 + Math.sin(T * 70) * 8} /><path d={`M 1990 90 L ${px} ${py}`} stroke="#FBE9FF" strokeWidth={18} />{[0, 1, 2, 3, 4, 5].map((i) => { const g = i * 1.05 + T * 9; return <path key={i} d={`M ${px + Math.cos(g) * 40} ${py + Math.sin(g) * 40} l ${Math.cos(g) * 34} ${Math.sin(g) * 34}`} stroke={VIOLETA} strokeWidth={10} /> })}</g></Desenho> : null}
    </Pagina>
  )
}
