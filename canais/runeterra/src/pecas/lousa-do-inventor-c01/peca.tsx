import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Rasura } from '../_comum/Rasura'
import { caminhoDoTraco } from '../_comum/RiscoMao'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { enquadre } from '../../../../../motores/remotion/base/enquadre'

const direcoes = ['nenhuma', 'esquerda', 'direita', 'baixo', 'cima']

const campoLinha = (n: number) => ({
  [`linha${n}`]: { tipo: 'texto' as const, rotulo: `Linha ${n}: texto escrito na placa`, padrao: '' },
  [`tempo${n}`]: { tipo: 'numero' as const, rotulo: `Linha ${n}: começa a ser escrita em (s)`, padrao: 0 },
  [`rasuraTempo${n}`]: { tipo: 'numero' as const, rotulo: `Linha ${n}: rasurada em (s; -1 = não)`, padrao: -1 },
  [`novo${n}`]: { tipo: 'texto' as const, rotulo: `Linha ${n}: correção escrita por cima`, padrao: '' },
  [`novoTempo${n}`]: { tipo: 'numero' as const, rotulo: `Linha ${n}: correção escrita em (s)`, padrao: 0 },
})

export const meta: MetaDaPeca = {
  nome: 'Lousa do inventor',
  descricao:
    'Página branca com título e esfera; abaixo, uma placa de inventor em dois estilos: lousa verde com giz (moldura de madeira, manchas de giz apagado, bandeja com giz) ou planta técnica azul (grade, cotas à mão, carimbo de legenda). A arte fica num quadro de um lado (preso com fita na lousa; moldura tracejada com cotas na planta) e, do outro, até quatro linhas escritas na fala, cada uma podendo ser rasurada à mão e corrigida por cima (troca de estado, conta refeita). Para inventores, projetos, relíquias, armas e qualquer raciocínio que se escreve e se corrige.',
  motor: 'remotion',
  campos: {
    titulo: { tipo: 'texto', rotulo: 'Título do capítulo', padrao: '' },
    esfera: { tipo: 'texto', rotulo: 'Esfera do capítulo (arquivo em public/)', padrao: '' },
    esferaEntra: { tipo: 'booleano', rotulo: 'Esfera e título entram (voltando de tela cheia)', padrao: false },
    estilo: { tipo: 'opcao', rotulo: 'Estilo da placa', opcoes: ['lousa', 'planta'], padrao: 'lousa' },
    entradaPlaca: { tipo: 'opcao', rotulo: 'Entrada da placa', opcoes: direcoes, padrao: 'baixo' },
    deriva: { tipo: 'numero', rotulo: 'Deriva lenta da placa (0,02 = 2%)', padrao: 0.02 },
    corLousa: { tipo: 'cor', rotulo: 'Cor da lousa', padrao: '#1F3A2E' },
    corMadeira: { tipo: 'cor', rotulo: 'Cor da moldura de madeira', padrao: '#8A5A33' },
    corPlanta: { tipo: 'cor', rotulo: 'Cor do papel da planta', padrao: '#1D4E89' },
    corTraco: { tipo: 'cor', rotulo: 'Cor do giz / traço', padrao: '#F4F1E8' },
    corRasura: { tipo: 'cor', rotulo: 'Cor da rasura', padrao: '#D7262E' },
    imagem: { tipo: 'imagem', rotulo: 'Arte no quadro', padrao: '' },
    ladoImagem: { tipo: 'opcao', rotulo: 'Lado da arte', opcoes: ['esquerda', 'direita'], padrao: 'direita' },
    larguraImagem: { tipo: 'numero', rotulo: 'Largura da arte (fração da placa, 0,25 a 0,6)', padrao: 0.42 },
    inclinacao: { tipo: 'numero', rotulo: 'Inclinação do quadro (graus)', padrao: -1.5 },
    imagemTempo: { tipo: 'numero', rotulo: 'Arte entra em (s)', padrao: 0 },
    focoX: { tipo: 'numero', rotulo: 'Foco X da arte', padrao: 0.5 },
    focoY: { tipo: 'numero', rotulo: 'Foco Y da arte', padrao: 0.4 },
    focoXAte: { tipo: 'numero', rotulo: 'Foco X no fim da cena', padrao: -1 },
    focoYAte: { tipo: 'numero', rotulo: 'Foco Y no fim da cena', padrao: -1 },
    zoomDe: { tipo: 'numero', rotulo: 'Zoom inicial da arte', padrao: 1 },
    zoomAte: { tipo: 'numero', rotulo: 'Zoom final da arte', padrao: 1.04 },
    legenda: { tipo: 'texto', rotulo: 'Legenda embaixo da arte', padrao: '' },
    legendaTempo: { tipo: 'numero', rotulo: 'Legenda entra em (s)', padrao: 0 },
    projeto: { tipo: 'texto', rotulo: 'Planta: nome do projeto no carimbo (vazio = título)', padrao: '' },
    folha: { tipo: 'texto', rotulo: 'Planta: número da folha', padrao: '01' },
    ...campoLinha(1),
    ...campoLinha(2),
    ...campoLinha(3),
    ...campoLinha(4),
    tamanho: { tipo: 'numero', rotulo: 'Tamanho do texto (px)', padrao: 96 },
    semente: { tipo: 'numero', rotulo: 'Variação do desenho (textura e traços)', padrao: 1 },
  },
}

type Dir = 'nenhuma' | 'esquerda' | 'direita' | 'baixo' | 'cima'
type Campos = Record<string, unknown> & {
  titulo?: string; esfera?: string; esferaEntra?: boolean
  estilo?: 'lousa' | 'planta'; entradaPlaca?: Dir; deriva?: number
  corLousa?: string; corMadeira?: string; corPlanta?: string; corTraco?: string; corRasura?: string
  imagem?: string; ladoImagem?: 'esquerda' | 'direita'; larguraImagem?: number; inclinacao?: number; imagemTempo?: number
  focoX?: number; focoY?: number; focoXAte?: number; focoYAte?: number; zoomDe?: number; zoomAte?: number
  legenda?: string; legendaTempo?: number; projeto?: string; folha?: string
  tamanho?: number; semente?: number
}

const rnd = (semente: number, i: number) => {
  const x = Math.sin(semente * 127.1 + i * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const forte = Easing.bezier(0.16, 1, 0.3, 1)

function desloc(dir: Dir | undefined, p: number, d = 1200) {
  const r = (1 - p) * d
  if (dir === 'esquerda') return `translate(${-r}px, 0px)`
  if (dir === 'direita') return `translate(${r}px, 0px)`
  if (dir === 'baixo') return `translate(0px, ${r}px)`
  if (dir === 'cima') return `translate(0px, ${-r}px)`
  return 'translate(0px, 0px)'
}

// Ponta de seta à mão no ponto (x, y), apontando no ângulo "ang".
function ponta(x: number, y: number, ang: number, len = 16) {
  const a1 = ang + 2.6, a2 = ang - 2.6
  return `M ${(x + len * Math.cos(a1)).toFixed(1)} ${(y + len * Math.sin(a1)).toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + len * Math.cos(a2)).toFixed(1)} ${(y + len * Math.sin(a2)).toFixed(1)}`
}

// Cota de medida desenhada à mão: linha com setas nas pontas, traços de chamada e o número no meio.
function Cota({ x0, y0, x1, y1, texto, semente, p, cor, vertical }: { x0: number; y0: number; x1: number; y1: number; texto: string; semente: number; p: number; cor: string; vertical?: boolean }) {
  if (p <= 0) return null
  const ang = Math.atan2(y1 - y0, x1 - x0)
  const perp = ang + Math.PI / 2
  const ch = 14
  const setas = interpolate(p, [0.75, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2
  return (
    <g>
      <path d={caminhoDoTraco([x0, y0], [x1, y1], semente, p)} fill="none" stroke={cor} strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M ${x0 - ch * Math.cos(perp)} ${y0 - ch * Math.sin(perp)} L ${x0 + ch * Math.cos(perp)} ${y0 + ch * Math.sin(perp)}`} fill="none" stroke={cor} strokeWidth={2} strokeLinecap="round" opacity={Math.min(1, p * 3)} />
      <path d={`M ${x1 - ch * Math.cos(perp)} ${y1 - ch * Math.sin(perp)} L ${x1 + ch * Math.cos(perp)} ${y1 + ch * Math.sin(perp)}`} fill="none" stroke={cor} strokeWidth={2} strokeLinecap="round" opacity={setas} />
      <path d={ponta(x0, y0, ang + Math.PI)} fill="none" stroke={cor} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" opacity={setas} />
      <path d={ponta(x1, y1, ang)} fill="none" stroke={cor} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" opacity={setas} />
      <text x={mx} y={my} transform={vertical ? `rotate(-90 ${mx} ${my})` : undefined} dy={-10} textAnchor="middle" fill={cor} opacity={setas} style={{ fontSize: 22, fontWeight: 700, letterSpacing: 2 }}>{texto}</text>
    </g>
  )
}

export function Peca({ campos, quadros, fps, identidade, cena }: PropsDaPeca<Campos>) {
  const frame = useCurrentFrame()
  const s = (t?: number) => Math.round((t ?? 0) * fps)
  const prog = (ini: number, dur = 0.25) => forte(interpolate(frame, [ini, ini + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const num = (k: string, p: number) => (typeof campos[k] === 'number' ? (campos[k] as number) : p)
  const txt = (k: string) => (typeof campos[k] === 'string' ? (campos[k] as string) : '')

  const cor = identidade.paleta.texto ?? '#111'
  const fundo = identidade.paleta.fundo ?? '#fff'
  const planta = campos.estilo === 'planta'
  const sem = campos.semente ?? 1
  const uid = String(cena?.id ?? 'x').replace(/[^a-zA-Z0-9_-]/g, '')
  const idGiz = `lousa-giz-${uid}`
  const idMancha = `lousa-mancha-${uid}`
  const idPo = `lousa-po-${uid}`
  const idGrade = `lousa-grade-${uid}`
  const idGradeG = `lousa-gradeg-${uid}`

  const corTraco = campos.corTraco || (planta ? '#F5F9FF' : '#F4F1E8')
  const corRasura = campos.corRasura || identidade.paleta.destaque || '#D7262E'
  const corSup = planta ? campos.corPlanta || '#1D4E89' : campos.corLousa || '#1F3A2E'
  const contorno = planta ? 'rgba(6,22,48,0.85)' : 'rgba(8,18,12,0.85)'
  const sombraTexto = `1.5px 1.5px 0 ${contorno}, -1.5px -1.5px 0 ${contorno}, 1.5px -1.5px 0 ${contorno}, -1.5px 1.5px 0 ${contorno}`

  // Placa abaixo do título, ocupando quase toda a página.
  const BX0 = 150, BX1 = 1770, BY0 = 140
  const BH = planta ? 880 : 820
  const BW = BX1 - BX0
  const mold = planta ? 0 : 18
  const iw = BW - mold * 2, ih = BH - mold * 2

  const pPlaca = campos.entradaPlaca && campos.entradaPlaca !== 'nenhuma' ? prog(0, 0.28) : 1
  const der = interpolate(frame, [0, quadros], [1, 1 + Math.max(0, Math.min(0.05, campos.deriva ?? 0.02))], { extrapolateRight: 'clamp' })
  const pEsf = campos.esferaEntra ? prog(0, 0.25) : 1

  // Disposição: quadro da arte de um lado, texto do outro.
  const P = planta ? 70 : 56
  const topoExtra = planta ? 40 : 0 // espaço da cota acima do quadro
  const baseExtra = planta ? 96 : 0 // faixa do carimbo
  const temLegenda = !!campos.legenda
  const LS = temLegenda ? 78 : 0
  const dir = (campos.ladoImagem ?? 'direita') === 'direita'
  const temImg = !!campos.imagem
  const fw = temImg ? Math.round((iw - 2 * P) * Math.min(0.6, Math.max(0.25, campos.larguraImagem ?? 0.42))) : 0
  const fh = ih - 2 * P - topoExtra - baseExtra - LS
  const fx = dir ? iw - P - fw : P
  const fy = P + topoExtra
  const gap = temImg ? 70 : 0
  const tx = temImg ? (dir ? P : P + fw + gap) : P
  const tw = iw - 2 * P - fw - gap
  const ty = P
  const th = ih - 2 * P - baseExtra

  const tImg = s(campos.imagemTempo)
  const pImg = temImg ? prog(tImg, 0.28) : 0
  const { z, origem } = enquadre(campos, frame, quadros, { zoomAte: 1.04, focoY: 0.4 }, tImg)
  const incl = campos.inclinacao ?? (planta ? 0 : -1.5)
  const pLeg = temLegenda ? prog(s(campos.legendaTempo), 0.25) : 0
  const pCotasPlaca = planta ? interpolate(frame, [Math.round(0.15 * fps), Math.round(0.85 * fps)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0
  const pCotasImg = planta && temImg ? interpolate(frame, [tImg + Math.round(0.2 * fps), tImg + Math.round(0.8 * fps)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0

  // Linhas escritas: lugar reservado desde o começo (sem reflow); o tamanho se ajusta para caber.
  const tam = campos.tamanho ?? 96
  const linhas = [1, 2, 3, 4]
    .map((n) => ({ n, t: txt(`linha${n}`), q: s(num(`tempo${n}`, 0)), r: num(`rasuraTempo${n}`, -1), novo: txt(`novo${n}`), qn: s(num(`novoTempo${n}`, 0)) }))
    .filter((l) => l.t)
  const tamCabe = (texto: string, base: number) => Math.min(base, (tw * 0.94) / (Math.max(1, texto.length) * 0.56))
  const fs0 = linhas.map((l) => Math.min(tamCabe(l.t, tam), l.novo ? tamCabe(l.novo, tam) / 0.82 : tam))
  const altura = linhas.reduce((a, l, i) => a + fs0[i] * 1.2 + (l.novo ? fs0[i] * 0.95 : 0), 0) + Math.max(0, linhas.length - 1) * tam * 0.4
  const ajuste = altura > th ? th / altura : 1
  const escrita = (texto: string, q: number) => {
    const dur = Math.min(0.7, Math.max(0.25, 0.18 + 0.045 * texto.length))
    return forte(interpolate(frame, [q, q + Math.max(1, Math.round(dur * fps))], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  }
  const estiloTexto: React.CSSProperties = {
    color: corTraco,
    fontWeight: 700,
    whiteSpace: 'nowrap',
    lineHeight: 1.15,
    textShadow: sombraTexto,
    letterSpacing: planta ? 2 : 0.5,
    filter: planta ? undefined : `url(#${idGiz})`,
  }

  // Manchas de giz apagado (fixas pela semente).
  const manchas = Array.from({ length: 8 }, (_, i) => ({
    cx: rnd(sem, 100 + i) * iw,
    cy: rnd(sem, 200 + i) * ih,
    rx: 140 + rnd(sem, 300 + i) * 260,
    ry: 40 + rnd(sem, 400 + i) * 90,
    rot: (rnd(sem, 500 + i) - 0.5) * 30,
    op: 0.05 + rnd(sem, 600 + i) * 0.07,
  }))
  const rastros = Array.from({ length: 4 }, (_, i) => {
    const y = 80 + rnd(sem, 700 + i) * (ih - 160)
    const x0 = rnd(sem, 710 + i) * iw * 0.4
    const x1 = x0 + iw * (0.3 + rnd(sem, 720 + i) * 0.4)
    return `M ${x0.toFixed(0)} ${y.toFixed(0)} Q ${((x0 + x1) / 2).toFixed(0)} ${(y + (rnd(sem, 730 + i) - 0.5) * 60).toFixed(0)} ${x1.toFixed(0)} ${(y + (rnd(sem, 740 + i) - 0.5) * 30).toFixed(0)}`
  })

  const nomeProjeto = (campos.projeto || campos.titulo || '').toUpperCase()

  return (
    <AbsoluteFill style={{ background: fundo, overflow: 'hidden' }}>
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <filter id={idGiz} x="-5%" y="-15%" width="110%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves={1} seed={sem} result="r" />
            <feDisplacementMap in="SourceGraphic" in2="r" scale={2.5} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feTurbulence type="fractalNoise" baseFrequency="2.3" numOctaves={1} seed={sem + 3} result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.45" result="m" />
            <feComposite in="d" in2="m" operator="in" />
          </filter>
        </defs>
      </svg>

      {/* Placa */}
      <div style={{ position: 'absolute', left: BX0, top: BY0, width: BW, height: BH, transform: `${desloc(campos.entradaPlaca, pPlaca)} scale(${der})`, transformOrigin: '50% 50%' }}>
        {/* Bandeja da lousa com dois tocos de giz */}
        {!planta ? (
          <div style={{ position: 'absolute', left: 60, right: 60, top: BH - 6, height: 30, background: campos.corMadeira || '#8A5A33', borderRadius: '0 0 8px 8px', boxShadow: '0 6px 10px rgba(0,0,0,0.25), inset 0 4px 0 rgba(0,0,0,0.18)' }}>
            <div style={{ position: 'absolute', left: '16%', top: 2, width: 92, height: 15, background: '#F2EFE6', borderRadius: 6, transform: `rotate(${-2 + rnd(sem, 801) * 4}deg)`, boxShadow: 'inset -6px 0 0 rgba(0,0,0,0.08)' }} />
            <div style={{ position: 'absolute', left: '23%', top: 4, width: 58, height: 14, background: '#EDE3BE', borderRadius: 6, transform: `rotate(${-3 + rnd(sem, 802) * 6}deg)`, boxShadow: 'inset -5px 0 0 rgba(0,0,0,0.08)' }} />
          </div>
        ) : null}

        {/* Superfície */}
        <div style={{ position: 'absolute', left: mold, top: mold, width: iw, height: ih, background: corSup, overflow: 'hidden', borderRadius: planta ? 4 : 2, boxShadow: planta ? '0 10px 30px rgba(0,0,0,0.25)' : 'inset 0 0 60px rgba(0,0,0,0.45)' }}>
          <svg viewBox={`0 0 ${iw} ${ih}`} width={iw} height={ih} style={{ position: 'absolute', inset: 0 }}>
            <defs>
              <radialGradient id={idMancha}>
                <stop offset="0%" stopColor="#fff" stopOpacity={1} />
                <stop offset="100%" stopColor="#fff" stopOpacity={0} />
              </radialGradient>
              <filter id={idPo}>
                <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={2} seed={sem + 7} />
                <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.35" />
              </filter>
              <pattern id={idGrade} width={40} height={40} patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth={1} />
              </pattern>
              <pattern id={idGradeG} width={200} height={200} patternUnits="userSpaceOnUse">
                <rect width={200} height={200} fill={`url(#${idGrade})`} />
                <path d="M 200 0 L 0 0 0 200" fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth={1.6} />
              </pattern>
            </defs>
            {planta ? (
              <>
                <rect width={iw} height={ih} fill={`url(#${idGradeG})`} />
                <rect width={iw} height={ih} fill="rgba(0,0,0,0)" filter={`url(#${idPo})`} opacity={0.06} />
              </>
            ) : (
              <>
                {manchas.map((m, i) => (
                  <ellipse key={i} cx={m.cx} cy={m.cy} rx={m.rx} ry={m.ry} fill={`url(#${idMancha})`} opacity={m.op} transform={`rotate(${m.rot} ${m.cx} ${m.cy})`} />
                ))}
                {rastros.map((d, i) => (
                  <path key={i} d={d} fill="none" stroke="#fff" strokeWidth={50 + rnd(sem, 750 + i) * 40} strokeLinecap="round" opacity={0.035} />
                ))}
                <rect width={iw} height={ih} fill="rgba(0,0,0,0)" filter={`url(#${idPo})`} opacity={0.08} />
              </>
            )}
          </svg>

          {/* Planta: cotas das bordas */}
          {planta ? (
            <svg viewBox={`0 0 ${iw} ${ih}`} width={iw} height={ih} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <Cota x0={P} y0={26} x1={iw - P} y1={26} texto={`${iw}`} semente={sem + 11} p={pCotasPlaca} cor="rgba(255,255,255,0.75)" />
              <Cota x0={26} y0={ih - P} x1={26} y1={P} texto={`${ih}`} semente={sem + 13} p={pCotasPlaca} cor="rgba(255,255,255,0.75)" vertical />
            </svg>
          ) : null}

          {/* Planta: carimbo de legenda */}
          {planta ? (
            <div style={{ position: 'absolute', right: 26, bottom: 22, display: 'flex', border: '3px solid rgba(255,255,255,0.9)', color: '#F5F9FF', fontSize: 30, fontWeight: 700, letterSpacing: 3, lineHeight: 1, opacity: pCotasPlaca }}>
              <div style={{ padding: '14px 22px', borderRight: '3px solid rgba(255,255,255,0.9)', whiteSpace: 'nowrap', maxWidth: 820, overflow: 'hidden', textOverflow: 'ellipsis' }}>PROJETO: {nomeProjeto}</div>
              <div style={{ padding: '14px 22px', whiteSpace: 'nowrap' }}>FOLHA {campos.folha || '01'}</div>
            </div>
          ) : null}

          {/* Quadro da arte: conteúdo recortado dentro, borda por cima */}
          {temImg ? (
            <div style={{ position: 'absolute', left: fx, top: fy, width: fw, height: fh, opacity: pImg, transform: `${desloc(dir ? 'direita' : 'esquerda', pImg, 90)} rotate(${incl}deg)`, transformOrigin: '50% 50%' }}>
              <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: planta ? 'rgba(255,255,255,0.08)' : '#2a2a2a' }}>
                <Img src={staticFile(campos.imagem as string)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: origem, transform: `scale(${z})`, transformOrigin: origem }} />
              </div>
              {planta ? (
                <div style={{ position: 'absolute', inset: -10, border: '3px dashed rgba(255,255,255,0.92)', borderRadius: 2 }} />
              ) : (
                <>
                  <div style={{ position: 'absolute', inset: 0, border: '8px solid #EEE8D8', boxShadow: '0 8px 18px rgba(0,0,0,0.35)' }} />
                  <div style={{ position: 'absolute', left: -34, top: -8, width: 120, height: 36, background: 'rgba(236,226,190,0.8)', transform: 'rotate(-34deg)', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                  <div style={{ position: 'absolute', right: -34, top: -8, width: 120, height: 36, background: 'rgba(236,226,190,0.8)', transform: `rotate(${32 + rnd(sem, 810) * 6}deg)`, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                </>
              )}
            </div>
          ) : null}

          {/* Planta: cotas do quadro */}
          {planta && temImg ? (
            <svg viewBox={`0 0 ${iw} ${ih}`} width={iw} height={ih} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <Cota x0={fx} y0={fy - 30} x1={fx + fw} y1={fy - 30} texto={`${fw}`} semente={sem + 17} p={pCotasImg} cor="#F5F9FF" />
              <Cota x0={dir ? fx - 34 : fx + fw + 34} y0={fy + fh} x1={dir ? fx - 34 : fx + fw + 34} y1={fy} texto={`${fh}`} semente={sem + 19} p={pCotasImg} cor="#F5F9FF" vertical />
            </svg>
          ) : null}

          {/* Legenda da arte */}
          {temImg && temLegenda ? (
            <div style={{ position: 'absolute', left: fx - 20, width: fw + 40, top: fy + fh + 18, textAlign: 'center', fontSize: Math.max(28, Math.min(46, (fw + 40) / (String(campos.legenda).length * 0.56))), opacity: pLeg, transform: `translateY(${(1 - pLeg) * 16}px)`, ...estiloTexto, textTransform: planta ? 'uppercase' : 'none', letterSpacing: planta ? 3 : 0.5 }}>
              {campos.legenda}
            </div>
          ) : null}

          {/* Linhas escritas */}
          <div style={{ position: 'absolute', left: tx, top: ty, width: tw, height: th, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: tam * 0.4 * ajuste }}>
            {linhas.map((l, i) => {
              const fs = fs0[i] * ajuste
              const w = escrita(l.t, l.q)
              const wn = l.novo ? escrita(l.novo, l.qn) : 0
              const pr = l.r >= 0 ? interpolate(frame, [s(l.r), s(l.r) + Math.round(0.3 * fps)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0
              return (
                <div key={l.n} style={{ position: 'relative', paddingTop: l.novo ? fs * 0.95 : 0, display: 'flex', justifyContent: 'center' }}>
                  <span style={{ position: 'relative', display: 'inline-block' }}>
                    <span style={{ ...estiloTexto, fontSize: fs, display: 'inline-block', clipPath: `inset(-30% ${((1 - w) * 104).toFixed(2)}% -30% -4%)` }}>{l.t}</span>
                    {pr > 0 ? <Rasura progresso={pr} cor={corRasura} semente={sem * 7 + l.n * 3 + l.t.length} espessura={Math.max(8, fs * 0.11)} /> : null}
                    {l.novo ? (
                      <span style={{ position: 'absolute', left: '50%', bottom: '82%', transform: `translateX(-50%) rotate(${-5 + rnd(sem, 900 + l.n) * 4}deg)`, transformOrigin: '50% 100%' }}>
                        <span style={{ ...estiloTexto, fontSize: fs * 0.82, display: 'inline-block', clipPath: `inset(-30% ${((1 - wn) * 104).toFixed(2)}% -30% -4%)` }}>{l.novo}</span>
                      </span>
                    ) : null}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Moldura de madeira por cima (lousa) */}
        {!planta ? (
          <div style={{ position: 'absolute', inset: 0, border: `${mold}px solid ${campos.corMadeira || '#8A5A33'}`, borderRadius: 8, boxShadow: '0 12px 30px rgba(0,0,0,0.28), inset 0 0 0 2px rgba(0,0,0,0.25)', pointerEvents: 'none' }} />
        ) : null}
      </div>

      {campos.titulo ? <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 82, fontWeight: 700, color: cor, lineHeight: 1.2, opacity: pEsf }}>{campos.titulo}</div> : null}
      {campos.esfera ? <Img src={staticFile(campos.esfera)} style={{ position: 'absolute', left: 12, top: 12, width: 200, height: 200, opacity: pEsf, transform: `scale(${0.7 + 0.3 * pEsf})`, transformOrigin: '0% 0%' }} /> : null}
    </AbsoluteFill>
  )
}
