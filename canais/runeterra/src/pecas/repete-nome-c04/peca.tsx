import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { Pagina, Texto, mix, num, pag, quica, solta, tempos, txt, useCena, type C } from '../mandibulas-c02/base'

export const meta: MetaDaPeca = {
  nome: 'Nome repetido em voz alta',
  descricao: 'Página branca: um meme solto discursa e o mesmo nome salta da boca dele várias vezes, cada um empurrando os anteriores, até encher a página.',
  motor: 'remotion',
  campos: {
    ...pag,
    meme: { tipo: 'imagem', rotulo: 'Meme', padrao: '' }, proporcaoMeme: num('Proporção do meme (largura ÷ altura)', 1.838), larguraMeme: num('Largura do meme (px)', 1060),
    bocaX: num('Boca: X no meme (0 a 1)', 0.53), bocaY: num('Boca: Y no meme (0 a 1)', 0.32),
    nome: txt('Nome repetido'), temposNome: txt('Cada repetição em (s, separados por espaço; até 6)', '0.6 1.2 1.4 1.6 2.2 2.9'),
  },
}

// Onde cada repetição pousa: x, y, tamanho e inclinação.
const LUGAR = [[1520, 240, 104, -4], [1540, 400, 116, 3], [1500, 570, 126, -3], [1545, 745, 126, 4], [1510, 930, 136, -2], [690, 320, 160, -3]]

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P } = useCena(fps)
  const W = campos.larguraMeme ?? 1060, H = W / (campos.proporcaoMeme || 1.838), top = 1045 - H
  const chega = P(0, 0.5, quica), ts = tempos(campos.temposNome).slice(0, 6)
  const bx = 50 + W * (campos.bocaX ?? 0.53), by = top + H * (campos.bocaY ?? 0.32)
  const pulso = ts.reduce((s, t) => s + (T > t ? Math.exp(-(T - t) * 8) : 0), 0)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Img src={staticFile(campos.meme)} style={{ position: 'absolute', left: 50, top, width: W, height: H, transform: `translateX(${(1 - chega) * -1250}px) rotate(${Math.sin(T * 1.8) * 0.7 - pulso * 1.2}deg) scale(${1 + pulso * 0.025})`, transformOrigin: '50% 100%' }} />
      {ts.map((t, i) => {
        if (T < t) return null
        const [lx, ly, tam, giro] = LUGAR[i], q = P(t, 0.42, solta), e = P(t, 0.5, quica)
        const tranco = ts.slice(i + 1).reduce((s, u) => s + (T > u + 0.3 ? Math.sin((T - u - 0.3) * 22) * 13 * Math.exp(-(T - u - 0.3) * 6) : 0), 0)
        return <Texto key={i} x={mix(bx, lx, q)} y={mix(by, ly, q) - Math.sin(q * Math.PI) * 90} tam={tam} o={Math.min(1, q * 4)} esc={0.15 + 0.85 * e} giro={giro + (1 - q) * -18} dy={tranco}>{campos.nome}</Texto>
      })}
    </Pagina>
  )
}
