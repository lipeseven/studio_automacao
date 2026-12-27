// Tela Correções: o Felipe escreve o que está errado e a Oficina corrige sozinha.
// O Claude mexe só numa cópia do projeto (dados/correcoes/<id>/obra). Os testes rodam nela, e só o que passou é levado para o
// projeto de verdade, pela fila única (nenhum render lê código pela metade). Os originais ficam em <id>/antes.
import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readdir, readFile, rm, rmdir, symlink, writeFile } from 'node:fs/promises'
import { dirname, extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { criarTranca, gravarJson, lerJson } from '@studio/base'
import { ErroDeCanal } from '@studio/canais'
import { pedirAoClaude } from '@studio/claude'
import { acompanhar, enfileirar } from '@studio/fila'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const TENTATIVAS = 3
const EM_ANDAMENTO = ['andamento', 'feita', 'testando']
const TIPOS_DE_IMAGEM = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' }
// Fora da comparação: o que a cópia ganha sozinha (dependências, painel montado, caches).
const PASTAS_GERADAS = new Set(['node_modules', 'dist', 'dados', '.vite', '__pycache__', '.git'])
const GERADO = /(^|\/)(public\/fonts\/|[^/]+\.(log|tsbuildinfo)$)/
const PROIBIDO = /(^|\/)(\.env(\..*)?$|\.claude\/|acervo\/)/
// Avisos que só valem até a Oficina ser fechada e aberta.
const REABRIR = 'Vale depois de fechar e abrir a Oficina.'
const RECARREGAR = 'Recarregue a página (F5) para ver a tela nova.'

function rodar(comando, args, cwd, minutos = 10) {
  return new Promise((ok, falha) => {
    // Sem as variáveis de quem abriu a Oficina que desviariam a cópia para o projeto.
    const filho = spawn(comando, args, { cwd, windowsHide: true, env: { ...process.env, NODE_TEST_CONTEXT: undefined } })
    let saida = ''
    const juntar = (d) => (saida = (saida + d).slice(-200_000))
    const limite = setTimeout(() => filho.kill(), minutos * 60_000)
    filho.stdout.on('data', juntar)
    filho.stderr.on('data', juntar)
    filho.on('error', (e) => (clearTimeout(limite), falha(e)))
    filho.on('close', (codigo) => (clearTimeout(limite), ok({ codigo, saida })))
  })
}

// Os arquivos do projeto: o que está no git mais o que é novo e não é ignorado (inclui o que ainda não foi commitado).
async function arquivosDoProjeto(raiz) {
  const { codigo, saida } = await new Promise((ok, falha) => {
    const filho = spawn('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: raiz, windowsHide: true })
    let saida = ''
    filho.stdout.setEncoding('utf8').on('data', (d) => (saida += d))
    filho.on('error', falha)
    filho.on('close', (codigo) => ok({ codigo, saida }))
  })
  if (codigo !== 0) throw new Error('Não consegui listar os arquivos do projeto (git).')
  return saida.split('\0').filter((a) => a && existsSync(join(raiz, a)))
}

const hashDe = async (arquivo) => {
  try {
    return createHash('sha1').update(await readFile(arquivo)).digest('hex')
  } catch {
    return null
  }
}

async function copiar(de, para) {
  await mkdir(dirname(para), { recursive: true })
  await copyFile(de, para)
}

// Os pacotes @studio/* precisam apontar para a cópia; o resto das dependências o Node acha subindo até a raiz.
async function ligarPacotes(obra, raiz) {
  // Dependência que ficou na pasta do próprio pacote (app/node_modules) não é achada subindo: vira atalho também.
  const proprias = []
  const pacotes = ['app']
  for (const grupo of ['nucleo', 'motores']) {
    for (const e of await readdir(join(obra, grupo), { withFileTypes: true }).catch(() => [])) if (e.isDirectory()) pacotes.push(`${grupo}/${e.name}`)
  }
  await mkdir(join(obra, 'node_modules', '@studio'), { recursive: true })
  for (const pacote of pacotes) {
    const { name } = await lerJson(join(obra, pacote, 'package.json'), {})
    if (existsSync(join(obra, pacote)) && existsSync(join(raiz, pacote, 'node_modules'))) {
      await symlink(join(raiz, pacote, 'node_modules'), join(obra, pacote, 'node_modules'), 'junction')
      proprias.push(`${pacote}/node_modules`)
    }
    if (name?.startsWith('@studio/')) await symlink(join(obra, pacote), join(obra, 'node_modules', name), 'junction').catch((e) => { if (e.code !== 'EEXIST') throw e })
  }
  await gravarJson(join(obra, 'node_modules', 'atalhos.json'), proprias)
}

// Tira primeiro os atalhos, para a limpeza nunca seguir um deles.
async function desmontar(obra) {
  for (const atalho of await lerJson(join(obra, 'node_modules', 'atalhos.json'), [])) await rmdir(join(obra, atalho)).catch(() => {})
  const ligacoes = join(obra, 'node_modules', '@studio')
  for (const nome of await readdir(ligacoes).catch(() => [])) await rmdir(join(ligacoes, nome)).catch(() => rm(join(ligacoes, nome), { force: true }))
  await rm(obra, { recursive: true, force: true, maxRetries: 3 })
}

async function listarObra(dir, base = dir) {
  const saida = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (PASTAS_GERADAS.has(e.name) || e.isSymbolicLink()) continue
    const caminho = join(dir, e.name)
    if (e.isDirectory()) saida.push(...(await listarObra(caminho, base)))
    else saida.push(relative(base, caminho).split(sep).join('/'))
  }
  return saida.filter((a) => !GERADO.test(a) && !a.startsWith('_pedido/'))
}

function pedidoDeCorrecao(c, imagens) {
  return `Você corrige um problema na Oficina (o sistema deste projeto). Sua pasta atual é uma cópia do projeto: altere os arquivos aqui mesmo.
Comece lendo o CLAUDE.md da raiz (e o do canal, se o problema for de um canal) e siga as regras dele. Você não roda comandos: os testes (testes/*.test.mjs) são rodados pelo sistema depois.
Faça a menor mudança que resolve a causa. Bug corrigido no núcleo ganha teste. Não apague arquivos nem crie dependências sem necessidade. Nunca mexa em .env, .claude ou acervo.

PEDIDO DO FELIPE:
${c.texto}
${imagens.length ? `\nImagens anexadas por ele (abra com Read): ${imagens.join(', ')}` : ''}
${c.conversa.length ? `\nO que já aconteceu nesta correção:\n${c.conversa.map((m) => `- ${m.quem}: ${m.texto}`).join('\n')}` : ''}

Se faltar uma decisão que só ele pode tomar, ou algo que só ele pode fazer, não chute: pergunte.
Termine com um único bloco JSON, nada depois:
{"situacao": "feita" ou "pergunta", "titulo": "o problema em até 60 caracteres", "resumo": "o que mudou, em linguagem simples, até 400 caracteres", "pergunta": "a pergunta para ele, se houver"}`
}

export function lerResposta(texto) {
  for (let i = texto.lastIndexOf('{'); i >= 0; i = texto.lastIndexOf('{', i - 1)) {
    try {
      const r = JSON.parse(texto.slice(i, texto.lastIndexOf('}') + 1))
      if (r.situacao) return r
    } catch { /* chave no meio do texto: tenta a anterior */ }
    if (i === 0) break
  }
  return { situacao: 'feita', resumo: texto.trim().slice(0, 400) }
}

export function criarCorrecoes({ raiz = RAIZ, pasta = join(raiz, 'dados', 'correcoes'), pedir = pedirAoClaude, testar, montarPainel, abertaEm = new Date(Date.now() - process.uptime() * 1000).toISOString() } = {}) {
  const ARQUIVO = join(pasta, 'correcoes.json')
  const tranca = criarTranca()
  let cadeia = Promise.resolve()
  const agendadas = new Set()

  const testarPadrao = async (obra, mudados) => {
    const t = await rodar(process.execPath, ['--test', 'testes/*.test.mjs'], obra, 15)
    if (t.codigo !== 0) return t.saida.split('\n').filter((l) => /✖|not ok|Error|expected|actual|fail/i.test(l)).slice(0, 40).join('\n') || t.saida.slice(-3000)
    if (mudados.some((a) => a.startsWith('app/web/'))) {
      const v = await montar(obra)
      if (v) return v
    }
    return ''
  }
  const montar = async (onde) => {
    const vite = join(raiz, 'node_modules', 'vite', 'bin', 'vite.js')
    const r = await rodar(process.execPath, [vite, 'build', join(onde, 'app', 'web')], onde)
    return r.codigo === 0 ? '' : r.saida.slice(-3000)
  }

  const todas = () => lerJson(ARQUIVO, [])
  const mudar = (id, mudanca) =>
    tranca(ARQUIVO, async () => {
      const lista = await todas()
      const c = lista.find((x) => x.id === id)
      if (!c) throw new ErroDeCanal('Essa correção não existe mais.')
      Object.assign(c, typeof mudanca === 'function' ? mudanca(c) : mudanca, { atualizada: new Date().toISOString() })
      await gravarJson(ARQUIVO, lista)
      return c
    })

  const precisa = (id, motivo, pergunta) =>
    mudar(id, (c) => ({ estado: 'precisa', motivo, pergunta, etapa: '', conversa: [...c.conversa, { quem: 'Oficina', texto: pergunta }] }))

  async function prepararObra(dir) {
    const obra = join(dir, 'obra')
    await desmontar(obra)
    const base = {}
    for (const a of await arquivosDoProjeto(raiz)) {
      if (a.startsWith('dados/')) continue
      await copiar(join(raiz, a), join(obra, a))
      base[a] = await hashDe(join(obra, a))
    }
    await ligarPacotes(obra, raiz)
    await gravarJson(join(dir, 'base.json'), base)
    return obra
  }

  async function mudancas(dir) {
    const obra = join(dir, 'obra')
    const base = await lerJson(join(dir, 'base.json'), {})
    const agora = await listarObra(obra)
    const mudados = []
    for (const a of agora) if ((await hashDe(join(obra, a))) !== base[a]) mudados.push(a)
    const tem = new Set(agora)
    const apagados = Object.keys(base).filter((a) => !tem.has(a) && !GERADO.test(a) && !a.split('/').some((p) => PASTAS_GERADAS.has(p)))
    return { base, mudados, apagados }
  }

  // Leva para o projeto só o que mudou. Arquivo que alguém alterou enquanto isso não é atropelado.
  async function implementar(id, dir, { base, mudados, apagados }) {
    const todos = [...mudados, ...apagados]
    for (const a of todos) if ((await hashDe(join(raiz, a))) !== (base[a] ?? null)) return { conflito: a }
    const antes = join(dir, 'antes')
    await rm(antes, { recursive: true, force: true })
    for (const a of todos) if (base[a]) await copiar(join(raiz, a), join(antes, a))
    const voltar = async () => {
      for (const a of todos) {
        if (base[a]) await copiar(join(antes, a), join(raiz, a))
        else await rm(join(raiz, a), { force: true })
      }
    }
    try {
      for (const a of mudados) await copiar(join(dir, 'obra', a), join(raiz, a))
      for (const a of apagados) await rm(join(raiz, a), { force: true })
      if (todos.some((a) => a.startsWith('app/web/'))) {
        const erro = await (montarPainel ?? montar)(raiz)
        if (erro) throw new Error(erro)
      }
    } catch (e) {
      await voltar()
      throw e
    }
    return {}
  }

  const avisosDe = (arquivos) => [
    arquivos.some((a) => a.startsWith('app/servidor/') || a.startsWith('nucleo/')) && REABRIR,
    arquivos.some((a) => a.startsWith('app/web/')) && RECARREGAR,
    arquivos.some((a) => a.startsWith('motores/') || a.includes('/pecas/')) && 'Mexeu no render: confira o próximo vídeo de cada canal.',
    arquivos.some((a) => a.endsWith('package.json')) && 'Mudou dependências: é preciso rodar "npm install".',
  ].filter(Boolean)

  async function corrigir(id, nome, andamento) {
    const dir = join(pasta, id)
    let c = (await todas()).find((x) => x.id === id)
    if (!c || !['nova', ...EM_ANDAMENTO].includes(c.estado)) return
    for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
      // Autorizada: a mudança já está na cópia, falta testar e levar.
      if (!c.autorizada) {
        c = await mudar(id, { estado: 'andamento', etapa: 'Copiando o projeto', inicio: c.inicio ?? new Date().toISOString(), pergunta: '' })
        andamento.etapa('Copiando o projeto', 5)
        const obra = existsSync(join(dir, 'obra', 'node_modules')) ? join(dir, 'obra') : await prepararObra(dir)
        const imagens = []
        for (const n of c.imagens) {
          await copiar(join(dir, 'imagens', n), join(obra, '_pedido', n))
          imagens.push(`_pedido/${n}`)
        }
        c = await mudar(id, { etapa: 'O Claude está corrigindo' })
        andamento.etapa('O Claude está corrigindo', 20)
        const resposta = lerResposta(await pedir(pedidoDeCorrecao(c, imagens), {
          tarefa: 'correcao', cwd: obra, minutos: 40, ferramentas: ['Read', 'Glob', 'Grep', 'Edit', 'Write'], escrever: ['.'],
          aoEsperar: (volta) => { void mudar(id, { etapa: `Cota do Claude esgotada: retomo sozinho às ${volta}` }) },
        }))
        if (resposta.situacao === 'pergunta') return precisa(id, 'pergunta', resposta.pergunta || resposta.resumo)
        c = await mudar(id, { estado: 'feita', titulo: String(resposta.titulo ?? '').slice(0, 70), resumo: resposta.resumo ?? '', etapa: 'Conferindo o que mudou' })
      }

      const diff = await mudancas(dir)
      const arquivos = [...diff.mudados, ...diff.apagados]
      if (!arquivos.length) return precisa(id, 'pergunta', `Nada foi alterado. ${c.resumo || ''} Explique melhor o que está errado.`.trim())
      const proibidos = arquivos.filter((a) => PROIBIDO.test(a))
      if (proibidos.length) { await desmontar(join(dir, 'obra')); return precisa(id, 'erro', `A correção tentou mexer em arquivo protegido (${proibidos.join(', ')}) e foi descartada.`) }
      const delicados = [...diff.apagados, ...diff.mudados.filter((a) => a.endsWith('package.json'))]
      if (delicados.length && !c.autorizada) {
        await mudar(id, { arquivos })
        return precisa(id, 'autorizar', `A correção apaga arquivos ou mexe em dependências: ${delicados.join(', ')}. Autoriza?`)
      }

      // Testes e troca dos arquivos são a parte pesada: uma vez por vez, pela fila única.
      const fim = await enfileirar(async (fila) => {
        c = await mudar(id, { estado: 'testando', etapa: 'Rodando os testes', arquivos })
        andamento.etapa('Testando', 70)
        fila.etapa('Rodando os testes', 30)
        const erro = await (testar ?? testarPadrao)(join(dir, 'obra'), arquivos)
        if (erro) return { erro }
        await mudar(id, { etapa: 'Levando para o projeto' })
        fila.etapa('Levando para o projeto', 80)
        return implementar(id, dir, diff)
      }, { nome, canal: null, tipo: 'correcao' })

      if (!fim.erro && !fim.conflito) {
        await desmontar(join(dir, 'obra'))
        return mudar(id, { estado: 'implementada', terminada: new Date().toISOString(), etapa: '', autorizada: false, avisos: avisosDe(arquivos) })
      }
      const problema = fim.conflito ? `${fim.conflito} mudou no projeto enquanto eu corrigia; refaça sobre a versão nova.` : `Os testes falharam:\n${fim.erro}`
      if (fim.conflito) await desmontar(join(dir, 'obra')) // cópia velha: começa de outra
      c = await mudar(id, (x) => ({ autorizada: false, conversa: [...x.conversa, { quem: 'Oficina', texto: problema.slice(0, 4000) }] }))
    }
    return precisa(id, 'erro', `Não consegui depois de ${TENTATIVAS} tentativas. ${c.conversa.at(-1)?.texto.slice(0, 300) ?? ''}`)
  }

  // Uma correção de cada vez, na ordem em que chegaram.
  function agendar(id) {
    if (agendadas.has(id)) return cadeia
    agendadas.add(id)
    cadeia = cadeia.then(async () => {
      const c = (await todas()).find((x) => x.id === id)
      if (!c || c.manual || !['nova', ...EM_ANDAMENTO].includes(c.estado)) return
      const nome = `Correção ${c.numero}: ${c.texto.split('\n')[0].slice(0, 60)}`
      const tarefa = acompanhar({ nome, tipo: 'correcao' })
      try {
        await corrigir(id, nome, tarefa)
        tarefa.fim()
      } catch (e) {
        tarefa.fim(e.message)
        await precisa(id, 'erro', `A correção parou: ${e.message}`)
      }
    }).catch((e) => console.error(`correção ${id}: ${e.message}`)).finally(() => agendadas.delete(id))
    return cadeia
  }

  const semEla = (c) => { if (!c) throw new ErroDeCanal('Essa correção não existe mais.'); return c }

  async function inserir(dados) {
    return tranca(ARQUIVO, async () => {
      const lista = await todas()
      const agora = new Date().toISOString()
      const c = { numero: Math.max(0, ...lista.map((x) => x.numero)) + 1, imagens: [], estado: 'nova', etapa: '', motivo: '', pergunta: '', resumo: '', conversa: [], arquivos: [], avisos: [], criada: agora, atualizada: agora, ...dados }
      await mkdir(pasta, { recursive: true })
      await gravarJson(ARQUIVO, [...lista, c])
      return c
    })
  }

  return {
    // Depois de reaberta a Oficina, o aviso de reabrir (ou recarregar) já foi cumprido e some.
    listar: async () => (await todas()).map((c) => ((c.terminada ?? c.atualizada) < abertaEm ? { ...c, avisos: c.avisos.filter((a) => a !== REABRIR && a !== RECARREGAR) } : c)),
    // Card de um trabalho feito fora daqui (Diretor Geral no chat): a Oficina mostra o andamento e nunca o executa.
    // Sem rota no servidor, de propósito.
    registrar: (texto, titulo = '') => inserir({ id: randomUUID().slice(0, 8), texto, titulo, manual: true, estado: 'andamento', inicio: new Date().toISOString() }),
    anotar: (id, mudanca) => mudar(id, mudanca),
    esperar: () => cadeia,
    async criar({ texto, imagens = [] }) {
      const limpo = String(texto ?? '').trim()
      if (limpo.length < 5) throw new ErroDeCanal('Descreva o que precisa ser corrigido.')
      if (limpo.length > 8000) throw new ErroDeCanal('O texto passa de 8000 caracteres.')
      if (!Array.isArray(imagens) || imagens.length > 4) throw new ErroDeCanal('Envie no máximo 4 imagens.')
      const id = randomUUID().slice(0, 8)
      const nomes = []
      for (const [i, img] of imagens.entries()) {
        const ext = TIPOS_DE_IMAGEM[img?.tipo]
        if (!ext) throw new ErroDeCanal('Só imagens PNG, JPG ou WebP.')
        nomes.push(`${i + 1}${ext}`)
        await mkdir(join(pasta, id, 'imagens'), { recursive: true })
        await writeFile(join(pasta, id, 'imagens', nomes[i]), Buffer.from(String(img.base64), 'base64'))
      }
      const nova = await inserir({ id, texto: limpo, imagens: nomes })
      void agendar(id)
      return nova
    },
    // Resposta dele a uma pergunta, ou mais detalhes depois de uma falha.
    async responder(id, texto) {
      const resposta = String(texto ?? '').trim().slice(0, 4000)
      if (!resposta) throw new ErroDeCanal('Escreva a resposta.')
      const c = await mudar(id, (x) => {
        if (x.estado !== 'precisa') throw new ErroDeCanal('Essa correção não está esperando você.')
        return { estado: 'andamento', pergunta: '', autorizada: false, conversa: [...x.conversa, { quem: 'Felipe', texto: resposta }] }
      })
      void agendar(id)
      return c
    },
    async autorizar(id) {
      const c = await mudar(id, (x) => {
        if (x.estado !== 'precisa' || x.motivo !== 'autorizar') throw new ErroDeCanal('Essa correção não está pedindo autorização.')
        return { estado: 'testando', pergunta: '', autorizada: true }
      })
      void agendar(id)
      return c
    },
    async tentarDeNovo(id) {
      await desmontar(join(pasta, id, 'obra'))
      const c = await mudar(id, (x) => {
        if (x.estado !== 'precisa') throw new ErroDeCanal('Essa correção não está parada.')
        return { estado: 'andamento', pergunta: '', autorizada: false }
      })
      void agendar(id)
      return c
    },
    async excluir(id) {
      const c = semEla((await todas()).find((x) => x.id === id))
      if (EM_ANDAMENTO.includes(c.estado)) throw new ErroDeCanal('Espere essa correção parar antes de excluir.')
      await tranca(ARQUIVO, async () => gravarJson(ARQUIVO, (await todas()).filter((x) => x.id !== id)))
      await desmontar(join(pasta, id, 'obra'))
      await rm(join(pasta, id), { recursive: true, force: true })
    },
    async imagem(id, nome) {
      const c = semEla((await todas()).find((x) => x.id === id))
      if (!c.imagens.includes(nome)) throw new ErroDeCanal('Imagem não encontrada.')
      return { caminho: join(pasta, id, 'imagens', nome), tipo: Object.keys(TIPOS_DE_IMAGEM).find((t) => TIPOS_DE_IMAGEM[t] === extname(nome)) }
    },
    async retomar() {
      for (const c of await todas()) if (['nova', ...EM_ANDAMENTO].includes(c.estado)) void agendar(c.id)
    },
  }
}

export const correcoes = criarCorrecoes()
