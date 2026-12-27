// Conferência de texto cortado das peças que viram clipe (HyperFrames e Direto): a mesma regra das peças Remotion (julgarTextos),
// aplicada à página da cena, sem gravar vídeo. No HyperFrames o texto é DOM, medido pelo mesmo textos-medir.js. No Direto o texto
// é desenhado no canvas: cada fillText/strokeText é anotado e acusado quando cai fora do quadro (o que um clip() do próprio desenho
// esconde não é visto).
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'
import puppeteer from 'puppeteer-core'
import { chrome } from './chrome.mjs'
import { montarCena } from './clipe.mjs'
import { julgarTextos, quadrosDaAmostra } from '../remotion/textos.mjs'

const MEDIR = fileURLToPath(new URL('../remotion/textos-medir.js', import.meta.url))
const GSAP = fileURLToPath(new URL('../../node_modules/gsap/dist/gsap.min.js', import.meta.url))
const PARES = 6

let medidor = null
const pacoteDoMedidor = async () => (medidor ??= (await esbuild.build({
  stdin: { contents: `import { medirTextos } from ${JSON.stringify(MEDIR)}; window.medirTextos = medirTextos`, resolveDir: fileURLToPath(new URL('.', import.meta.url)) },
  bundle: true, write: false, format: 'iife', logLevel: 'silent',
})).outputFiles[0].text)

// Roda no navegador antes da página Direto: anota a caixa de cada texto desenhado no canvas "tela".
function anotarTextos() {
  const FOLGA = (letra) => Math.max(3, letra * 0.05)
  for (const nome of ['fillText', 'strokeText']) {
    const original = CanvasRenderingContext2D.prototype[nome]
    CanvasRenderingContext2D.prototype[nome] = function (texto, x, y, ...resto) {
      original.call(this, texto, x, y, ...resto)
      const lista = window.__textos
      const t = String(texto).trim()
      if (!lista || !t || this.canvas.id !== 'tela' || this.globalAlpha < 0.35) return
      const f = this.measureText(String(texto))
      const m = this.getTransform()
      const caixa = [x - f.actualBoundingBoxLeft, y - f.actualBoundingBoxAscent, x + f.actualBoundingBoxRight, y + f.actualBoundingBoxDescent]
      const pontos = [[caixa[0], caixa[1]], [caixa[2], caixa[1]], [caixa[0], caixa[3]], [caixa[2], caixa[3]]].map(([px, py]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f])
      const xs = pontos.map((p) => p[0]); const ys = pontos.map((p) => p[1])
      const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
      const letra = (f.actualBoundingBoxAscent + f.actualBoundingBoxDescent) * Math.hypot(m.c, m.d)
      const { width, height } = this.canvas
      const dentro = (Math.max(0, Math.min(x1, width) - Math.max(x0, 0)) / (x1 - x0)) * (Math.max(0, Math.min(y1, height) - Math.max(y0, 0)) / (y1 - y0))
      if (letra < 16 || !(dentro >= 0.15)) return // textura, ou guardado fora à espera de entrar
      let corte = null
      for (const [lado, px] of [['cima', -y0], ['baixo', y1 - height], ['esquerda', -x0], ['direita', x1 - width]]) {
        if (px > FOLGA(letra) && !(corte?.px >= px)) corte = { px: Math.round(px * 10) / 10, lado, por: 'quadro', soAcento: false }
      }
      const vez = lista.filter((l) => l.texto === t).length
      lista.push({ id: `${t}.${vez}`, texto: t, grupo: t, letra: Math.round(letra), caixa: [x0, y0, x1, y1].map((v) => Math.round(v * 10) / 10), corte })
    }
  }
}

async function medirCena(browser, cena, { motor, dir: peca }, { publico, identidade, fps }) {
  const de = Math.round(cena.inicio * fps)
  const quadros = Math.max(1, Math.round(cena.fim * fps) - de)
  const campos = cena.props ?? {}
  const fonte = identidade?.fonte?.arquivo
  const montada = await montarCena({ peca, campos, publico, fonte, prefixo: 'oficina-medida-' })
  const page = await browser.newPage()
  try {
    const erros = []
    page.on('pageerror', (e) => erros.push(e.message))
    await page.setRequestInterception(true) // nada sai da máquina
    page.on('request', (r) => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.abort()))
    const hf = motor === 'hyperframes'
    const arquivo = join(montada.dir, hf ? 'index.html' : 'pagina.html')
    if (hf) {
      const html = await readFile(join(montada.dir, 'composicao.html'), 'utf8')
      await writeFile(arquivo, html.replaceAll('__DURACAO__', String(quadros / fps)))
      await writeFile(join(montada.dir, 'gsap.min.js'), await readFile(GSAP))
      await page.evaluateOnNewDocument((v) => { window.__hyperframes = { getVariables: () => v } }, campos)
    } else {
      await page.evaluateOnNewDocument((d) => { window.DADOS = d }, { ...campos, duracao: quadros / fps, fonte })
      await page.evaluateOnNewDocument(anotarTextos)
    }
    await page.setViewport({ width: 1920, height: 1920 })
    await page.goto(pathToFileURL(arquivo).href, { waitUntil: 'load' })
    if (hf) await page.addScriptTag({ content: await pacoteDoMedidor() })
    const medir = hf
      ? async (q) => page.evaluate(async (t) => {
        const palco = document.querySelector('[data-composition-id]')
        const linha = Object.values(window.__timelines ?? {})[0]
        linha?.seek(t)
        // O HyperFrames esconde o que está fora do próprio tempo; a medida faz o mesmo.
        for (const el of palco.querySelectorAll('[data-start]')) {
          const ini = Number(el.dataset.start); const dur = Number(el.dataset.duration)
          if (Number.isFinite(ini)) el.style.visibility = t >= ini && !(t > ini + dur) ? '' : 'hidden'
        }
        await document.fonts.ready
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
        return window.medirTextos(palco)
      }, q / fps)
      : async (q) => page.evaluate(async (t) => {
        await window.pronto
        await document.fonts.ready
        window.__textos = []
        await window.quadro(t)
        return window.__textos
      }, q / fps)
    const par = Math.min(PARES, quadros - 1)
    const amostras = []
    for (const q of quadrosDaAmostra(quadros, fps)) amostras.push({ quadro: q, a: await medir(q), b: await medir(q + par) })
    if (erros.length) throw new Error(erros[0])
    return julgarTextos(amostras)
  } finally {
    await page.close().catch(() => {})
    await montada.remover()
  }
}

/** pecas: { id: { motor, dir } }. Mesma saída da conferência das peças Remotion: [{ cena, cortes, erro? }]. */
export async function conferirClipes({ publico, cenas, pecas, identidade, fps = 60 }) {
  const browser = await puppeteer.launch({ executablePath: chrome(), headless: true, protocolTimeout: 60_000, args: ['--disable-gpu', '--mute-audio', '--allow-file-access-from-files'] })
  try {
    const saida = []
    for (const cena of cenas) {
      try {
        saida.push({ cena: cena.id, cortes: await medirCena(browser, cena, pecas[cena.peca], { publico, identidade, fps }) })
      } catch (e) {
        saida.push({ cena: cena.id, cortes: [], erro: String(e.message).split('\n')[0].slice(0, 200) })
      }
    }
    return saida
  } finally {
    await browser.close().catch(() => {})
  }
}
