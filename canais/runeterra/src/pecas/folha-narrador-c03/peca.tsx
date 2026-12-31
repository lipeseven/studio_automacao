import React from 'react'
import { Img, staticFile } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { ABISMO, AMBAR, mix, num, pag, Pagina, PAPEL, quica, Risca, Solto, solta, suave, Texto, txt, useCena, type C } from '../bote-rasga-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Folha tomada pelo narrador',
  descricao: 'A folha de um conto se escreve no meio da página; quem narra salta de fora, empurra a folha e assina embaixo; no fim ela vira e, no verso, está o olho dele: a história vista por quem conta. Para revelar que o narrador é parte interessada.',
  motor: 'remotion',
  campos: {
    ...pag,
    imagem: { tipo: 'imagem', rotulo: 'Quem narra (recorte sem fundo)', padrao: '' },
    imagemSai: { tipo: 'imagem', rotulo: 'Figura da cena anterior que sai', padrao: '' }, nomeSai: txt('Nome da cena anterior que sai'),
    selo: txt('Linha pequena no alto da folha', 'conto oficial'), tempoSelo: num('Linha pequena em (s)', 0.52),
    texto: txt('Título do conto'), tempoTexto: num('Título em (s)', 1.98),
    credito: txt('Linha do narrador', 'narrado por'), tempoNarra: num('O narrador salta em (s)', 3.28), nome: txt('Nome do narrador'), tempoNome: num('Assina em (s)', 4.26),
    tempoVira: num('A folha vira em (s)', 5.28), corOlho: { tipo: 'cor', rotulo: 'Cor do olho', padrao: AMBAR },
  },
}

const L = 820, A = 820

export function Peca({ campos, fps, identidade }: PropsDaPeca<C>) {
  const { T, P, abalo } = useCena(fps)
  const tn = campos.tempoNarra ?? 3.28, tv = campos.tempoVira ?? 5.28
  const sai = P(0, 0.6, suave), chega = P(0.1, 0.55, quica), salta = P(tn, 0.42, quica), empurra = P(tn + 0.1, 0.45, quica)
  const vira = P(tv, 0.6, suave), ang = vira * Math.PI, verso = vira > 0.5
  const abre = P(tv + 0.42, 0.35, quica), selo = P(campos.tempoSelo, 0.3), tit = P(campos.tempoTexto, 0.35, quica), nome = P(campos.tempoNome, 0.3, quica), cred = P(tn + 0.15, 0.3)
  const x = mix(960, 1340, empurra)
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Solto src={campos.imagemSai} x={mix(960, -500, sai)} y={985} h={800} giro={sai * -8} />
      <Texto x={1570} y={560} tam={150} o={campos.nomeSai ? 1 - sai : 0} dx={sai * -500}>{campos.nomeSai}</Texto>
      <div style={{ position: 'absolute', left: x - L / 2, top: 165, width: L, height: A, background: verso ? ABISMO : PAPEL, border: '7px solid #111', borderRadius: 12, transform: `translate(${(1 - chega) * 1500}px, 0) rotate(${mix(-1.5, 3, empurra) + abalo(tn + 0.16, 3, 5) + (1 - chega) * 8}deg) scaleX(${Math.max(0.02, Math.abs(Math.cos(ang)))})` }}>
        {!verso ? (
          <>
            <Texto x={L / 2 - 7} y={85} tam={56} o={selo}>{campos.selo}</Texto>
            <Texto x={L / 2 - 7} y={195} tam={122} o={tit} esc={mix(1.5, 1, tit)}>{campos.texto}</Texto>
            <svg width={L - 14} height={A - 14} style={{ position: 'absolute', inset: 0 }}>
              {[0, 1, 2, 3, 4].map((i) => {
                let d = `M 90 ${320 + i * 54}`
                for (let j = 0; j < (i === 4 ? 11 : 17); j++) d += ` q 9 ${j % 3 ? -20 : -30} 18 0 t 18 ${j % 4 === 3 ? 3 : 0}`
                return <Risca key={i} d={d} q={P((campos.tempoTexto ?? 1.98) + 0.25 + i * 0.3, 0.55, solta)} cor="#5B5346" w={6} />
              })}
            </svg>
            <Texto x={L / 2 - 7} y={615} tam={58} o={cred}>{campos.credito}</Texto>
            <Texto x={L / 2 - 7} y={708} tam={120} o={nome} esc={mix(1.6, 1, nome)} giro={-3}>{campos.nome}</Texto>
          </>
        ) : (
          <svg width={L - 14} height={A - 14} viewBox="-403 -403 806 806" style={{ position: 'absolute', inset: 0 }}>
            <g transform={`scale(1 ${Math.max(0.03, abre)})`} strokeLinejoin="round">
              <path d="M -330 20 Q -120 -230 90 -190 Q 250 -150 335 -40 Q 180 190 -40 190 Q -220 170 -330 20 Z" fill={campos.corOlho || AMBAR} stroke="#111" strokeWidth={16} />
              <path d="M -240 10 Q -60 -160 90 -140 Q 210 -110 270 -30" fill="none" stroke="#FFE08A" strokeWidth={14} strokeLinecap="round" />
              <ellipse cx={Math.sin(T * 3) * 16} cy={-2} rx={mix(95, 34, P(tv + 0.6, 0.45, suave))} ry={172} fill="#111" />
              <circle cx={62} cy={-76} r={26} fill="#fff" />
            </g>
          </svg>
        )}
      </div>
      {campos.imagem && T >= tn ? <Img src={staticFile(campos.imagem)} style={{ position: 'absolute', left: 120, top: 290, width: 800, transformOrigin: '40% 100%', transform: `translate(${(1 - salta) * -1100}px, ${-Math.sin(Math.min(1, salta) * Math.PI) * 130 + Math.sin(T * 2.6) * 5}px) rotate(${(1 - salta) * -14 + Math.sin(vira * Math.PI) * 6}deg)` }} /> : null}
    </Pagina>
  )
}
