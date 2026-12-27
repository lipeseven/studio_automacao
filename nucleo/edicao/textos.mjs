// Conferência de texto cortado, antes do render: diz quais cenas mostram letra (ou só o til, o acento) fora do quadro ou cortada por uma caixa
// da própria peça. A medida é do motor (motores/remotion/textos.mjs), no navegador, sem Claude. Aqui ficam o que já foi conferido (cena que não
// mudou não é medida de novo), a saída intencional declarada pela peça e o texto do erro.
// Nunca trava nada: se a conferência não puder rodar, devolve `falha` e o vídeo segue.
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gravarJson, lerJson, sha } from '@studio/base'
import { esperarMemoria } from '@studio/maquina'

const MOTOR = fileURLToPath(new URL('../../motores/remotion/textos.mjs', import.meta.url))
const VERSAO = 1 // muda quando a regra muda: confere tudo de novo
const MOTOR_DOS_CLIPES = fileURLToPath(new URL('../../motores/comum/textos-clipe.mjs', import.meta.url))
// Cena de peça que vira clipe (HyperFrames, Direto) é medida pela página dela; as outras, pelo pacote do Remotion.
async function medirNoNavegador({ clipes = {}, ...dados }) {
  const deClipe = dados.cenas.filter((c) => clipes[c.peca])
  const resto = dados.cenas.filter((c) => !clipes[c.peca])
  const saida = resto.length ? await (await import(pathToFileURL(MOTOR).href)).conferirTextos({ ...dados, cenas: resto }) : []
  if (deClipe.length) saida.push(...(await (await import(pathToFileURL(MOTOR_DOS_CLIPES).href)).conferirClipes({ ...dados, cenas: deClipe, pecas: clipes })))
  return saida
}

// Um navegador de conferência por vez, mesmo com vários capítulos sendo montados juntos.
let vez = Promise.resolve()
const umPorVez = (tarefa) => { const r = vez.then(tarefa); vez = r.catch(() => {}); return r }

const plano = (t) => String(t).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()

// peca.json: "textoPodeSair": true (qualquer texto da peça) ou ["campo", ...] (só o texto que vem desses campos).
export function saidaDeclarada(regra, props, corte) {
  if (regra === true) return true
  if (!Array.isArray(regra)) return false
  return regra.some((campo) => [props?.[campo]].flat().some((v) => ['string', 'number'].includes(typeof v) && plano(v) && (plano(v).includes(plano(corte.texto)) || plano(corte.grupo).includes(plano(v)))))
}

/**
 * pecaDe(id): { arquivo } da peça do canal, {} para a do sistema, { clipe: { motor, dir } } para a que vira clipe, ou null para não medir.
 * assinaturaDe(cena): hash do código que a desenha. regraDe(id): o "textoPodeSair" da peça.
 * Devolve { cortes: [{ cena, peca, ...medida, novo }], falha }. `novo` some depois de marcarAvisados().
 */
export async function conferirCapitulo({ canal, dirCap, publico, linha, identidade, fps, pecaDe, assinaturaDe, regraDe, aoAndar, medir = medirNoNavegador }) {
  const arquivo = join(dirCap, 'textos.json')
  const falhas = []
  const agora = {}
  try {
    const guardado = await lerJson(arquivo, {})
    const pendentes = []
    const pecas = {}
    const clipes = {}
    const chaves = new Map()
    const hId = sha(JSON.stringify(identidade))
    for (const cena of linha.cenas) {
      const peca = await pecaDe(cena.peca)
      if (!peca) continue
      const chave = sha(`${VERSAO}|${hId}|${fps}|${await assinaturaDe(cena)}|${JSON.stringify([cena.peca, cena.props, cena.inicio, cena.fim])}`)
      chaves.set(cena.id, chave)
      if (guardado[chave]) { agora[chave] = guardado[chave]; continue }
      if (peca.arquivo) pecas[cena.peca] = peca.arquivo
      if (peca.clipe) clipes[cena.peca] = peca.clipe
      pendentes.push(cena)
    }
    if (pendentes.length) {
      const medidas = await umPorVez(async () => {
        await esperarMemoria((t) => aoAndar?.(t, null), { ramMaxima: 95, placaMinimaMB: 0, prazoS: 60 })
        return medir({ canal, publico, linha, cenas: pendentes, pecas, clipes, identidade, fps, aoAndar: (i, n) => aoAndar?.(`cena ${i + 1}/${n}`, Math.round((i / n) * 100)) })
      })
      for (const m of medidas) {
        if (m.erro) falhas.push(`cena ${m.cena}: ${m.erro}`)
        else agora[chaves.get(m.cena)] = { cortes: m.cortes }
      }
      if (medidas.length < pendentes.length) falhas.push(`${pendentes.length - medidas.length} cena(s) sem medir`)
      await gravarJson(arquivo, agora)
    }
    const cortes = []
    for (const cena of linha.cenas) {
      const r = agora[chaves.get(cena.id)]
      if (!r?.cortes.length) continue
      const regra = await regraDe(cena.peca)
      for (const c of r.cortes) if (!saidaDeclarada(regra, cena.props, c)) cortes.push({ cena: cena.id, peca: cena.peca, inicio: cena.inicio, ...c, novo: !r.avisado })
    }
    return { cortes, falha: falhas.join('; ').slice(0, 300) }
  } catch (e) {
    return { cortes: [], falha: String(e?.message ?? e).split('\n')[0].slice(0, 300) }
  }
}

// O aviso na Atividade sai uma vez por cena: renderizar de novo sem mexer nela não repete.
export async function marcarAvisados(dirCap) {
  const arquivo = join(dirCap, 'textos.json')
  const guardado = await lerJson(arquivo, {})
  for (const r of Object.values(guardado)) if (r.cortes?.length) r.avisado = true
  await gravarJson(arquivo, guardado)
}

const LADOS = { cima: 'em cima', baixo: 'embaixo', esquerda: 'à esquerda', direita: 'à direita' }
const oTexto = (c) => `"${(c.grupo.length > c.texto.length && c.grupo.length <= 60 ? c.grupo : c.texto).slice(0, 60)}"`

// Para o Diretor: o que está cortado, por quem e quanto.
export const erroDosCortes = (cortes, fps) => `${cortes.slice(0, 12).map((c) => `A cena ${c.cena} (peça "${c.peca}") mostra o texto ${oTexto(c)} cortado ${LADOS[c.lado]}: ${c.soAcento ? 'o acento (ou til) perde' : 'faltam'} ${Math.round(c.px)} px, com letra de ${c.letra} px, ${c.por === 'quadro' ? 'fora do quadro' : `pela caixa da peça (${c.por})`}, medido aos ${(c.quadro / fps).toFixed(1)} s da cena, com o texto parado.`).join('\n')}
Faça o texto caber inteiro, com acento e til: mais respiro na caixa (padding ou lineHeight), letra menor, quebra de linha ou outra posição. Só se a saída for intencional (a palavra gigante que sangra o quadro de propósito), declare no peca.json da peça "textoPodeSair": ["campo do texto"], ou true quando o texto é fixo no código.`

// Para o Felipe, na Atividade.
export const avisoDosCortes = (cortes) => {
  const em = (c) => `${Math.floor(c.inicio / 60)}:${String(Math.floor(c.inicio % 60)).padStart(2, '0')}`
  return `${cortes.slice(0, 4).map((c) => `${oTexto(c)} ${c.soAcento ? 'com o acento cortado' : `cortado ${LADOS[c.lado]}`} (cena ${em(c)})`).join(', ')}${cortes.length > 4 ? ` e mais ${cortes.length - 4}` : ''}`
}
