import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cai, cam, contorno, Coroa, Desenho, mix, num, pag, Pagina, Quadro, quica, rnd, suave, Texto, txt, useArte, useCena } from '../nega-pergunta-c09/base'
import { numeros, partes } from '../constelacao-equipe-c03/base'

export const meta: MetaDaPeca = {
  nome: 'Herdeira que vira o jogo',
  descricao: 'Retrato ganha uma coroa e uma etiqueta de herdeira; palavras comuns entram ao lado e viram, letra por letra, recortes de colagem; no fim o quadro cresce por cima de tudo e a etiqueta se solta e cai. Para quem quer ser mais do que o sobrenome.',
  motor: 'remotion',
  campos: {
    ...pag, ...cam(), nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 0.3),
    etiqueta: txt('Etiqueta presa ao quadro', 'herdeira'), tempoEtiqueta: num('Etiqueta entra em (s)', 1), tempoCoroa: num('A coroa cai no quadro em (s)', 1.44), tempoNotas: num('Notas musicais saltam em (s)', 2.08),
    palavras: txt('Palavras que mudam (até 2, separadas por |)'), temposPalavras: txt('Cada palavra entra em (s, separados por espaço)', '3.8 4.1'), tempoMuda: num('As letras viram colagem em (s)', 4.5),
    tempoCresce: num('O quadro cresce em (s)', 5.4), tempoSolta: num('A etiqueta se solta em (s)', 6.2),
  },
}

const PAPEL = ['#7A2BD0', '#F2AE2E', '#19A9C4', '#17132B', '#F0489B']

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P, abalo } = useCena(fps)
  const a = useArte(campos, frame, quadros, '', 0.1)
  const tc = campos.tempoCoroa ?? 1.44, tn = campos.tempoNotas ?? 2.08, tm = campos.tempoMuda ?? 4.5, tg = campos.tempoCresce ?? 5.4, ts = numeros(campos.temposPalavras)
  const chega = P(0, 0.5, quica), g = P(tg, 0.75, suave), nome = P(campos.tempoNome ?? 0.3, 0.35, quica)
  const x = mix(230, 260, g), y = mix(200, 180, g), w = mix(600, 1400, g), h = mix(670, 770, g)
  const coroa = P(tc - 0.22, 0.22, cai), etq = P(campos.tempoEtiqueta ?? 1, 0.35, quica)
  const q = Math.max(0, T - (campos.tempoSolta ?? 6.2))
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <Desenho>
        {Array.from({ length: 7 }, (_, i) => {
          const p = (T - tn - i * 0.11) / 1.5
          if (p <= 0 || p >= 1) return null
          return <g key={i} opacity={Math.min(1, (1 - p) * 4)} transform={`translate(${800 + p * (430 + i * 90)} ${600 - Math.sin(p * Math.PI) * (170 + rnd(i) * 220) + p * (i % 3) * 90}) rotate(${Math.sin(T * 6 + i) * 16}) scale(${1.1 + rnd(i + 5) * 0.7})`}><ellipse cx={-14} cy={34} rx={21} ry={15} transform="rotate(-20 -14 34)" fill="#111" /><path d="M 5 30 L 9 -48 Q 40 -40 38 -6" fill="none" stroke="#111" strokeWidth={9} strokeLinecap="round" /></g>
        })}
      </Desenho>
      {partes(campos.palavras).slice(0, 2).map((p, l) => {
        const letras = Array.from(p), tam = l ? 270 : 150, passo = Math.min(l ? 235 : 132, 900 / Math.max(1, letras.length))
        return letras.map((c, i) => {
          const entra = P((ts[l] ?? 3.8) + i * 0.025, 0.28, quica)
          const v = P(tm + (l * 4 + i) * 0.045, 0.3, suave), novo = v > 0.5, k = l * 7 + i
          const giro = novo ? (rnd(k + 2) - 0.5) * 26 + Math.sin(T * 5 + k) * 2 : 0
          return (
            <div key={`${l}${i}`} style={{ position: 'absolute', left: 1340 + (i - (letras.length - 1) / 2) * passo, top: l ? 730 : 430, opacity: Math.min(1, entra), transform: `translate(-50%, -50%) translateY(${(1 - entra) * 90 + (novo ? (rnd(k) - 0.5) * 46 : 0)}px) rotate(${giro}deg) scale(${1 + (novo ? 0.06 : 0)}, ${Math.max(0.03, Math.abs(Math.cos(v * Math.PI)))})` }}>
              <div style={{ position: 'absolute', inset: '8% -8%', background: PAPEL[(i + l * 2) % PAPEL.length], opacity: novo ? 1 : 0, clipPath: `polygon(${rnd(k) * 9}% ${rnd(k + 1) * 9}%, ${100 - rnd(k + 2) * 9}% ${rnd(k + 3) * 11}%, ${100 - rnd(k + 4) * 7}% ${100 - rnd(k + 5) * 10}%, ${rnd(k + 6) * 9}% ${100 - rnd(k + 7) * 9}%)` }} />
              <div style={{ position: 'relative', fontSize: tam, fontWeight: 700, lineHeight: 1.35, padding: '0 6px', color: novo ? '#fff' : '#111', textShadow: novo ? contorno(l ? 9 : 6) : undefined }}>{c}</div>
            </div>
          )
        })
      })}
      <Texto x={530} y={965} tam={104} o={nome * (1 - P(tg, 0.6))} dy={(1 - nome) * 70}>{campos.nome}</Texto>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${(1 - chega) * -900}px, ${abalo(tc, 12)}px) rotate(${Math.sin(T * 1.6) * 0.5}deg)` }}>
        <Quadro src={campos.imagem} a={a} x={x} y={y} w={w} h={h} />
        <Desenho>
          {coroa > 0 ? <g transform={`translate(${x + 150} ${mix(-160, y + 4, coroa)}) rotate(${-8 * coroa + abalo(tc, 9)}) scale(0.8)`}><Coroa /></g> : null}
          {etq > 0 && q < 1 ? <g transform={`translate(${x + w - 190 + q * 90} ${y + h - 55 + q * q * 1500}) rotate(${6 + Math.sin(T * 4) * 2 + q * 130}) scale(${etq})`}>
            <path d="M -172 -52 L 158 -56 L 172 48 L -166 54 Z" fill="#FBF3DC" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
            <text y={20} textAnchor="middle" fontSize={64} fontWeight={700} fill="#111">{campos.etiqueta}</text>
          </g> : null}
        </Desenho>
      </div>
    </Pagina>
  )
}
