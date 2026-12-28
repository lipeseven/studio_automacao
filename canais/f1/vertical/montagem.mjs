// Montagem do vertical do F1 para a Oficina (contrato em nucleo/edicao/propria.mjs): cada vídeo tem código próprio, escrito
// pelo Diretor a partir do vídeo-base e renderizado pelas mesmas ferramentas do chat (ferramentas/). Tudo fica na pasta do
// card: codigo/ (o vídeo) e montagem/ (voz, malhas, sons, blocos e final), e some junto com ele.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, cp, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const V = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(V, '../../..')
const PYTHON = join(RAIZ, '.venv/Scripts/python.exe')
const BASE = 'singapura' // o código de partida: aceita a folha de quadros (`lista`) e a auditoria
const BLOCO = 5
const AMOSTRA = 0.5 // um quadro a cada meio segundo diz o que mudou

const codigoDe = (dir) => join(dir, 'codigo')
const dadosDe = (dir) => join(dir, 'montagem')
const BASE_DADOS = join(V, 'Diretrizes de Arte/base') // malhas e sons
const BASE_CODIGO = join(BASE_DADOS, 'codigo')
const barras = (c) => c.replace(/\\/g, '/')
// As ferramentas do chat procuram o vídeo em src/videos e dados/videos: aqui elas recebem as pastas do card.
const pastas = (dir) => ({ OFICINA_CODIGO: codigoDe(dir), OFICINA_DADOS: dadosDe(dir) })

// O código-base importa o que é comum por caminho relativo: na cópia, o caminho é refeito a partir da pasta nova.
async function acertarImportes(de, para) {
  for (const e of await readdir(para, { withFileTypes: true })) {
    if (e.isDirectory()) await acertarImportes(join(de, e.name), join(para, e.name))
    else if (/\.(ts|tsx)$/.test(e.name)) {
      const arq = join(para, e.name)
      const antes = await readFile(arq, 'utf8')
      const depois = antes.replace(/(["'])(\.\.\/[^"'\n]*)\1/g, (_, aspas, alvo) => `${aspas}${barras(relative(para, resolve(de, alvo)))}${aspas}`)
      if (depois !== antes) await writeFile(arq, depois)
    }
  }
}
const sha = (t) => createHash('sha1').update(t).digest('hex')
const texto = (arq) => readFile(arq, 'utf8').catch(() => '')

// Roda um comando do vertical; `linha` recebe cada linha da saída, para o progresso.
function rodar(comando, args, linha = () => {}, ambiente = {}) {
  return new Promise((ok, falha) => {
    const filho = spawn(comando, args, { cwd: V, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8', ...ambiente } })
    let saida = ''
    let resto = ''
    const ouvir = (d) => {
      saida = (saida + d).slice(-200_000)
      const linhas = (resto + d).split(/\r?\n/)
      resto = linhas.pop()
      linhas.forEach(linha)
    }
    filho.stdout.setEncoding('utf8').on('data', ouvir)
    filho.stderr.setEncoding('utf8').on('data', ouvir)
    filho.on('error', falha)
    filho.on('close', (codigo) => (codigo === 0 ? ok(saida) : falha(new Error(saida.trim().split(/\r?\n/).slice(-6).join(' | ').slice(0, 900) || `${basename(comando)} parou com código ${codigo}`))))
  })
}

export async function preparar({ video, dir, titulo, paragrafos, audios, briefing, passo }) {
  const codigo = codigoDe(dir)
  const dados = dadosDe(dir)
  const publico = join(dados, 'public')
  if (!existsSync(join(codigo, 'Filme.tsx'))) {
    await passo('Copiando o vídeo-base', 5)
    const fora = ['narracao.txt', 'tempos_voz.json', 'briefing.md', 'PLANO.md']
    await cp(BASE_CODIGO, codigo, { recursive: true, filter: (de) => !fora.includes(basename(de)) })
    await acertarImportes(BASE_CODIGO, codigo)
    // Malhas da pista e sons de apoio do vídeo-base: servem de ponto de partida.
    await cp(join(BASE_DADOS, 'public'), publico, { recursive: true, filter: (de) => basename(de) !== 'voz.wav' })
    await cp(join(BASE_DADOS, 'audio'), join(dados, 'audio'), { recursive: true, filter: (de) => basename(de) !== 'mix.wav' })
  }
  const narracao = paragrafos.join('\n\n') + '\n'
  await writeFile(join(codigo, 'narracao.txt'), narracao)
  if (briefing) await writeFile(join(codigo, 'briefing.md'), briefing)

  await mkdir(publico, { recursive: true })
  const voz = sha(Buffer.concat(await Promise.all(audios.map((a) => readFile(a)))))
  const marca = join(dados, 'voz.sha')
  if ((await texto(marca)) !== voz + sha(narracao) || !existsSync(join(codigo, 'tempos_voz.json'))) {
    await passo('Juntando a voz e marcando o tempo de cada palavra', 30)
    const filtro = audios.map((_, i) => `[${i}:a]${i < audios.length - 1 ? 'apad=pad_dur=0.45' : 'anull'}[a${i}]`).join(';') + `;${audios.map((_, i) => `[a${i}]`).join('')}concat=n=${audios.length}:v=0:a=1[fim]`
    await rodar('ffmpeg', ['-v', 'error', '-y', ...audios.flatMap((a) => ['-i', a]), '-filter_complex', filtro, '-map', '[fim]', join(publico, 'voz.wav')])
    await rodar(process.execPath, [join(V, 'ferramentas/voz.mjs'), video, '--so-tempos'], undefined, pastas(dir))
    await writeFile(marca, voz + sha(narracao))
  }
  const fala = Number(await rodar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(publico, 'voz.wav')]))
  const duracao = Math.ceil((fala + 0.8) * 10) / 10
  await writeFile(join(codigo, 'video.json'), JSON.stringify({ titulo, composicao: 'Filme', duracao, bloco: BLOCO, lista: true }, null, 2) + '\n')
  return { codigo, duracao, carimbo: sha(narracao + (await texto(join(codigo, 'tempos_voz.json'))) + briefing) }
}

export async function contexto() {
  const partes = [['Regras do canal', '../CLAUDE.md'], ['Regras do formato', 'CLAUDE.md'], ['Regras aprendidas', 'regras.md'], ['Folha de estilo', 'Diretrizes de Arte/docs/folha_de_estilos.md'], ['Como as cenas são escritas', 'Diretrizes de Arte/docs/api_cenas.md'], ['Catálogo do vertical', 'Diretrizes de Arte/docs/catalogo_vertical.md']]
  return (await Promise.all(partes.map(async ([nome, arq]) => [nome, (await texto(join(V, arq))).trim()]))).filter(([, t]) => t).map(([nome, t]) => `# ${nome}\n\n${t}`).join('\n\n')
}

export function instrucoes({ video, dir, motivo, ajustes = [], erro = '', folhas = [] }) {
  const pasta = barras(relative(RAIZ, codigoDe(dir)))
  const sons = barras(relative(RAIZ, join(dadosDe(dir), 'audio')))
  const tarefa = {
    primeira: `Escreva o vídeo novo. A pasta já tem uma cópia do código do vídeo de ${BASE}: troque tudo que é do assunto dele (tomadas, cenários, textos, carros, provas, trilha e efeitos do som.py) pelo assunto de agora. Nada do vídeo-base pode sobrar na tela nem no som. O vídeo de suzuka (canais/f1/vertical/Diretrizes de Arte/suzuka/codigo/ e canais/f1/vertical/Diretrizes de Arte/suzuka/docs/) é a régua de qualidade: no mínimo naquele nível.`,
    voz: 'A voz ou o texto mudaram. Acerte as tomadas, os cortes (sempre na palavra) e os sons aos tempos novos de tempos_voz.json, mudando o mínimo no resto.',
    ajuste: `Faça o que o Felipe pediu, e só isso:\n${ajustes.map((a) => `- ${a}`).join('\n')}`,
    revisao: `O vídeo já passa na conferência. Abra as folhas de quadros (um quadro a cada 2 s, o segundo está escrito em cada um) e corrija o que está errado ou fraco ao olho: sobreposição, texto cortado, carro sem sombra, pessoa de pescoço comprido, tela vazia, cena repetida, coisa que não mostra o que a fala diz.\n${folhas.map((f) => `- ${f}`).join('\n')}`,
  }[motivo]
  return `Você é o Diretor do vertical do F1 (1080×1920, 60 fps). O vídeo é animação 3D em código, na pasta ${pasta}/. Só ali você escreve; o resto do projeto é para ler. Não leia nem use nada do formato horizontal.

${tarefa}

Antes de dirigir, leia inteiros ${pasta}/briefing.md (se houver), ${pasta}/narracao.txt e ${pasta}/tempos_voz.json (o segundo de cada palavra).

Como o vídeo é montado aqui (você não roda comandos: a Oficina confere, renderiza e mistura o som depois):
- ${pasta}/video.json já tem a duração e o título: não mude.
- Os caminhos relativos dos imports e a linha do som.py que lê OFICINA_DADOS e OFICINA_VERTICAL ficam como estão.
- Filme.tsx continua aceitando as props \`lista\` e \`auditar\`, e registrando erros como ERRO_CENA e ERRO_MONTAR.
- som.py só roda no modo "mixar <video mudo> <saida>". Nenhum áudio é gerado: use o banco em canais/f1/vertical/sfx/banco, a música canais/f1/vertical/dados/comum/musica_do_canal.wav e os arquivos que já estão em ${sons}/. Sem som de motor de carro.
- A pasta pública do vídeo tem as malhas da pista do vídeo-base. Se o assunto é outra pista e não há a malha dela, não mostre a errada como se fosse: resolva com traçado desenhado, cenários e objetos feitos em código.
${erro ? `\nA conferência achou problemas na última versão. Corrija todos:\n${erro}\n` : ''}
No fim, responda em duas frases o que fez.`
}

// Uma passada só, com o palco montado uma vez: marca cada meio segundo (para saber o que mudou), audita e faz as folhas de quadros.
export async function conferir({ dir: card, passo }) {
  const codigo = codigoDe(card)
  const dir = join(dadosDe(card), 'conferencia', 'oficina')
  const antes = `${dir}-antes`
  await rm(antes, { recursive: true, force: true })
  if (existsSync(dir)) await rename(dir, antes)
  await mkdir(dir, { recursive: true })
  const { duracao } = JSON.parse(await readFile(join(codigo, 'video.json'), 'utf8'))
  const quadros = []
  for (let t = 0; t < duracao; t += AMOSTRA) quadros.push({ q: Math.round(t * 60), saida: join(dir, `q${String(quadros.length).padStart(4, '0')}.jpg`) })
  const props = join(dir, 'props.json')
  const pedido = join(dir, 'pedido.json')
  await writeFile(props, JSON.stringify({ amostras: 2, auditar: true }))
  await writeFile(pedido, JSON.stringify({ composicao: 'Filme', props, publicDir: join(dadosDe(card), 'public'), entrada: join(codigo, 'index.ts'), escala: 0.3, quadros }))
  await passo('Conferindo o vídeo (quadros e sombras)', 20)
  let saida = ''
  const erros = []
  try {
    saida = await rodar(process.execPath, [join(V, 'ferramentas/folha.mjs'), pedido])
  } catch (e) {
    erros.push(e.message)
  }
  erros.push(...saida.split(/\r?\n/).filter((l) => /ERRO_CENA|ERRO_MONTAR|SEM_SOMBRA/.test(l)).slice(0, 40))
  const feitos = quadros.filter((q) => existsSync(q.saida))
  if (!erros.length && feitos.length < quadros.length) erros.push(`só ${feitos.length} de ${quadros.length} quadros saíram`)
  // A placa de vídeo varia um ou outro ponto de uma passada para a outra: quadro igual a olho continua sendo o de antes,
  // senão o bloco dele seria refeito sem nada ter mudado.
  if (existsSync(antes)) {
    const igualar = 'from PIL import Image, ImageChops\nimport sys, os, shutil\nantes, agora = sys.argv[1:]\nfor n in os.listdir(agora):\n    a, b = os.path.join(antes, n), os.path.join(agora, n)\n    if not (n.startswith("q") and n.endswith(".jpg") and os.path.exists(a)): continue\n    x, y = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")\n    if x.size == y.size and max(m for _, m in ImageChops.difference(x, y).getextrema()) <= 6: shutil.copyfile(a, b)'
    await rodar(PYTHON, ['-c', igualar, antes, dir])
    await rm(antes, { recursive: true, force: true })
  }
  const marcas = await Promise.all(feitos.map(async (q) => sha(await readFile(q.saida))))
  // Folhas para o Diretor olhar: um quadro a cada 2 s, 6 por linha, com o segundo escrito.
  const folhas = []
  const deDois = feitos.filter((_, i) => i % Math.round(2 / AMOSTRA) === 0)
  for (let i = 0; i < deDois.length; i += 30) {
    const destino = join(dir, `folha-${String(folhas.length + 1).padStart(2, '0')}.jpg`)
    const parte = deDois.slice(i, i + 30)
    const montar = 'from PIL import Image, ImageDraw\nimport sys, math\ndest, *arqs = sys.argv[1:]\nims = [Image.open(a.split("|")[1]) for a in arqs]\nw, h = ims[0].size\nf = Image.new("RGB", (w * 6, h * math.ceil(len(ims) / 6)))\nfor i, (a, im) in enumerate(zip(arqs, ims)):\n    ImageDraw.Draw(im).text((8, 8), a.split("|")[0], fill="yellow", stroke_width=2, stroke_fill="black", font_size=22)\n    f.paste(im, (i % 6 * w, i // 6 * h))\nf.save(dest, quality=85)'
    await rodar(PYTHON, ['-c', montar, destino, ...parte.map((q) => `${(q.q / 60).toFixed(1)} s|${q.saida}`)])
    folhas.push(destino.slice(RAIZ.length + 1).replace(/\\/g, '/'))
  }
  return { marcas, erros, folhas }
}

// Blocos de 5 s sem áudio: só os que mudaram são refeitos. O som é misturado no vídeo inteiro, no fim.
export async function renderizar({ video, dir, marcas, tudo, passo }) {
  const dados = dadosDe(dir)
  const blocos = join(dados, 'blocos')
  await mkdir(blocos, { recursive: true })
  const porBloco = Math.round(BLOCO / AMOSTRA)
  const agora = []
  for (let i = 0; i < marcas.length; i += porBloco) agora.push(sha(marcas.slice(i, i + porBloco).join('')))
  const registro = join(dados, 'blocos.json')
  const antes = JSON.parse((await texto(registro)) || '[]')
  for (const arq of await readdir(blocos)) {
    const k = Number(arq.match(/^b(\d+)/)?.[1])
    if (arq.endsWith('.mp4') && (tudo || arq.endsWith('.tmp.mp4') || k >= agora.length || antes[k] !== agora[k])) await rm(join(blocos, arq), { force: true })
  }
  // Guardado antes de renderizar: parando no meio, o bloco pronto continua valendo.
  await writeFile(registro, JSON.stringify(agora))
  const faltam = agora.filter((_, k) => !existsSync(join(blocos, `b${String(k).padStart(2, '0')}.mp4`))).length
  const render = join(V, 'ferramentas/render.py')
  let feitos = 0
  await passo(faltam ? `Renderizando ${faltam} de ${agora.length} blocos` : 'Nenhum bloco mudou', 0)
  await rodar(PYTHON, [render, video, 'filme'], (l) => {
    if (l.startsWith('BLOCO ')) passo(`Renderizando o vídeo: bloco ${++feitos} de ${faltam}`, Math.round((feitos / faltam) * 90)).catch(() => {})
  }, pastas(dir))
  await passo('Juntando os blocos e misturando voz, música e efeitos', 93)
  await rodar(PYTHON, [render, video, 'final'], undefined, { ...pastas(dir), OFICINA_VERTICAL: V })
  return join(dados, `${video}_final.mp4`)
}
