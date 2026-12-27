// O que o canal (ou o formato) declara para a direção em [direcao] do canal.toml, e os modelos 3D que ele oferece.
import { readdir } from 'node:fs/promises'
import { join, parse } from 'node:path'
import { PASTA_CANAIS } from '@studio/canais'
import { semAcento } from '@studio/base'

// Como na capa: o formato pode ter a sua ([direcao.horizontal]); o que ele não diz vem do [direcao] do canal.
//   memes = "piada"          meme só quando o roteiro faz a piada (sem isto: o Diretor usa memes à vontade)
//   modelos3d = "pasta"      pasta de .glb/.gltf dentro do acervo do canal (sem isto: não há trecho em 3D)
//   videos = ["youtube", "commons"]   onde procurar vídeo na internet, em ordem (sem isto: ["youtube"]; [] desliga)
//   bancos = ["pexels", "pixabay"]    bancos gratuitos de foto e vídeo, com chave no .env (sem isto: os dois; [] desliga). Vídeo: depois das fontes de `videos`
//   canais_oficiais = ["https://www.youtube.com/@..."]   canais oficiais do assunto: procurados antes do resto do YouTube
export const opcoesDaDirecao = (canal, formato) => ({ ...canal.direcao, ...canal.direcao?.[formato] })

// `arquivo` é relativo ao acervo do canal, com "/". `grupo` é a subpasta (vazio na raiz).
export async function modelosDaDirecao(id, opcoes, pasta = PASTA_CANAIS) {
  if (!opcoes.modelos3d) return []
  const acervo = join(pasta, id, 'acervo')
  const achados = []
  const varrer = async (rel, grupo) => {
    for (const e of await readdir(join(acervo, rel), { withFileTypes: true }).catch(() => [])) {
      if (e.name.startsWith('.')) continue // .fontes e afins: material de origem, não modelo pronto
      if (e.isDirectory()) await varrer(`${rel}/${e.name}`, grupo ? `${grupo}/${e.name}` : e.name)
      else if (/\.(glb|gltf)$/i.test(e.name)) achados.push({ nome: parse(e.name).name.replace(/_/g, ' '), grupo, arquivo: `${rel}/${e.name}` })
    }
  }
  await varrer(opcoes.modelos3d, '')
  return achados.sort((a, b) => a.arquivo.localeCompare(b.arquivo))
}

const norma = (t) => semAcento(String(t ?? '')).replace(/[^a-z0-9]+/g, ' ').trim()
// Só o nome exato da lista vale: modelo parecido seria um substituto.
export const acharModelo = (modelos, nome) => modelos.find((m) => norma(m.nome) === norma(nome)) ?? null
