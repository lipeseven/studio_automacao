import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, Desenho, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'

export const meta: MetaDaPeca = {
  nome: 'Some do mapa',
  descricao: 'Retrato ao lado de um vídeo limpo; o retrato perde a cor, o vídeo sai de cena e o próprio retrato foge pela borda, deixando o contorno tracejado e uma trilha de pontos. Para quem se desiludiu e desapareceu.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam('', 'Retrato'),
    video: { tipo: 'video', rotulo: 'Vídeo' }, videoInicio: num('Início no vídeo (s)', 0),
    zoomDe2: num('Vídeo: zoom inicial', 1), zoomAte2: num('Vídeo: zoom final', 1), focoX2: num('Vídeo: foco X', 0.5), focoY2: num('Vídeo: foco Y', 0.5), focoXAte2: num('Vídeo: foco X no fim', -1), focoYAte2: num('Vídeo: foco Y no fim', -1),
    nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 1.26),
    fama: txt('Texto embaixo do vídeo'), tempoFama: num('Texto entra em (s)', 2.08),
    tempoDesilude: num('Perde a cor em (s)', 3.38), tempoVideoSai: num('O vídeo sai em (s)', 4.5), tempoSome: num('O retrato some em (s)', 5.02),
  },
}

const X = 220, Y = 165, W = 540, H = 690

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(fps)
  const a = useArte(campos, frame, quadros), v = useArte(campos, frame, quadros, '2', 0.5)
  const td = campos.tempoDesilude ?? 3.38, tv = campos.tempoVideoSai ?? 4.5, ts = campos.tempoSome ?? 5.02
  const entra = P(0, 0.45, quica), ev = P(0.12, 0.45, quica), sv = P(tv, 0.42, cai)
  const cinza = P(td, 0.6, suave), recua = P(ts - 0.2, 0.2, suave), foge = P(ts, 0.5, cai)
  const n = P(campos.tempoNome ?? 1.26, 0.35, quica), f = P(campos.tempoFama ?? 2.08, 0.35, quica), fs = P(td, 0.8, suave)
  const trilha = P(ts + 0.15, 0.6, suave), vazio = P(ts + 0.05, 0.25)
  const cor = identidade.paleta.texto ?? '#111'
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      {vazio > 0 ? (
        <Desenho>
          <rect x={X + 4} y={Y + 4} width={W - 8} height={H - 8} rx={12} fill="none" stroke={cor} strokeWidth={7} strokeDasharray="30 24" opacity={vazio} />
          {Array.from({ length: 17 }, (_, i) => {
            const u = i / 16, q = Math.max(0, Math.min(1, trilha * 17 - i))
            return q > 0 ? <circle key={i} cx={X + W + 50 + u * 1130} cy={540 + Math.sin(u * 7.5) * 130 - u * 120} r={13 * q} fill={cor} /> : null
          })}
        </Desenho>
      ) : null}
      {campos.video && sv < 1 ? <Quadro src={campos.video} videoInicio={campos.videoInicio ?? 0} fps={fps} a={v} x={820} y={Y + 20} w={940} h={529} transform={`translateX(${(1 - ev) * 1200 + sv * 1200}px)`} /> : null}
      <Texto x={1290} y={810} tam={96} o={f * (1 - fs)} dy={(1 - f) * 90 + fs * 160} giro={fs * 6}>{campos.fama}</Texto>
      {foge < 1 ? <Quadro src={campos.imagem} a={a} x={X} y={Y} w={W} h={H} origem="50% 100%" filtro={`grayscale(${cinza}) brightness(${1 - cinza * 0.2})`} transform={`translate(${(1 - entra) * -900 - recua * 60 + foge * 1900}px, ${cinza * 6}px) rotate(${-cinza * 2.5 * (1 - recua) - recua * 5 + foge * 16}deg)`} /> : null}
      <Texto x={X + W / 2} y={920} tam={76} o={n * (1 - vazio * 0.65)} dy={(1 - n) * 80}>{campos.nome}</Texto>
    </Pagina>
  )
}
