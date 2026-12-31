import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Boneco, Desenho, Pagina, Quadro, Texto, cam, fileira, num, pag, partes, quica, solta, suave, tempos, torto, txt, useArte, useCena, type C } from './base'

export const meta: MetaDaPeca = {
  nome: 'Pergunta embolada',
  descricao: 'Página branca: sob uma faixa de arte, dois estrangeiros falam com um morador; a fala sai como um fio, se embola num nó e do nó pulam, tortas, as palavras da pergunta. Para nomes e mal-entendidos que nascem de língua mal falada.',
  motor: 'remotion',
  campos: { ...pag, ...cam(), tempoFala: num('A fala sai em (s)', 3.22), tempoEmbola: num('O fio se embola em (s)', 4.74), palavras: txt('Palavras (separadas por |)'), temposPalavras: txt('Palavras entram em (s, separados por espaço)'), tamanho: num('Tamanho das palavras (px)', 150) },
}

const Chapeu = ({ cor }: { cor: string }) => <g stroke="#111" strokeWidth={5} strokeLinejoin="round"><circle cy={-172} r={24} fill="#E8BE98" /><circle cx={3} cy={-172} r={3.4} fill="#111" /><circle cx={16} cy={-172} r={3.4} fill="#111" /><path d="M -50 -186 Q 0 -200 50 -186 L 28 -194 Q 26 -240 0 -238 Q -26 -240 -28 -194 Z" fill={cor} /></g>

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const ws = partes(campos.palavras), ts = tempos(campos.temposPalavras), tam = campos.tamanho ?? 150, xs = fileira(ws, tam, 1040)
  const fio = P(campos.tempoFala, 1.1, suave), no = P(campos.tempoEmbola, 0.9, suave)
  const some = ts.length ? P(ts[0], Math.max(0.4, (ts[ts.length - 1] ?? 0) - ts[0] + 0.1), solta) : 0
  const fala = T > (campos.tempoFala ?? 3.22) ? Math.abs(Math.sin(T * 9)) * 12 : 0
  let d = ''
  for (let i = 0; i <= 220; i++) {
    const u = (i / 220) * fio, w = no * (1 - some * 0.5), env = Math.sin(Math.PI * Math.min(1, u))
    const x = 500 + u * 1080 * (1 - w * 0.35) + w * 190 + Math.sin(u * 44 + T * 1.6) * 210 * w * env
    const y = 850 + Math.sin(u * 15 + T * 5) * 26 + Math.cos(u * 37 - T * 1.2) * 120 * w * env
    d += `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)} `
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Quadro src={campos.imagem} a={a} x={240} y={140} w={1440} h={520} />
      <Desenho>
        <Boneco x={170} y={1060} s={1.3} cor="#2F5D50" giro={-2 + Math.sin(T * 2) * 1.5}><Chapeu cor="#C9A15A" /></Boneco>
        <Boneco x={370} y={1066 - fala} s={1.4} cor="#6B3A3A" giro={4 + Math.sin(T * 5) * 3}><Chapeu cor="#8F9BB3" /></Boneco>
        <Boneco x={1770} y={1062} s={-1.4} cor="#B07A3C" giro={-no * 9 + Math.sin(T * 2.4) * 1.5}><circle cy={-172} r={24} fill="#A9744F" stroke="#111" strokeWidth={5} /><circle cx={3} cy={-170} r={3.4} fill="#111" /><circle cx={16} cy={-170} r={3.4} fill="#111" /><path d="M -31 -178 Q -36 -214 2 -215 Q 38 -212 31 -178 Q 0 -192 -31 -178 Z" fill="#F0E4C8" stroke="#111" strokeWidth={5} /></Boneco>
        {fio > 0 && some < 1 ? <path d={d} fill="none" stroke="#111" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={1 - some} /> : null}
      </Desenho>
      {ws.map((w, i) => { const q = P(ts[i] ?? 0, 0.34, quica), t = torto(i); return <Texto key={i} x={xs[i]} y={855 + t.dy} tam={tam} o={q * 2} esc={0.3 + 0.7 * q} giro={t.giro + (1 - q) * 40}>{w}</Texto> })}
    </Pagina>
  )
}
