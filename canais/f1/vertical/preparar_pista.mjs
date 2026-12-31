// Preparo de uma pista no estilo do vertical (prepararAviso em montagem.mjs): o mod do acervo vira circuito.bin/json, contorno.json e
// planta.png em dados/modelos3d/pistas/<pista>/, e pista.json a registra. Mod já conhecido usa o preparar_<pista>.py que existe; para um
// mod novo, o Opus escreve o script a partir do mais recente e a Oficina roda e confere, até 3 vezes.
//
// Os originais do acervo nunca são alterados: o mod é copiado para uma pasta de trabalho (apagada no fim) e só a cópia é usada; os
// scripts rodam presos a essa pasta (ferramentas/rodar_protegido.py); o Claude só escreve na pasta do script, dentro dela; e a impressão
// dos originais (caminho, tamanho, data e hash) é tirada antes e conferida depois, mesmo quando o preparo falha.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import { copyFile, cp, mkdir, readFile, readdir, rm, stat, statfs } from 'node:fs/promises'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gravarJson, lerJson, trocar } from '@studio/base'
import { CIRCUITOS, situacaoDaPista } from './pista_no_acervo.mjs'

const V = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(V, '../../..')
const PYTHON = join(RAIZ, '.venv/Scripts/python.exe')
const TENTATIVAS = 3
const barras = (c) => c.replaceAll('\\', '/')

// Scripts que não seguem o padrão preparar_<pista>.py <pasta do mod> <saída>. `args`: pastas dentro da pasta da pista no acervo.
const FORA_DO_PADRAO = { suzuka: { script: 'preparar.py', args: ['cache_kn5', 'rt_suzuka/rt_suzuka'] }, singapore: { script: 'preparar_singapura.py' }, baku: { args: ['pista'] } }

const hashDe = (arq) => new Promise((ok, falha) => {
  const h = createHash('sha1')
  createReadStream(arq, { highWaterMark: 1 << 20 }).on('data', (d) => h.update(d)).on('error', falha).on('end', () => ok(h.digest('hex')))
})
// { caminho: [tamanho, data, hash] } de tudo que há na pasta.
export async function impressao(pasta, andar = () => {}) {
  const arquivos = (await readdir(pasta, { withFileTypes: true, recursive: true })).filter((e) => !e.isDirectory()).map((e) => join(e.parentPath, e.name)).sort()
  const r = {}
  for (const [n, arq] of arquivos.entries()) {
    const s = await stat(arq)
    r[barras(relative(pasta, arq))] = [s.size, s.mtimeMs, await hashDe(arq)]
    if (n % 40 === 0) await andar(n / arquivos.length)
  }
  return r
}
export function diferencas(antes, agora) {
  const nomes = [...new Set([...Object.keys(antes), ...Object.keys(agora)])]
  return nomes.filter((n) => JSON.stringify(antes[n]) !== JSON.stringify(agora[n])).map((n) => `${n} (${!antes[n] ? 'novo' : !agora[n] ? 'sumiu' : antes[n][2] !== agora[n][2] ? 'conteúdo mudou' : 'data mudou'})`)
}

// Roda um script preso à pasta de trabalho. Devolve { ok, saida }: quem chama decide o que fazer com o erro.
function rodarPreso(obra, script, args, minutos = 40) {
  return new Promise((ok, falha) => {
    const filho = spawn(PYTHON, [join(V, 'ferramentas/rodar_protegido.py'), obra, script, ...args], { cwd: obra, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONDONTWRITEBYTECODE: '1' } })
    let saida = ''
    let estourou = false
    const matar = () => filho.kill() // a Oficina fechou: o script não fica rodando sozinho
    process.once('exit', matar)
    const limite = setTimeout(() => { estourou = true; matar() }, minutos * 60_000)
    const ouvir = (d) => { saida = (saida + d).slice(-20_000) }
    filho.stdout.setEncoding('utf8').on('data', ouvir)
    filho.stderr.setEncoding('utf8').on('data', ouvir)
    const soltar = () => { clearTimeout(limite); process.off('exit', matar) }
    filho.on('error', (e) => { soltar(); falha(e) })
    filho.on('close', (codigo) => { soltar(); ok({ ok: codigo === 0, saida: (estourou ? `${saida}\npassou de ${minutos} min e foi interrompido` : saida).trim() }) })
  })
}
const ultima = (t) => t.split(/\r?\n/).filter(Boolean).at(-1)?.replace(/^(ERRO|\w*Error:)\s*/, '').slice(0, 300) ?? 'sem mensagem'

function pedido({ nome, oficial, script, obra, args, erro, novo }) {
  const p = (c) => barras(relative(RAIZ, c))
  return `Você prepara pistas para os vídeos verticais do F1. O script ${p(script)} converte um mod de pista do Assetto Corsa para as malhas do nosso estilo de desenho (cor chapada, poucos tons). ${novo ? `Ele ainda é a cópia do script de OUTRA pista: adapte-o para ${nome}.` : `Ele já foi escrito para ${nome} e precisa de correção.`}

Você só pode escrever em ${p(dirname(script))}/ e não roda comandos: a Oficina roda o script, depois contorno.py e conferir_pista.py, e devolve o erro se algo não passar.

Leia antes:
- ${p(join(obra, 'ficha/ficha.md'))}: tudo que se sabe do mod (arquivos, linha ideal, pontos AC_, materiais com textura, cor média, área, altura e distância da pista). Os .kn5 são binários: você não consegue abri-los.
- As imagens ${p(join(obra, 'ficha'))}/texturas_NN.jpg (a textura de cada material) e vista.jpg (o mod visto de cima, com a linha ideal em amarelo).
- ${p(script)}, inteiro.
- canais/f1/vertical/ferramentas/contorno.py e conferir_pista.py: o que a saída precisa cumprir.
- canais/f1/vertical/direcao_de_arte.md, a régua do nosso desenho (as partes de pista e de cor).
- Se ajudar, os outros exemplos: canais/f1/vertical/ferramentas/preparar_monza.py, preparar_singapura.py (pista de rua) e preparar_spa.py (pista com muito desnível).

O que adaptar:
- Nomes dos .kn5 e do arquivo da linha; de onde sai o metro 0 (a linha de chegada: AC_TIME_0_L e AC_TIME_0_R, se houver); limites da área (X0, Z0, X1, Z1) com folga em volta da pista${oficial ? `; o comprimento oficial é ${oficial} m, e a linha ideal costuma dar até 2% menos` : ''}.
- Para onde vai cada material (GRUPO, FORA, VIDRO, SIMPLES e os casos especiais), pela textura e pelo lugar dele, sem deixar nome da outra pista. Zebra, linha branca, asfalto, brita, grama, arquibancada, muro, prédios e árvores precisam estar no grupo certo, nas cores do nosso desenho (as do script de partida), a não ser que a pista tenha cor própria.
- A torcida, as árvores e os mastros: de onde saem neste mod. Se o mod não tiver, use o que ele tiver de mais perto (arquibancadas para a torcida, chão livre para as árvores).
- Velocidade pela curva da linha, se a do mod não servir.
- O texto do começo do script (nome da pista, o que é próprio dela).

O que não muda:
- A chamada: python <script> ${args.map((_, i) => (args.length > 1 ? `<pasta ${i + 1} do mod>` : '<pasta do mod>')).join(' ')} <pasta de saída>. Os caminhos só vêm desses argumentos.
- O formato da saída (circuito.bin, circuito.json com os mesmos campos e grupos, planta.png), tudo dentro da pasta de saída.
- O mod é só leitura. O script não grava, não renomeia e não apaga nada fora da pasta de saída, não abre outros programas nem a internet.
- A máquina tem 16 GB de RAM: mantenha a leitura por mmap e as texturas só como amostra.
${erro ? `\nA última versão falhou. Corrija:\n${erro.slice(-6000)}\n` : ''}
No fim, responda em duas frases o que fez.`
}

// chave: pasta da pista em CIRCUITOS. passo(texto, pct), pesado(nome, fazer) e pedir(pedido, opcoes) vêm do núcleo. Pode ser chamado de
// novo depois de falhar ou de a Oficina fechar no meio: o script já escrito é aproveitado. As pastas só mudam nos testes.
export async function prepararPista({ chave, passo, pesado, pedir, acervo, preparadas, ferramentas = join(V, 'ferramentas'), oficial: medida }) {
  const circuito = CIRCUITOS.find((c) => c.pasta === chave)
  if (!circuito) throw new Error(`Pista desconhecida: ${chave}`)
  const { nome } = circuito
  const oficial = medida ?? circuito.metros
  const obra = join(preparadas, '.preparo', chave)
  const saida = join(obra, 'saida/pista')
  const fora = FORA_DO_PADRAO[chave] ?? {}
  const f = (n) => join(V, 'ferramentas', n)
  await mkdir(obra, { recursive: true })
  const registrada = await lerJson(join(obra, 'antes.json'), null) // fechou no meio da troca da pasta: volta a anterior
  if (registrada && !existsSync(registrada.destino) && existsSync(join(obra, 'antes'))) await trocar(join(obra, 'antes'), registrada.destino)
  const s = await situacaoDaPista({ circuito, acervo, preparadas })

  // O que falta nas malhas antigas, o contorno e a conferência. Devolve o erro, ou vazio se passou.
  const conferir = async (andar, comContorno = true) => {
    const etapas = [['Completando os dados da pista', 80, f('conferir_pista.py'), [saida, String(oficial), '--completar']], ...(comContorno ? [['Medindo o contorno do asfalto', 84, f('contorno.py'), [saida]]] : []), ['Conferindo a pista (volta, malhas, contorno e planta)', 90, f('conferir_pista.py'), [saida, String(oficial)]]]
    for (const [texto, pct, script, args] of etapas) {
      await andar(texto, pct)
      const r = await rodarPreso(obra, script, args)
      if (!r.ok) return `${basename(script)}: ${r.saida}`
    }
    return existsSync(join(saida, 'planta.png')) ? '' : 'faltou a imagem da planta (planta.png)'
  }
  // A pasta pronta entra de uma vez no lugar da anterior; pista.json por último a torna reconhecida.
  const instalar = async (script, adaptado) => {
    const destino = s.pasta ?? join(preparadas, chave)
    const novo = join(obra, 'pronta')
    const antes = join(obra, 'antes')
    await rm(novo, { recursive: true, force: true })
    if (s.pasta) await cp(s.pasta, novo, { recursive: true, preserveTimestamps: true })
    await cp(saida, novo, { recursive: true })
    const { volta, largura } = JSON.parse(ultimoJson)
    if (adaptado) await copyFile(adaptado, join(novo, basename(adaptado)))
    const pastas = (await readdir(saida, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name)
    await gravarJson(join(novo, 'pista.json'), { nome, pista: chave, volta, largura, script, pastas, preparada: new Date().toISOString() })
    await rm(antes, { recursive: true, force: true })
    await gravarJson(join(obra, 'antes.json'), { destino })
    if (existsSync(destino)) await trocar(destino, antes)
    try { await trocar(novo, destino) } catch (e) {
      if (existsSync(antes)) await trocar(antes, destino)
      throw e
    }
    // Malhas que já existiam e foram refeitas: as anteriores ficam guardadas ao lado.
    if (s.temMalhas && script) { const guarda = join(preparadas, `.antes-${chave}`); await rm(guarda, { recursive: true, force: true }); await trocar(antes, guarda) }
  }
  let ultimoJson = ''
  const resumo = async () => { ultimoJson = (await rodarPreso(obra, f('conferir_pista.py'), [saida, String(oficial)])).saida.split(/\r?\n/).findLast((l) => l.startsWith('{')) }

  // Malhas prontas (feitas antes, no chat): só conferir, completar e registrar, sem mod e sem Claude.
  if (s.temMalhas) {
    const erro = await pesado('Conferir a pista', async (andar) => {
      await andar('Copiando as malhas prontas para conferir', 20)
      await rm(join(obra, 'saida'), { recursive: true, force: true })
      await cp(s.pasta, saida, { recursive: true, filter: (de) => de === s.pasta || /\.(bin|json|png)$/.test(de) })
      const e = await conferir(andar, !s.temContorno)
      if (!e) { await resumo(); await instalar(null) }
      return e
    })
    if (!erro) { await rm(obra, { recursive: true, force: true, maxRetries: 5 }); return { texto: `A pista ${nome} está pronta para os vídeos verticais.` } }
    if (!s.mod) throw new Error(`As malhas guardadas da pista ${nome} não passaram na conferência (${ultima(erro)}) e o mod dela não está no acervo para refazer.`)
  }
  if (!s.mod) throw new Error(s.falta)

  // ---- a partir do mod
  const origem = join(acervo, s.entrada)
  const args = fora.args ?? [s.mod.split('/').slice(1).join('/')]
  const copias = args.map((_, i) => join(obra, 'mod', String(i + 1)))
  const script = join(obra, 'script', `preparar_${chave}.py`)
  const arqEstado = join(obra, 'estado.json')
  const arqImpressao = join(obra, 'impressao.json')
  const estado = await lerJson(arqEstado, { escrito: false, erro: '' })
  const anotar = (mudanca) => gravarJson(arqEstado, Object.assign(estado, mudanca))
  const pronto = join(ferramentas, fora.script ?? `preparar_${chave}.py`)
  const jaExiste = existsSync(pronto)

  // Se a Oficina fechou no meio, vale a impressão tirada antes de tudo começar.
  const conferirOriginais = async (antes, andar) => {
    const mudou = diferencas(antes, await impressao(origem, andar))
    await rm(arqImpressao, { force: true })
    if (mudou.length) throw new Error(`Os arquivos originais do mod mudaram durante o preparo: ${mudou.slice(0, 3).join('; ')}${mudou.length > 3 ? ` e mais ${mudou.length - 3}` : ''}. A pista não foi registrada. Se foi você que trocou o mod, aperte o botão de novo.`)
  }
  let antes = null
  let falha = null
  try {
    await pesado('Copiar o mod', async (andar) => {
      const guardada = await lerJson(arqImpressao, null)
      if (guardada) { await andar('Conferindo os arquivos originais', 2); await conferirOriginais(guardada, () => {}) }
      await andar('Registrando os arquivos originais (não serão alterados)', 3)
      antes = await impressao(origem, (p) => andar('Registrando os arquivos originais (não serão alterados)', 3 + Math.round(p * 7)))
      await gravarJson(arqImpressao, antes)
      await rm(join(obra, 'mod'), { recursive: true, force: true, maxRetries: 5 })
      const bytes = Object.values(antes).reduce((t, [n]) => t + n, 0)
      const livre = await statfs(preparadas).then((d) => d.bavail * d.bsize)
      if (livre < bytes + 3e9) throw new Error(`Falta espaço em disco para a cópia de trabalho do mod: precisa de ${Math.ceil((bytes + 3e9) / 1e9)} GB livres.`)
      await andar('Copiando o mod para a pasta de trabalho', 11)
      // dereference: atalho dentro do mod vira arquivo de verdade, senão gravar na cópia chegaria ao original.
      for (const [i, a] of args.entries()) await cp(join(origem, a), copias[i], { recursive: true, dereference: true })
    })

    const fazerFicha = () => pesado('Ler o mod', async (andar) => {
      await andar('Lendo as malhas, as texturas e a linha do mod', 16)
      const r = await rodarPreso(obra, f('ficha_do_mod.py'), [args.length > 1 ? join(obra, 'mod') : copias[0], join(obra, 'ficha')])
      if (!r.ok) throw new Error(`O mod da pista ${nome} não pôde ser lido: ${ultima(r.saida)}.`)
    })
    const tentar = () => pesado('Converter a pista', async (andar) => {
      await andar('Convertendo a pista para o estilo do vertical', 60)
      await rm(join(obra, 'saida'), { recursive: true, force: true, maxRetries: 5 })
      await mkdir(saida, { recursive: true })
      const r = await rodarPreso(obra, script, [...copias, saida])
      if (!r.ok) return `O script parou:\n${r.saida}`
      if (!existsSync(join(saida, 'planta.png')) && existsSync(join(saida, '../planta.png'))) await copyFile(join(saida, '../planta.png'), join(saida, 'planta.png'))
      const erro = await conferir(andar)
      if (!erro) await resumo()
      return erro && `${erro}\n\nO que o script escreveu:\n${r.saida.slice(-2500)}`
    })

    await mkdir(dirname(script), { recursive: true })
    if (!existsSync(script)) {
      const modelo = jaExiste ? pronto : ['preparar_hungaroring.py', 'preparar_monza.py'].map((n) => join(ferramentas, n)).find(existsSync)
      if (!modelo) throw new Error('Não há nenhum preparar_<pista>.py para servir de modelo.')
      await copyFile(modelo, script)
      await anotar({ escrito: jaExiste, erro: '' })
    }
    // Script já escrito e ainda não reprovado (o da pista, ou o que ficou pronto quando a Oficina fechou): roda antes de chamar o Claude.
    let erro = estado.escrito && !estado.erro ? await tentar() : null
    if (erro) await anotar({ erro })
    for (let n = 1; erro !== ''; n++) {
      if (n > TENTATIVAS) throw new Error(`A pista ${nome} não passou na conferência depois de ${TENTATIVAS} tentativas: ${ultima(erro.split('\n\nO que o script escreveu:')[0])}`)
      if (!existsSync(join(obra, 'ficha/ficha.md'))) await fazerFicha()
      await passo(n === 1 && !estado.erro ? 'O Claude está escrevendo a conversão desta pista (pode passar de 20 minutos)' : `O Claude está corrigindo a conversão (tentativa ${n} de ${TENTATIVAS})`, 20 + n * 10)
      await pedir(pedido({ nome, oficial, script, obra, args, erro: estado.erro, novo: !estado.escrito }), { tarefa: 'preparar-pista', ferramentas: ['Read', 'Glob', 'Grep', 'Write', 'Edit'], escrever: [barras(relative(RAIZ, dirname(script)))], minutos: 60 })
      await anotar({ escrito: true, erro: '' })
      erro = await tentar()
      await anotar({ erro })
    }
  } catch (e) {
    falha = e
  }
  // Dando certo ou não: a cópia do mod sai e os originais são conferidos. Mudança neles vale mais que qualquer outro erro.
  await rm(join(obra, 'mod'), { recursive: true, force: true, maxRetries: 5 }).catch((e) => console.error(`cópia do mod: ${e.message}`))
  if (antes) {
    await pesado('Conferir os originais', async (andar) => {
      await andar('Conferindo que os arquivos originais não mudaram', 95)
      await conferirOriginais(antes, () => {})
      if (falha) return
      // Script que já existia e precisou de conserto não é sobrescrito: o consertado fica na pasta da pista.
      const mudou = jaExiste && (await readFile(pronto, 'utf8')) !== (await readFile(script, 'utf8'))
      await instalar(basename(mudou || !jaExiste ? script : pronto), mudou ? script : null)
    })
  }
  if (falha) throw falha
  if (!jaExiste) await copyFile(script, pronto) // fica com os outros, para refazer a pista sem Claude
  await rm(obra, { recursive: true, force: true, maxRetries: 5 })
  return { texto: `A pista ${nome} está pronta para os vídeos verticais. Os arquivos do acervo não foram alterados.` }
}
