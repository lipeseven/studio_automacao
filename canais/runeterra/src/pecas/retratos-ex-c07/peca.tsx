import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, contorno, num, pag, Pagina, pousa, rnd, suave, txt, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Grupo desfeito em retratos',
  descricao: 'Uma arte de grupo se parte em retratos altos que se afastam uns dos outros; na palavra, cada um perde a cor e leva a mesma marca curta. Para lembrar o que cada um era sozinho.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem: { tipo: 'imagem', rotulo: 'Arte do grupo' },
    proporcao: num('Arte: largura ÷ altura', 1.945), ampliacao: num('Arte: altura em px', 1250),
    rostos: txt('Rostos na arte (x,y de 0 a 1, separados por ;)'),
    tempoSepara: num('Os retratos se afastam em (s)', 0),
    marca: txt('Marca em cada retrato', 'ex-'), tempoMarca: num('Marcas batem em (s)', 1.78),
  },
}

const H = 660, Y = 225

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const rostos = String(campos.rostos ?? '').split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite))
  const n = Math.max(1, rostos.length), passo = 1800 / n, W = passo - 34
  const Ih = campos.ampliacao ?? 1250, Iw = Ih * (campos.proporcao ?? 1.945), tm = campos.tempoMarca ?? 1.78
  const prende = (v: number, min: number) => Math.min(0, Math.max(min, v))
  const sep = P(campos.tempoSepara ?? 0, 0.75, pousa), deriva = T / Math.max(0.1, quadros / fps)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {rostos.map(([u, v], i) => {
        const k = i - (n - 1) / 2, t = tm + i * 0.07
        const bate = P(t, 0.16, cai), cinza = P(t, 0.4, suave)
        const tranco = T > t + 0.16 ? Math.exp(-(T - t - 0.16) * 9) : 0
        // Encostados no começo; depois cada um para o seu canto, com inclinação própria.
        const x = 960 + k * (W + (passo - W) * sep) - W / 2 + k * deriva * 5
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: Y, width: W, height: H, transform: `translateY(${(i % 2 ? 26 : -14) * sep + tranco * 16}px) rotate(${(rnd(i + 2) - 0.5) * 5 * sep}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, background: '#111' }}>
              {campos.imagem ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', width: Iw, height: Ih, maxWidth: 'none', left: prende(W / 2 - u * Iw, W - Iw), top: prende(H * 0.36 - v * Ih, H - Ih), filter: `grayscale(${cinza * 0.9}) brightness(${1.25 - cinza * 0.25})` }} /> : null}
            </div>
            <div style={{ position: 'absolute', inset: 0, border: '4px solid #111', borderRadius: 10 }} />
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 34, textAlign: 'center', fontSize: 124, fontWeight: 700, lineHeight: 1.3, color: '#fff', textShadow: contorno(8), opacity: Math.min(1, bate * 2), transform: `rotate(${(rnd(i + 20) - 0.5) * 16}deg) scale(${1.9 - bate * 0.9})` }}>{campos.marca}</div>
          </div>
        )
      })}
    </Pagina>
  )
}
