import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, img, num, pag, Pagina, quica, Texto, txt, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Meme com rótulos que se choca',
  descricao: 'Um meme solto na página branca chega partido em duas metades, que se chocam na palavra; cada lado leva um rótulo e um terceiro cai no ponto de encontro. Para alianças improváveis e coisas em comum.',
  motor: 'remotion',
  campos: {
    ...pag, meme: img('Meme'), proporcao: num('Proporção do meme (largura ÷ altura)', 1.4), largura: num('Largura na tela (px)', 1130), corte: num('Onde as metades se dividem (0 a 1)', 0.45), tempoChoque: num('As metades se chocam em (s)', 0.3),
    rotulo1: txt('Rótulo 1'), tempo1: num('Rótulo 1 em (s)', 0.4), x1: num('Rótulo 1: X (0 a 1 do meme)', 0.2), y1: num('Rótulo 1: Y (0 a 1 do meme)', 0.6),
    rotulo2: txt('Rótulo 2'), tempo2: num('Rótulo 2 em (s)', 0.6), x2: num('Rótulo 2: X (0 a 1 do meme)', 0.75), y2: num('Rótulo 2: Y (0 a 1 do meme)', 0.6),
    rotulo3: txt('Rótulo do encontro'), tempo3: num('Rótulo do encontro em (s)', 1.4), x3: num('Rótulo do encontro: X (0 a 1 do meme)', 0.5), y3: num('Rótulo do encontro: Y (0 a 1 do meme)', 0.15),
    tamanho: num('Tamanho dos rótulos (px)', 78),
  },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(campos, quadros, fps)
  const W = campos.largura ?? 1130, H = W / (campos.proporcao || 1.4), c = (campos.corte ?? 0.45) * 100
  const tc = campos.tempoChoque ?? 0.3
  const junta = P(Math.max(0, tc - 0.26), 0.26, cai), k = Math.max(0, T - tc)
  const soco = k > 0 ? Math.exp(-k * 6) * Math.sin(k * 30) : 0
  const aperto = P(campos.tempo3 ?? 1.4, 0.35, quica)
  const esc = 0.96 + 0.05 * aperto + soco * 0.035 + Math.min(0.03, k * 0.008)
  const foto = (clip: string | undefined, dx: number) => <Img src={staticFile(campos.meme)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: clip, transform: `translateX(${dx}px)` }} />
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: 960 - W / 2, top: 595 - H / 2, width: W, height: H, transform: `translate(${abalo(tc, 10)}px, ${soco * 14}px) scale(${esc}) rotate(${Math.sin(T * 3) * 0.7}deg)` }}>
        {junta < 1 ? <>{foto(`inset(0 ${100 - c}% 0 0)`, (1 - junta) * -1300)}{foto(`inset(0 0 0 ${c}%)`, (1 - junta) * 1300)}</> : foto(undefined, 0)}
        {[1, 2, 3].map((n) => { const o = P(campos[`tempo${n}`], 0.35, quica); return campos[`rotulo${n}`] ? <Texto key={n} x={(campos[`x${n}`] ?? 0.5) * W} y={(campos[`y${n}`] ?? 0.5) * H} tam={campos.tamanho ?? 78} claro o={o} dy={(1 - o) * (n === 3 ? -170 : 90)}>{campos[`rotulo${n}`]}</Texto> : null })}
      </div>
    </Pagina>
  )
}
