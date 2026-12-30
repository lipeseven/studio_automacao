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
// Modelos novos do canal (carro, piloto, bonecos e capacete), que todo card recebe na pasta pública.
export const MODELOS = [[join(V, 'dados/modelos3d/carro/desenho/saida'), 'carro_ef1'], [join(V, 'dados/modelos3d/bonecos/desenho/saida'), 'bonecos_ef1'], [join(V, '../acervo/modelos3d/capacetes/capacete_ef1.glb'), 'capacete_ef1.glb'], ...['volante.glb', 'volante.png'].map((n) => [join(V, 'dados/modelos3d/volante/saida', n), `carro_ef1/${n}`])]
// Pista já preparada: o card do assunto dela recebe o cenário (por cima do vídeo-base) e as malhas.
const PISTAS = [{ nome: 'Monza', re: /monza/i, codigo: join(V, 'src/videos/teste_grid'), malhas: join(V, 'dados/modelos3d/pistas/monza') }]
export const pistaDe = (titulo, narracao, briefing = '') => PISTAS.find((p) => p.re.test(titulo) || (`${narracao}\n${briefing}`.match(new RegExp(p.re, 'gi')) || []).length >= 2)

const barras = (c) => c.replace(/\\/g, '/')
// As ferramentas do chat procuram o vídeo em src/videos e dados/videos: aqui elas recebem as pastas do card.
const pastas = (dir) => ({ OFICINA_CODIGO: codigoDe(dir), OFICINA_DADOS: dadosDe(dir) })

// O código-base importa o que é comum por caminho relativo: na cópia, o caminho é refeito a partir da pasta nova.
async function acertarImportes(de, para, onde = para) {
  for (const e of await readdir(para, { withFileTypes: true })) {
    if (e.isDirectory()) await acertarImportes(join(de, e.name), join(para, e.name), join(onde, e.name))
    else if (/\.(ts|tsx)$/.test(e.name)) {
      const arq = join(para, e.name)
      const antes = await readFile(arq, 'utf8')
      const depois = antes.replace(/(["'])(\.\.\/[^"'\n]*)\1/g, (_, aspas, alvo) => `${aspas}${barras(relative(onde, resolve(de, alvo)))}${aspas}`)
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

// Cópia do código de partida e do que ele precisa na pasta pública: o vídeo-base e, se houver, a pista do assunto.
export async function copiarBase(codigo, dados, pista) {
  const publico = join(dados, 'public')
  const fora = ['narracao.txt', 'tempos_voz.json', 'briefing.md', 'PLANO.md']
  await cp(BASE_CODIGO, codigo, { recursive: true, filter: (de) => !fora.includes(basename(de)) })
  await acertarImportes(BASE_CODIGO, codigo)
  // Malhas da pista e sons de apoio do vídeo-base: servem de ponto de partida.
  await cp(join(BASE_DADOS, 'public'), publico, { recursive: true, filter: (de) => basename(de) !== 'voz.wav' })
  await cp(join(BASE_DADOS, 'audio'), join(dados, 'audio'), { recursive: true, filter: (de) => basename(de) !== 'mix.wav' })
  if (!pista) return
  const parada = `${codigo}-pista`
  await cp(pista.codigo, parada, { recursive: true, filter: (de) => basename(de) !== 'video.json' })
  await acertarImportes(pista.codigo, parada, codigo)
  await cp(parada, codigo, { recursive: true })
  await rm(parada, { recursive: true, force: true })
  for (const nome of ['circuito.bin', 'circuito.json']) await copyFile(join(pista.malhas, nome), join(publico, nome))
}

export async function preparar({ video, dir, titulo, paragrafos, audios, briefing, passo }) {
  const codigo = codigoDe(dir)
  const dados = dadosDe(dir)
  const publico = join(dados, 'public')
  if (!existsSync(join(codigo, 'Filme.tsx'))) {
    await passo('Copiando o vídeo-base', 5)
    await copiarBase(codigo, dados, pistaDe(titulo, paragrafos.join('\n'), briefing))
  }
  for (const [de, nome] of MODELOS) await cp(de, join(publico, nome), { recursive: true })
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

const MONZA = '- A pista é Monza 2026, de dia, já pronta: as malhas na pasta pública são as dela e o cenário é o de mundo_monza.ts, palco.ts, luz.ts, dados.ts, rig.ts, carros.ts, reflexo.ts e volumes.ts (cenas.ts traz câmeras por curva). Parta deles e não volte ao cenário noturno de Singapura: cenas.ts, sets.ts, extras.ts e Filme.tsx que sobraram do vídeo-base só servem de onde tirar legenda, transições e efeitos. O palco já monta o grid de rivais (grid_ef1.ts); para o carro azul, use heroi(...) como em canais/f1/vertical/src/videos/teste_carro_dia/palco.ts. Metros da volta: chicane 900–1000, Curva Grande 1250–1750, Roggia 2100–2200, Lesmo 1 2500, Lesmo 2 2880, ponte da oval 3560, Ascari 3850–4150, Parabólica 5050–5450. O mod só tem parte da oval antiga (arco norte, ponte e um pedaço ao sul). A velocidade do carro em circuito.bin é a da pole real de 2026 (OpenF1: volta em 81,8 s, de 74 a 341 km/h): use-a para mover o carro e para o km/h na tela; a marcha a cada 5 m está em circuito.json ("marchas"). Para mover o carro e animar volante, marchas, luzes de giro, pedais e pés pela telemetria use canais/f1/vertical/src/comum/telemetria_ef1.ts e cockpit_ef1.ts (carroEF1({ cockpit: true })); leia o começo de cada um. Exemplo, com tomada de volante e de pedais com o bico aberto: canais/f1/vertical/src/videos/teste_cockpit/. Efeitos de chuva e de disputa (spray, asfalto molhado, gotas na lente, faíscas, freio em brasa, placar de posição e km/h): leia canais/f1/vertical/src/comum/efeitos_ef1/index.ts (uso e quando usar); exemplo em canais/f1/vertical/src/videos/teste_efeitos/. Todos nascem desligados. Faísca é momento raro e precioso: rajada de meio segundo, uma ou duas no vídeo, só em fim de reta ou compressão. Gotas na lente só na câmera de perseguição, na chuva.'

export function instrucoes({ video, dir, motivo, ajustes = [], erro = '', folhas = [] }) {
  const pasta = barras(relative(RAIZ, codigoDe(dir)))
  const sons = barras(relative(RAIZ, join(dadosDe(dir), 'audio')))
  const comum = 'canais/f1/vertical/src/comum'
  const importar = barras(relative(codigoDe(dir), join(V, 'src/comum')))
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
- Carro do canal: o novo (preto perolado e vermelho, com o piloto EF1) está em ${comum}/carro_ef1.ts, e os bonecos novos em ${comum}/bonecos_ef1.ts; leia o começo de cada um. Os arquivos deles já estão na pasta pública. Exemplo de uso: canais/f1/vertical/src/videos/teste_carro/ (carros.ts e palco.ts; reflexo.ts é o reflexo da pista, ligado nas tomadas próximas e desligado nas abertas, no carro e na viseira). Importe de ${importar}/. O carro aparece como foi modelado. De dia: carroEF1({ dia: true }) e siga canais/f1/vertical/src/videos/teste_carro_dia/ (função novo em carros.ts; reflexo.ts de dia, com cerca de metade da força da noite); tomada com zebra perto pede mais subquadros. No vídeo de Monza o carro azul do vídeo-base ainda convive com o novo: o roteiro diz quando cada um aparece.
- Rivais e compostos de pneu: ${comum}/grid_ef1.ts (leia o começo). Nosso carro é sempre o do canal; rivais com pintura por dupla e pneus variados (com chuva, os de chuva); largada, ultrapassagens e disputas levam mais carros. Exemplo: canais/f1/vertical/src/videos/teste_grid/ (carros.ts, função novo, e palco.ts; chamar nivelDoCarro a cada subquadro).
${existsSync(join(codigoDe(dir), 'mundo_monza.ts')) ? MONZA : '- A pasta pública do vídeo tem as malhas da pista do vídeo-base. Se o assunto é outra pista e não há a malha dela, não mostre a errada como se fosse: resolva com traçado desenhado, cenários e objetos feitos em código.'}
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
