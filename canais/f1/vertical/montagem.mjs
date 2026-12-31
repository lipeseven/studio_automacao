// Montagem do vertical do F1 para a Oficina (contrato em nucleo/edicao/propria.mjs): cada vídeo tem código próprio, escrito
// pelo Diretor a partir do vídeo-base e renderizado pelas mesmas ferramentas do chat (ferramentas/). Tudo fica na pasta do
// card: codigo/ (o vídeo) e montagem/ (voz, malhas, sons, blocos e final), e some junto com ele.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { copyFile, cp, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { circuitoDe, conferirPista, PASTA_DO_ACERVO, pistasProntas, vezesCitada } from './pista_no_acervo.mjs'
import { prepararPista } from './preparar_pista.mjs'

const V = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(V, '../../..')
const PYTHON = join(RAIZ, '.venv/Scripts/python.exe')
const BLOCO = 5
const AMOSTRA = 0.5 // um quadro a cada meio segundo diz o que mudou

const codigoDe = (dir) => join(dir, 'codigo')
const dadosDe = (dir) => join(dir, 'montagem')
const BASE_CODIGO = join(V, 'Diretrizes de Arte/base/codigo') // o último vídeo iterado: aceita a folha de quadros (`lista`) e a auditoria
// Modelos novos do canal (carro, piloto, bonecos e capacete), que todo card recebe na pasta pública.
export const MODELOS = [[join(V, 'dados/modelos3d/carro/desenho/saida'), 'carro_ef1'], [join(V, 'dados/modelos3d/bonecos/desenho/saida'), 'bonecos_ef1'], [join(V, '../acervo/modelos3d/capacetes/capacete_ef1.glb'), 'capacete_ef1.glb'], ...['volante.glb', 'volante.png'].map((n) => [join(V, 'dados/modelos3d/volante/saida', n), `carro_ef1/${n}`])]
const PREPARADAS = join(V, 'dados/modelos3d/pistas')
const ACERVO = join(V, '../acervo/modelos3d/pistas')
// Pista já preparada: o card do assunto dela recebe as malhas da pasta (circuito.bin/json e o que mais houver) e, se houver, o
// contorno.json do asfalto. A primeira é a do vídeo-base: sem pista do assunto, o card recebe as dela só para o código abrir.
// `mundo` = arquivo do cenário dela no código do vídeo; `cenario` = código de partida (cenário, palco e câmeras) que o card recebe
// enquanto o vídeo-base for de outra pista; `texto` = o que o Diretor precisa saber dela. Só entra aqui a pista com cenário próprio: as
// que o botão "Pista no acervo" prepara se registram sozinhas, pelo pista.json da pasta delas.
const PISTAS = [
  { nome: 'Monza', pista: 'monza', malhas: join(PREPARADAS, 'monza'), mundo: 'mundo_monza.ts', texto: () => MONZA },
  { nome: 'Hungaroring', pista: 'hungaroring', malhas: join(PREPARADAS, 'hungaroring'), mundo: 'mundo_hungaroring.ts', cenario: join(V, 'src/videos/teste_hungaroring'), texto: () => HUNGARORING },
]
// As de cima (com as malhas no disco) mais as registradas pelo preparo, lidas na hora: a que acabou de ficar pronta já vale.
function prontas(preparadas = PREPARADAS) {
  const daqui = PISTAS.map((p) => ({ ...p, malhas: join(preparadas, basename(p.malhas)) })).filter((p) => existsSync(join(p.malhas, 'circuito.bin')) && existsSync(join(p.malhas, 'contorno.json')))
  const registradas = pistasProntas(preparadas).filter((r) => !daqui.some((p) => p.pista === r.pista))
  return [...daqui, ...registradas.map((r) => {
    const pasta = basename(r.malhas)
    const mundo = `mundo_${pasta}.ts`
    const cenario = join(V, 'src/videos', `teste_${pasta}`)
    return { ...r, mundo, ...(existsSync(join(cenario, mundo)) && existsSync(join(cenario, 'Filme.tsx')) && { cenario }), texto: () => registrada(r, true) }
  })]
}

// Só a série de pistas cobra malha, e a pista é a do cabeçalho: citar outra no meio do texto não conta.
const cabecalhoDe = (titulo, briefing) => `${titulo}\n${briefing.split(/\r?\n/).slice(0, 8).join('\n')}`
// O título manda, depois o cabeçalho do briefing; sem pista neles, vale a que o texto mais cita (duas vezes ou mais).
export function pistaDe(titulo, narracao, briefing = '', lista = prontas()) {
  const doTitulo = circuitoDe(titulo) ?? circuitoDe(cabecalhoDe('', briefing))
  if (doTitulo) return lista.find((p) => p.pista === doTitulo.pasta)
  return lista.map((p) => ({ p, n: vezesCitada(`${narracao}\n${briefing}`, p.nome) })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n)[0]?.p
}

// O que o Felipe precisa saber logo que o briefing chega, antes de gravar a voz. Devolve frases; lista vazia é "tudo certo".
export const CONFERIR_AVISOS = 'Pista no acervo'
export function avisos({ titulo = '', briefing = '', preparadas }) {
  const cabecalho = cabecalhoDe(titulo, briefing)
  if (!/por dentro das pistas/i.test(cabecalho)) return []
  const c = circuitoDe(cabecalho)
  if (c && prontas(preparadas).some((p) => p.pista === c.pasta)) return []
  return [`A pista deste vídeo${c ? ` (${c.nome})` : ''} ainda não está preparada: o Diretor só desenharia o traçado. Ponha a pasta do mod para Assetto Corsa em ${PASTA_DO_ACERVO}/${c?.pasta ?? '<pista>'}/ (se já está lá, não precisa mandar de novo) e aperte "${CONFERIR_AVISOS}": a Oficina confere e prepara a pista sozinha.`]
}

// Botão do aviso acima: diz em que pé está a pista e, com o mod completo, pede o preparo. As pastas só mudam nos testes.
export const conferirAvisos = ({ titulo = '', briefing = '', acervo = ACERVO, preparadas = PREPARADAS }) =>
  conferirPista({ cabecalho: cabecalhoDe(titulo, briefing), acervo, preparadas, prontas: prontas(preparadas) })
export const prepararAviso = (opcoes) => prepararPista({ acervo: ACERVO, preparadas: PREPARADAS, ...opcoes })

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

// Malhas da pista na pasta pública do card e o contorno do asfalto no código. O pista.json do card guarda qual pista ele recebeu.
async function copiarMalhas(codigo, dados, pista) {
  const publico = join(dados, 'public')
  await mkdir(publico, { recursive: true })
  for (const e of await readdir(pista.malhas, { withFileTypes: true })) {
    if (e.isFile() && /\.(bin|json)$/.test(e.name) && e.name !== 'pista.json') await copyFile(join(pista.malhas, e.name), join(e.name === 'contorno.json' ? codigo : publico, e.name))
    if (e.isDirectory() && pista.pastas?.includes(e.name)) await cp(join(pista.malhas, e.name), join(publico, e.name), { recursive: true })
  }
}
const marcaDaPista = (dados) => join(dados, 'pista.json')
const pistaDoCard = (dir) => { try { return JSON.parse(readFileSync(marcaDaPista(dadosDe(dir)), 'utf8')).pista } catch { return undefined } }

// Cópia do código do vídeo-base e das malhas da pista. As malhas da base moram em dados/modelos3d/pistas, sem cópia na pasta dela.
export async function copiarBase(codigo, dados, pista = PISTAS[0]) {
  const fora = ['narracao.txt', 'tempos_voz.json', 'briefing.md']
  // Vídeo-base de outra pista: o cenário dele não abre com estas malhas. Entra o de partida da pista, e da base só o som.
  const deFora = pista.cenario && !existsSync(join(BASE_CODIGO, pista.mundo))
  const origem = deFora ? pista.cenario : BASE_CODIGO
  await cp(origem, codigo, { recursive: true, filter: (de) => !fora.includes(basename(de)) })
  if (deFora) await copyFile(join(BASE_CODIGO, 'som.py'), join(codigo, 'som.py'))
  await acertarImportes(origem, codigo)
  await copiarMalhas(codigo, dados, pista)
}

// Documento de direção de arte: a Oficina propõe o texto novo na publicação e o Felipe aprova.
export const DIRECAO = 'direcao_de_arte.md'

// Publicação: o código do card vira o vídeo-base, antes de a pasta dele ser apagada. Pode repetir: a base só é trocada depois
// da cópia pronta, e a troca interrompida no meio é desfeita na vez seguinte. `base` só muda nos testes.
export async function aoPublicar({ dir, passo, base = BASE_CODIGO }) {
  const codigo = codigoDe(dir)
  const novo = `${base}.novo`
  const antigo = `${base}.antigo`
  if (!existsSync(base) && existsSync(antigo)) await rename(antigo, base)
  for (const nome of ['Filme.tsx', 'index.ts']) if (!existsSync(join(codigo, nome))) throw new Error(`O card não tem ${nome} em codigo/: o vídeo-base ficou como estava.`)
  await passo('Guardando o código do vídeo como vídeo-base')
  await rm(novo, { recursive: true, force: true })
  await rm(antigo, { recursive: true, force: true })
  await cp(codigo, novo, { recursive: true, filter: (de) => basename(de) !== '__pycache__' })
  await acertarImportes(codigo, novo, base)
  if (existsSync(base)) await rename(base, antigo)
  await rename(novo, base)
  await rm(antigo, { recursive: true, force: true })
}

export async function preparar({ video, dir, titulo, paragrafos, audios, briefing, passo }) {
  const codigo = codigoDe(dir)
  const dados = dadosDe(dir)
  const publico = join(dados, 'public')
  const pista = pistaDe(titulo, paragrafos.join('\n'), briefing)
  // Pista que ficou pronta depois da cópia: se o Diretor ainda não entregou nada, o card recomeça da base com ela.
  const trocou = existsSync(join(codigo, 'Filme.tsx')) && pista && pistaDoCard(dir) === null && !existsSync(join(dados, 'conferencia'))
  if (trocou) await rm(codigo, { recursive: true, force: true })
  if (!existsSync(join(codigo, 'Filme.tsx'))) {
    await passo('Copiando o vídeo-base', 5)
    await copiarBase(codigo, dados, pista)
    await writeFile(marcaDaPista(dados), JSON.stringify({ pista: pista?.pista ?? null }))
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
  const partes = [['Regras do canal', '../CLAUDE.md'], ['Regras do formato', 'CLAUDE.md'], ['Direção de arte (a régua: vence a folha de estilo e o vídeo-base)', 'direcao_de_arte.md'], ['Regras aprendidas (vencem todas as outras)', 'regras.md'], ['Folha de estilo (referências de origem)', 'Diretrizes de Arte/docs/folha_de_estilos.md'], ['Como as cenas são escritas', 'Diretrizes de Arte/docs/api_cenas.md'], ['Catálogo do vertical', 'Diretrizes de Arte/docs/catalogo_vertical.md']]
  return (await Promise.all(partes.map(async ([nome, arq]) => [nome, (await texto(join(V, arq))).trim()]))).filter(([, t]) => t).map(([nome, t]) => `# ${nome}\n\n${t}`).join('\n\n')
}

const MONZA = '- A pista é Monza 2026, de dia, já pronta: malhas na pasta pública, cenário em mundo_monza.ts, palco.ts, luz.ts, dados.ts, rig.ts e volumes.ts. Metros da volta: chicane 900–1000, Curva Grande 1250–1750, Roggia 2100–2200, Lesmo 1 2500, Lesmo 2 2880, ponte da oval 3560, Ascari 3850–4150, Parabólica 5050–5450. A velocidade do carro em circuito.bin é a da pole real de 2026 (OpenF1: volta em 81,8 s, de 74 a 341 km/h): use-a para mover o carro e para o km/h na tela; a marcha a cada 5 m está em circuito.json ("marchas"). O anel antigo está em anel_monza.ts (leia o começo).'
const HUNGARORING = '- A pista é o Hungaroring, de dia, já pronta: malhas na pasta pública, cenário em mundo_hungaroring.ts, palco.ts, luz.ts, dados.ts, rig.ts e volumes.ts. Se cenas.ts só tiver as tomadas de prova da pista ("01 a volta do alto" a "15 boxes"), aproveite as ajudas de câmera e tire todas elas; o nível a superar e exemplos de tomada estão em canais/f1/vertical/Diretrizes de Arte/base/codigo/ (cenas.ts, palco.ts, elenco.ts; só referência se for de outra pista). O som.py vem do vídeo-base: reescreva os tempos. Metros da volta (0 = chegada; a pole larga no 42; a linha ideal tem 4341 m, mas o número oficial é 4,381 km): curva 1 540–800, curva 2 1040–1220, curva 3 1270–1390, descida e depois subida até a curva 4 1750–1860, curva 5 1960–2130, chicane 6 e 7 2340–2460, curva 8 2560–2640, curva 9 2650–2760, curva 10 2860–2920, curva 11 3050–3190, reta até a curva 12 3480–3580, curva 13 3700–3830, curva 14 3960–4100. Ponto mais alto: a reta principal (25 m); mais baixo: metro 1500 (-10 m). Em cenas.ts, trecho(p, k, a, b, az) enquadra um trecho inteiro com o contorno aceso. Letreiro HUNGARORING no miolo: p.e.letras = true. Velocidade, marcha e pedais em circuito.json são CALCULADOS pela curva da linha, não medidos: use para mover o carro, mas não mostre km/h na tela.'
const semCenario = (nome) => `- A pista é ${nome}, com as malhas prontas na pasta pública (circuito.bin e circuito.json), mas o vídeo-base é de outro assunto: escreva o cenário dela.`
// Pista registrada pelo preparo: as malhas são dela; o cenário o Diretor ainda faz (ou parte do que houver em src/videos/teste_<pista>).
function registrada(p, comCenario) {
  const pasta = basename(p.malhas)
  const planta = join(p.malhas, 'planta.png')
  return `- A pista é ${p.nome}${p.volta ? ` (volta de ${p.volta} m)` : ''}, já preparada: circuito.bin e circuito.json dela na pasta pública e contorno.json no código, no formato que dados.ts lê. As malhas trazem a pista e o que há em volta (asfalto, zebras, linhas, brita, grama, muros, arquibancadas, prédios, torcida e árvores), nas nossas cores.${existsSync(planta) ? ` A planta, com os metros da volta: ${barras(relative(RAIZ, planta))}.` : ''} Velocidade e marchas em circuito.json movem o carro, mas podem ser calculadas (não medidas): não as apresente como recorde.
${comCenario ? `- O cenário dela está em mundo_${pasta}.ts: aproveite-o e troque as tomadas.` : `- O cenário do código copiado é de outra pista. O que falta fazer para ${p.nome}: mundo_${pasta}.ts, a partir do mundo da base (relevo ao fundo, mata ou cidade, bandeiras, letreiros e céu); em palco.ts, a lista CURVAS (metro e lado de cada curva, tirados da planta) e os metros de freada, escapada e barreira; o centro e o raio do entorno; e a retirada do que é só da outra pista (nomes, anel de Monza e a carga dele, barreiras em metro fixo). canais/f1/vertical/src/videos/teste_hungaroring/ mostra essa mesma adaptação já feita para outra pista.`}`
}
const OUTRA_PISTA = '- Não há malha preparada da pista do assunto, e a do vídeo-base é de outro vídeo. Não a mostre como se fosse a do assunto: nem o traçado, nem o contorno, nem o letreiro. Resolva com traçado desenhado, cenários e objetos feitos em código. Aproveite do vídeo-base o que não depende da pista: luz, câmera, carros, bonecos, legenda, transições e efeitos.'

export function instrucoes({ video, dir, motivo, ajustes = [], erro = '', folhas = [], preparadas }) {
  const pasta = barras(relative(RAIZ, codigoDe(dir)))
  const comum = 'canais/f1/vertical/src/comum'
  const importar = barras(relative(codigoDe(dir), join(V, 'src/comum')))
  const le = (nome) => { try { return readFileSync(join(codigoDe(dir), nome), 'utf8') } catch { return '' } }
  let titulo = ''
  try { titulo = JSON.parse(le('video.json')).titulo || '' } catch {}
  // Vale a pista cujas malhas o card recebeu. Card de antes dessa marca: a do assunto.
  const recebida = pistaDoCard(dir)
  const pista = recebida === undefined ? pistaDe(titulo, le('narracao.txt'), le('briefing.md')) : prontas(preparadas).find((p) => p.pista === recebida)
  const tarefa = {
    primeira: 'Escreva o vídeo novo. A pasta já tem uma cópia do código do vídeo-base, o último vídeo iterado com o Felipe: troque tudo que é do assunto dele (tomadas, cenários, textos, carros, trilha e efeitos do som.py) pelo assunto de agora. Nenhuma tomada, texto ou som dele pode sobrar por engano. A régua de qualidade é a Direção de arte (canais/f1/vertical/direcao_de_arte.md): siga a seção "O que o Diretor faz", passo a passo.',
    voz: 'A voz ou o texto mudaram. Acerte as tomadas, os cortes (sempre na palavra) e os sons aos tempos novos de tempos_voz.json, mudando o mínimo no resto.',
    ajuste: `Faça o que o Felipe pediu, e só isso:\n${ajustes.map((a) => `- ${a}`).join('\n')}`,
    revisao: `O vídeo já passa na conferência. Abra as folhas de quadros (um quadro a cada 2 s, o segundo está escrito em cada um) e corrija o que está errado ou fraco ao olho: sobreposição, texto cortado, carro sem sombra, pessoa de pescoço comprido, tela vazia, cena repetida, coisa que não mostra o que a fala diz, e cada item de "Conferir nos quadros" da Direção de arte.\n${folhas.map((f) => `- ${f}`).join('\n')}`,
  }[motivo]
  return `Você é o Diretor do vertical do F1 (1080×1920, 60 fps). O vídeo é animação 3D em código, na pasta ${pasta}/. Só ali você escreve; o resto do projeto é para ler. Não leia nem use nada do formato horizontal.

${tarefa}

Antes de dirigir, leia inteiros ${pasta}/briefing.md (se houver), ${pasta}/narracao.txt e ${pasta}/tempos_voz.json (o segundo de cada palavra).

Como o vídeo é montado aqui (você não roda comandos: a Oficina confere, renderiza e mistura o som depois):
- ${pasta}/video.json já tem a duração e o título: não mude.
- Os caminhos relativos dos imports e a linha do som.py que lê OFICINA_DADOS e OFICINA_VERTICAL ficam como estão.
- Filme.tsx continua aceitando as props \`lista\` e \`auditar\`, e registrando erros como ERRO_CENA e ERRO_MONTAR.
- som.py só roda no modo "mixar <video mudo> <saida>". Nenhum áudio é gerado: use só o banco em canais/f1/vertical/sfx/banco e a música canais/f1/vertical/dados/comum/musica_do_canal.wav. Sem som de motor de carro e sem pássaros.
- Carro do canal: o novo (preto perolado e vermelho, com o piloto EF1) está em ${comum}/carro_ef1.ts, e os bonecos novos em ${comum}/bonecos_ef1.ts; leia o começo de cada um. Os arquivos deles já estão na pasta pública. Exemplo de uso: canais/f1/vertical/src/videos/teste_carro/ (carros.ts e palco.ts; reflexo.ts é o reflexo da pista, ligado nas tomadas próximas e desligado nas abertas, no carro e na viseira). Importe de ${importar}/. O carro aparece como foi modelado. De dia: carroEF1({ dia: true }) e siga canais/f1/vertical/src/videos/teste_carro_dia/ (função novo em carros.ts; reflexo.ts de dia, com cerca de metade da força da noite); tomada com zebra perto pede mais subquadros. Para mover o carro e animar volante, marchas, luzes de giro, pedais e pés pela telemetria: ${comum}/telemetria_ef1.ts e cockpit_ef1.ts (carroEF1({ cockpit: true })); exemplo com tomada de volante e de pedais: canais/f1/vertical/src/videos/teste_cockpit/.
- Traçado desenhado (contorno do trecho aceso, volta inteira do alto, marcos das curvas): ${comum}/tracado_ef1.ts (leia o começo).
- Efeitos de chuva e de disputa (spray, asfalto molhado, gotas na lente, faíscas, freio em brasa, placar de posição e km/h): ${comum}/efeitos_ef1/index.ts (uso e quando usar); exemplo: canais/f1/vertical/src/videos/teste_efeitos/. Todos nascem desligados.
- Batida (escapada, peças que se soltam, cacos, barreira de pneus, brita e poeira), só se o roteiro pedir: ${comum}/batida.ts (leia o começo); uso montado em palco.ts e na tomada "36 a batida" de cenas.ts do vídeo-base.
- Rivais e compostos de pneu: ${comum}/grid_ef1.ts (leia o começo). Nosso carro é sempre o do canal; rivais com pintura por dupla e pneus variados (com chuva, os de chuva); largada, ultrapassagens e disputas levam mais carros. Exemplo: canais/f1/vertical/src/videos/teste_grid/ (carros.ts, função novo, e palco.ts; chamar nivelDoCarro a cada subquadro).
${!pista ? OUTRA_PISTA : le(pista.mundo) ? pista.texto() : pista.volta ? registrada(pista, false) : semCenario(pista.nome)}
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
