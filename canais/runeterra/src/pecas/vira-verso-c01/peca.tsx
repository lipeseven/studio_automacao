import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { aro } from '../gente-montanha-c10/base'
import { C, cam, contorno, Elmo, num, pag, Pagina, Quadro, quica, Risca, rnd, suave, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Cartão que mostra o verso',
  descricao: 'O personagem num cartão grande, com dois detalhes circulados à mão e nomeados na fala; na negação, o cartão gira e o verso escuro traz a frase que o desmente, ao lado do contorno vazio de um elmo. Para "este que você conhece não é ele".',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(),
    marca1: txt('Primeiro detalhe'), tempoMarca1: num('Primeiro detalhe circulado em (s)', 1.16), x1: num('Detalhe 1: X na arte (0 a 1)', 0.82), y1: num('Detalhe 1: Y na arte (0 a 1)', 0.82), raio1: num('Detalhe 1: tamanho do círculo (px)', 135),
    marca2: txt('Segundo detalhe'), tempoMarca2: num('Segundo detalhe circulado em (s)', 1.66), x2: num('Detalhe 2: X na arte (0 a 1)', 0.3), y2: num('Detalhe 2: Y na arte (0 a 1)', 0.7), raio2: num('Detalhe 2: tamanho do círculo (px)', 190),
    verso: txt('Frase no verso'), tempoVira: num('O cartão gira em (s)', 2.92),
  },
}

const L = 330, A = 165, W = 1260, H = 744

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVira ?? 2.92
  const sobe = P(0, 0.5, quica), recua = P(tv - 0.22, 0.2, suave), vira = P(tv, 0.42, suave), assenta = P(tv + 0.3, 0.4, quica)
  const cos = Math.cos(vira * Math.PI), frente = cos > 0
  const [fx, fy] = a.origem.split(' ').map((s) => parseFloat(s) / 100)
  const em = (u: number, v: number) => [fx * W + (u - fx) * W * a.z, fy * H + (v - fy) * H * a.z] as const
  const marca = (texto: string, t: number, u: number, v: number, r: number, s: number) => {
    const [x, y] = em(u, v), q = P(t - 0.08, 0.45, suave), n = P(t + 0.1, 0.35, quica)
    return (
      <React.Fragment key={s}>
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><Risca d={aro(x, y, r, s)} q={q} cor="#111" w={20} /><Risca d={aro(x, y, r, s)} q={q} cor="#fff" w={10} /></svg>
        {n > 0 ? <div style={{ position: 'absolute', left: x, top: y - r - 62, transform: `translate(-50%, -50%) translateY(${(1 - n) * 70}px)`, opacity: Math.min(1, n), fontSize: 104, fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap', color: '#fff', textShadow: contorno(7) }}>{texto}</div> : null}
      </React.Fragment>
    )
  }
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', left: L, top: A, width: W, height: H, transform: `translateY(${(1 - sobe) * 1000 + Math.sin(T * 1.7) * 4}px) rotate(${recua * 3 * (1 - vira) - vira * 3 + assenta * 1.5}deg) scale(${Math.max(0.012, Math.abs(cos)) * (1 - recua * 0.05 * (1 - assenta))}, ${1 - Math.sin(vira * Math.PI) * 0.06})` }}>
        {frente ? <>
          <Quadro src={campos.imagem} a={a} x={0} y={0} w={W} h={H} />
          {marca(campos.marca1, campos.tempoMarca1 ?? 1.16, campos.x1 ?? 0.82, campos.y1 ?? 0.82, campos.raio1 ?? 135, 2)}
          {marca(campos.marca2, campos.tempoMarca2 ?? 1.66, campos.x2 ?? 0.3, campos.y2 ?? 0.7, campos.raio2 ?? 190, 5)}
        </> : (
          <div style={{ position: 'absolute', inset: 0, borderRadius: 10, border: '4px solid #111', background: identidade.paleta.apoio ?? '#1B1F4B', overflow: 'hidden' }}>
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
              {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={rnd(i) * W} cy={rnd(i + 50) * H} r={2 + rnd(i + 90) * 4} fill="#BFD9FF" opacity={0.35 + 0.35 * Math.sin(T * 3 + i)} />)}
              <g transform={`translate(${W / 2} 250) scale(1.55)`} opacity={0.4 + 0.12 * Math.sin(T * 5)} style={{ mixBlendMode: 'screen' }}><Elmo /></g>
            </svg>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 480, textAlign: 'center', fontSize: 190, fontWeight: 700, lineHeight: 1.1, color: '#fff', textShadow: contorno(11) }}>{campos.verso}</div>
          </div>
        )}
      </div>
    </Pagina>
  )
}
